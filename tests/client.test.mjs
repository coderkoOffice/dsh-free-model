import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

function loadPlugin() {
  let registration = null
  const fakeReact = {
    createElement() { return null },
    useState() {},
    useEffect() {},
    useRef() {},
    useCallback(fn) { return fn },
    useId() { return ':r0:' },
    useSyncExternalStore() {},
  }
  const fakeRequire = (specifier) => {
    if (specifier === 'react') return fakeReact
    throw new Error(`Unexpected module request: ${specifier}`)
  }
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { registration = value } } },
    require: fakeRequire,
    console,
    Intl,
    fetch: async () => { throw new Error('fetch should not run while loading the module') },
    document: {},
    requestAnimationFrame() { return 0 },
    cancelAnimationFrame() {},
    navigator: {},
  }
  vm.runInNewContext(source, sandbox, { filename: 'client.js' })
  assert.ok(registration, 'client.js registered a module')
  return { registration, plugin: registration.factory(fakeRequire) }
}

const { registration, plugin } = loadPlugin()
const zh = plugin.locales.zh
const en = plugin.locales.en

test('client module registers under its package id with matching flat bilingual dictionaries', () => {
  assert.equal(registration.id, '@local/dsh-free-models')
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
  assert.ok(Object.keys(en).length >= 250)
  for (const locale of [zh, en]) {
    for (const [key, value] of Object.entries(locale)) {
      assert.equal(typeof value, 'string', key)
      assert.ok(value.trim().length > 0, key)
      assert.ok(!value.includes('\u200b') && !value.includes('\ufeff'), key)
      assert.ok(!value.includes('undefined'), key)
    }
  }
  for (const required of [
    'navCenter', 'navModels', 'navAbout', 'refreshCatalog', 'filterQuick', 'searchPlaceholder',
    'wizStep1', 'wizStep2', 'wizStep3', 'wizStep4', 'wizDoneGoUse', 'wizDoneAnother',
    'providerPrivacy', 'showKey', 'hideKey', 'wizardKeyStored', 'listSeparator', 'channelsEnabledBadge',
    'manageDisabledDesc', 'warningEffortReset', 'wizSaveUnverified', 'wiz429Note', 'toastRefreshStale',
    'verificationPending', 'manageUnverifiedDesc',
    'openRouterStaleTitle', 'openRouterStaleCached', 'openRouterStaleFallback',
    'openRouterLiveLabel', 'openRouterStaleLabel', 'openRouterFallbackLabel', 'openRouterPendingLabel',
    'updateTitle', 'updateSub', 'updateCurrent', 'updateChecking', 'updateIdle', 'updateUpToDate',
    'updateAvailable', 'updateAvailableShort', 'updateFailed', 'updateCheck', 'updateCheckBusy',
    'updateOpenSource', 'updateHint', 'updateNotesTitle', 'updateCheckedAt', 'updateLastKnown',
  ]) {
    assert.ok(Object.hasOwn(en, required), `missing UI key: ${required}`)
    assert.ok(Object.hasOwn(zh, required), `missing UI key: ${required}`)
  }
})

