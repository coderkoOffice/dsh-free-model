import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'

import { inject, apply as applyHostPlugin } from '../index.js'
import {
  DEEPSEEK_ENTRY_NAME,
  DEEPSEEK_ROUTE_ID,
  ENTRY_NAME,
  PROVIDER_BY_ID,
  fallbackOpenRouterModels,
} from '../lib/providers.js'
import { API_PREFIX, PLUGIN_VERSION, compareSemver, createFreeModelsRuntime } from '../lib/runtime.js'

const VALID_KEY = 'sk-or-v1-abcdefghijklmnopqrstuvwxyz'
const GROQ_KEY = 'gsk_1234567890abcdef'
const GROQ_SECOND_KEY = 'gsk_second_1234567890'

function response(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() {
      return typeof payload === 'string' ? payload : JSON.stringify(payload)
    },
    async json() {
      return typeof payload === 'string' ? JSON.parse(payload) : payload
    },
  }
}

function openRouterPayload(ids = ['z-ai/glm-5.3:free', 'openrouter/free', 'fresh/model:free']) {
  return {
    data: ids.map((id, index) => ({
      id,
      name: id === 'z-ai/glm-5.3:free' ? 'Z.ai: GLM 5.3 (free)' : id,
      pricing: { prompt: '0', completion: '0' },
      supported_parameters: ['tools'],
      architecture: { input_modalities: ['text'] },
      context_length: 1048576,
      top_provider: { max_completion_tokens: 65536 },
      created: 100 + index,
    })),
  }
}

function profileFor(channelId, apiKeyEnv, models) {
  const provider = PROVIDER_BY_ID.get(channelId)
  return {
    displayName: provider.displayName,
    apiKeyEnv,
    ...(provider.api ? { api: provider.api } : {}),
    ...(provider.baseURL ? { baseURL: provider.baseURL } : {}),
    models,
  }
}

