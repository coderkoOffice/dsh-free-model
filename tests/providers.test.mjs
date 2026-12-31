import test from 'node:test'
import assert from 'node:assert/strict'

import {
  CATALOG,
  PROVIDERS,
  PROVIDER_BY_ID,
  acceptedEnvRefs,
  buildProviderProfile,
  buildVerificationRequest,
  chooseCustomTarget,
  classifyProviderFailure,
  deriveOpenRouterModels,
  fallbackOpenRouterModels,
  modelProfile,
  modelsForProvider,
  normalizeApiKey,
  profileOwnedByEnv,
  redactText,
  verifyProviderKey,
} from '../lib/providers.js'

const openRouter = PROVIDER_BY_ID.get('openrouter')
const deepseek = PROVIDER_BY_ID.get('deepseek')
const gemini = PROVIDER_BY_ID.get('gemini')
const groq = PROVIDER_BY_ID.get('groq')
const zhipu = PROVIDER_BY_ID.get('zhipu')

function response(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() {
      return typeof payload === 'string' ? payload : JSON.stringify(payload)
    },
  }
}

test('catalog reproduces the prototype channel and preset counts', () => {
  assert.equal(CATALOG.schema, 'dsh-free-model/catalog@1')
  assert.equal(CATALOG.channels.length, 29)
  assert.equal(CATALOG.presets.length, 10)
  assert.deepEqual(CATALOG.groups.map(group => group.id), ['cn-free', 'cn-grant', 'global-free'])
  assert.equal(CATALOG.updatedAt, '2026-12-28')
  assert.equal(CATALOG.quotaCheckedAt, '2026-12-06')
  assert.equal(CATALOG.sources.length, 3)
  assert.equal(CATALOG.watchlist.length, 4)

  const channelIds = new Set(CATALOG.channels.map(channel => channel.id))
  assert.equal(channelIds.size, 29)
  for (const channel of CATALOG.channels) {
    assert.match(channel.applyUrl, /^https:\/\//, channel.id)
    assert.ok(Array.isArray(channel.threshold), channel.id)
    assert.ok(channel.quotaShort && channel.quota && channel.caveat, channel.id)
    assert.ok(channel.brand && channel.thresholdLabel, channel.id)
  }

  const presetIds = new Set(CATALOG.presets.map(preset => preset.channelId))
  assert.equal(presetIds.size, 10)
  assert.deepEqual(
    [...presetIds].sort(),
    ['bailian', 'deepseek', 'gemini', 'groq', 'hunyuan', 'modelscope', 'openrouter', 'siliconflow', 'volcengine', 'zhipu'],
  )
  for (const preset of CATALOG.presets) {
    assert.ok(channelIds.has(preset.channelId), preset.channelId)
    assert.ok(preset.models.length > 0, preset.channelId)
    assert.ok(preset.guide.length === 4, preset.channelId)
    assert.ok(preset.minutes > 0, preset.channelId)
  }
  assert.equal(CATALOG.channels.filter(channel => !presetIds.has(channel.id)).length, 19)
})

test('runtime providers expose one real preset per feature and a unique route', () => {
  assert.equal(PROVIDERS.length, 10)
  assert.equal(new Set(PROVIDERS.map(provider => provider.id)).size, 10)
  assert.equal(new Set(PROVIDERS.map(provider => provider.routeId)).size, 10)
  assert.equal(new Set(PROVIDERS.map(provider => provider.keyEnv)).size, 10)
  for (const provider of PROVIDERS) {
    assert.match(provider.keyEnv, /^[A-Z][A-Z0-9_]+$/, provider.id)
    assert.equal(provider.channelId, provider.id)
    assert.ok(provider.baseURL.startsWith('https://'), provider.id)
    assert.equal(provider.mode, provider.id === 'deepseek' ? 'native' : 'custom')
  }
  assert.equal(deepseek.routeId, 'deepseek-official')
  assert.equal(
    deepseek.verifyBaseURL,
    'https://api.deepseek.com',
    'verification must not use the DSH Messages transport URL',
  )
  assert.deepEqual(
    PROVIDERS.filter(provider => provider.mode === 'custom').map(provider => provider.routeId),
    ['zhipu-free', 'siliconflow-free', 'modelscope-free', 'bailian-free', 'hunyuan-free', 'volcengine-free', 'openrouter-free', 'gemini-free', 'groq-free'],
  )
  assert.deepEqual(modelsForProvider(openRouter).map(model => model.id), fallbackOpenRouterModels().map(model => model.id))
  assert.equal(modelsForProvider(groq).find(model => model.id === 'openai/gpt-oss-120b').recommended, true)
})

test('normalizeApiKey accepts a trimmed key and rejects unsafe or incomplete input', () => {
  assert.deepEqual(normalizeApiKey('  sk-test_1234567890  '), { ok: true, value: 'sk-test_1234567890' })
  assert.equal(normalizeApiKey('').reason, 'empty')
  assert.equal(normalizeApiKey('   \n').reason, 'empty')
  assert.equal(normalizeApiKey('sk-abc').reason, 'too_short')
  assert.equal(normalizeApiKey('sk-abc def').reason, 'characters')
  assert.equal(normalizeApiKey('sk-abc\ndef').reason, 'characters')
  assert.equal(normalizeApiKey('OPENROUTER_API_KEY=sk-abcdefghijklmnop').reason, 'env_line')
  assert.equal(normalizeApiKey('"sk-abcdefghijklmnop"').reason, 'quotes')
  assert.equal(normalizeApiKey('Bearer sk-abcdefghijklmnop').reason, 'bearer_prefix')
  assert.equal(normalizeApiKey('sk-abc\u0000').reason, 'characters')
  assert.equal(normalizeApiKey('x'.repeat(513)).reason, 'too_long')
})

test('legacy routes remain owned and new routes avoid every occupied key', () => {
  const legacyOpenRouter = { apiKeyEnv: 'DSH_FREE_OPENROUTER_API_KEY', models: [] }
  assert.deepEqual(
    chooseCustomTarget(openRouter, { openrouter: legacyOpenRouter }, new Set(['openrouter'])),
    { routeId: 'openrouter', env: 'DSH_FREE_OPENROUTER_API_KEY', existing: true },
  )
  assert.ok(acceptedEnvRefs(openRouter).includes('DSH_FREE_OPENROUTER_API_KEY'))
  assert.ok(profileOwnedByEnv(legacyOpenRouter, openRouter))

  const legacyZhipu = { apiKeyEnv: 'DSH_FREE_ZHIPU_API_KEY', models: [] }
  assert.deepEqual(
    chooseCustomTarget(zhipu, { 'free-zhipu': legacyZhipu }, new Set(['free-zhipu'])),
    { routeId: 'free-zhipu', env: 'DSH_FREE_ZHIPU_API_KEY', existing: true },
  )

  // A profile using this plugin's credential namespace is still ours even if
  // the route was renamed by an older or hand-edited configuration.
  assert.deepEqual(
    chooseCustomTarget(groq, { 'team-groq': { apiKeyEnv: 'FREE_GROQ_API_KEY' } }, new Set()),
    { routeId: 'team-groq', env: 'FREE_GROQ_API_KEY', existing: true },
  )

  const empty = chooseCustomTarget(groq, {}, new Set(['deepseek-account']))
  assert.deepEqual(empty, { routeId: 'groq-free', env: 'FREE_GROQ_API_KEY', existing: false })

  const userOwned = { apiKeyEnv: 'GROQ_API_KEY', models: [] }
  assert.deepEqual(
    chooseCustomTarget(groq, { groq: userOwned }, new Set(['groq'])),
    { routeId: 'groq-free', env: 'FREE_GROQ_API_KEY', existing: false },
  )

  const bothOccupied = {
    groq: userOwned,
    'groq-free': { apiKeyEnv: 'SOMEONE_ELSE_KEY' },
  }
  assert.deepEqual(
    chooseCustomTarget(groq, bothOccupied, new Set()),
    { routeId: 'groq-free-guide', env: 'FREE_GROQ_API_KEY', existing: false },
  )
  assert.deepEqual(
    chooseCustomTarget(groq, {}, new Set(['groq-free'])),
    { routeId: 'groq-free-guide', env: 'FREE_GROQ_API_KEY', existing: false },
  )
})

test('only zero-priced, tool-capable canonical OpenRouter models are offered', () => {
  const row = (id, overrides = {}) => ({
    id,
    name: id,
    pricing: { prompt: '0', completion: '0' },
    supported_parameters: ['tools'],
    architecture: { input_modalities: ['text'] },
    context_length: 1000,
    created: 10,
    ...overrides,
  })
  const models = deriveOpenRouterModels({
    data: [
      row('paid/model', { pricing: { prompt: '0.00001', completion: '0' } }),
      row('free/paid-output', { pricing: { prompt: '0', completion: '0.01' } }),
      row('free/request-fee', { pricing: { prompt: '0', completion: '0', request: '0.001' } }),
      row('free/no-tools', { supported_parameters: ['temperature'] }),
      row('~free/alias:free'),
      row('free/toolcall:free'),
      row('free/old-batch:batch'),
      row('free/old-tee:tee'),
      row('fresh/new-model:free', {
        name: 'Fresh model',
        architecture: { input_modalities: ['text', 'image', 'audio'] },
        context_length: 128000,
        top_provider: { max_completion_tokens: 8192 },
        created: 30,
      }),
      row('z-ai/glm-5.3:free', { created: 20 }),
    ],
  })
  assert.deepEqual(models.map(model => model.id), ['z-ai/glm-5.3:free', 'fresh/new-model:free'])
  assert.deepEqual(models[1].inputs, ['text', 'image'])
  assert.equal(models[1].maxOutput, 8192)
  assert.equal(models[1].contextWindow, 128000)
  assert.equal(models[0].recommended, true)
  assert.equal(models[1].recommended, false)
  assert.throws(() => deriveOpenRouterModels({ data: [] }), /no free, tool-capable models/)
})

test('fallback OpenRouter models and preset profiles contain no secret and declare real limits', () => {
  const models = fallbackOpenRouterModels()
  assert.equal(models.length, 12)
  assert.equal(models[0].recommended, true)
  for (const model of models) {
    assert.ok(model.id && model.name)
    assert.ok(Number.isInteger(model.contextWindow) && model.contextWindow > 0)
    assert.ok(model.inputs.includes('text'))
  }

  const profile = buildProviderProfile(openRouter, 'FREE_OPENROUTER_API_KEY', models)
  assert.equal(profile.displayName, openRouter.displayName)
  assert.equal(profile.apiKeyEnv, 'FREE_OPENROUTER_API_KEY')
  assert.equal(profile.api, 'openai-completions')
  assert.equal(profile.baseURL, 'https://openrouter.ai/api/v1')
  assert.equal(profile.defaultMaxTokens, 32768)
  assert.deepEqual(profile.models[0], {
    id: models[0].id,
    name: models[0].name,
    contextWindow: models[0].contextWindow,
    input: models[0].inputs,
    maxTokens: models[0].maxOutput,
  })
  assert.ok(!JSON.stringify(profile).includes('sk-or-'))
  assert.equal(modelProfile({ id: 'x', name: 'X', contextWindow: 100, inputs: ['text'], maxOutput: null }).maxTokens, undefined)

  const geminiProfile = buildProviderProfile(gemini, 'FREE_GEMINI_API_KEY', modelsForProvider(gemini))
  assert.equal(geminiProfile.api, 'google-generative-ai')
  assert.equal(geminiProfile.baseURL, 'https://generativelanguage.googleapis.com/v1beta')
  assert.deepEqual(geminiProfile.compat, { thinkingConfig: 'level', requiresToolCallId: true })

  const zhipuProfile = buildProviderProfile(zhipu, 'FREE_ZHIPU_API_KEY', modelsForProvider(zhipu))
  assert.equal(zhipuProfile.defaultMaxTokens, 131072)

  assert.throws(() => buildProviderProfile(deepseek, 'DEEPSEEK_API_KEY', modelsForProvider(deepseek)), /cannot write native preset/)
})

test('error classification distinguishes recovery paths', () => {
  assert.equal(classifyProviderFailure(openRouter, 404, 'No endpoints found matching your data policy (Free model publication).'), 'privacy_required')
  assert.equal(classifyProviderFailure(groq, 429, 'Rate limit exceeded'), 'rate_limited')
  assert.equal(classifyProviderFailure(groq, 401, 'Invalid API Key'), 'invalid_key')
  assert.equal(classifyProviderFailure(gemini, 400, 'API key not valid. Please pass a valid API key.'), 'invalid_key')
  assert.equal(classifyProviderFailure(gemini, 403, 'Forbidden'), 'forbidden')
  assert.equal(classifyProviderFailure(gemini, 400, 'User location is not supported for the API use.'), 'region_unsupported')
  assert.equal(classifyProviderFailure(groq, 402, 'Insufficient credits'), 'payment_required')
  assert.equal(classifyProviderFailure(groq, 404, 'The model `foo` does not exist or you do not have access to it.'), 'model_unavailable')
  assert.equal(classifyProviderFailure(groq, 404, 'Not found'), 'endpoint_not_found')
  assert.equal(classifyProviderFailure(groq, 503, 'Service unavailable'), 'provider_unavailable')
  assert.equal(classifyProviderFailure(groq, 400, 'Bad parameter'), 'request_rejected')
  assert.equal(classifyProviderFailure(groq, 418, 'Teapot'), 'provider_rejected')
})

test('verification requests use each provider protocol and keep the key in headers', () => {
  const gem = buildVerificationRequest(gemini, 'gemini-3.8-flash', 'AIza-test')
  assert.match(gem.url, /\/v1beta\/models\/gemini-3\.8-flash:generateContent$/)
  assert.equal(gem.headers['x-goog-api-key'], 'AIza-test')
  assert.equal(gem.headers.authorization, undefined)
  assert.equal(gem.body.generationConfig.maxOutputTokens, 32)

  const gq = buildVerificationRequest(groq, 'openai/gpt-oss-120b', 'gsk_test')
  assert.equal(gq.url, 'https://api.groq.com/openai/v1/chat/completions')
  assert.equal(gq.body.max_completion_tokens, 16)
  assert.equal(gq.body.max_tokens, undefined)
  assert.equal(gq.headers.authorization, 'Bearer gsk_test')

  const or = buildVerificationRequest(openRouter, 'z-ai/glm-5.3:free', 'sk-or-test')
  assert.equal(or.url, 'https://openrouter.ai/api/v1/chat/completions')
  assert.equal(or.body.max_tokens, 16)
  assert.equal(or.body.model, 'z-ai/glm-5.3:free')
  assert.equal(or.body.messages[0].content, '你好')

  const ds = buildVerificationRequest(deepseek, 'deepseek-flash', 'sk-deepseek-test')
  assert.equal(ds.url, 'https://api.deepseek.com/chat/completions')
})

test('verifyProviderKey reports 429 as a retryable failure and handles bad credentials, privacy, timeouts, and malformed replies', async () => {
  const success = await verifyProviderKey(openRouter, 'z-ai/glm-5.3:free', 'sk-or-test', async () => response(200, { choices: [{ message: { content: 'OK' } }] }))
  assert.equal(success.ok, true)
  assert.equal(success.status, 200)
  assert.ok(success.durationMs >= 0)

  const limited = await verifyProviderKey(openRouter, 'z-ai/glm-5.3:free', 'sk-or-test', async () => response(429, { error: { message: 'Rate limit exceeded' } }))
  assert.equal(limited.ok, false)
  assert.equal(limited.code, 'rate_limited')
  assert.equal(limited.retryable, true)
  assert.equal(limited.status, 429)

  const invalid = await verifyProviderKey(openRouter, 'z-ai/glm-5.3:free', 'sk-or-test', async () => response(401, { error: { message: 'Invalid API key sk-or-test' } }))
  assert.equal(invalid.ok, false)
  assert.equal(invalid.code, 'invalid_key')
  assert.ok(!invalid.detail.includes('sk-or-test'))

  const privacy = await verifyProviderKey(openRouter, 'z-ai/glm-5.3:free', 'sk-or-test', async () => response(404, { error: { message: 'No endpoints found matching your data policy' } }))
  assert.equal(privacy.code, 'privacy_required')

  const forbidden = await verifyProviderKey(groq, 'openai/gpt-oss-120b', 'gsk_test', async () => response(403, { error: { message: 'Forbidden' } }))
  assert.equal(forbidden.code, 'forbidden')

  const malformed = await verifyProviderKey(groq, 'openai/gpt-oss-120b', 'gsk_test', async () => response(200, 'not-json'))
  assert.equal(malformed.ok, false)
  assert.equal(malformed.code, 'provider_error')

  const timeout = await verifyProviderKey(groq, 'openai/gpt-oss-20b', 'gsk_test', async () => {
    const error = new Error('The operation was aborted due to timeout')
    error.name = 'TimeoutError'
    throw error
  })
  assert.equal(timeout.ok, false)
  assert.equal(timeout.code, 'timeout')

  const noFetch = await verifyProviderKey(groq, 'openai/gpt-2', 'gsk_test', null)
  assert.equal(noFetch.ok, false)
  assert.equal(noFetch.code, 'network_error')
})

test('redactText removes exact keys, bearer values, and accidental key-shaped text', () => {
  const key = 'plain-custom-secret-value-123456'
  const text = redactText(`Authorization failed for ${key}; Bearer gsk_anothersecretvalue`, key)
  assert.ok(!text.includes(key))
  assert.ok(!text.includes('gsk_anothersecretvalue'))
  assert.match(text, /\[redacted\]/)
})