test('every static translation key, error code, key reason, and probe category exists in both languages', () => {
  for (const keys of [new Set(Object.keys(en)), new Set(Object.keys(zh))]) {
    const literal = [
      ...source.matchAll(/\bt\('([^']+)'\)/g),
      ...source.matchAll(/\bfmt\(t,\s*'([^']+)'/g),
      ...source.matchAll(/labelKey:\s*'([^']+)'/g),
    ]
    for (const match of literal) assert.ok(keys.has(match[1]), `missing translation key: ${match[1]}`)

    for (const category of ['invalid_key', 'forbidden', 'rate_limited', 'timeout', 'privacy', 'generic']) {
      for (const field of ['title', 'desc', 'tip1', 'tip2', 'tip3', 'hint']) {
        assert.ok(keys.has(`probe.${category}.${field}`), `missing probe.${category}.${field}`)
      }
    }
    for (const reason of ['empty', 'too_long', 'too_short', 'characters', 'env_line', 'quotes', 'bearer_prefix']) {
      assert.ok(keys.has(`error.key.${reason}`), `missing error.key.${reason}`)
    }
    const errorBlock = /const ERROR_CODES = new Set\(\[([\s\S]*?)\]\);/.exec(source)
    assert.ok(errorBlock)
    for (const match of errorBlock[1].matchAll(/'([a-z_]+)'/g)) {
      assert.ok(keys.has(`error.${match[1]}`), `missing error.${match[1]}`)
    }
  }
  assert.ok(!source.includes('formatterKey'), 'no placeholder translation-key helper may remain')
  assert.ok(!/\bt\('remove''\)/.test(source), 'no malformed translation call may remain')
})

test('client registers a sidebar action, one overlay, and one settings section', () => {
  const effects = []
  const localeRegistrations = []
  const slotRegistrations = []
  const ctx = {
    effect(fn, label) {
      const dispose = fn()
      effects.push({ label, dispose })
      return dispose
    },
    locale: {
      register(ns, dicts) {
        localeRegistrations.push({ ns, dicts })
        return () => {}
      },
      bind() {
        return (key, vars) => key
      },
      getSnapshot() {
        return { active: 'zh', locales: [], revision: 0 }
      },
    },
    slots: {
      inject(name, callback) {
        const dispose = callback()
        effects.push({ label: 'inject:' + name, dispose })
        return dispose
      },
      register(options, component) {
        slotRegistrations.push({ options, component })
        return () => {}
      },
    },
  }
  plugin.apply(ctx)
  assert.deepEqual(localeRegistrations.map(item => item.ns), ['dsh-free-models'])
  assert.deepEqual(Object.keys(localeRegistrations[0].dicts).sort(), ['en', 'zh'])
  assert.deepEqual(slotRegistrations.map(item => item.options.name), ['sidebar.footer.action', 'shell.overlay', 'settings.section'])
  assert.deepEqual(slotRegistrations.map(item => item.options.id), ['free-models-guide.open', 'free-models-guide.overlay', 'free-models-guide'])
  assert.ok(slotRegistrations.every(item => item.options.locale === 'dsh-free-models'))
  assert.ok(slotRegistrations.every(item => typeof item.component === 'function'))
  assert.equal(slotRegistrations[0].options.order, -5)
  assert.equal(slotRegistrations[1].options.order, 20)
  assert.equal(slotRegistrations[2].options.order, 15)
  assert.ok(effects.length >= 4)
})

test('client source uses only documented DSH theme tokens and no client packages', () => {
  const tokens = [...source.matchAll(/var\((--dsw-[a-z0-9-]+)/g)].map(match => match[1])
  assert.ok(tokens.length > 0)
  for (const token of new Set(tokens)) {
    assert.ok(token.startsWith('--dsw-alias-') || token.startsWith('--dsw-specific-'), token)
    assert.ok(!token.includes('border-l3') && !token.includes('border-l4'), token)
  }
  assert.ok(!source.includes('@deepseek-ai/dsh-client-ui-primitives'))
  assert.ok(!source.includes('iframe'))
  assert.ok(!source.includes('dangerouslySetInnerHTML'))
  assert.ok(!/\b(?:require|import)\s*\(\s*['"]@deepseek-ai\//.test(source))
  assert.ok(!source.includes('customer='), 'no external font or script query parameters')
})

test('primary link buttons use explicit inverse text so light-theme buttons stay readable', () => {
  const primary = /(?:^|\n)\s*\.fm-btn-primary\s*\{([^}]*)\}/.exec(source)
  assert.ok(primary, 'primary button rule exists')
  assert.match(primary[1], /background:\s*var\(--dsw-alias-brand-primary\)/)
  assert.match(primary[1], /color:\s*var\(--dsw-alias-bg-base\)/)

  const anchorDefault = /(?:^|\n)\s*\.fm-app a\.fm-btn\s*\{([^}]*)\}/.exec(source)
  assert.ok(anchorDefault, 'default anchor override exists')
  assert.match(anchorDefault[1], /color:\s*var\(--dsw-alias-label-primary\)/)

  const anchorSolid = /(?:^|\n)\s*\.fm-app a\.fm-btn-primary,\s*\.fm-app a\.fm-btn-danger-solid\s*\{([^}]*)\}/.exec(source)
  assert.ok(anchorSolid, 'solid link-button override exists')
  assert.match(anchorSolid[1], /color:\s*var\(--dsw-alias-bg-base\)/)
  assert.doesNotMatch(anchorSolid[1], /label-primary/)
})

test('the prototype-based client uses the channel API, all five mutation endpoints, and safe link attributes', () => {
  for (const endpoint of ["'/probe'", "'/save'", "'/test'", "'/default'", "'/remove'"]) {
    assert.ok(source.includes(endpoint), `missing API endpoint ${endpoint}`)
  }
  assert.ok(source.includes("'/catalog?refresh=1'"))
  assert.ok(source.includes('result.directory'))
  assert.ok(source.includes('result.channels'))
  assert.ok(source.includes('channelId: current.channelId'))
  assert.ok(source.includes('models: current.selectedModels'))
  assert.ok(source.includes('asDefault'))
  assert.ok(source.includes("'shell.overlay'"))
  assert.ok(source.includes("'sidebar.footer.action'"))
  assert.ok(source.includes("'settings.section'"))
  assert.ok(source.includes('target: \'_blank\', rel: \'noopener noreferrer\''))
  assert.ok(source.includes('aria-modal'))
  assert.ok(source.includes('onKeyDown'))
  assert.ok(source.includes("const role = kind === 'error' ? 'alert' : 'status'"))
  assert.ok(source.includes('fetch(API_ROOT + path'))
})

test('layout scopes, link handlers, filter toggles, and host model order stay regression-safe', () => {
  const appRule = /(?:^|\n)\s*\.fm-app\s*\{([^}]*)\}/.exec(source)
  assert.ok(appRule, 'app layout rule exists')
  assert.doesNotMatch(appRule[1], /height:\s*100%/, 'generic app class must not stretch sidebar and dialog children')
  assert.ok(source.includes("className: 'fm-sidebar-btn ' +"), 'sidebar trigger uses its own button scope')
  assert.ok(!source.includes('fm-app fm-sidebar-btn'), 'sidebar trigger must not inherit full-height app layout')

  assert.ok(
    source.includes("target: '_blank', rel: 'noopener noreferrer', onClick, ...rest"),
    'anchor buttons must forward their click handler to mark the official-site step',
  )
  assert.ok(source.includes('onFilter: (value) => { setFilter(value); setQuick(false); }'), 'group selection clears the quick filter')
  assert.ok(source.includes("onQuick: () => { setFilter('all'); setQuick(value => !value); }"), 'quick filter starts from All')
  assert.ok(source.includes('selectedModels: result.models.map(model => model.id)'), 'completion view follows the host model order')
  assert.ok(source.includes("onLeave: typeof close === 'function' ? close : undefined"), 'settings can leave for a chat after save')
  assert.ok(source.includes("probe?.code === 'rate_limited'"), 'a rate-limited probe can continue to an explicit unverified save')
  assert.ok(source.includes("probe?.status === 'done' && probe.code === 'rate_limited'"), 'the review step explains an unverified save')
  assert.ok(source.includes("result.channels.openrouter?.models?.length"), 'refresh feedback uses the refreshed OpenRouter model count')
  assert.ok(source.includes("preset?.mode === 'native'"), 'native badges follow the real runtime preset, not prototype adapter hints')
  assert.ok(source.includes('statusList.length === 0'), 'About lists every owned route, including unavailable ones')
  assert.ok(source.includes("status?.verification === 'unverified'"), 'cards and Manage surface an unverified 429 save')
  assert.ok(source.includes("result?.code === 'rate_limited'") && source.includes("await refreshCatalog('silent', false)"), 'a retest refreshes the persisted verification marker')
  assert.ok(source.includes("event.shiftKey && (document.activeElement === first || document.activeElement === root)"), 'confirm-dialog focus can wrap backward from its root')
})

test('modal, drawer, confirm, and toast motion has real exits and reduced-motion fallbacks', () => {
  const css = /const CSS = `([\s\S]*?)`;/.exec(source)
  assert.ok(css, 'client CSS is embedded in a template literal')
  const sheet = css[1]

  for (const name of ['fm-scrim-in', 'fm-scrim-out', 'fm-modal-in', 'fm-modal-out', 'fm-drawer-in', 'fm-drawer-out', 'fm-confirm-in', 'fm-confirm-out', 'fm-view-in', 'fm-pane-in', 'fm-feedback-in', 'fm-toast-in', 'fm-toast-out', 'fm-pop', 'fm-check-in']) {
    assert.ok(sheet.includes(`@keyframes ${name}`), `missing keyframes ${name}`)
  }
  for (const match of sheet.matchAll(/animation:\s*(fm-[a-z-]+)/g)) {
    assert.match(sheet, new RegExp(`@keyframes ${match[1]}`), `animation ${match[1]} has keyframes`)
  }
  const modalKeyframes = sheet.split('\n').filter(line => line.includes('@keyframes fm-modal-in') || line.includes('@keyframes fm-modal-out')).join(' ')
  assert.ok(modalKeyframes.includes('opacity'), 'modal entrance/exit animates opacity')
  assert.ok(!modalKeyframes.includes('transform'), 'the modal itself must not transform fixed drawers, dialogs, or toasts')
  const modalRule = /(?:^|\n)\s*\.fm-modal\s*\{([^}]*)\}/.exec(sheet)
  assert.ok(modalRule, 'modal rule exists')
  assert.doesNotMatch(modalRule[1], /transform:/, 'modal base style must not create a fixed-position containing block')
  assert.equal((sheet.match(/{/g) || []).length, (sheet.match(/}/g) || []).length, 'CSS braces must balance')

  assert.ok(sheet.includes('.fm-backdrop.fm-closing'))
  assert.ok(sheet.includes('.fm-drawer.fm-closing'))
  assert.ok(sheet.includes('.fm-confirm.fm-closing'))
  assert.ok(sheet.includes('.fm-toast-leaving'))
  assert.ok(source.includes('function useExitPresence'))
  assert.ok(source.includes('last.current = null'), 'closed wizard snapshots are cleared after exit')
  assert.ok(source.includes('function exitWizardSnapshot'))
  assert.ok(source.includes('return { ...wizard, key: maskKey(wizard.key) }'), 'exit snapshots mask the API key')
  assert.ok(source.includes('useExitPresence(wizard, motionMs(EXIT_MS.drawer), exitWizardSnapshot)'))
  assert.ok(source.includes('wizardPresence.closing'))
  assert.ok(source.includes('confirmPresence.closing'))
  assert.ok(source.includes("const presence = useExitPresence(open, motionMs(EXIT_MS.modal))"))
  assert.ok(source.includes('onClickCapture: blockWhileClosing'))
  assert.ok(source.includes("h('div', { className: 'fm-drawer-foot' }, footer)"))
  assert.ok(source.includes("key: view, className: 'fm-view'"))
  assert.ok(source.includes("key: panelKey, className: 'fm-step-panel'"))
  assert.ok(source.includes("key: (toast.type || 'ok') + '|' + toast.message"))
  assert.ok(source.includes("window.addEventListener('keydown', block, true)"), 'a window-level closing keyboard guard exists')
  assert.ok(source.includes('if (closing) drawerRef.current?.focus()'))
  assert.ok(source.includes('if (closing) dialogRef.current?.focus()'))

  const reduced = /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n      \}/.exec(sheet)
  assert.ok(reduced, 'reduced-motion media block exists')
  assert.match(reduced[1], /animation-duration:\s*0\.01ms !important/)
  assert.match(reduced[1], /transition-duration:\s*0\.01ms !important/)
  assert.match(reduced[1], /\.fm-spinner \{ animation-duration: 2s !important; animation-iteration-count: infinite !important; \}/)
  assert.match(reduced[1], /\.fm-btn:hover:not\(:disabled\)/)
  assert.ok(source.includes('window.matchMedia(\'(prefers-reduced-motion: reduce)\')'))
})