function createFakeContext(initial = {}) {
  const nativeEnv = initial.deepseekEnv ?? initial.deepseekConfig?.apiKeyEnv ?? 'DEEPSEEK_API_KEY'
  const state = {
    credentials: new Map(Object.entries(initial.credentials ?? {})),
    externalCredentials: new Map(Object.entries(initial.externalCredentials ?? {})),
    baseActiveIds: new Set(['deepseek-account', ...(initial.activeIds ?? [])]),
    includeAccount: initial.includeAccount !== false,
    nativeActive: initial.nativeActive ?? false,
    nativeEnv,
    nativeActivate: initial.nativeActivate !== false,
    suppressed: new Set(initial.suppressed ?? []),
    directoryErrors: new Map(Object.entries(initial.directoryErrors ?? {})),
    accountModels: initial.accountModels ?? [{ id: 'deepseek-flash', name: 'DeepSeek Flash' }],
    deepseekModels: initial.deepseekModels ?? [
      { id: 'deepseek-flash', name: 'DeepSeek Flash' },
      { id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro' },
    ],
    resolvedModels: initial.resolvedModels ?? {},
    defaultSelection: initial.defaultSelection ?? { provider: 'deepseek-account', model: 'deepseek-flash' },
    failEdit: false,
    failCredential: false,
    failCredentialUnset: false,
    failDefault: false,
    failDefaultOnCall: initial.failDefaultOnCall ?? null,
    failDefaultDescribe: false,
    editCalls: 0,
    defaultSaves: 0,
    defaultAttempts: 0,
  }

  const llmEntry = {
    options: { id: 'llm-pi-ai', name: ENTRY_NAME, config: structuredClone(initial.config ?? {}) },
  }
  const deepseekEntry = initial.deepseekEntry === false ? null : {
    options: {
      id: 'llm-deepseek',
      name: DEEPSEEK_ENTRY_NAME,
      config: structuredClone(initial.deepseekConfig ?? {}),
    },
  }

  function profiles() {
    const config = llmEntry.options.config
    return config.providers && typeof config.providers === 'object' ? config.providers : {}
  }

  function activeIds() {
    const ids = new Set(state.baseActiveIds)
    if (!state.includeAccount) ids.delete('deepseek-account')
    for (const routeId of Object.keys(profiles())) {
      if (!state.suppressed.has(routeId)) ids.add(routeId)
    }
    if (deepseekEntry && state.nativeActive) ids.add(DEEPSEEK_ROUTE_ID)
    return ids
  }

  function mask(value) {
    return value.length <= 8 ? '••••' : value.slice(0, 4) + '…' + value.slice(-4)
  }

  const ctx = {
    state,
    llmEntry,
    deepseekEntry,
    configEditor: {
      entries() {
        return [llmEntry, ...(deepseekEntry ? [deepseekEntry] : [])]
      },
      async edit(target, change) {
        if (target !== llmEntry && target !== deepseekEntry) throw new Error('Configuration entry changed')
        if (state.failEdit) throw new Error('Configuration validation failed')
        state.editCalls += 1
        const current = structuredClone(target.options.config)
        const next = await change(current, current)
        target.options.config = structuredClone(next)
      },
    },
    credentials: {
      async describe(ref) {
        if (state.failDefaultDescribe) throw new Error('Credential store unavailable')
        const value = state.credentials.get(ref) ?? state.externalCredentials.get(ref)
        return {
          configured: value !== undefined,
          writable: true,
          ...(value === undefined ? {} : { masked: mask(String(value)) }),
        }
      },
      async resolve(ref) {
        if (state.credentials.has(ref)) return { value: state.credentials.get(ref), source: 'store' }
        if (state.externalCredentials.has(ref)) return { value: state.externalCredentials.get(ref), source: 'environment' }
        return null
      },
      async set(ref, value) {
        if (state.failCredential) throw new Error(`Could not store credential for ${ref}`)
        state.credentials.set(ref, value)
        if (deepseekEntry && ref === state.nativeEnv && state.nativeActivate) state.nativeActive = true
      },
      async unset(ref) {
        if (state.failCredentialUnset) throw new Error('Could not remove credential')
        state.credentials.delete(ref)
        if (deepseekEntry && ref === state.nativeEnv) state.nativeActive = state.externalCredentials.has(ref)
      },
    },
    llm: {
      listProviders() {
        return [...activeIds()].map(id => ({ id, name: id }))
      },
      listConfigurableProviders() {
        return [...activeIds()].map(provider => ({
          provider,
          displayName: provider,
          settingsNs: 'llm-pi-ai',
          settingsPath: ['providers', provider],
          ...(state.directoryErrors.has(provider) ? { error: state.directoryErrors.get(provider) } : {}),
        }))
      },
      async listModels(routeId) {
        if (routeId === DEEPSEEK_ROUTE_ID) {
          if (!state.nativeActive) throw new Error('Native DeepSeek route is not active')
          return state.deepseekModels.map(model => ({ ...model }))
        }
        if (routeId === 'deepseek-account') return state.accountModels.map(model => ({ ...model }))
        const profile = profiles()[routeId]
        if (!profile || state.suppressed.has(routeId)) throw new Error('Route is not active')
        return (profile.models ?? []).map(model => ({
          id: model.id,
          name: model.name ?? model.id,
          contextWindow: model.contextWindow,
          input: model.input,
        }))
      },
      async resolveModelInfo(routeId, modelId) {
        if (routeId !== DEEPSEEK_ROUTE_ID) throw new Error('Only the native DeepSeek route exposes resolved metadata')
        const resolved = state.resolvedModels[modelId]
        if (!resolved) throw new Error('Model metadata is unavailable')
        return structuredClone(resolved)
      },
    },
    agentDefaultModel: {
      currentSelection() {
        return structuredClone(state.defaultSelection)
      },
      async saveSelection(next) {
        state.defaultAttempts += 1
        if (state.failDefault || state.failDefaultOnCall === state.defaultAttempts) throw new Error('Default could not be saved')
        state.defaultSaves += 1
        state.defaultSelection = {
          provider: next.provider,
          model: next.model,
          ...(typeof next.reasoningEffort === 'string' ? { reasoningEffort: next.reasoningEffort } : {}),
        }
      },
    },
    get(name) {
      if (name === 'agentDefaultModel') return this.agentDefaultModel
      if (name === 'credentials') return this.credentials
      return undefined
    },
    logger: { warn() {} },
  }
  return ctx
}

function fakeFetch(options = {}) {
  const calls = []
  const fn = async (url, init = {}) => {
    calls.push({ url: String(url), init })
    if (String(url).includes('/api/v1/models')) {
      if (options.catalogPending) return new Promise(() => {})
      if (options.catalogError) throw new Error(options.catalogError)
      return response(200, options.catalogPayload ?? openRouterPayload())
    }
    if (options.verify) return options.verify(url, init)
    return response(200, { choices: [{ message: { content: 'OK' } }] })
  }
  fn.calls = calls
  return fn
}

const UPDATE_URLS = {
  release: 'https://api.github.com/repos/coderkoOffice/dsh-free-model/releases/latest',
  main: 'https://raw.githubusercontent.com/coderkoOffice/dsh-free-model/main/package.json',
  contents: 'https://api.github.com/repos/coderkoOffice/dsh-free-model/contents/package.json?ref=main',
  mirror: 'https://cdn.jsdelivr.net/gh/coderkoOffice/dsh-free-model@main/package.json',
}

function githubContents(version) {
  const body = { version }
  return {
    encoding: 'base64',
    size: Buffer.byteLength(JSON.stringify(body)),
    content: Buffer.from(JSON.stringify(body)).toString('base64'),
  }
}

function updateFetch(handlers = {}) {
  const calls = []
  const fn = async (url) => {
    const key = Object.keys(UPDATE_URLS).find(name => UPDATE_URLS[name] === String(url))
    calls.push(key ?? String(url))
    const handler = key === undefined ? undefined : handlers[key]
    if (handler === undefined) return response(404, { message: 'Not Found' })
    if (handler instanceof Error) throw handler
    if (typeof handler === 'function') return handler()
    return response(handler.status ?? 200, handler.body ?? handler)
  }
  fn.calls = calls
  return fn
}

function legacyContext() {
  return createFakeContext({
    config: {
      providers: {
        openrouter: {
          displayName: 'My old OpenRouter route',
          apiKeyEnv: 'DSH_FREE_OPENROUTER_API_KEY',
          api: 'openai-completions',
          baseURL: 'https://openrouter.ai/api/v1',
          models: [{ id: 'openrouter/free', name: 'Free Models Router', contextWindow: 200000, input: ['text', 'image'] }],
        },
        'free-zhipu': {
          displayName: '免费模型 · 智谱',
          apiKeyEnv: 'DSH_FREE_ZHIPU_API_KEY',
          api: 'openai-completions',
          baseURL: 'https://open.bigmodel.cn/api/paas/v4',
          models: [{ id: 'glm-4.7-flash', name: 'GLM-4.7-Flash', contextWindow: 200000, input: ['text'] }],
        },
      },
    },
    credentials: {
      DSH_FREE_OPENROUTER_API_KEY: 'sk-or-v1-oldlegacysecret123456',
      DSH_FREE_ZHIPU_API_KEY: 'oldlegacy.zhipu.secret123456',
    },
    defaultSelection: { provider: 'openrouter', model: 'openrouter/free' },
  })
}

test('catalog exposes 29 channels, 10 real presets, and legacy routes already configured by the user', async () => {
  const ctx = legacyContext()
  const runtime = createFreeModelsRuntime(ctx, {
    fetch: fakeFetch({ catalogPayload: openRouterPayload(['z-ai/glm-5.3:free', 'new/live:free']) }),
  })
  const catalog = await runtime.catalog(true)
  assert.equal(catalog.ok, true)
  assert.equal(catalog.version, '0.3.0')
  assert.equal(catalog.configAvailable, true)
  assert.equal(catalog.directory.schema, 'dsh-free-model/catalog@1')
  assert.equal(catalog.directory.channels.length, 29)
  assert.equal(catalog.directory.presets.length, 10)
  assert.equal(Object.keys(catalog.channels).length, 10)
  assert.equal(catalog.channels.iflytek, undefined, 'non-preset channels are directory-only')
  assert.equal(catalog.openRouter.live, true)
  assert.equal(catalog.openRouter.error, null)

  const or = catalog.channels.openrouter
  assert.equal(or.owned, true)
  assert.equal(or.enabled, true)
  assert.equal(or.routeId, 'openrouter')
  assert.equal(or.keyEnv, 'DSH_FREE_OPENROUTER_API_KEY')
  assert.equal(or.isDefault, true)
  assert.equal(or.defaultModel, 'openrouter/free')
  assert.deepEqual(or.activeModels.map(model => model.id), ['openrouter/free'])
  assert.deepEqual(or.models.map(model => model.id), ['z-ai/glm-5.3:free', 'new/live:free'])

  const zhipu = catalog.channels.zhipu
  assert.equal(zhipu.owned, true)
  assert.equal(zhipu.enabled, true)
  assert.equal(zhipu.routeId, 'free-zhipu')
  assert.equal(zhipu.keyEnv, 'DSH_FREE_ZHIPU_API_KEY')
  assert.equal(zhipu.isDefault, false)
  assert.deepEqual(zhipu.activeModels.map(model => model.id), ['glm-4.7-flash'])
  assert.equal(zhipu.keyMasked.includes('oldlegacy.zhipu.secret123456'), false)

  assert.deepEqual(catalog.defaultSelection, { provider: 'openrouter', model: 'openrouter/free' })
})

test('catalog without refresh returns immediately with fallbacks while OpenRouter refreshes in the background', async () => {
  const ctx = createFakeContext()
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch({ catalogPending: true }) })
  const started = Date.now()
  const catalog = await runtime.catalog()
  assert.ok(Date.now() - started < 500)
  assert.equal(catalog.directory.channels.length, 29)
  assert.equal(Object.keys(catalog.channels).length, 10)
  assert.equal(catalog.openRouter.live, false)
  assert.equal(catalog.openRouter.updating, false)
  assert.deepEqual(catalog.channels.openrouter.models.map(model => model.id), fallbackOpenRouterModels().map(model => model.id))
})

test('catalog refresh failure falls back without touching DSH configuration', async () => {
  const ctx = createFakeContext()
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch({ catalogError: 'connect timeout' }) })
  const catalog = await runtime.catalog(true)
  assert.equal(catalog.openRouter.live, false)
  assert.match(catalog.openRouter.error, /connect timeout/)
  assert.equal(catalog.openRouter.stale, false)
  assert.deepEqual(catalog.channels.openrouter.models.map(model => model.id), fallbackOpenRouterModels().map(model => model.id))
  assert.equal(ctx.state.editCalls, 0)
  assert.equal(ctx.state.credentials.size, 0)
})

