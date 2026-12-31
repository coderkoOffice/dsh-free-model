/**
 * Optional live-network probe for development. It sends only synthetic keys
 * to official verification endpoints and never writes DSH configuration.
 *
 * Run all presets:
 *   node tests/live-probe.mjs
 * Probe a few presets, or include official link checks:
 *   node tests/live-probe.mjs --only=openrouter,groq,zhipu
 *   node tests/live-probe.mjs --links
 */
import {
  CATALOG,
  PROVIDER_BY_ID,
  PROVIDERS,
  deriveOpenRouterModels,
  modelsForProvider,
  verifyProviderKey,
} from '../lib/providers.js'

const args = new Set(process.argv.slice(2))
const only = new Set(
  [...args]
    .filter(arg => arg.startsWith('--only='))
    .flatMap(arg => arg.slice('--only='.length).split(','))
    .map(value => value.trim())
    .filter(Boolean),
)

const syntheticKeys = {
  zhipu: '0000000000000000.0000000000000000',
  siliconflow: 'sk-000000000000000000000000000000000000',
  modelscope: 'ms-000000000000000000000000000000000000',
  bailian: 'sk-000000000000000000000000000000000000',
  hunyuan: 'sk-000000000000000000000000000000000000',
  volcengine: '00000000-0000-0000-0000-000000000000',
  deepseek: 'sk-000000000000000000000000000000000000',
  openrouter: 'synthetic-openrouter-probe-key-not-a-secret',
  gemini: 'AIzaSyDummyKeyForEndpointReachability0000000',
  groq: 'gsk_0000000000000000000000000000000000000000000000000000',
}

async function probeCatalog() {
  try {
    const response = await fetch('https://openrouter.ai/api/v1/models', {
      headers: { accept: 'application/json', 'user-agent': 'DSH-Free-Model-Center/0.3.0' },
      signal: AbortSignal.timeout(15_000),
    })
    console.log('openrouter catalog HTTP', response.status)
    if (!response.ok) return
    const models = deriveOpenRouterModels(await response.json())
    console.log('openrouter free models:', models.length)
    for (const model of models) console.log(' -', model.id, model.recommended ? '(recommended)' : '')
  } catch (error) {
    console.log('openrouter catalog failed:', error?.name, error?.cause?.code || error?.message)
  }
}

async function probeKeys() {
  for (const provider of PROVIDERS) {
    if (only.size > 0 && !only.has(provider.id)) continue
    const model = modelsForProvider(provider)[0]?.id
    const key = syntheticKeys[provider.id]
    if (!model || !key) {
      console.log(`verify ${provider.id}: no model or synthetic key defined`)
      continue
    }
    const result = await verifyProviderKey(provider, model, key)
    console.log(`verify ${provider.id} (${model}):`, JSON.stringify({
      ok: result.ok,
      code: result.code ?? null,
      status: result.status ?? null,
      retryable: result.retryable === true,
      detail: (result.detail || '').slice(0, 160),
    }))
  }
}

async function probeLinks() {
  const links = new Set([
    ['OpenRouter privacy', 'https://openrouter.ai/settings/privacy'],
  ])
  for (const preset of CATALOG.presets) {
    const channel = CATALOG.channels.find(item => item.id === preset.channelId)
    if (!channel) continue
    links.add([channel.name + ' apply', channel.applyUrl])
    if (channel.keysUrl) links.add([channel.name + ' keys', channel.keysUrl])
  }
  for (const [name, url] of links) {
    try {
      const response = await fetch(url, {
        redirect: 'manual',
        signal: AbortSignal.timeout(8_000),
        headers: { 'user-agent': 'Mozilla/5.0' },
      })
      console.log(`link ${name}: HTTP ${response.status}${response.headers.get('location') ? ' -> ' + response.headers.get('location') : ''}`)
    } catch (error) {
      console.log(`link ${name}: unreachable from this probe (${error?.cause?.code || error?.name || error?.message})`)
    }
  }
}

if (process.argv[2] === '--help') {
  console.log('Usage: node tests/live-probe.mjs [--only=id,id] [--links]')
  console.log('Preset ids:', [...PROVIDER_BY_ID.keys()].join(', '))
  console.log('Only synthetic keys are sent; no DSH configuration is read or written.')
} else {
  await probeCatalog()
  await probeKeys()
  if (args.has('--links')) await probeLinks()
}