test('update detection is wired to the host, checks once on open, and exposes a safe manual check in About', () => {
  assert.ok(source.includes("callApi('/update-check' + (force ? '?force=1' : ''))"))
  assert.ok(source.includes('void checkUpdates(false)'), 'opening the panel starts one background check without forcing')
  assert.ok(source.includes('onClick: () => { if (typeof onCheckUpdate === \'function\') onCheckUpdate(true); }'), 'the manual button forces a fresh check')
  assert.ok(source.includes('onCheckUpdate: checkUpdates'))
  assert.ok(source.includes('updateInfo?.ok && updateInfo.updateAvailable && updateState !== \'error\''), 'stale failed checks do not advertise an update')
  assert.ok(source.includes('className: \'fm-pill fm-pill-green fm-update-pill\''), 'an update badge is available in the top bar')
  assert.ok(source.includes("onClick: () => setView('about')"), 'the update badge opens the About view')
  assert.ok(source.includes('function AboutView({ t, directory, statuses, openRouter, version, updateInfo, updateState, updateError, onCheckUpdate })'))
  assert.ok(source.includes("h('b', null, t('updateTitle'))"))
  assert.ok(source.includes("t('updateCheckBusy') : t('updateCheck')"))
  assert.ok(source.includes("h('summary', null, t('updateNotesTitle')), h('pre', { className: 'fm-release-notes' }, updateInfo.releaseNotes)"))
  assert.ok(source.includes('updateInfo.sourceUrl.startsWith(\'https://github.com/\')'), 'only GitHub HTTPS source links are rendered')
  assert.ok(source.includes("fmt(t, 'updateCheckedAt', { time: formatDateTime(updateInfo.checkedAt) })"))
  assert.ok(source.includes("fmt(t, 'updateLastKnown'"))
  assert.ok(source.includes('function updateCheckErrorResult'))
  const updateErrorHelper = /function updateCheckErrorResult\([\s\S]*?\n    \}/.exec(source)
  assert.ok(updateErrorHelper, 'update failures have their own error mapping')
  assert.ok(!updateErrorHelper[0].includes('providerDetail'), 'GitHub diagnostics are not mislabeled as provider responses')
  assert.ok(source.includes('setUpdateError(updateCheckErrorResult(tRef.current, result))'))
  assert.ok(source.includes("h('span', null, updateError.main)"), 'the localized update failure reason is rendered')
  assert.ok(source.includes("h('span', { className: 'fm-sum-ss' }, updateError.detail)"), 'raw update diagnostics stay secondary')
  assert.ok(!source.includes('/dsh-market/api/v1/updates'), 'update checking does not depend on the market being installed')
  assert.ok(!source.includes("'/install'") && !source.includes("'/update'"), 'the plugin only checks versions and never calls an install or update mutation')
  assert.ok(source.includes("update_source_unavailable"), 'the update failure code is known to the client')
  assert.ok(source.includes('className: \'fm-pill fm-pill-green fm-update-pill\''))
})