test('probe validates keys, requires a known model, and reports rate limits as retryable failures', async () => {
  const ctx = createFakeContext()
  const fetch = fakeFetch()
  const runtime = createFreeModelsRuntime(ctx, { fetch })
  const missing = await runtime.probeChannel({ channelId: 'groq', apiKey: 'gsk_short' })
  assert.equal(missing.ok, false)
  assert.equal(missing.code, 'invalid_key_format')
  assert.equal(missing.reason, 'too_short')
  assert.equal(fetch.calls.length, 0)

  const badModel = await runtime.probeChannel({ channelId: 'groq', apiKey: GROQ_KEY, modelId: 'not/available' })
  assert.equal(badModel.ok, false)
  assert.equal(badModel.code, 'model_not_available')
  assert.equal(fetch.calls.length, 0)

  const unsupported = await runtime.probeChannel({ channelId: 'iflytek', apiKey: GROQ_KEY })
  assert.equal(unsupported.code, 'unsupported_channel')

  const ok = await runtime.probeChannel({ channelId: 'groq', apiKey: GROQ_KEY, modelId: 'openai/gpt-oss-120b' })
  assert.equal(ok.ok, true)
  assert.equal(ok.channelId, 'groq')
  assert.equal(ok.modelId, 'openai/gpt-oss-120b')
  assert.ok(ok.durationMs >= 0)
  assert.equal(fetch.calls[0].url, 'https://api.groq.com/openai/v1/chat/completions')
  assert.equal(fetch.calls[0].init.headers.authorization, `Bearer ${GROQ_KEY}`)
  assert.equal(ctx.state.credentials.size, 0, 'probing never stores the temporary key')

  const limitedRuntime = createFreeModelsRuntime(ctx, {
    fetch: fakeFetch({ verify: async () => response(429, { error: { message: 'Rate limit exceeded' } }) }),
  })
  const limited = await limitedRuntime.probeChannel({ channelId: 'groq', apiKey: GROQ_KEY })
  assert.equal(limited.ok, false)
  assert.equal(limited.code, 'rate_limited')
  assert.equal(limited.retryable, true)
  assert.equal(ctx.state.credentials.size, 0)
})

test('saving a custom provider verifies, stores the credential, activates the route, and applies the default', async () => {
  const ctx = createFakeContext()
  const fetch = fakeFetch()
  const runtime = createFreeModelsRuntime(ctx, { fetch })
  const result = await runtime.saveChannel({
    channelId: 'groq',
    apiKey: `  ${GROQ_KEY}  `,
    models: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'],
    asDefault: true,
  })
  assert.equal(result.ok, true, JSON.stringify(result))
  assert.equal(result.routeId, 'groq-free')
  assert.equal(result.keyEnv, 'FREE_GROQ_API_KEY')
  assert.equal(result.mode, 'custom')
  assert.equal(result.defaultApplied, true)
  assert.deepEqual(result.models.map(model => model.id), ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'])
  assert.equal(ctx.state.editCalls, 1)
  assert.equal(ctx.state.defaultSaves, 1)

  const profile = ctx.llmEntry.options.config.providers['groq-free']
  assert.equal(profile.apiKeyEnv, 'FREE_GROQ_API_KEY')
  assert.equal(profile.displayName, 'Groq · 免费档')
  assert.equal(profile.api, 'openai-completions')
  assert.equal(profile.baseURL, 'https://api.groq.com/openai/v1')
  assert.deepEqual(profile.models.map(model => model.id), ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'])
  assert.ok(!JSON.stringify(ctx.llmEntry.options.config).includes(GROQ_KEY))
  assert.equal(ctx.state.credentials.get('FREE_GROQ_API_KEY'), GROQ_KEY)
  assert.deepEqual(ctx.state.defaultSelection, { provider: 'groq-free', model: 'openai/gpt-oss-120b' })
  assert.equal(fetch.calls[0].url, 'https://api.groq.com/openai/v1/chat/completions')

  const status = await runtime.readStatus()
  const groq = status.channels.groq
  assert.equal(groq.enabled, true)
  assert.equal(groq.keyConfigured, true)
  assert.equal(groq.isDefault, true)
  assert.equal(groq.defaultModel, 'openai/gpt-oss-120b')
  assert.deepEqual(groq.activeModels.map(model => model.id), ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'])
  assert.equal(status.configured, undefined)
})

test('re-saving rotates the key, keeps the same route, and does not reset an unaffected default', async () => {
  const ctx = createFakeContext()
  const fetch = fakeFetch()
  const runtime = createFreeModelsRuntime(ctx, { fetch })
  const first = await runtime.saveChannel({
    channelId: 'groq', apiKey: GROQ_KEY, models: ['openai/gpt-oss-120b'], asDefault: true,
  })
  assert.equal(first.ok, true, JSON.stringify(first))
  ctx.state.defaultSelection.reasoningEffort = 'high'

  const second = await runtime.saveChannel({
    channelId: 'groq', apiKey: GROQ_SECOND_KEY,
    models: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'], asDefault: false,
  })
  assert.equal(second.ok, true, JSON.stringify(second))
  assert.equal(second.routeId, 'groq-free')
  assert.equal(second.defaultApplied, false)
  assert.equal(second.reasoningEffortReset, false)
  assert.equal(second.defaultReplaced, undefined)
  assert.deepEqual(Object.keys(ctx.llmEntry.options.config.providers), ['groq-free'])
  assert.equal(ctx.state.credentials.get('FREE_GROQ_API_KEY'), GROQ_SECOND_KEY)
  assert.deepEqual(ctx.state.defaultSelection, { provider: 'groq-free', model: 'openai/gpt-oss-120b', reasoningEffort: 'high' })
  assert.deepEqual(ctx.llmEntry.options.config.providers['groq-free'].models.map(model => model.id), ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'])
})

test('saving over a legacy profile keeps its route and credential reference', async () => {
  const ctx = legacyContext()
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })
  const result = await runtime.saveChannel({
    channelId: 'openrouter',
    apiKey: VALID_KEY,
    models: ['openrouter/free'],
    asDefault: false,
  })
  assert.equal(result.ok, true, JSON.stringify(result))
  assert.equal(result.routeId, 'openrouter')
  assert.equal(result.keyEnv, 'DSH_FREE_OPENROUTER_API_KEY')
  assert.equal(result.defaultApplied, false)
  assert.deepEqual(ctx.state.defaultSelection, { provider: 'openrouter', model: 'openrouter/free' })
  assert.equal(ctx.state.credentials.get('DSH_FREE_OPENROUTER_API_KEY'), VALID_KEY)
  assert.equal(ctx.llmEntry.options.config.providers['openrouter-free'], undefined)
  assert.equal(ctx.llmEntry.options.config.providers.openrouter.displayName, 'OpenRouter · 免费模型')
  assert.deepEqual(ctx.llmEntry.options.config.providers.openrouter.models.map(model => model.id), ['openrouter/free'])
  assert.ok(!JSON.stringify(ctx.llmEntry.options.config).includes(VALID_KEY))
  assert.ok(!JSON.stringify(result).includes(VALID_KEY))
})

test('saving never overwrites a user-owned route or another occupied route', async () => {
  const ctx = createFakeContext({
    config: {
      providers: {
        openrouter: { apiKeyEnv: 'OPENROUTER_API_KEY', models: [{ id: 'user/model' }] },
        'openrouter-free': { apiKeyEnv: 'USER_SECOND_KEY', models: [{ id: 'user/second' }] },
      },
    },
    defaultSelection: { provider: 'deepseek-account', model: 'deepseek-flash' },
  })
  const before = structuredClone(ctx.llmEntry.options.config)
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })
  const result = await runtime.saveChannel({
    channelId: 'openrouter',
    apiKey: VALID_KEY,
    models: ['z-ai/glm-5.3:free'],
    asDefault: false,
  })
  assert.equal(result.ok, true, JSON.stringify(result))
  assert.equal(result.routeId, 'openrouter-free-guide')
  assert.equal(result.keyEnv, 'FREE_OPENROUTER_API_KEY')
  assert.deepEqual(ctx.llmEntry.options.config.providers.openrouter, before.providers.openrouter)
  assert.deepEqual(ctx.llmEntry.options.config.providers['openrouter-free'], before.providers['openrouter-free'])
  assert.equal(ctx.llmEntry.options.config.providers['openrouter-free-guide'].api, 'openai-completions')
  assert.equal(ctx.llmEntry.options.config.providers['openrouter-free-guide'].baseURL, 'https://openrouter.ai/api/v1')
  assert.deepEqual(ctx.state.defaultSelection, { provider: 'deepseek-account', model: 'deepseek-flash' })
})

