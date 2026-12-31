/**
 * Runtime for the free-model centre. One authenticated same-origin API serves
 * the prototype catalog and performs real DSH verification, configuration,
 * credential, default-model, and removal operations.
 */

import { createHash } from 'node:crypto'

import {
  CATALOG,
  DEEPSEEK_ENTRY_NAME,
  DEEPSEEK_ROUTE_ID,
  ENTRY_NAME,
  OPENROUTER_CACHE_TTL_MS,
  OPENROUTER_MODELS_URL,
  OPENROUTER_RETRY_AFTER_MS,
  PROVIDER_BY_ID,
  PROVIDERS,
  buildProviderProfile,
  chooseCustomTarget,
  deriveOpenRouterModels,
  fallbackOpenRouterModels,
  formatTokenCount,
  isRecord,
  modelsForProvider,
  normalizeApiKey,
  profileOwnedByEnv,
  redactText,
  safeErrorText,
  verifyProviderKey,
} from './providers.js'

export const API_PREFIX = '/free-models-api'
export const PLUGIN_VERSION = '0.3.0'
const MAX_BODY_BYTES = 32 * 1024
const OPENROUTER_FETCH_TIMEOUT_MS = 10_000
const UPDATE_REPOSITORY = 'coderkoOffice/dsh-free-model'
const UPDATE_RELEASE_URL = `https://api.github.com/repos/${UPDATE_REPOSITORY}/releases/latest`
const UPDATE_MAIN_URL = `https://raw.githubusercontent.com/${UPDATE_REPOSITORY}/main/package.json`
const UPDATE_CONTENTS_URL = `https://api.github.com/repos/${UPDATE_REPOSITORY}/contents/package.json?ref=main`
const UPDATE_MIRROR_URL = `https://cdn.jsdelivr.net/gh/${UPDATE_REPOSITORY}@main/package.json`
const UPDATE_RELEASES_PAGE = `https://github.com/${UPDATE_REPOSITORY}/releases`
const UPDATE_REPOSITORY_PAGE = `https://github.com/${UPDATE_REPOSITORY}`
const UPDATE_CHECK_TTL_MS = 10 * 60 * 1000
const UPDATE_CHECK_FAILURE_TTL_MS = 60 * 1000
const UPDATE_FETCH_TIMEOUT_MS = 8_000
const UPDATE_MAX_BYTES = 256 * 1024
const UPDATE_NOTES_LIMIT = 4000

const SEMVER_PATTERN = /^[vV]?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/

/**
 * Parse a SemVer 2.0 version. Leading "v" is accepted because GitHub tags
 * usually carry it; build metadata is accepted but ignored for ordering.
 * Returns null for anything that cannot be safely compared.
 */
export function parseSemver(value) {
  if (typeof value !== 'string') return null
  const match = SEMVER_PATTERN.exec(value.trim())
  if (match === null) return null
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] === undefined ? [] : match[4].split('.'),
  }
}

/** Compare two versions: -1 (left older), 0 (same), 1 (left newer), null (invalid). */
export function compareSemver(left, right) {
  const a = parseSemver(left)
  const b = parseSemver(right)
  if (a === null || b === null) return null
  for (const field of ['major', 'minor', 'patch']) {
    if (a[field] !== b[field]) return a[field] < b[field] ? -1 : 1
  }
  if (a.prerelease.length === 0 && b.prerelease.length === 0) return 0
  if (a.prerelease.length === 0) return 1
  if (b.prerelease.length === 0) return -1
  const length = Math.max(a.prerelease.length, b.prerelease.length)
  for (let index = 0; index < length; index += 1) {
    const leftId = a.prerelease[index]
    const rightId = b.prerelease[index]
    if (leftId === undefined) return -1
    if (rightId === undefined) return 1
    if (leftId === rightId) continue
    const leftNumeric = /^\d+$/.test(leftId)
    const rightNumeric = /^\d+$/.test(rightId)
    if (leftNumeric && rightNumeric) return Number(leftId) < Number(rightId) ? -1 : 1
    if (leftNumeric) return -1
    if (rightNumeric) return 1
    return leftId < rightId ? -1 : 1
  }
  return 0
}

function canonicalVersion(parsed) {
  return `${parsed.major}.${parsed.minor}.${parsed.patch}`
    + (parsed.prerelease.length > 0 ? `-${parsed.prerelease.join('.')}` : '')
}

function safeGithubUrl(value, fallback) {
  if (typeof value !== 'string') return fallback
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && url.hostname === 'github.com'
      && (url.pathname === `/${UPDATE_REPOSITORY}` || url.pathname.startsWith(`/${UPDATE_REPOSITORY}/`))) {
      return url.href
    }
  } catch {
    // Fall through to the fixed repository URL.
  }
  return fallback
}

function updateFailure(code, detail, checkedAt) {
  return {
    ok: false,
    code,
    current: PLUGIN_VERSION,
    detail: safeErrorText(detail).slice(0, 240),
    checkedAt,
  }
}

function credentialFingerprint(value) {
  return createHash('sha256').update(value).digest('hex')
}

function findEntry(ctx, name) {
  const entries = ctx.configEditor.entries()
  return entries.find(entry => entry.options?.name === name) ?? null
}

function deepseekEnv(entry) {
  const configured = entry?.options?.config?.apiKeyEnv
  return typeof configured === 'string' && configured.trim() ? configured.trim() : 'DEEPSEEK_API_KEY'
}

function plainDefaultSelection(ctx) {
  try {
    const selection = ctx.get('agentDefaultModel')?.currentSelection?.()
    if (!isRecord(selection)) return null
    return {
      provider: String(selection.provider ?? ''),
      model: String(selection.model ?? ''),
      ...(selection.reasoningEffort === undefined ? {} : { reasoningEffort: String(selection.reasoningEffort) }),
    }
  } catch {
    return null
  }
}

function defaultSelectionFor(ctx, routeId, modelId) {
  const current = plainDefaultSelection(ctx)
  const hadEffort = typeof current?.reasoningEffort === 'string' && current.reasoningEffort.length > 0
  const preserveEffort = Boolean(hadEffort && current.provider === routeId && current.model === modelId)
  return {
    selection: {
      provider: routeId,
      model: modelId,
      ...(preserveEffort ? { reasoningEffort: current.reasoningEffort } : {}),
    },
    reasoningEffortReset: Boolean(hadEffort && !preserveEffort),
  }
}

