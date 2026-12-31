/**
 * Real provider presets derived from the prototype catalog.
 *
 * The prototype directory is the single source for channel metadata and preset
 * identifiers. This module adds the facts DSH needs to actually verify keys,
 * write llm-pi-ai profiles, and resolve models.
 */

import { CATALOG, CHANNEL_BY_ID, PRESET_BY_CHANNEL } from './catalog.js'

export const ENTRY_NAME = '@deepseek-ai/dsh-llm-pi-ai'
export const DEEPSEEK_ENTRY_NAME = '@deepseek-ai/dsh-llm-deepseek-api-key'
export const DEEPSEEK_ROUTE_ID = 'deepseek-official'
export const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models'
export const VERIFY_TIMEOUT_MS = 15_000
export const OPENROUTER_CACHE_TTL_MS = 5 * 60_000
export const OPENROUTER_RETRY_AFTER_MS = 30_000

/**
 * Routes and credential references created by v0.1 of this plugin. They are
 * still owned by the plugin and remain manageable after the prototype-based
 * redesign, so a key a user already pasted is not orphaned.
 */
const LEGACY = {
  zhipu: { routeId: 'free-zhipu', keyEnv: 'DSH_FREE_ZHIPU_API_KEY' },
  openrouter: { routeId: 'openrouter', keyEnv: 'DSH_FREE_OPENROUTER_API_KEY' },
  gemini: { routeId: 'google', keyEnv: 'DSH_FREE_GOOGLE_API_KEY' },
  groq: { routeId: 'groq', keyEnv: 'DSH_FREE_GROQ_API_KEY' },
}