test('the native DeepSeek preset uses DSH credentials and never writes llm-pi-ai', async () => {
  const ctx = createFakeContext()
  const fetch = fakeFetch()
  const runtime = createFreeModelsRuntime(ctx, { fetch })
  const result = await runtime.saveChannel({
    channelId: 'deepseek',
    apiKey: 'sk-deepseek-1234567890abcdef',
    models: ['deepseek-flash', 'deepseek-v4-pro'],
    asDefault: true,
  })
  assert.equal(result.ok, true, JSON.stringify(result))
  assert.equal(result.mode, 'native')
  assert.equal(result.isNative, true)
  assert.equal(result.routeId, DEEPSEEK_ROUTE_ID)
  assert.equal(result.keyEnv, 'DEEPSEEK_API_KEY')
  assert.equal(result.api, null)
  assert.equal(result.defaultApplied, true)
  assert.equal(ctx.state.editCalls, 0)
  assert.deepEqual(ctx.llmEntry.options.config, {})
  assert.equal(ctx.state.credentials.get('DEEPSEEK_API_KEY'), 'sk-deepseek-1234567890abcdef')
  assert.deepEqual(ctx.state.defaultSelection, { provider: DEEPSEEK_ROUTE_ID, model: 'deepseek-flash' })
  assert.equal(fetch.calls[0].url, 'https://api.deepseek.com/chat/completions')

  const status = await runtime.readStatus()
  const deepseek = status.channels.deepseek
  assert.equal(deepseek.isNative, true)
  assert.equal(deepseek.enabled, true)
  assert.equal(deepseek.keyEnv, 'DEEPSEEK_API_KEY')
  assert.equal(deepseek.isDefault, true)
  assert.deepEqual(deepseek.activeModels.map(model => model.id), ['deepseek-flash', 'deepseek-v4-pro'])
})

test('the native preset follows a custom apiKeyEnv configured on the DeepSeek entry', async () => {
  const ctx = createFakeContext({
    deepseekEnv: 'MY_DEEPSEEK_KEY',
    deepseekConfig: { apiKeyEnv: 'MY_DEEPSEEK_KEY' },
  })
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })
  const result = await runtime.saveChannel({
    channelId: 'deepseek', apiKey: 'sk-deepseek-1234567890abcdef', models: [], asDefault: false,
  })
  assert.equal(result.ok, true, JSON.stringify(result))
  assert.equal(result.keyEnv, 'MY_DEEPSEEK_KEY')
  assert.equal(ctx.state.credentials.get('MY_DEEPSEEK_KEY'), 'sk-deepseek-1234567890abcdef')
  assert.equal(ctx.state.credentials.has('DEEPSEEK_API_KEY'), false)
})

test('invalid keys and rejected keys leave configuration, credentials, and defaults unchanged', async () => {
  const ctx = createFakeContext()
  const fetch = fakeFetch()
  const runtime = createFreeModelsRuntime(ctx, { fetch })
  const before = structuredClone(ctx.llmEntry.options.config)
  const malformed = await runtime.saveChannel({
    channelId: 'groq', apiKey: 'GROQ_API_KEY=gsk_1234567890abcdef', models: ['openai/gpt-oss-120b'], asDefault: true,
  })
  assert.equal(malformed.ok, false)
  assert.equal(malformed.code, 'invalid_key_format')
  assert.equal(malformed.reason, 'env_line')
  assert.equal(fetch.calls.length, 0)
  assert.equal(ctx.state.editCalls, 0)

  const rejectedRuntime = createFreeModelsRuntime(ctx, {
    fetch: fakeFetch({ verify: async () => response(401, { error: { message: 'Incorrect API key provided: gsk_secretvalue123456' } }) }),
  })
  const rejected = await rejectedRuntime.saveChannel({
    channelId: 'groq', apiKey: 'gsk_secretvalue123456', models: ['openai/gpt-oss-120b'], asDefault: true,
  })
  assert.equal(rejected.ok, false)
  assert.equal(rejected.code, 'invalid_key')
  assert.ok(!rejected.detail.includes('gsk_secretvalue123456'))
  assert.deepEqual(ctx.llmEntry.options.config, before)
  assert.equal(ctx.state.credentials.size, 0)
  assert.equal(ctx.state.defaultSaves, 0)
  assert.deepEqual(ctx.state.defaultSelection, { provider: 'deepseek-account', model: 'deepseek-flash' })
})

test('a 429 save is stored with an explicit warning instead of claiming verification', async () => {
  const ctx = createFakeContext()
  const runtime = createFreeModelsRuntime(ctx, {
    fetch: fakeFetch({ verify: async () => response(429, { error: { message: 'Rate limit exceeded, retry later' } }) }),
  })
  const result = await runtime.saveChannel({
    channelId: 'groq', apiKey: GROQ_KEY, models: ['openai/gpt-oss-120b'], asDefault: false,
  })
  assert.equal(result.ok, true, JSON.stringify(result))
  assert.equal(result.warning.code, 'rate_limited')
  assert.equal(result.warning.status, 429)
  assert.equal(result.defaultApplied, false)
  assert.equal(ctx.state.credentials.get('FREE_GROQ_API_KEY'), GROQ_KEY)
  assert.ok(ctx.llmEntry.options.config.providers['groq-free'])
})

test('a 429 save stays marked as unverified until a successful retest clears the marker', async () => {
  const ctx = createFakeContext()
  let verificationCalls = 0
  const fetch = fakeFetch({
    verify: async () => {
      verificationCalls += 1
      return verificationCalls === 1
        ? response(429, { error: { message: 'Rate limit exceeded, retry later' } })
        : response(200, { choices: [{ message: { content: 'OK' } }] })
    },
  })
  const runtime = createFreeModelsRuntime(ctx, { fetch })
  const saved = await runtime.saveChannel({
    channelId: 'groq', apiKey: GROQ_KEY, models: ['openai/gpt-oss-120b'], asDefault: false,
  })
  assert.equal(saved.ok, true, JSON.stringify(saved))
  assert.equal(saved.warning.code, 'rate_limited')

  const unverified = await runtime.readStatus()
  assert.equal(unverified.channels.groq.verification, 'unverified')
  assert.ok(Date.parse(unverified.channels.groq.verificationAt) > 0)

  const tested = await runtime.testChannel({ channelId: 'groq' })
  assert.equal(tested.ok, true, JSON.stringify(tested))
  const verified = await runtime.readStatus()
  assert.equal(verified.channels.groq.verification, null)
  assert.equal(verified.channels.groq.verificationAt, null)
})

test('an unverified marker does not carry over after the credential changes outside the plugin', async () => {
  const ctx = createFakeContext()
  const runtime = createFreeModelsRuntime(ctx, {
    fetch: fakeFetch({ verify: async () => response(429, { error: { message: 'Rate limit exceeded' } }) }),
  })
  const accepted = await runtime.saveChannel({
    channelId: 'groq', apiKey: GROQ_KEY, models: ['openai/gpt-oss-120b'], asDefault: false,
  })
  assert.equal(accepted.ok, true, JSON.stringify(accepted))
  assert.equal((await runtime.readStatus()).channels.groq.verification, 'unverified')

  await ctx.credentials.set('FREE_GROQ_API_KEY', GROQ_SECOND_KEY)
  const changed = await runtime.readStatus()
  assert.equal(changed.channels.groq.verification, null)
})