function directoryEntry(ctx, routeId) {
  try {
    const entries = ctx.llm.listConfigurableProviders()
    return Array.isArray(entries) ? entries.find(entry => entry?.provider === routeId) : undefined
  } catch {
    return undefined
  }
}

function activeRouteIds(ctx) {
  try {
    const list = ctx.llm.listProviders()
    return new Set(Array.isArray(list) ? list.map(provider => provider?.id).filter(id => typeof id === 'string') : [])
  } catch {
    return new Set()
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function waitFor(predicate, timeoutMs = 1_500) {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    try {
      if (await predicate()) return true
    } catch {
      // A transiently unavailable registry is retried until the deadline.
    }
    if (Date.now() >= deadline) return false
    await sleep(100)
  }
}

function sendJson(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8')
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(body.length),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
  })
  res.end(body)
}

function sameOrigin(req) {
  const origin = req.headers?.origin
  if (!origin) return true
  try {
    return new URL(origin).host === req.headers?.host
  } catch {
    return false
  }
}

async function readJsonBody(req) {
  const contentType = String(req.headers?.['content-type'] ?? '').toLowerCase()
  if (!contentType.startsWith('application/json')) throw new Error('Content-Type must be application/json')
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    bytes += buffer.length
    if (bytes > MAX_BODY_BYTES) throw new Error('Request body is too large')
    chunks.push(buffer)
  }
  if (bytes === 0) throw new Error('Request body is empty')
  const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  if (!isRecord(parsed)) throw new Error('Request body must be a JSON object')
  return parsed
}

function uniqueValidModelIds(raw) {
  if (!Array.isArray(raw)) return null
  return [...new Set(raw.filter(id => typeof id === 'string' && id.trim()).map(id => id.trim()))]
}