/** Live OpenRouter fallback used only when the public catalogue is unreachable. */
const OPENROUTER_FALLBACK_MODELS = [
  { id: 'z-ai/glm-5.3:free', name: 'Z.ai: GLM 5.3 (free)', contextWindow: 1_048_576, maxOutput: 943_718, inputs: ['text'] },
  { id: 'nvidia/nemotron-3.5-super-vl:free', name: 'NVIDIA: Nemotron 3.5 Super VL (free)', contextWindow: 1_000_000, maxOutput: 131_072, inputs: ['text', 'image'] },
  { id: 'prime-intellect/intellect-4:free', name: 'Prime Intellect: INTELLECT-4 (free)', contextWindow: 1_048_576, maxOutput: 131_072, inputs: ['text'] },
  { id: 'google/gemma-4-31b-it:free', name: 'Google: Gemma 4 31B (free)', contextWindow: 262_144, maxOutput: 32_768, inputs: ['text', 'image'] },
  { id: 'google/gemma-4-26b-a4b-it:free', name: 'Google: Gemma 4 26B A4B (free)', contextWindow: 262_144, maxOutput: 32_768, inputs: ['text', 'image'] },
  { id: 'recursive/flint-v1.1:free', name: 'Recursive: Flint 1.1 (free)', contextWindow: 262_144, maxOutput: 235_929, inputs: ['text'] },
  { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', name: 'NVIDIA: Nemotron 3 Ultra (free)', contextWindow: 1_000_000, maxOutput: 65_536, inputs: ['text'] },
  { id: 'nvidia/nemotron-3.5-lightning:free', name: 'NVIDIA: Nemotron 3.5 Lightning (free)', contextWindow: 1_000_000, maxOutput: 65_536, inputs: ['text'] },
  { id: 'liquid/lfm-3-1.7b:free', name: 'LiquidAI: LFM3-1.7B (free)', contextWindow: 262_144, maxOutput: 8_192, inputs: ['text'] },
  { id: 'particle-ai/particle-1:free', name: 'Particle AI: Particle-1 (free)', contextWindow: 1_048_576, maxOutput: 943_718, inputs: ['text', 'image'] },
  { id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', name: 'NVIDIA: Nemotron 3 Nano Omni (free)', contextWindow: 256_000, maxOutput: 65_536, inputs: ['text', 'image'] },
  { id: 'openrouter/free', name: 'Free Models Router', contextWindow: 200_000, maxOutput: 4_096, inputs: ['text', 'image'] },
]

export const FEATURED_CHANNEL_IDS = ['zhipu', 'deepseek', 'siliconflow', 'modelscope']

export function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function positiveInteger(value) {
  const number = Number(value)
  return Number.isFinite(number) && number >= 1 ? Math.floor(number) : undefined
}

function inputList(values) {
  const inputs = ['text']
  if (Array.isArray(values) && values.includes('image')) inputs.push('image')
  return inputs
}

export function formatTokenCount(value) {
  if (!Number.isFinite(value) || value <= 0) return '—'
  if (value >= 1_000_000) {
    const n = Math.round((value / 1_000_000) * 10) / 10
    return String(n).replace(/\.0$/, '') + 'M'
  }
  if (value >= 1000) return Math.round(value / 1000) + 'K'
  return String(value)
}

function parseContext(label) {
  const text = String(label ?? '').trim().toUpperCase()
  let match = /^(\d+(?:\.\d+)?)\s*M$/.exec(text)
  if (match) return Math.round(Number(match[1]) * 1_048_576)
  match = /^(\d+(?:\.\d+)?)\s*K$/.exec(text)
  if (match) return Math.round(Number(match[1]) * 1024)
  return positiveInteger(text) ?? 131_072
}

function presetModel(model, index) {
  return {
    id: model.id,
    name: model.name ?? model.id,
    context: model.context ?? formatTokenCount(parseContext(model.context)),
    contextWindow: parseContext(model.context),
    maxOutput: positiveInteger(model.maxOutput) ?? null,
    inputs: inputList(model.input),
    recommended: index === 0,
  }
}

/** Runtime presets, one per catalog preset. */
export const PROVIDERS = CATALOG.presets.map((preset) => {
  const channel = CHANNEL_BY_ID.get(preset.channelId)
  const native = preset.mode === 'native'
  return {
    id: preset.channelId,
    channelId: preset.channelId,
    name: channel?.name ?? preset.displayName,
    displayName: preset.displayName,
    mode: preset.mode,
    routeId: native ? DEEPSEEK_ROUTE_ID : preset.routeId,
    keyEnv: preset.keyEnv,
    api: preset.api,
    apiLabel: preset.apiLabel,
    baseURL: preset.baseURL,
    preset,
    legacy: LEGACY[preset.channelId] ?? null,
    verifyStyle: preset.channelId === 'gemini' ? 'google' : preset.channelId === 'groq' ? 'groq' : 'openai',
    verifyBaseURL: preset.channelId === 'deepseek' ? 'https://api.deepseek.com' : preset.baseURL,
    models: preset.channelId === 'openrouter' ? [] : (preset.models ?? []).map(presetModel),
  }
})

export const PROVIDER_BY_ID = new Map(PROVIDERS.map(provider => [provider.id, provider]))

export function acceptedEnvRefs(provider) {
  return [...new Set([provider.keyEnv, ...(provider.legacy ? [provider.legacy.keyEnv] : [])])]
}

export function profileOwnedByEnv(profile, provider) {
  return isRecord(profile) && acceptedEnvRefs(provider).includes(profile.apiKeyEnv)
}

/** Validate a pasted API key without storing or logging it. */
export function normalizeApiKey(raw) {
  if (typeof raw !== 'string') return { ok: false, reason: 'empty' }
  const value = raw.trim()
  if (value.length === 0) return { ok: false, reason: 'empty' }
  if (value.length > 512) return { ok: false, reason: 'too_long' }
  if (/^Bearer\s+/i.test(value)) return { ok: false, reason: 'bearer_prefix' }
  if (!/^[\x21-\x7E]+$/.test(value)) return { ok: false, reason: 'characters' }
  if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(value)) return { ok: false, reason: 'env_line' }
  if (/^["']|["']$/.test(value)) return { ok: false, reason: 'quotes' }
  if (value.length < 16) return { ok: false, reason: 'too_short' }
  return { ok: true, value }
}

function zeroPrice(value) {
  if (value === undefined || value === null || value === '') return false
  const number = Number(value)
  return Number.isFinite(number) && number === 0
}

/**
 * Turn OpenRouter's public catalogue into recommended chat models.
 * Only zero-priced, tool-capable endpoints are retained. Alias routes
 * (`~vendor/model`), batch/tee variants, and tool-only endpoints are omitted
 * so every offered model can be the primary model of a DSH agent.
 */
export function deriveOpenRouterModels(payload) {
  const rows = Array.isArray(payload?.data) ? payload.data : []
  const fallbackOrder = new Map(OPENROUTER_FALLBACK_MODELS.map((model, index) => [model.id, index]))
  const found = []
  for (const row of rows) {
    if (!isRecord(row) || typeof row.id !== 'string') continue
    const pricing = isRecord(row.pricing) ? row.pricing : {}
    if (!zeroPrice(pricing.prompt) || !zeroPrice(pricing.completion)) continue
    if (pricing.request !== undefined && !zeroPrice(pricing.request)) continue
    const id = row.id
    if (id.startsWith('~') || id.includes('toolcall') || id.endsWith(':batch') || id.endsWith(':tee')) continue
    if (!Array.isArray(row.supported_parameters) || !row.supported_parameters.includes('tools')) continue
    const contextWindow = positiveInteger(row.context_length) ?? 131_072
    const maxOutput = positiveInteger(row.top_provider?.max_completion_tokens) ?? 4_096
    const created = Number.isFinite(Number(row.created)) ? Number(row.created) : 0
    const name = typeof row.name === 'string' && row.name.trim() ? row.name.trim() : id
    found.push({
      id,
      name,
      contextWindow,
      maxOutput,
      inputs: inputList(row.architecture?.input_modalities),
      created,
    })
  }
  if (found.length === 0) throw new Error('OpenRouter returned no free, tool-capable models')
  found.sort((left, right) => {
    const leftOrder = fallbackOrder.get(left.id)
    const rightOrder = fallbackOrder.get(right.id)
    if (leftOrder !== undefined || rightOrder !== undefined) {
      return (leftOrder ?? Number.MAX_SAFE_INTEGER) - (rightOrder ?? Number.MAX_SAFE_INTEGER)
    }
    return right.created - left.created || left.id.localeCompare(right.id)
  })
  return found.map(({ created, ...model }, index) => ({ ...model, recommended: index === 0 }))
}

export function fallbackOpenRouterModels() {
  return OPENROUTER_FALLBACK_MODELS.map((model, index) => ({
    ...model,
    context: formatTokenCount(model.contextWindow),
    inputs: [...model.inputs],
    recommended: index === 0,
  }))
}

function decorateLabeledModel(model) {
  return {
    ...model,
    context: model.context ?? formatTokenCount(model.contextWindow),
    inputs: [...model.inputs],
  }
}

/** Return detached UI models for a preset, preferring live OpenRouter data. */
export function modelsForProvider(provider, openRouterModels) {
  if (provider.channelId === 'openrouter') {
    return (openRouterModels ?? fallbackOpenRouterModels()).map(model => ({
      ...decorateLabeledModel(model),
      context: formatTokenCount(model.contextWindow),
    }))
  }
  return provider.models.map(model => decorateLabeledModel(model))
}

export function modelProfile(model) {
  return {
    id: model.id,
    name: model.name,
    contextWindow: model.contextWindow,
    input: [...model.inputs],
    ...(Number.isInteger(model.maxOutput) && model.maxOutput > 0 ? { maxTokens: model.maxOutput } : {}),
  }
}

/**
 * Pick the route and credential reference for an update. Existing plugin-owned
 * routes (including v0.1 routes) keep their identifiers and credential
 * references; new routes prefer the preset id and avoid every occupied key.
 */
export function chooseCustomTarget(provider, profiles, activeRouteIds = new Set()) {
  const accepted = acceptedEnvRefs(provider)
  const preferred = [provider.routeId, ...(provider.legacy ? [provider.legacy.routeId] : [])]
  for (const key of preferred) {
    if (isRecord(profiles[key]) && accepted.includes(profiles[key].apiKeyEnv)) {
      return { routeId: key, env: profiles[key].apiKeyEnv, existing: true }
    }
  }
  for (const [key, profile] of Object.entries(profiles)) {
    if (isRecord(profile) && accepted.includes(profile.apiKeyEnv)) {
      return { routeId: key, env: profile.apiKeyEnv, existing: true }
    }
  }
  const base = provider.routeId
  const candidates = [base, `${base}-guide`]
  for (let suffix = 2; suffix < 100; suffix += 1) candidates.push(`${base}-${suffix}`)
  for (const candidate of candidates) {
    if (!Object.hasOwn(profiles, candidate) && !activeRouteIds.has(candidate)) {
      return { routeId: candidate, env: provider.keyEnv, existing: false }
    }
  }
  return { routeId: `${base}-${Date.now().toString(36)}`, env: provider.keyEnv, existing: false }
}

/** Build the llm-pi-ai profile for a custom preset route. */
export function buildProviderProfile(provider, env, models) {
  if (provider.mode === 'native') throw new Error(`buildProviderProfile cannot write native preset ${provider.id}`)
  const profile = {
    displayName: provider.displayName,
    apiKeyEnv: env,
    api: provider.api || 'openai-completions',
    baseURL: provider.baseURL,
    defaultContextWindow: 131_072,
    defaultMaxTokens: provider.channelId === 'zhipu' ? 131_072 : 32_768,
    defaultInput: ['text'],
    models: models.map(modelProfile),
  }
  if (provider.channelId === 'gemini') {
    // The custom route key is not in pi-ai's bundled catalog, so declare the
    // Gemini 3.x reasoning protocol and tool-call-id requirements explicitly.
    profile.compat = { thinkingConfig: 'level', requiresToolCallId: true }
  }
  return profile
}

export function redactText(text, apiKey) {
  let result = String(text ?? '')
  if (typeof apiKey === 'string' && apiKey.length > 0) result = result.split(apiKey).join('[redacted]')
  return result
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/\b(?:sk|gsk|ms-|AIza)[-_A-Za-z0-9]{8,}\b/g, '[redacted]')
    .replace(/\s+/g, ' ')
    .trim()
}

function errorDetail(data) {
  if (typeof data === 'string') return data
  if (!isRecord(data)) return ''
  const candidates = [
    isRecord(data.error) ? data.error.message : undefined,
    data.message,
    data.msg,
    typeof data.error === 'string' ? data.error : undefined,
    data.detail,
    isRecord(data.error) && isRecord(data.error.metadata) ? data.error.metadata.raw : undefined,
  ]
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate
  }
  return ''
}

export function classifyProviderFailure(provider, status, detail) {
  const lower = String(detail).toLowerCase()
  if (provider.id === 'openrouter' && (status === 404 || status === 400)
    && /no endpoints found|data policy|privacy settings|guardrail|free model publication/.test(lower)) {
    return 'privacy_required'
  }
  if (status === 429) return 'rate_limited'
  if (/location is not supported|region is not supported|country.*not supported|region.*not available/.test(lower)) {
    return 'region_unsupported'
  }
  if (status === 401
    || /api key not valid|invalid api key|incorrect api key|invalid authentication|invalid credential|unauthorized|missing.*api key/.test(lower)) {
    return 'invalid_key'
  }
  if (status === 403) return 'forbidden'
  if (status === 402) return 'payment_required'
  if ((status === 400 || status === 404)
    && /model.*(?:not found|does not exist|doesn't exist|not exist|not supported|not available|unknown|invalid)|unknown model|invalid model|unsupported model|no such model|model_not_found|modelnotfound/.test(lower)) {
    return 'model_unavailable'
  }
  if (status === 404) return 'endpoint_not_found'
  if (status >= 500) return 'provider_unavailable'
  if (status === 400) return 'request_rejected'
  if (status >= 400) return 'provider_rejected'
  return 'provider_error'
}

/** Build the provider-neutral verification request (exported for tests). */
export function buildVerificationRequest(provider, modelId, apiKey) {
  if (provider.verifyStyle === 'google') {
    return {
      url: `${provider.verifyBaseURL}/models/${encodeURIComponent(modelId)}:generateContent`,
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      body: {
        contents: [{ role: 'user', parts: [{ text: '你好' }] }],
        generationConfig: { maxOutputTokens: 32 },
      },
    }
  }
  const body = {
    model: modelId,
    messages: [{ role: 'user', content: '你好' }],
    stream: false,
    max_tokens: 16,
  }
  if (provider.verifyStyle === 'groq') {
    delete body.max_tokens
    body.max_completion_tokens = 16
  }
  return {
    url: `${provider.verifyBaseURL}/chat/completions`,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
    body,
  }
}

/**
 * Ask the selected provider whether this key can run the selected model.
 * 429 is a failed probe with `retryable: true`; the save path may still store
 * the key and report that verification is pending.
 */
export async function verifyProviderKey(provider, modelId, apiKey, fetchImpl = globalThis.fetch) {
  if (typeof fetchImpl !== 'function') {
    return { ok: false, code: 'network_error', detail: 'fetch is not available in this DSH runtime' }
  }
  const request = buildVerificationRequest(provider, modelId, apiKey)
  const startedAt = Date.now()
  let response
  try {
    response = await fetchImpl(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify(request.body),
      redirect: 'error',
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    })
  } catch (error) {
    const name = error?.name
    const cause = error?.cause?.code ?? error?.cause?.message ?? ''
    const detail = redactText([error?.message, cause].filter(Boolean).join(' / '), apiKey).slice(0, 240)
    return {
      ok: false,
      code: name === 'TimeoutError' || name === 'AbortError' ? 'timeout' : 'network_error',
      detail,
      durationMs: Date.now() - startedAt,
    }
  }

  let text = ''
  try {
    text = typeof response.text === 'function' ? await response.text() : ''
  } catch {
    text = ''
  }
  let data
  try {
    data = text ? JSON.parse(text) : undefined
  } catch {
    data = undefined
  }
  const status = typeof response.status === 'number' ? response.status : 0
  const detail = redactText(errorDetail(data) || (response.ok ? '' : text), apiKey).slice(0, 360)
  const durationMs = Date.now() - startedAt

  if (response.ok) {
    if (!isRecord(data)) {
      return {
        ok: false,
        code: 'provider_error',
        status,
        detail: 'The provider returned a successful response that was not a JSON object.',
        durationMs,
      }
    }
    return { ok: true, status, durationMs }
  }

  const code = classifyProviderFailure(provider, status, detail)
  return {
    ok: false,
    code,
    status,
    detail,
    durationMs,
    ...(code === 'rate_limited' ? { retryable: true } : {}),
  }
}

/** Helper used by the client and by tests to read provider-safe error text. */
export function safeErrorText(error, apiKey = '') {
  const message = error instanceof Error ? error.message : String(error ?? '')
  return redactText(message, apiKey).slice(0, 360)
}

export { CATALOG, CHANNEL_BY_ID, PRESET_BY_CHANNEL }