test('configuration, credential, and route-activation failures roll back without partial saves', async () => {
  const editCtx = createFakeContext()
  editCtx.state.failEdit = true
  const editBefore = structuredClone(editCtx.llmEntry.options.config)
  const editRuntime = createFreeModelsRuntime(editCtx, { fetch: fakeFetch() })
  const editFailed = await editRuntime.saveChannel({
    channelId: 'gemini', apiKey: 'AIza-test-key-123456', models: ['gemini-3.8-flash'], asDefault: true,
  })
  assert.equal(editFailed.ok, false)
  assert.equal(editFailed.code, 'config_failed')
  assert.deepEqual(editCtx.llmEntry.options.config, editBefore)
  assert.equal(editCtx.state.credentials.size, 0)
  assert.equal(editCtx.state.defaultSaves, 0)

  const credentialCtx = createFakeContext({ config: { providers: { existing: { apiKeyEnv: 'EXISTING_KEY' } } } })
  credentialCtx.state.failCredential = true
  const credentialBefore = structuredClone(credentialCtx.llmEntry.options.config)
  const credentialRuntime = createFreeModelsRuntime(credentialCtx, { fetch: fakeFetch() })
  const credentialFailed = await credentialRuntime.saveChannel({
    channelId: 'gemini', apiKey: 'AIza-test-key-123456', models: ['gemini-3.8-flash'], asDefault: false,
  })
  assert.equal(credentialFailed.ok, false)
  assert.equal(credentialFailed.code, 'credential_failed')
  assert.equal(credentialFailed.rolledBack, true)
  assert.deepEqual(credentialCtx.llmEntry.options.config, credentialBefore)
  assert.equal(credentialCtx.state.credentials.size, 0)

  const inactiveCtx = createFakeContext({ suppressed: ['gemini-free'] })
  const inactiveBefore = structuredClone(inactiveCtx.llmEntry.options.config)
  const inactiveRuntime = createFreeModelsRuntime(inactiveCtx, { fetch: fakeFetch() })
  const inactive = await inactiveRuntime.saveChannel({
    channelId: 'gemini', apiKey: 'AIza-test-key-123456', models: ['gemini-3.8-flash'], asDefault: false,
  })
  assert.equal(inactive.ok, false)
  assert.equal(inactive.code, 'route_inactive')
  assert.equal(inactive.rolledBack, true)
  assert.deepEqual(inactiveCtx.llmEntry.options.config, inactiveBefore)
  assert.equal(inactiveCtx.state.credentials.size, 0)
})

test('a default-selection failure keeps the newly connected provider and reports the failure', async () => {
  const ctx = createFakeContext()
  ctx.state.failDefault = true
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })
  const result = await runtime.saveChannel({
    channelId: 'gemini', apiKey: 'AIza-test-key-123456', models: ['gemini-3.8-flash'], asDefault: true,
  })
  assert.equal(result.ok, true, JSON.stringify(result))
  assert.equal(result.defaultApplied, false)
  assert.equal(result.defaultWarning, 'default_save_failed')
  assert.equal(ctx.state.credentials.has('FREE_GEMINI_API_KEY'), true)
  assert.ok(ctx.llmEntry.options.config.providers['gemini-free'])
  assert.deepEqual(ctx.state.defaultSelection, { provider: 'deepseek-account', model: 'deepseek-flash' })
})

test('setDefault requires a connected provider and an active model, preserving or resetting reasoning effort correctly', async () => {
  const ctx = createFakeContext()
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })
  const disconnected = await runtime.setDefault({ channelId: 'groq', modelId: 'openai/gpt-oss-120b' })
  assert.equal(disconnected.ok, false)
  assert.equal(disconnected.code, 'not_connected')

  await runtime.saveChannel({
    channelId: 'groq', apiKey: GROQ_KEY, models: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'], asDefault: true,
  })
  const invalid = await runtime.setDefault({ channelId: 'groq', modelId: 'not/configured' })
  assert.equal(invalid.code, 'model_not_configured')

  // Prove that selecting the same model keeps the user's reasoning effort.
  ctx.state.defaultSelection = { provider: 'groq-free', model: 'openai/gpt-oss-120b', reasoningEffort: 'high' }
  const same = await runtime.setDefault({ channelId: 'groq', modelId: 'openai/gpt-oss-120b' })
  assert.equal(same.ok, true)
  assert.equal(same.reasoningEffortReset, false)
  assert.deepEqual(ctx.state.defaultSelection, { provider: 'groq-free', model: 'openai/gpt-oss-120b', reasoningEffort: 'high' })

  const changed = await runtime.setDefault({ channelId: 'groq', modelId: 'openai/gpt-oss-20b' })
  assert.equal(changed.ok, true)
  assert.equal(changed.reasoningEffortReset, true)
  assert.deepEqual(ctx.state.defaultSelection, { provider: 'groq-free', model: 'openai/gpt-oss-20b' })
})

test('pruning a no-longer-available default model migrates the default and reports the change', async () => {
  const ctx = createFakeContext({
    config: {
      providers: {
        'groq-free': profileFor('groq', 'FREE_GROQ_API_KEY', [
          { id: 'old/model', name: 'Old model', contextWindow: 1000, input: ['text'] },
        ]),
      },
    },
    credentials: { FREE_GROQ_API_KEY: GROQ_KEY },
    defaultSelection: { provider: 'groq-free', model: 'old/model', reasoningEffort: 'high' },
  })
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })
  const result = await runtime.saveChannel({
    channelId: 'groq', apiKey: GROQ_SECOND_KEY, models: ['openai/gpt-oss-20b'], asDefault: false,
  })
  assert.equal(result.ok, true, JSON.stringify(result))
  assert.deepEqual(result.defaultReplaced, { from: 'old/model', to: 'openai/gpt-oss-20b' })
  assert.equal(result.defaultApplied, true)
  assert.equal(result.reasoningEffortReset, true)
  assert.deepEqual(ctx.state.defaultSelection, { provider: 'groq-free', model: 'openai/gpt-oss-20b' })
  assert.deepEqual(ctx.llmEntry.options.config.providers['groq-free'].models.map(model => model.id), ['openai/gpt-oss-20b'])
})

test('a failed default migration is reported as a warning, never as a completed move', async () => {
  const ctx = createFakeContext({
    config: {
      providers: {
        'groq-free': profileFor('groq', 'FREE_GROQ_API_KEY', [
          { id: 'old/model', name: 'Old model', contextWindow: 1000, input: ['text'] },
        ]),
      },
    },
    credentials: { FREE_GROQ_API_KEY: GROQ_KEY },
    defaultSelection: { provider: 'groq-free', model: 'old/model' },
  })
  ctx.state.failDefault = true
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })
  const result = await runtime.saveChannel({
    channelId: 'groq', apiKey: GROQ_SECOND_KEY, models: ['openai/gpt-oss-20b'], asDefault: false,
  })
  assert.equal(result.ok, true, JSON.stringify(result))
  assert.equal(result.defaultApplied, false)
  assert.equal(result.defaultWarning, 'default_save_failed')
  assert.equal(result.defaultReplaced, undefined)
  assert.deepEqual(ctx.state.defaultSelection, { provider: 'groq-free', model: 'old/model' })
  assert.deepEqual(ctx.llmEntry.options.config.providers['groq-free'].models.map(model => model.id), ['openai/gpt-oss-20b'])
})

test('testing a connected channel uses the stored key and never exposes it', async () => {
  const ctx = createFakeContext()
  const fetch = fakeFetch()
  const runtime = createFreeModelsRuntime(ctx, { fetch })
  const notConnected = await runtime.testChannel({ channelId: 'groq' })
  assert.equal(notConnected.code, 'not_connected')

  await runtime.saveChannel({
    channelId: 'groq', apiKey: GROQ_KEY, models: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'], asDefault: false,
  })
  const callsBefore = fetch.calls.length
  const tested = await runtime.testChannel({ channelId: 'groq', modelId: 'openai/gpt-oss-20b' })
  assert.equal(tested.ok, true)
  assert.equal(tested.modelId, 'openai/gpt-oss-20b')
  assert.equal(fetch.calls.length, callsBefore + 1)
  assert.equal(fetch.calls.at(-1).init.headers.authorization, `Bearer ${GROQ_KEY}`)
  assert.ok(!JSON.stringify(tested).includes(GROQ_KEY))

  const missing = await runtime.testChannel({ channelId: 'groq', modelId: 'not/configured' })
  assert.equal(missing.code, 'model_not_configured')
})