export function createFreeModelsRuntime(ctx, options = {}) {
  const fetchImpl = options.fetch ?? globalThis.fetch
  // A 429 does not disprove a key, but it also does not verify it. Remember
  // that fact for the lifetime of this Host process until the same credential
  // is saved with a successful check or a successful retest. The fingerprint
  // detects key changes made outside this panel without retaining the key.
  const pendingVerification = new Map()
  const cache = {
    data: null,
    fetchedAt: 0,
    lastAttemptAt: 0,
    error: null,
    inflight: null,
  }

  function openRouterSource() {
    return {
      live: cache.data !== null,
      stale: Boolean(cache.data !== null && cache.error !== null),
      updating: cache.inflight !== null,
      fetchedAt: cache.data === null ? null : new Date(cache.fetchedAt).toISOString(),
      error: cache.error,
    }
  }

  async function refreshOpenRouter(force = false) {
    const now = Date.now()
    if (!force && cache.data !== null && now - cache.fetchedAt < OPENROUTER_CACHE_TTL_MS) return cache.data
    if (cache.inflight !== null) return cache.inflight
    const retryWindow = force ? 3_000 : OPENROUTER_RETRY_AFTER_MS
    if (cache.lastAttemptAt > 0 && now - cache.lastAttemptAt < retryWindow) return cache.data
    cache.lastAttemptAt = now
    const attempt = (async () => {
      try {
        if (typeof fetchImpl !== 'function') throw new Error('fetch is not available in this DSH runtime')
        const response = await fetchImpl(OPENROUTER_MODELS_URL, {
          headers: { accept: 'application/json', 'user-agent': 'DSH-Free-Model-Guide/0.2' },
          redirect: 'follow',
          signal: AbortSignal.timeout(OPENROUTER_FETCH_TIMEOUT_MS),
        })
        if (!response.ok) throw new Error(`OpenRouter catalogue returned HTTP ${response.status}`)
        const payload = await response.json()
        const models = deriveOpenRouterModels(payload)
        cache.data = models
        cache.fetchedAt = Date.now()
        cache.error = null
        return models
      } catch (error) {
        const message = error?.name === 'TimeoutError' || error?.name === 'AbortError'
          ? 'OpenRouter catalogue request timed out'
          : safeErrorText(error)
        cache.error = message.slice(0, 180)
        return cache.data
      } finally {
        cache.inflight = null
      }
    })()
    cache.inflight = attempt
    return attempt
  }

  async function openRouterModels(force = false) {
    const models = await refreshOpenRouter(force)
    return models ?? cache.data ?? fallbackOpenRouterModels()
  }

  const update = {
    result: null,
    expiresAt: 0,
    inflight: null,
  }

  async function readUpdateJson(url) {
    if (typeof fetchImpl !== 'function') throw new Error('fetch is not available in this DSH runtime')
    const response = await fetchImpl(url, {
      headers: {
        accept: 'application/json',
        'user-agent': `DSH-Free-Model-Center/${PLUGIN_VERSION}`,
        ...(url === UPDATE_RELEASE_URL || url === UPDATE_CONTENTS_URL ? { 'x-github-api-version': '2022-11-28' } : {}),
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(UPDATE_FETCH_TIMEOUT_MS),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const text = await response.text()
    if (text.length > UPDATE_MAX_BYTES) throw new Error('response is too large')
    const payload = JSON.parse(text)
    if (!isRecord(payload)) throw new Error('response is not a JSON object')
    return payload
  }

  function releaseCandidate(payload) {
    if (payload.draft === true || payload.prerelease === true) return null
    const parsed = parseSemver(payload.tag_name)
    if (parsed === null) return null
    return {
      version: canonicalVersion(parsed),
      source: 'release',
      sourceUrl: safeGithubUrl(payload.html_url, UPDATE_RELEASES_PAGE),
      releaseNotes: typeof payload.body === 'string' && payload.body.trim() !== ''
        ? payload.body.trim().slice(0, UPDATE_NOTES_LIMIT)
        : null,
      publishedAt: typeof payload.published_at === 'string' && !Number.isNaN(Date.parse(payload.published_at))
        ? payload.published_at
        : null,
    }
  }

  function packageCandidate(payload, source) {
    const parsed = parseSemver(payload.version)
    if (parsed === null) return null
    return {
      version: canonicalVersion(parsed),
      source,
      sourceUrl: UPDATE_REPOSITORY_PAGE,
      releaseNotes: null,
      publishedAt: null,
    }
  }

  function packageFromGithubContents(payload) {
    if (payload.encoding !== 'base64' || typeof payload.content !== 'string') return null
    if (typeof payload.size === 'number' && payload.size > UPDATE_MAX_BYTES) return null
    try {
      const parsed = JSON.parse(Buffer.from(payload.content.replace(/\s+/g, ''), 'base64').toString('utf8'))
      return isRecord(parsed) ? parsed : null
    } catch {
      return null
    }
  }

  /**
   * Compare the bundled version against the public GitHub repository. Only
   * version metadata is read: no API keys, DSH config, or remote code. The
   * newer of the latest published release and main's package.json is reported
   * (the release wins a tie, keeping its notes and page). If neither can be
   * read, the GitHub Contents API and then the jsDelivr mirror are tried.
   * Results are cached briefly and concurrent callers share one in-flight
   * request.
   */
  async function updateCheck(force = false) {
    if (!force && update.result !== null && Date.now() < update.expiresAt) {
      return { ...update.result, cached: true }
    }
    if (update.inflight !== null) return update.inflight
    const attempt = (async () => {
      const checkedAt = new Date().toISOString()
      const failures = []
      const [releaseResult, mainResult] = await Promise.allSettled([
        readUpdateJson(UPDATE_RELEASE_URL),
        readUpdateJson(UPDATE_MAIN_URL),
      ])
      let release = null
      if (releaseResult.status === 'fulfilled') {
        release = releaseCandidate(releaseResult.value)
        if (release === null) failures.push('GitHub release has no usable version')
      } else {
        failures.push(`GitHub release: ${safeErrorText(releaseResult.reason)}`)
      }
      let main = null
      if (mainResult.status === 'fulfilled') {
        main = packageCandidate(mainResult.value, 'main')
        if (main === null) failures.push('main package.json has no usable version')
      } else {
        failures.push(`main package.json: ${safeErrorText(mainResult.reason)}`)
      }
      let candidate = null
      if (release !== null && main !== null) {
        // Offer the highest version the repository actually publishes. An
        // equal version keeps the release's notes and page.
        candidate = compareSemver(main.version, release.version) > 0 ? main : release
      } else {
        candidate = release ?? main
      }
      if (candidate === null) {
        try {
          const contents = await readUpdateJson(UPDATE_CONTENTS_URL)
          const pkg = packageFromGithubContents(contents)
          candidate = pkg === null ? null : packageCandidate(pkg, 'main')
          if (candidate === null) failures.push('GitHub contents package.json has no usable version')
        } catch (error) {
          failures.push(`GitHub contents package.json: ${safeErrorText(error)}`)
        }
      }
      if (candidate === null) {
        try {
          candidate = packageCandidate(await readUpdateJson(UPDATE_MIRROR_URL), 'mirror')
          if (candidate === null) failures.push('mirror package.json has no usable version')
        } catch (error) {
          failures.push(`mirror package.json: ${safeErrorText(error)}`)
        }
      }
      let result
      if (candidate === null) {
        result = updateFailure('update_source_unavailable', failures.join('; ') || 'No update source answered', checkedAt)
      } else {
        const order = compareSemver(candidate.version, PLUGIN_VERSION)
        if (order === null) {
          result = updateFailure('update_source_unavailable', 'The latest version could not be parsed', checkedAt)
        } else {
          result = {
            ok: true,
            current: PLUGIN_VERSION,
            latest: candidate.version,
            updateAvailable: order > 0,
            source: candidate.source,
            sourceUrl: candidate.sourceUrl,
            releaseNotes: candidate.releaseNotes,
            publishedAt: candidate.publishedAt,
            checkedAt,
          }
        }
      }
      update.result = result
      update.expiresAt = Date.now() + (result.ok ? UPDATE_CHECK_TTL_MS : UPDATE_CHECK_FAILURE_TTL_MS)
      return { ...result, cached: false }
    })()
    update.inflight = attempt
    try {
      return await attempt
    } finally {
      if (update.inflight === attempt) update.inflight = null
    }
  }

  async function credentialInfo(env) {
    try {
      const info = await ctx.credentials.describe(env)
      return {
        configured: info?.configured === true,
        writable: info?.writable === true,
        masked: typeof info?.masked === 'string' ? info.masked : null,
        error: null,
      }
    } catch (error) {
      return { configured: false, writable: false, masked: null, error: safeErrorText(error).slice(0, 160) }
    }
  }

  async function resolveCredential(env) {
    try {
      const hit = await ctx.credentials.resolve(env)
      if (!hit || typeof hit.value !== 'string' || hit.value.length === 0) return null
      return { value: hit.value, source: hit.source }
    } catch {
      return null
    }
  }

  function markVerification(channelId, value, unverified) {
    if (unverified && typeof value === 'string' && value.length > 0) {
      pendingVerification.set(channelId, {
        fingerprint: credentialFingerprint(value),
        at: new Date().toISOString(),
      })
    } else {
      pendingVerification.delete(channelId)
    }
  }

  async function applyVerification(channelId, state) {
    const marker = pendingVerification.get(channelId)
    if (!marker || !state?.keyEnv) return
    const credential = await resolveCredential(state.keyEnv)
    if (!credential) return
    if (credentialFingerprint(credential.value) !== marker.fingerprint) {
      pendingVerification.delete(channelId)
      return
    }
    state.verification = 'unverified'
    state.verificationAt = marker.at
  }

  async function restoreDefaultSelection(defaults, selection) {
    if (typeof defaults?.saveSelection !== 'function' || !selection) return false
    try {
      await defaults.saveSelection(selection)
      return true
    } catch {
      return false
    }
  }

  async function restoreCredential(env, previous) {
    try {
      if (previous && previous.value) await ctx.credentials.set(env, previous.value)
      else await ctx.credentials.unset(env)
      return true
    } catch {
      return false
    }
  }

  function activeModelsFromProfile(profile, modelList) {
    if (!isRecord(profile) || !Array.isArray(profile.models)) return []
    return profile.models.filter(isRecord).map((configuredModel) => {
      const metadata = modelList.find(model => model.id === configuredModel.id)
      const contextWindow = configuredModel.contextWindow ?? metadata?.contextWindow ?? 131072
      const filtered = Array.isArray(configuredModel.input)
        ? configuredModel.input.filter(value => value === 'text' || value === 'image')
        : []
      const inputs = filtered.length > 0 ? filtered : (metadata?.inputs ?? ['text'])
      return {
        id: configuredModel.id,
        name: configuredModel.name ?? metadata?.name ?? configuredModel.id,
        context: metadata?.context ?? formatTokenCount(contextWindow),
        contextWindow,
        maxOutput: metadata?.maxOutput ?? null,
        inputs: [...inputs],
        recommended: metadata?.recommended === true,
      }
    })
  }

  async function deepseekActiveModels(provider) {
    try {
      const listed = await ctx.llm.listModels(DEEPSEEK_ROUTE_ID)
      if (!Array.isArray(listed) || listed.length === 0) return null
      return await Promise.all(listed.map(async (item, index) => {
        const metadata = provider.models.find(model => model.id === item.id)
        let resolved = null
        try {
          if (typeof ctx.llm.resolveModelInfo === 'function') {
            resolved = await ctx.llm.resolveModelInfo(DEEPSEEK_ROUTE_ID, item.id)
          }
        } catch {
          // Availability may be reported before a credential is usable. The
          // model ids are still authoritative; metadata falls back below.
        }
        const resolvedWindow = Number(resolved?.context?.contextWindow)
        const contextWindow = Number.isFinite(resolvedWindow) && resolvedWindow > 0
          ? Math.floor(resolvedWindow)
          : (metadata?.contextWindow ?? 1_048_576)
        const resolvedOutput = Number(resolved?.defaultMaxTokens)
        const maxOutput = Number.isFinite(resolvedOutput) && resolvedOutput > 0
          ? Math.floor(resolvedOutput)
          : (metadata?.maxOutput ?? null)
        const modalities = Array.isArray(item.inputModalities)
          ? [...new Set(item.inputModalities.filter(value => value === 'text' || value === 'image'))]
          : []
        return {
          id: item.id,
          name: item.name ?? metadata?.name ?? item.id,
          context: formatTokenCount(contextWindow),
          contextWindow,
          maxOutput,
          inputs: modalities.length > 0 ? modalities : (metadata ? [...metadata.inputs] : ['text']),
          recommended: metadata?.recommended === true || index === 0,
        }
      }))
    } catch {
      return null
    }
  }

  function deepseekConfiguredModels(provider, entry) {
    const configured = Array.isArray(entry?.options?.config?.models)
      ? entry.options.config.models.filter(isRecord)
      : []
    if (configured.length === 0) return []
    return activeModelsFromProfile({ models: configured }, provider.models)
  }

  async function nativeAvailableModels(provider, entry = undefined) {
    if (activeRouteIds(ctx).has(DEEPSEEK_ROUTE_ID)) {
      const listed = await deepseekActiveModels(provider)
      if (listed && listed.length > 0) return listed
    }
    let resolvedEntry = entry
    if (resolvedEntry === undefined) {
      try {
        resolvedEntry = findEntry(ctx, DEEPSEEK_ENTRY_NAME)
      } catch {
        resolvedEntry = null
      }
    }
    const configured = deepseekConfiguredModels(provider, resolvedEntry)
    if (configured.length > 0) return configured
    return modelsForProvider(provider)
  }

  async function describeChannel(provider, context) {
    const { profiles, activeIds, defaultSel, modelList } = context
    const base = {
      channelId: provider.channelId,
      isPreset: true,
      isNative: provider.mode === 'native',
      mode: provider.mode,
      displayName: provider.displayName,
      baseURL: provider.baseURL,
      api: provider.api,
      apiLabel: provider.apiLabel,
      routeId: null,
      keyEnv: provider.keyEnv,
      owned: false,
      activeRoute: false,
      enabled: false,
      keyConfigured: false,
      keyWritable: false,
      keyMasked: null,
      keyError: null,
      error: null,
      isDefault: false,
      defaultModel: null,
      models: modelList,
      activeModels: [],
      verification: null,
      verificationAt: null,
    }

    if (provider.mode === 'native') {
      let entry = null
      try {
        entry = findEntry(ctx, DEEPSEEK_ENTRY_NAME)
      } catch (error) {
        return { ...base, routeId: DEEPSEEK_ROUTE_ID, error: safeErrorText(error), isNative: true }
      }
      const env = deepseekEnv(entry)
      const credential = await credentialInfo(env)
      const activeRoute = activeIds.has(DEEPSEEK_ROUTE_ID)
      const models = await nativeAvailableModels(provider, entry)
      const enabled = Boolean(entry && credential.configured && activeRoute)
      const diag = enabled ? directoryEntry(ctx, DEEPSEEK_ROUTE_ID)?.error : undefined
      let error = null
      if (entry === null) error = 'DeepSeek API-key provider is not mounted in this profile'
      else if (credential.configured && !activeRoute) error = diag ?? 'DeepSeek official route did not activate'
      else if (activeRoute && diag) error = safeErrorText(diag)
      return {
        ...base,
        routeId: DEEPSEEK_ROUTE_ID,
        keyEnv: env,
        enabled,
        owned: enabled,
        activeRoute,
        keyConfigured: credential.configured,
        keyWritable: credential.writable,
        keyMasked: credential.masked,
        keyError: credential.error,
        error,
        isDefault: Boolean(enabled && defaultSel?.provider === DEEPSEEK_ROUTE_ID),
        defaultModel: defaultSel?.provider === DEEPSEEK_ROUTE_ID ? defaultSel.model : null,
        models,
        activeModels: enabled ? models : [],
      }
    }

    const target = chooseCustomTarget(provider, profiles, activeIds)
    const profile = profiles[target.routeId]
    const owned = target.existing
    const activeRoute = owned && activeIds.has(target.routeId)
    const credential = await credentialInfo(target.env)
    const activeModels = owned ? activeModelsFromProfile(profile, modelList) : []
    const enabled = Boolean(owned && activeRoute && credential.configured)
    const diag = owned ? directoryEntry(ctx, target.routeId)?.error : undefined
    let error = null
    if (owned && !activeRoute) error = diag ? safeErrorText(diag) : 'The saved model source did not become active'
    else if (owned && !credential.configured) error = 'The saved model source has no usable API key'
    else if (activeRoute && diag) error = safeErrorText(diag)
    return {
      ...base,
      routeId: target.routeId,
      keyEnv: target.env,
      enabled,
      owned,
      activeRoute,
      keyConfigured: credential.configured,
      keyWritable: credential.writable,
      keyMasked: credential.masked,
      keyError: credential.error,
      error,
      isDefault: Boolean(owned && activeRoute && defaultSel?.provider === target.routeId),
      defaultModel: defaultSel?.provider === target.routeId ? defaultSel.model : null,
      activeModels,
    }
  }

  async function readStatus() {
    let entry = null
    let entryError = null
    try {
      entry = findEntry(ctx, ENTRY_NAME)
    } catch (error) {
      entryError = safeErrorText(error)
    }
    const profiles = isRecord(entry?.options?.config?.providers) ? entry.options.config.providers : {}
    const activeIds = activeRouteIds(ctx)
    const defaultSel = plainDefaultSelection(ctx)
    const openRouterSnapshot = cache.data ?? fallbackOpenRouterModels()
    const channels = {}
    for (const provider of PROVIDERS) {
      const modelList = modelsForProvider(provider, provider.channelId === 'openrouter' ? openRouterSnapshot : undefined)
      let state
      try {
        state = await describeChannel(provider, { profiles, activeIds, defaultSel, modelList })
      } catch (error) {
        state = {
          channelId: provider.channelId,
          isPreset: true,
          isNative: provider.mode === 'native',
          mode: provider.mode,
          displayName: provider.displayName,
          baseURL: provider.baseURL,
          api: provider.api,
          apiLabel: provider.apiLabel,
          routeId: provider.mode === 'native' ? DEEPSEEK_ROUTE_ID : provider.routeId,
          keyEnv: provider.keyEnv,
          owned: false,
          activeRoute: false,
          enabled: false,
          keyConfigured: false,
          keyWritable: false,
          keyMasked: null,
          keyError: null,
          error: safeErrorText(error),
          isDefault: false,
          defaultModel: null,
          models: modelList,
          activeModels: [],
          verification: null,
          verificationAt: null,
        }
      }
      await applyVerification(provider.channelId, state)
      if (entry === null && provider.mode !== 'native') state.error = entryError ?? 'The llm-pi-ai entry is not available in this profile'
      channels[provider.channelId] = state
    }
    return {
      ok: true,
      version: PLUGIN_VERSION,
      checkedAt: new Date().toISOString(),
      configAvailable: entry !== null,
      defaultSelection: defaultSel,
      openRouter: openRouterSource(),
      channels,
    }
  }

  async function catalog(force = false) {
    if (force) {
      await refreshOpenRouter(true)
      return { ...(await readStatus()), directory: CATALOG }
    }
    // Snapshot status immediately, then warm OpenRouter in the background. The
    // client asks for the refreshed list explicitly once the center is visible.
    const status = await readStatus()
    void refreshOpenRouter(false)
    return { ...status, directory: CATALOG }
  }

  async function rollbackCustomRoute(routeId, hadPrevious, previousProfile) {
    try {
      const entry = findEntry(ctx, ENTRY_NAME)
      if (entry === null) return { ok: false, detail: 'The llm-pi-ai entry is no longer available' }
      await ctx.configEditor.edit(entry, (current) => {
        const providers = isRecord(current.providers) ? { ...current.providers } : {}
        if (hadPrevious) providers[routeId] = previousProfile
        else delete providers[routeId]
        const next = { ...current }
        if (Object.keys(providers).length === 0) delete next.providers
        else next.providers = providers
        return next
      })
      return { ok: true }
    } catch (error) {
      return { ok: false, detail: safeErrorText(error) }
    }
  }

  async function availableFor(provider, refresh = false) {
    if (provider.mode === 'native') return nativeAvailableModels(provider)
    const openRouter = provider.channelId === 'openrouter' ? await openRouterModels(refresh) : undefined
    return modelsForProvider(provider, openRouter)
  }

  async function probeChannel(input) {
    if (!isRecord(input)) return { ok: false, code: 'bad_request' }
    const provider = PROVIDER_BY_ID.get(input.channelId)
    if (provider === undefined) return { ok: false, code: 'unsupported_channel' }
    const key = normalizeApiKey(input.apiKey)
    if (!key.ok) return { ok: false, code: 'invalid_key_format', reason: key.reason }
    const models = await availableFor(provider, false)
    const modelId = typeof input.modelId === 'string' && input.modelId.trim() ? input.modelId.trim() : models[0]?.id
    if (!modelId || !models.some(model => model.id === modelId)) {
      return { ok: false, code: modelId ? 'model_not_available' : 'models_required' }
    }
    const verification = await verifyProviderKey(provider, modelId, key.value, fetchImpl)
    return { ...verification, channelId: provider.channelId, modelId }
  }

  async function saveChannel(input) {
    if (!isRecord(input)) return { ok: false, code: 'bad_request' }
    const provider = PROVIDER_BY_ID.get(input.channelId)
    if (provider === undefined) return { ok: false, code: 'unsupported_channel' }
    const key = normalizeApiKey(input.apiKey)
    if (!key.ok) return { ok: false, code: 'invalid_key_format', reason: key.reason }

    const available = await availableFor(provider, input.refreshCatalog === true)
    let selected
    if (provider.mode === 'native') {
      const requested = uniqueValidModelIds(input.models)
      if (requested !== null && requested.length > 0) {
        selected = available.filter(model => requested.includes(model.id))
        if (selected.length === 0) selected = available
      } else selected = available
    } else {
      const requested = uniqueValidModelIds(input.models)
      selected = requested === null ? available : available.filter(model => requested.includes(model.id))
      if (requested !== null && requested.length > 0 && selected.length === 0) {
        return { ok: false, code: provider.channelId === 'openrouter' ? 'model_not_free' : 'model_not_available' }
      }
      if (selected.length === 0) return { ok: false, code: 'models_required' }
    }
    const testModel = selected[0] ?? available[0]
    const verification = await verifyProviderKey(provider, testModel.id, key.value, fetchImpl)
    let warning = null
    if (!verification.ok) {
      if (verification.code === 'rate_limited') {
        warning = { code: 'rate_limited', status: verification.status, detail: verification.detail }
      } else {
        return { ...verification, channelId: provider.channelId, modelId: testModel.id }
      }
    }

    if (provider.mode === 'native') {
      let entry
      try {
        entry = findEntry(ctx, DEEPSEEK_ENTRY_NAME)
      } catch (error) {
        return { ok: false, code: 'config_failed', detail: safeErrorText(error, key.value) }
      }
      if (entry === null) return { ok: false, code: 'config_unavailable' }
      const env = deepseekEnv(entry)
      const previousCredential = await resolveCredential(env)
      try {
        await ctx.credentials.set(env, key.value)
      } catch (error) {
        return { ok: false, code: 'credential_failed', detail: safeErrorText(error, key.value) }
      }
      const active = await waitFor(() => activeRouteIds(ctx).has(DEEPSEEK_ROUTE_ID))
      const diag = directoryEntry(ctx, DEEPSEEK_ROUTE_ID)?.error
      if (!active || diag) {
        const restored = await restoreCredential(env, previousCredential)
        return {
          ok: false,
          code: restored ? 'route_inactive' : 'rollback_failed',
          ...(diag ? { detail: safeErrorText(diag) } : {}),
          rolledBack: restored,
        }
      }
      let defaultApplied = false
      let defaultWarning = null
      let defaultDetail
      let reasoningEffortReset = false
      if (input.asDefault === true) {
        const defaults = ctx.get('agentDefaultModel')
        if (typeof defaults?.saveSelection !== 'function') defaultWarning = 'default_unavailable'
        else {
          try {
            const next = defaultSelectionFor(ctx, DEEPSEEK_ROUTE_ID, selected[0].id)
            await defaults.saveSelection(next.selection)
            defaultApplied = true
            reasoningEffortReset = next.reasoningEffortReset
          } catch (error) {
            defaultWarning = 'default_save_failed'
            defaultDetail = safeErrorText(error, key.value)
          }
        }
      }
      markVerification(provider.channelId, key.value, warning !== null)
      return {
        ok: true,
        channelId: provider.channelId,
        providerId: provider.channelId,
        routeId: DEEPSEEK_ROUTE_ID,
        keyEnv: env,
        displayName: provider.displayName,
        baseURL: provider.baseURL,
        api: null,
        apiLabel: provider.apiLabel,
        mode: 'native',
        isNative: true,
        models: selected,
        ...(warning === null ? {} : { warning }),
        defaultApplied,
        reasoningEffortReset,
        ...(defaultWarning === null ? {} : { defaultWarning }),
        ...(defaultDetail === undefined ? {} : { defaultDetail }),
      }
    }

    let entry
    try {
      entry = findEntry(ctx, ENTRY_NAME)
    } catch (error) {
      return { ok: false, code: 'config_failed', detail: safeErrorText(error, key.value) }
    }
    if (entry === null) return { ok: false, code: 'config_unavailable' }

    const defaultBefore = plainDefaultSelection(ctx)
    const activeBefore = activeRouteIds(ctx)
    const profilesBefore = isRecord(entry.options?.config?.providers) ? entry.options.config.providers : {}
    const plannedBefore = chooseCustomTarget(provider, profilesBefore, activeBefore)
    let migratedFrom = null
    if (plannedBefore.existing && defaultBefore?.provider === plannedBefore.routeId
      && !selected.some(model => model.id === defaultBefore.model)) {
      migratedFrom = defaultBefore.model
    }

    let chosen = null
    let previousProfile
    let hadPrevious = false
    try {
      await ctx.configEditor.edit(entry, (current) => {
        const providers = isRecord(current.providers) ? { ...current.providers } : {}
        chosen = chooseCustomTarget(provider, providers, activeBefore)
        hadPrevious = chosen.existing
        previousProfile = hadPrevious ? structuredClone(providers[chosen.routeId]) : undefined
        providers[chosen.routeId] = buildProviderProfile(provider, chosen.env, selected)
        return { ...current, providers }
      })
    } catch (error) {
      return { ok: false, code: 'config_failed', detail: safeErrorText(error, key.value) }
    }
    if (chosen === null) return { ok: false, code: 'config_failed', detail: 'No route was written' }

    const active = await waitFor(() => activeRouteIds(ctx).has(chosen.routeId))
    const diagnostic = directoryEntry(ctx, chosen.routeId)?.error
    if (!active || diagnostic) {
      const rollback = await rollbackCustomRoute(chosen.routeId, hadPrevious, previousProfile)
      return {
        ok: false,
        code: rollback.ok ? 'route_inactive' : 'rollback_failed',
        detail: diagnostic ? safeErrorText(diagnostic) : undefined,
        rolledBack: rollback.ok,
      }
    }

    try {
      await ctx.credentials.set(chosen.env, key.value)
    } catch (error) {
      const rollback = await rollbackCustomRoute(chosen.routeId, hadPrevious, previousProfile)
      return {
        ok: false,
        code: rollback.ok ? 'credential_failed' : 'rollback_failed',
        detail: safeErrorText(error, key.value),
        rolledBack: rollback.ok,
      }
    }

    let defaultApplied = false
    let defaultWarning = null
    let defaultDetail
    let reasoningEffortReset = false
    if (input.asDefault === true || migratedFrom !== null) {
      const defaults = ctx.get('agentDefaultModel')
      if (typeof defaults?.saveSelection !== 'function') defaultWarning = 'default_unavailable'
      else {
        try {
          const next = defaultSelectionFor(ctx, chosen.routeId, selected[0].id)
          await defaults.saveSelection(next.selection)
          defaultApplied = true
          reasoningEffortReset = next.reasoningEffortReset
        } catch (error) {
          defaultWarning = 'default_save_failed'
          defaultDetail = safeErrorText(error, key.value)
        }
      }
    }

    markVerification(provider.channelId, key.value, warning !== null)
    return {
      ok: true,
      channelId: provider.channelId,
      providerId: provider.channelId,
      routeId: chosen.routeId,
      keyEnv: chosen.env,
      displayName: provider.displayName,
      baseURL: provider.baseURL,
      api: provider.api,
      apiLabel: provider.apiLabel,
      mode: 'custom',
      isNative: false,
      models: selected,
      ...(warning === null ? {} : { warning }),
      defaultApplied,
      reasoningEffortReset,
      ...(defaultWarning === null ? {} : { defaultWarning }),
      ...(defaultDetail === undefined ? {} : { defaultDetail }),
      // Only report a completed migration. If saving the new default failed,
      // the warning already says so; claiming the default moved would
      // contradict the real state.
      ...(migratedFrom !== null && defaultApplied ? { defaultReplaced: { from: migratedFrom, to: selected[0].id } } : {}),
    }
  }

  async function testChannel(input) {
    if (!isRecord(input)) return { ok: false, code: 'bad_request' }
    const provider = PROVIDER_BY_ID.get(input.channelId)
    if (provider === undefined) return { ok: false, code: 'unsupported_channel' }
    const status = await readStatus()
    const info = status.channels[provider.channelId]
    if (!info?.enabled) return { ok: false, code: 'not_connected' }
    const modelId = typeof input.modelId === 'string' && input.modelId.trim()
      ? (info.activeModels.some(model => model.id === input.modelId.trim()) ? input.modelId.trim() : null)
      : (info.activeModels[0]?.id ?? null)
    if (!modelId) return { ok: false, code: input.modelId ? 'model_not_configured' : 'models_required' }
    const credential = await resolveCredential(info.keyEnv)
    if (!credential) return { ok: false, code: 'key_missing' }
    const verification = await verifyProviderKey(provider, modelId, credential.value, fetchImpl)
    if (verification.ok) markVerification(provider.channelId, credential.value, false)
    else if (verification.code === 'rate_limited') markVerification(provider.channelId, credential.value, true)
    return { ...verification, channelId: provider.channelId, modelId }
  }

  async function setDefault(input) {
    if (!isRecord(input)) return { ok: false, code: 'bad_request' }
    const provider = PROVIDER_BY_ID.get(input.channelId)
    if (provider === undefined) return { ok: false, code: 'unsupported_channel' }
    const status = await readStatus()
    const info = status.channels[provider.channelId]
    if (!info?.enabled) return { ok: false, code: 'not_connected' }
    let modelId
    if (typeof input.modelId === 'string' && input.modelId.trim()) {
      if (!info.activeModels.some(model => model.id === input.modelId.trim())) return { ok: false, code: 'model_not_configured' }
      modelId = input.modelId.trim()
    } else {
      modelId = info.activeModels[0]?.id
    }
    if (!modelId) return { ok: false, code: 'models_required' }
    const defaults = ctx.get('agentDefaultModel')
    if (typeof defaults?.saveSelection !== 'function') return { ok: false, code: 'default_unavailable' }
    try {
      const next = defaultSelectionFor(ctx, info.routeId, modelId)
      await defaults.saveSelection(next.selection)
      return {
        ok: true,
        channelId: provider.channelId,
        routeId: info.routeId,
        modelId,
        reasoningEffortReset: next.reasoningEffortReset,
      }
    } catch (error) {
      return { ok: false, code: 'default_save_failed', detail: safeErrorText(error) }
    }
  }

  async function fallbackDefaultSelection(excludedRouteIds) {
    const ids = [...activeRouteIds(ctx)].filter(id => !excludedRouteIds.has(id))
    const priority = ['deepseek-account', DEEPSEEK_ROUTE_ID]
    ids.sort((left, right) => {
      const leftIndex = priority.indexOf(left)
      const rightIndex = priority.indexOf(right)
      if (leftIndex !== -1 || rightIndex !== -1) {
        return (leftIndex === -1 ? 99 : leftIndex) - (rightIndex === -1 ? 99 : rightIndex)
      }
      return left.localeCompare(right)
    })
    for (const id of ids) {
      try {
        const models = await ctx.llm.listModels(id)
        if (Array.isArray(models) && models.length > 0) return { provider: id, model: models[0].id }
      } catch {
        // Try the next active provider.
      }
    }
    return null
  }

  async function removeChannel(input) {
    if (!isRecord(input)) return { ok: false, code: 'bad_request' }
    const provider = PROVIDER_BY_ID.get(input.channelId)
    if (provider === undefined) return { ok: false, code: 'unsupported_channel' }
    const status = await readStatus()
    const info = status.channels[provider.channelId]
    // A saved profile whose route is inactive or whose credential is missing
    // still needs to be removable; otherwise a broken source could be
    // impossible to clean up from the panel.
    if (!info?.owned) return { ok: false, code: 'not_connected' }
    const defaultSel = plainDefaultSelection(ctx)
    const isDefaultRoute = defaultSel?.provider === info.routeId
    let fallback = null
    if (isDefaultRoute) {
      fallback = await fallbackDefaultSelection(new Set([info.routeId]))
      if (!fallback) return { ok: false, code: 'no_fallback_default' }
    }

    if (provider.mode === 'native') {
      const env = info.keyEnv
      const defaults = ctx.get('agentDefaultModel')
      let defaultSwitched = false
      if (isDefaultRoute) {
        try {
          await defaults.saveSelection(fallback)
          defaultSwitched = true
        } catch (error) {
          return { ok: false, code: 'default_switch_failed', detail: safeErrorText(error) }
        }
      }
      try {
        await ctx.credentials.unset(env)
      } catch (error) {
        const defaultRestored = defaultSwitched ? await restoreDefaultSelection(defaults, defaultSel) : true
        return {
          ok: false,
          code: defaultRestored ? 'credential_remove_failed' : 'rollback_failed',
          detail: defaultRestored ? safeErrorText(error) : `${safeErrorText(error)}; previous default could not be restored`,
        }
      }
      await sleep(150)
      const stillConfigured = await credentialInfo(env)
      if (stillConfigured.configured) {
        const defaultRestored = defaultSwitched ? await restoreDefaultSelection(defaults, defaultSel) : true
        if (!defaultRestored) {
          return {
            ok: false,
            code: 'rollback_failed',
            detail: `${env} is still provided by the launch environment, and the previous default could not be restored`,
          }
        }
        return {
          ok: false,
          code: 'externally_managed',
          detail: `${env} is still provided by the launch environment. Remove it there, then refresh.`,
        }
      }
      markVerification(provider.channelId, env, false)
      return {
        ok: true,
        channelId: provider.channelId,
        routeId: info.routeId,
        ...(fallback ? { defaultMoved: fallback } : {}),
      }
    }

    let entry
    try {
      entry = findEntry(ctx, ENTRY_NAME)
    } catch (error) {
      return { ok: false, code: 'config_failed', detail: safeErrorText(error) }
    }
    if (entry === null) return { ok: false, code: 'config_unavailable' }
    const profiles = isRecord(entry.options?.config?.providers) ? entry.options.config.providers : {}
    const previousProfile = structuredClone(profiles[info.routeId])
    if (!isRecord(previousProfile) || !profileOwnedByEnv(previousProfile, provider)) {
      return { ok: false, code: 'not_connected' }
    }
    try {
      await ctx.configEditor.edit(entry, (current) => {
        const providers = isRecord(current.providers) ? { ...current.providers } : {}
        delete providers[info.routeId]
        const next = { ...current }
        if (Object.keys(providers).length === 0) delete next.providers
        else next.providers = providers
        return next
      })
    } catch (error) {
      return { ok: false, code: 'config_failed', detail: safeErrorText(error) }
    }

    const defaults = ctx.get('agentDefaultModel')
    let defaultSwitched = false
    if (isDefaultRoute) {
      try {
        await defaults.saveSelection(fallback)
        defaultSwitched = true
      } catch (error) {
        const restored = await rollbackCustomRoute(info.routeId, true, previousProfile)
        return { ok: false, code: restored.ok ? 'default_switch_failed' : 'rollback_failed', detail: safeErrorText(error) }
      }
    }

    try {
      await ctx.credentials.unset(info.keyEnv)
    } catch (error) {
      const restored = await rollbackCustomRoute(info.routeId, true, previousProfile)
      if (restored.ok) await waitFor(() => activeRouteIds(ctx).has(info.routeId))
      const defaultRestored = defaultSwitched ? await restoreDefaultSelection(defaults, defaultSel) : true
      return {
        ok: false,
        code: restored.ok && defaultRestored ? 'credential_remove_failed' : 'rollback_failed',
        detail: restored.ok && defaultRestored ? safeErrorText(error) : `${safeErrorText(error)}; the previous route or default could not be fully restored`,
      }
    }
    const remaining = await credentialInfo(info.keyEnv)
    if (remaining.configured) {
      const restored = await rollbackCustomRoute(info.routeId, true, previousProfile)
      if (restored.ok) await waitFor(() => activeRouteIds(ctx).has(info.routeId))
      const defaultRestored = defaultSwitched ? await restoreDefaultSelection(defaults, defaultSel) : true
      return {
        ok: false,
        code: restored.ok && defaultRestored ? 'externally_managed' : 'rollback_failed',
        detail: restored.ok && defaultRestored
          ? `${info.keyEnv} is still provided by ambient environment configuration. Remove it there, then refresh.`
          : `${info.keyEnv} is still provided by ambient environment configuration, and the previous route or default could not be fully restored`,
      }
    }

    markVerification(provider.channelId, info.keyEnv, false)
    return {
      ok: true,
      channelId: provider.channelId,
      routeId: info.routeId,
      ...(fallback ? { defaultMoved: fallback } : {}),
    }
  }

  async function handle(req, res) {
    try {
      const url = new URL(req.url ?? '/', 'http://dsh.local')
      const subpath = url.pathname.startsWith(API_PREFIX) ? url.pathname.slice(API_PREFIX.length) : url.pathname
      const route = subpath.replace(/\/+$/, '') || '/'
      if (req.method === 'GET' && route === '/health') {
        sendJson(res, 200, { ok: true, plugin: '@local/dsh-free-models', version: PLUGIN_VERSION })
        return
      }
      if (req.method === 'GET' && route === '/update-check') {
        sendJson(res, 200, await updateCheck(url.searchParams.get('force') === '1'))
        return
      }
      if (req.method === 'GET' && (route === '/' || route === '/catalog')) {
        const status = await catalog(url.searchParams.get('refresh') === '1')
        sendJson(res, 200, status)
        return
      }
      const postRoutes = new Map([
        ['/probe', probeChannel],
        ['/save', saveChannel],
        ['/test', testChannel],
        ['/default', setDefault],
        ['/remove', removeChannel],
      ])
      if (req.method === 'POST' && postRoutes.has(route)) {
        if (!sameOrigin(req)) {
          sendJson(res, 403, { ok: false, code: 'bad_origin' })
          return
        }
        let body
        try {
          body = await readJsonBody(req)
        } catch (error) {
          sendJson(res, 400, { ok: false, code: 'bad_request', detail: safeErrorText(error) })
          return
        }
        const result = await postRoutes.get(route)(body)
        sendJson(res, 200, result)
        return
      }
      if (route === '/' || route === '/catalog' || route === '/update-check' || postRoutes.has(route)) {
        sendJson(res, 405, { ok: false, code: 'method_not_allowed' })
        return
      }
      sendJson(res, 404, { ok: false, code: 'not_found' })
    } catch (error) {
      try {
        ctx.logger?.warn?.('free-models-guide: %s', redactText(safeErrorText(error)))
      } catch {
        // Logging is best-effort; the caller still receives a bounded failure.
      }
      if (!res.headersSent) sendJson(res, 500, { ok: false, code: 'internal_error' })
      else {
        try {
          res.end()
        } catch {
          // The response is already gone.
        }
      }
    }
  }

  return {
    handle,
    catalog,
    updateCheck,
    probeChannel,
    saveChannel,
    testChannel,
    setDefault,
    removeChannel,
    readStatus,
  }
}