test('removing a custom channel deletes only its route and credential and moves a default safely', async () => {
  const ctx = createFakeContext()
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })
  await runtime.saveChannel({
    channelId: 'groq', apiKey: GROQ_KEY, models: ['openai/gpt-oss-120b'], asDefault: true,
  })
  const removed = await runtime.removeChannel({ channelId: 'groq' })
  assert.equal(removed.ok, true, JSON.stringify(removed))
  assert.deepEqual(removed.defaultMoved, { provider: 'deepseek-account', model: 'deepseek-flash' })
  assert.equal(ctx.llmEntry.options.config.providers?.['groq-free'], undefined)
  assert.equal(ctx.state.credentials.has('FREE_GROQ_API_KEY'), false)
  assert.deepEqual(ctx.state.defaultSelection, { provider: 'deepseek-account', model: 'deepseek-flash' })
  assert.equal((await runtime.readStatus()).channels.groq.enabled, false)

  const secondCtx = createFakeContext({ includeAccount: false })
  const secondRuntime = createFreeModelsRuntime(secondCtx, { fetch: fakeFetch() })
  await secondRuntime.saveChannel({
    channelId: 'groq', apiKey: GROQ_KEY, models: ['openai/gpt-oss-120b'], asDefault: true,
  })
  const blocked = await secondRuntime.removeChannel({ channelId: 'groq' })
  assert.equal(blocked.ok, false)
  assert.equal(blocked.code, 'no_fallback_default')
  assert.ok(secondCtx.llmEntry.options.config.providers['groq-free'])
  assert.equal(secondCtx.state.credentials.has('FREE_GROQ_API_KEY'), true)
  assert.equal(secondCtx.state.defaultSelection.provider, 'groq-free')
})

test('a saved custom route whose credential is missing can still be removed', async () => {
  const ctx = createFakeContext({
    config: {
      providers: {
        'groq-free': profileFor('groq', 'FREE_GROQ_API_KEY', [
          { id: 'openai/gpt-oss-120b', name: 'gpt-oss-120b', contextWindow: 128000, input: ['text'] },
        ]),
      },
    },
  })
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })
  const before = await runtime.readStatus()
  assert.equal(before.channels.groq.owned, true)
  assert.equal(before.channels.groq.enabled, false)
  assert.match(before.channels.groq.error, /no usable API key/)

  const removed = await runtime.removeChannel({ channelId: 'groq' })
  assert.equal(removed.ok, true, JSON.stringify(removed))
  assert.equal(ctx.llmEntry.options.config.providers?.['groq-free'], undefined)
  assert.equal(ctx.state.credentials.has('FREE_GROQ_API_KEY'), false)
})

test('removing a custom channel is cancelled when its credential is still provided by the environment', async () => {
  const ctx = createFakeContext({
    config: {
      providers: {
        'groq-free': profileFor('groq', 'FREE_GROQ_API_KEY', [
          { id: 'openai/gpt-oss-120b', name: 'gpt-oss-120b', contextWindow: 128000, input: ['text'] },
        ]),
      },
    },
    credentials: { FREE_GROQ_API_KEY: GROQ_KEY },
    externalCredentials: { FREE_GROQ_API_KEY: GROQ_SECOND_KEY },
  })
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })
  const beforeProfile = structuredClone(ctx.llmEntry.options.config.providers['groq-free'])
  const removed = await runtime.removeChannel({ channelId: 'groq' })
  assert.equal(removed.ok, false)
  assert.equal(removed.code, 'externally_managed')
  assert.match(removed.detail, /FREE_GROQ_API_KEY/)
  assert.deepEqual(ctx.llmEntry.options.config.providers['groq-free'], beforeProfile)
  assert.equal(ctx.state.credentials.has('FREE_GROQ_API_KEY'), false, 'the writable local copy was removed')
  assert.equal(ctx.state.externalCredentials.has('FREE_GROQ_API_KEY'), true)
})

test('removal reports rollback_failed rather than claiming restoration when the default cannot be restored', async () => {
  const customCtx = createFakeContext({
    config: {
      providers: {
        'groq-free': profileFor('groq', 'FREE_GROQ_API_KEY', [
          { id: 'openai/gpt-oss-120b', name: 'gpt-120b', contextWindow: 128000, input: ['text'] },
        ]),
      },
    },
    credentials: { FREE_GROQ_API_KEY: GROQ_KEY },
    externalCredentials: { FREE_GROQ_API_KEY: GROQ_SECOND_KEY },
    defaultSelection: { provider: 'groq-free', model: 'openai/gpt-oss-120b' },
    failDefaultOnCall: 2,
  })
  const customRuntime = createFreeModelsRuntime(customCtx, { fetch: fakeFetch() })
  const customResult = await customRuntime.removeChannel({ channelId: 'groq' })
  assert.equal(customResult.ok, false)
  assert.equal(customResult.code, 'rollback_failed')
  assert.ok(customCtx.llmEntry.options.config.providers['groq-free'])
  assert.deepEqual(customCtx.state.defaultSelection, { provider: 'deepseek-account', model: 'deepseek-flash' })

  const nativeCtx = createFakeContext({
    credentials: { DEEPSEEK_API_KEY: 'sk-deepseek-local-1234567890' },
    externalCredentials: { DEEPSEEK_API_KEY: 'sk-deepseek-env-1234567890' },
    nativeActive: true,
    defaultSelection: { provider: DEEPSEEK_ROUTE_ID, model: 'deepseek-flash' },
    failDefaultOnCall: 2,
  })
  const nativeRuntime = createFreeModelsRuntime(nativeCtx, { fetch: fakeFetch() })
  const nativeResult = await nativeRuntime.removeChannel({ channelId: 'deepseek' })
  assert.equal(nativeResult.ok, false)
  assert.equal(nativeResult.code, 'rollback_failed')
  assert.equal(nativeCtx.state.nativeActive, true)
  assert.deepEqual(nativeCtx.state.defaultSelection, { provider: 'deepseek-account', model: 'deepseek-flash' })
})

test('native DeepSeek probes and saves using the live official model list instead of the static preset', async () => {
  const ctx = createFakeContext({
    credentials: { DEEPSEEK_API_KEY: 'sk-deepseek-old-1234567890' },
    nativeActive: true,
    deepseekModels: [
      { id: 'deepseek-unlisted', name: 'DeepSeek Unlisted' },
      { id: 'deepseek-custom', name: 'DeepSeek Custom' },
    ],
    resolvedModels: {
      'deepseek-unlisted': { context: { contextWindow: 1_048_576 }, defaultMaxTokens: 65536 },
    },
  })
  const fetch = fakeFetch()
  const runtime = createFreeModelsRuntime(ctx, { fetch })

  const status = await runtime.readStatus()
  assert.deepEqual(status.channels.deepseek.models.map(model => model.id), ['deepseek-unlisted', 'deepseek-custom'])
  assert.deepEqual(status.channels.deepseek.activeModels.map(model => model.id), ['deepseek-unlisted', 'deepseek-custom'])
  assert.equal(status.channels.deepseek.models[0].contextWindow, 1_048_576)
  assert.equal(status.channels.deepseek.models[0].maxOutput, 65536)

  const probed = await runtime.probeChannel({
    channelId: 'deepseek', apiKey: 'sk-deepseek-new-1234567890', modelId: 'deepseek-unlisted',
  })
  assert.equal(probed.ok, true, JSON.stringify(probed))
  assert.equal(probed.modelId, 'deepseek-unlisted')
  assert.equal(fetch.calls.at(-1).init.body.includes('deepseek-unlisted'), true)

  const saved = await runtime.saveChannel({
    channelId: 'deepseek', apiKey: 'sk-deepseek-new-1234567890', models: ['deepseek-custom'], asDefault: true,
  })
  assert.equal(saved.ok, true, JSON.stringify(saved))
  assert.deepEqual(saved.models.map(model => model.id), ['deepseek-custom'])
  assert.deepEqual(ctx.state.defaultSelection, { provider: DEEPSEEK_ROUTE_ID, model: 'deepseek-custom' })
  assert.equal(ctx.state.credentials.get('DEEPSEEK_API_KEY'), 'sk-deepseek-new-1234567890')
  assert.equal(ctx.llmEntry.options.config.providers, undefined)
})

test('removing an externally managed native credential is refused and restores its default', async () => {
  const deepseekKey = 'sk-deepseek-external-123456'
  const ctx = createFakeContext({
    credentials: { DEEPSEEK_API_KEY: deepseekKey },
    externalCredentials: { DEEPSEEK_API_KEY: deepseekKey },
    nativeActive: true,
    defaultSelection: { provider: DEEPSEEK_ROUTE_ID, model: 'deepseek-flash' },
  })
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })
  const blocked = await runtime.removeChannel({ channelId: 'deepseek' })
  assert.equal(blocked.ok, false)
  assert.equal(blocked.code, 'externally_managed')
  assert.equal(blocked.detail.includes('DEEPSEEK_API_KEY'), true)
  assert.deepEqual(ctx.state.defaultSelection, { provider: DEEPSEEK_ROUTE_ID, model: 'deepseek-flash' })
  assert.equal(ctx.state.nativeActive, true)
})

test('removing a native DeepSeek credential clears it and moves an affected default', async () => {
  const ctx = createFakeContext({
    credentials: { DEEPSEEK_API_KEY: 'sk-deepseek-native-123456' },
    nativeActive: true,
    defaultSelection: { provider: DEEPSEEK_ROUTE_ID, model: 'deepseek-flash' },
  })
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })
  const removed = await runtime.removeChannel({ channelId: 'deepseek' })
  assert.equal(removed.ok, true, JSON.stringify(removed))
  assert.deepEqual(removed.defaultMoved, { provider: 'deepseek-account', model: 'deepseek-flash' })
  assert.equal(ctx.state.credentials.has('DEEPSEEK_API_KEY'), false)
  assert.equal(ctx.state.nativeActive, false)
  assert.deepEqual(ctx.state.defaultSelection, { provider: 'deepseek-account', model: 'deepseek-flash' })
})

test('update check reports a newer GitHub release, sanitizes its page, and caches until forced', async () => {
  const releaseUrl = 'https://github.com/coderkoOffice/dsh-free-model/releases/tag/v0.4.0'
  const handlers = {
    main: { body: { version: '0.3.1' } },
    release: {
      body: {
        tag_name: 'v0.4.0',
        html_url: releaseUrl,
        body: '- 新增版本更新检查\n- 修复若干问题',
        published_at: '2026-12-30T08:00:00Z',
      },
    },
  }
  const fetch = updateFetch(handlers)
  const runtime = createFreeModelsRuntime(createFakeContext(), { fetch })
  const first = await runtime.updateCheck()
  assert.equal(first.ok, true)
  assert.equal(first.current, '0.3.0')
  assert.equal(first.latest, '0.4.0')
  assert.equal(first.updateAvailable, true)
  assert.equal(first.source, 'release')
  assert.equal(first.sourceUrl, releaseUrl)
  assert.equal(first.releaseNotes, '- 新增版本更新检查\n- 修复若干问题')
  assert.equal(first.publishedAt, '2026-12-30T08:00:00Z')
  assert.equal(first.cached, false)
  assert.deepEqual(fetch.calls, ['release', 'main'])

  handlers.release = {
    body: { tag_name: 'v0.5.0', html_url: 'https://evil.example/release', body: '' },
  }
  const cached = await runtime.updateCheck()
  assert.equal(cached.latest, '0.4.0')
  assert.equal(cached.cached, true)
  assert.deepEqual(fetch.calls, ['release', 'main'])

  const forced = await runtime.updateCheck(true)
  assert.equal(forced.latest, '0.5.0')
  assert.equal(forced.updateAvailable, true)
  assert.equal(forced.cached, false)
  assert.equal(forced.sourceUrl, 'https://github.com/coderkoOffice/dsh-free-model/releases')
  assert.equal(forced.releaseNotes, null)
  assert.deepEqual(fetch.calls, ['release', 'main', 'release', 'main'])
})

test('update check falls back from releases to main and the jsDelivr mirror, and treats equal or older versions as current', async () => {
  const mainRuntime = createFreeModelsRuntime(createFakeContext(), {
    fetch: updateFetch({ main: { body: { version: '0.3.1' } } }),
  })
  const main = await mainRuntime.updateCheck()
  assert.equal(main.ok, true)
  assert.equal(main.latest, '0.3.1')
  assert.equal(main.updateAvailable, true)
  assert.equal(main.source, 'main')
  assert.equal(main.sourceUrl, 'https://github.com/coderkoOffice/dsh-free-model')
  assert.equal(main.releaseNotes, null)

  const both = await createFreeModelsRuntime(createFakeContext(), {
    fetch: updateFetch({ release: { body: { tag_name: 'v0.4.0' } }, main: { body: { version: '0.4.1' } } }),
  }).updateCheck()
  assert.equal(both.ok, true)
  assert.equal(both.latest, '0.4.1')
  assert.equal(both.updateAvailable, true)
  assert.equal(both.source, 'main')
  assert.equal(both.sourceUrl, 'https://github.com/coderkoOffice/dsh-free-model')

  const contentsFetch = updateFetch({ contents: { body: githubContents('0.3.2') } })
  const contents = await createFreeModelsRuntime(createFakeContext(), { fetch: contentsFetch }).updateCheck()
  assert.equal(contents.ok, true)
  assert.equal(contents.latest, '0.3.2')
  assert.equal(contents.updateAvailable, true)
  assert.equal(contents.source, 'main')
  assert.deepEqual(contentsFetch.calls, ['release', 'main', 'contents'])

  const mirrorFetch = updateFetch({ mirror: { body: { version: '0.3.0' } } })
  const mirror = await createFreeModelsRuntime(createFakeContext(), { fetch: mirrorFetch }).updateCheck()
  assert.equal(mirror.ok, true)
  assert.equal(mirror.latest, '0.3.0')
  assert.equal(mirror.updateAvailable, false)
  assert.equal(mirror.source, 'mirror')
  assert.deepEqual(mirrorFetch.calls, ['release', 'main', 'contents', 'mirror'])

  const older = await createFreeModelsRuntime(createFakeContext(), {
    fetch: updateFetch({ release: { body: { tag_name: 'v0.2.9' } } }),
  }).updateCheck()
  assert.equal(older.ok, true)
  assert.equal(older.updateAvailable, false)
  assert.equal(older.latest, '0.2.9')
})

test('update check fails explicitly when no source is reachable and shares one in-flight request', async () => {
  const failingFetch = updateFetch({
    release: new Error('socket hang up'),
    main: new Error('socket hang up'),
    mirror: new Error('socket hang up'),
  })
  const failed = await createFreeModelsRuntime(createFakeContext(), { fetch: failingFetch }).updateCheck()
  assert.equal(failed.ok, false)
  assert.equal(failed.code, 'update_source_unavailable')
  assert.equal(failed.current, '0.3.0')
  assert.match(failed.detail, /socket hang up/)
  assert.equal(failed.updateAvailable, undefined)
  assert.deepEqual(failingFetch.calls, ['release', 'main', 'contents', 'mirror'])

  let openGate
  const gate = new Promise(resolve => { openGate = resolve })
  const pendingFetch = updateFetch({
    release: async () => {
      await gate
      return response(200, { tag_name: 'v0.6.0', html_url: 'https://github.com/coderkoOffice/dsh-free-model/releases/tag/v0.6.0' })
    },
  })
  const runtime = createFreeModelsRuntime(createFakeContext(), { fetch: pendingFetch })
  const first = runtime.updateCheck()
  const second = runtime.updateCheck()
  assert.deepEqual(pendingFetch.calls, ['release', 'main'])
  openGate()
  const [a, b] = await Promise.all([first, second])
  assert.equal(a.latest, '0.6.0')
  assert.equal(b.latest, '0.6.0')
  assert.deepEqual(pendingFetch.calls, ['release', 'main'])
})

test('SemVer comparison handles v prefixes, prereleases, build metadata, and invalid values', () => {
  assert.equal(compareSemver('0.4.0', '0.3.9'), 1)
  assert.equal(compareSemver('v0.4.0', '0.4.0'), 0)
  assert.equal(compareSemver('0.4.0', '0.4.1'), -1)
  assert.equal(compareSemver('0.4.0', '0.4.0+build.5'), 0)
  assert.equal(compareSemver('0.4.0-beta.1', '0.4.0'), -1)
  assert.equal(compareSemver('0.4.0-beta.1', '0.4.0-alpha.9'), 1)
  assert.equal(compareSemver('0.4.0-beta.2', '0.4.0-beta.10'), -1)
  assert.equal(compareSemver('0.4.0-1', '0.4.0-alpha'), -1)
  assert.equal(compareSemver('not-a-version', '0.4.0'), null)
  assert.equal(compareSemver('0.4', '0.4.0'), null)
  assert.equal(PLUGIN_VERSION, '0.3.0')
})

function fakeResponseRecorder() {
  return {
    statusCode: null,
    headers: null,
    body: '',
    headersSent: false,
    writeHead(status, headers) {
      this.statusCode = status
      this.headers = headers
      this.headersSent = true
    },
    end(chunk = '') {
      this.body += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk)
    },
    json() {
      return JSON.parse(this.body)
    },
  }
}

function fakeRequest(method, url, body, headers = {}) {
  const payload = body === undefined ? [] : [Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))]
  const req = Readable.from(payload)
  req.method = method
  req.url = url
  req.headers = {
    host: '127.0.0.1:59293',
    ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    ...headers,
  }
  return req
}

test('HTTP handler exposes health and catalog; POST routes enforce methods, origin, JSON, and body limits', async () => {
  const ctx = createFakeContext()
  const runtime = createFreeModelsRuntime(ctx, { fetch: fakeFetch() })

  const health = fakeResponseRecorder()
  await runtime.handle(fakeRequest('GET', `${API_PREFIX}/health`), health)
  assert.equal(health.statusCode, 200)
  assert.deepEqual(health.json(), { ok: true, plugin: '@local/dsh-free-models', version: '0.3.0' })

  const get = fakeResponseRecorder()
  await runtime.handle(fakeRequest('GET', `${API_PREFIX}/catalog`), get)
  assert.equal(get.statusCode, 200)
  assert.equal(get.headers['cache-control'], 'no-store')
  assert.equal(get.headers['x-content-type-options'], 'nosniff')
  assert.equal(get.json().directory.channels.length, 29)
  assert.equal(Object.keys(get.json().channels).length, 10)

  const missing = fakeResponseRecorder()
  await runtime.handle(fakeRequest('GET', `${API_PREFIX}/missing`), missing)
  assert.equal(missing.statusCode, 404)

  const wrongMethod = fakeResponseRecorder()
  await runtime.handle(fakeRequest('POST', `${API_PREFIX}/catalog`, {}), wrongMethod)
  assert.equal(wrongMethod.statusCode, 405)

  const badOrigin = fakeResponseRecorder()
  await runtime.handle(fakeRequest('POST', `${API_PREFIX}/probe`, {
    channelId: 'groq', apiKey: GROQ_KEY,
  }, { origin: 'https://evil.example' }), badOrigin)
  assert.equal(badOrigin.statusCode, 403)
  assert.equal(badOrigin.json().code, 'bad_origin')

  const badContentType = fakeResponseRecorder()
  await runtime.handle(fakeRequest('POST', `${API_PREFIX}/probe`, {
    channelId: 'groq', apiKey: GROQ_KEY,
  }, { 'content-type': 'text/plain' }), badContentType)
  assert.equal(badContentType.statusCode, 400)
  assert.equal(badContentType.json().code, 'bad_request')

  const oversized = fakeResponseRecorder()
  await runtime.handle(fakeRequest('POST', `${API_PREFIX}/probe`, 'x'.repeat(33 * 1024)), oversized)
  assert.equal(oversized.statusCode, 400)
  assert.equal(oversized.json().code, 'bad_request')
  assert.equal(ctx.state.editCalls, 0)

  const good = fakeResponseRecorder()
  await runtime.handle(fakeRequest('POST', `${API_PREFIX}/save`, {
    channelId: 'groq', apiKey: GROQ_KEY, models: ['openai/gpt-oss-120b'], asDefault: false,
  }, { origin: 'http://127.0.0.1:59293' }), good)
  assert.equal(good.statusCode, 200)
  assert.equal(good.json().ok, true)
})

test('HTTP handler exposes update check over GET, rejects other methods, and keeps it authenticated', async () => {
  const runtime = createFreeModelsRuntime(createFakeContext(), {
    fetch: updateFetch({ release: { body: { tag_name: 'v0.4.0', html_url: 'https://github.com/coderkoOffice/dsh-free-model/releases/tag/v0.4.0' } } }),
  })
  const get = fakeResponseRecorder()
  await runtime.handle(fakeRequest('GET', `${API_PREFIX}/update-check`), get)
  assert.equal(get.statusCode, 200)
  assert.equal(get.headers['cache-control'], 'no-store')
  assert.equal(get.json().ok, true)
  assert.equal(get.json().latest, '0.4.0')
  assert.equal(get.json().updateAvailable, true)

  const forced = fakeResponseRecorder()
  await runtime.handle(fakeRequest('GET', `${API_PREFIX}/update-check?force=1`), forced)
  assert.equal(forced.statusCode, 200)
  assert.equal(forced.json().cached, false)

  const wrongMethod = fakeResponseRecorder()
  await runtime.handle(fakeRequest('POST', `${API_PREFIX}/update-check`, {}), wrongMethod)
  assert.equal(wrongMethod.statusCode, 405)
  assert.equal(wrongMethod.json().code, 'method_not_allowed')
})

test('host entry registers one prefix route that keeps health anonymous and everything else authenticated', () => {
  assert.deepEqual(inject, ['webServer', 'configEditor', 'credentials', 'llm'])
  let registration = null
  const cleanups = []
  const ctx = {
    effect(fn) {
      const cleanup = fn()
      cleanups.push(cleanup)
      return cleanup
    },
    webServer: {
      register(options) {
        registration = options
        return () => {}
      },
    },
    configEditor: { entries: () => [] },
    credentials: {},
    llm: {},
    logger: { warn() {} },
  }
  applyHostPlugin(ctx)
  assert.ok(registration)
  assert.equal(registration.kind, 'prefix')
  assert.equal(registration.path, API_PREFIX)
  assert.equal(typeof registration.handler, 'function')
  assert.equal(typeof registration.auth, 'function')
  assert.equal(registration.auth({ url: new URL(`http://127.0.0.1:59293${API_PREFIX}/health`) }), 'anonymous')
  assert.equal(registration.auth({ url: new URL(`http://127.0.0.1:59293${API_PREFIX}/catalog`) }), 'required')
  assert.equal(registration.auth({ url: new URL(`http://127.0.0.1:59293${API_PREFIX}/update-check`) }), 'required')
  assert.equal(registration.auth({ url: new URL(`http://127.0.0.1:59293${API_PREFIX}/save`) }), 'required')
  assert.equal(cleanups.length, 1)
})
