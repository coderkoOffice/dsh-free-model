window.__ModuleLoader__.load({
  id: '@local/dsh-free-models',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } = React;

    const NS = 'dsh-free-models';
    const API_ROOT = '/free-models-api';
    const FEATURED = new Set(['zhipu', 'deepseek', 'siliconflow', 'modelscope']);
    const GROUP_ORDER = ['cn-free', 'cn-grant', 'global-free'];
    const VIEW_ORDER = ['center', 'models', 'about'];
    // Keep these exit timers a hair longer than the CSS animations so the
    // final keyframe paints before React removes the element.
    const EXIT_MS = { toast: 130, modal: 170, drawer: 190, confirm: 150 };

    function motionMs(ms) {
      try {
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
          && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
      } catch {
        // A non-browser test shim may not implement matchMedia.
      }
      return ms;
    }

    /**
     * Retain the last truthy value while it plays an exit animation, while
     * returning live values untouched so typing and wizard steps never lag.
     */
    function useExitPresence(value, duration, snapshot) {
      const last = useRef(null);
      const [exited, setExited] = useState(!value);
      useEffect(() => {
        if (value) last.current = snapshot ? snapshot(value) : value;
      }, [value, snapshot]);
      useEffect(() => {
        if (value) {
          if (exited) setExited(false);
          return undefined;
        }
        if (exited || !last.current) return undefined;
        const timer = setTimeout(() => {
          // Do not keep a closed wizard (which may contain an API key) alive
          // after its exit animation has finished.
          last.current = null;
          setExited(true);
        }, duration);
        return () => clearTimeout(timer);
      }, [value, exited, duration]);
      return {
        value: value || (exited ? null : last.current),
        closing: !value && !exited && Boolean(last.current),
      };
    }

    const LOGO_COLORS = {
      zhipu: ['#eef2ff', '#3f55d9'], siliconflow: ['#f3e8ff', '#7c3aed'], modelscope: ['#e2f6f3', '#0f766e'], iflytek: ['#e8f1ff', '#1d4ed8'],
      streamlake: ['#fff1e6', '#c2410c'], bailian: ['#fff1e4', '#c2410c'], volcengine: ['#e8f0ff', '#1e40af'], hunyuan: ['#e3f3ff', '#0369a1'],
      deepseek: ['#e8f1ff', '#1d4ed8'], moonshot: ['#eef0f5', '#1f2937'], longcat: ['#fff7d6', '#a16207'], minimax: ['#ffeef4', '#be185d'],
      qianfan: ['#eaf2ff', '#2563eb'], ctyun: ['#e8f0ff', '#1e40af'], ppio: ['#e9f7ff', '#0369a1'], gemini: ['#eef2ff', '#4338ca'],
      groq: ['#fff0ed', '#c2410c'], openrouter: ['#eef2f6', '#334155'], nvidia: ['#eaf7e8', '#2f7d1f'], cloudflare: ['#fff4e0', '#b45309'],
      mistral: ['#fff4e5', '#c2410c'], ollama: ['#f1f3f6', '#111827'], cohere: ['#e6f4f1', '#0f766e'], sambanova: ['#fdeeee', '#b91c1c'],
      llm7: ['#eef2ff', '#4f46e5'], kilo: ['#fef3c7', '#92400e'], opencode: ['#e9eaf0', '#111827'], ovh: ['#e8f1ff', '#1d4ed8'], aion: ['#f3e8ff', '#7e22ce'],
    };

    const DICT_ZH = {
      navCenter: '免费模型中心', navModels: '模型', navAbout: '关于插件', sidebarLabel: '免费模型', ariaOpen: '打开免费模型中心', close: '关闭', showKey: '显示 API Key', hideKey: '隐藏 API Key', providerPrivacy: 'OpenRouter 隐私设置',
      wizardKeyStored: '已保存（不显示）', listSeparator: '、', channelsEnabledBadge: '{count} 个渠道已启用', channelCount: '{count} 个', openAICompatible: 'OpenAI 兼容',
      titleCenter: '免费模型中心', titleModels: '模型', titleAbout: '关于插件',
      subCenter: '{total} 个可免费领取额度的渠道 · 额度核对至 {quotaChecked} · 以官网为准',
      subModels: '管理内置提供商与 dsh-free-model 添加的免费渠道',
      subAbout: 'dsh-free-model v{version} · 目录 schema {schema}',
      directoryUpdated: '目录更新 {date}', quotaChecked: '额度核对至 {date}',
      refreshCatalog: '刷新 OpenRouter 清单', refreshing: '正在刷新 OpenRouter…', loadingCatalog: '正在加载免费模型目录…', loadFailed: '暂时无法加载免费模型目录。', retry: '重试',
      openRouterStaleTitle: 'OpenRouter 免费清单刷新失败', openRouterStaleCached: '当前显示上一次成功获取的 {count} 个免费模型：{error}', openRouterStaleFallback: '当前显示内置回退的 {count} 个免费模型：{error}',
      openRouterLiveLabel: 'OpenRouter 免费清单：实时获取成功（{count} 个模型，{time}）', openRouterStaleLabel: 'OpenRouter 免费清单：上次成功获取于 {time}（{count} 个模型），最近一次刷新失败：{error}', openRouterFallbackLabel: 'OpenRouter 免费清单：刷新失败，当前使用内置回退（{count} 个模型）：{error}', openRouterPendingLabel: 'OpenRouter 免费清单：尚未获取实时列表，当前使用内置回退（{count} 个模型）',
      heroTitle: '挑一个免费渠道，2 分钟接入',
      heroBody: '{total} 个可免费领取额度的模型渠道，其中 {presetCount} 个已内置一键接入：点「领取并配置」，跟着向导走完 4 步 —— 前往官网领取 → 粘贴 Key → 自动测试 → 保存启用，保存后无需重启即可在 DSH 模型菜单中使用。',
      statClaimable: '可领取渠道', statPresets: '一键接入', statEnabled: '已启用',
      filterAll: '全部', filterQuick: '无需手机/实名', searchPlaceholder: '搜渠道、模型、额度…', noMatches: '没有匹配的渠道，换个关键词试试，或切到「全部」。',
      featured: '★ 首推', statusDefault: '默认渠道', statusEnabled: '已启用', statusUnconfigured: '未配置', statusSoon: '即将支持', statusNeedsAttention: '需处理', verificationPending: '待验证', manageUnverifiedDesc: '已保存，但最近一次验证返回 429，尚未确认模型可用。请重新测试连接；成功后“待验证”标记会消失（重启 DSH 后此标记会重置）。',
      freeBadge: '免费', minutes: '约 {minutes} 分钟', regionCn: '国内直连', regionGlobal: '需海外网络', typeLongTerm: '长期免费', typeGrant: '注册赠金',
      adapterNativeTag: 'DSH 原生', adapterSpecialTag: '需特殊适配',
      manageChannel: '管理渠道', setDefault: '设为默认', officialSite: '官网 ↗', claimAndConfigure: '领取并配置 →', claimGuide: '领取指引', officialClaim: '官网领取 ↗',
      testConnection: '测试连接', testingConnection: '测试中…', replaceKey: '更换密钥', remove: '移除', removeChannel: '移除渠道', cancel: '取消', confirmRemove: '确认移除', removing: '正在移除…',
      modelsBannerEnabled: '已启用 {count} 个免费渠道，再来一个当备用',
      modelsBannerEmpty: '免费模型还没领完',
      modelsBannerBody: '目录里有 {total} 个可免费领取额度的渠道，其中 {presetCount} 个支持一键接入、无需重启。多配置一个渠道，遇到 429 限流时可以直接切换。',
      browseCenter: '浏览免费模型中心 →',
      builtinSection: '内置提供商', builtinSectionSub: 'DSH 自带，插件只帮你把 Key 填进去',
      pluginSection: '由 dsh-free-model 添加的免费渠道', pluginSectionSub: '写入 llm-pi-ai.providers · 共 {count} 个',
      noPluginChannels: '还没有添加免费渠道', noPluginChannelsHint: '从免费模型中心挑一个，平均 2 分钟就能用上', goPick: '去挑一个免费渠道 →',
      otherProvidersNote: '其他 DSH 内置提供商请在 DSH「设置 → 模型」中管理。',
      builtinBadge: '内置', defaultChannelBadge: '默认渠道', providerId: '提供商 ID', baseURL: '接入地址', credential: 'API Key', enabledModels: '已启用模型', defaultModelLabel: '默认模型',
      statusLabel: '状态', normalStatus: '运行正常', needsAttention: '需处理', apiKeyLabel: 'API Key', credentialRef: '凭据引用',
      aboutTagline: 'DSH 插件 · 免费模型领取向导与渠道管理', aboutSub: '目录 schema {schema} · 插件版本 v{version}',
      aboutStatsModels: '已启用模型', aboutCredTitle: '本机凭据（脱敏）', aboutCredSub: '完整 Key 保存在 DSH 本机凭据库，插件前端只显示脱敏描述符',
      aboutNoCred: '还没有写入任何凭据', aboutRoutesTitle: '写入的提供商路由', aboutRoutesSub: 'llm-pi-ai.providers',
      aboutNoRoutes: '还没有写入路由；完成任意一个渠道的向导后会出现在这里', aboutNativeNote: 'DSH 原生 deepseek-official，不写入 llm-pi-ai',
      aboutSourcesTitle: '目录说明与数据来源', aboutDirectoryNote: '免费额度由各平台提供并可能随时调整，请以官网当期规则为准；部分免费档的数据可能被用于改进模型，请勿发送敏感信息。',
      aboutLiveNote: '目录额度来自原型目录（核对至 {quotaChecked}，更新于 {updated}）；OpenRouter 免费清单会额外尝试实时同步。', loadedBadge: '● 已加载',
      updateTitle: '版本更新', updateSub: '只从 GitHub 读取公开版本信息，不读取 Key，也不会上传本机配置',
      updateCurrent: '当前版本 v{version}', updateChecking: '正在检查更新…', updateIdle: '尚未检查更新', updateUpToDate: '已是最新版本',
      updateAvailable: '发现新版本 v{version}', updateAvailableShort: '新版本 v{version}', updateFailed: '暂时无法检查更新',
      updateCheck: '检查更新', updateCheckBusy: '正在检查…', updateOpenSource: '查看版本来源 ↗',
      updateHint: '这里只检测版本，不会自动下载或安装。请通过 DSH 插件管理或市场更新，或按安装方式重新安装最新版本。',
      updateNotesTitle: '更新说明', updateCheckedAt: '上次检查：{time}', updateLastKnown: '上次成功检查：v{version}（{time}）',
      manageDefaultDesc: '当前默认渠道：新会话会默认使用它。下面可以测试连接、更换密钥或移除渠道。',
      manageEnabledDesc: '已启用：可以在 DSH 的模型菜单里直接选用。下面可以测试连接、更换密钥或移除渠道。',
      manageDisabledDesc: '已保存但当前不可用：模型来源存在，但缺少可用的 API Key，或对应的路由没有激活。可以更换密钥，或移除这个渠道。',
      manageRemoveHintCustom: '移除会同时删除本机凭据 {env} 与提供商路由 {routeId}，之后可以重新领取。',
      manageRemoveHintNative: '移除会清除本机凭据 {env}；DSH 原生 deepseek-official 路由不需要 llm-pi-ai 配置。',
      manageNativeModelsNote: 'DSH 原生通道会跟随官方模型目录；这里展示的是当前可用模型。',
      routeLabel: '提供商路由', apiProtocolLabel: '接入协议', modelsLabel: '模型',
      removeTitle: '移除 {name}？', removeBodyCustom: '将删除本机凭据 {env}，并移除提供商路由 {routeId}。该渠道的 {count} 个模型会从 DSH 模型选择器中消失，之后可以重新领取。',
      removeBodyNative: '将删除本机凭据 {env}，DSH 的内置 deepseek-official 路由会因缺少 Key 而不再可用；之后可以重新领取。',
      removeDefaultNotice: '该渠道当前是默认渠道，移除时会把新建会话的默认模型自动切换到其他可用模型。',
      toastOpenedOfficial: '已在新标签页打开官网，按下面步骤领取 Key', toastTestOk: '连接正常 · 用时 {ms} ms', toastTestFailed: '连接测试失败',
      toastDefaultSet: '已将「{name}」设为默认，新会话默认用 {model}', toastDefaultSetEffort: '已将「{name}」设为默认；推理强度改用新模型默认值',
      toastRemoved: '已移除「{name}」，凭据与路由已清理', toastRemovedMoved: '已移除「{name}」，默认模型已切换到 {provider} / {model}',
      toastSaved: '已保存并启用，无需重启 DSH', toastSavedWarn: 'API Key 已保存，但验证接口返回 429，尚未确认模型可用性', toastRefreshed: 'OpenRouter 免费清单已刷新（{count} 个模型）；目录额度和日期不会因此更新。', toastRefreshStale: 'OpenRouter 免费清单刷新失败，暂时使用内置或上次的清单。', toastUseInDsh: '已准备好，请在 DSH 输入框的模型菜单中选择它',
      wizRoleCreate: '配置向导', wizRoleReplace: '更换 API Key', wizRoleManage: '渠道管理', wizRoleGuide: '领取指引 · 通用',
      wizStep1: '领取 Key', wizStep2: '粘贴 Key', wizStep3: '测试连接', wizStep4: '保存启用',
      wiz1Title: '先去官网把免费的 Key 领回来',
      wiz1Sub: '跟着下面 4 步做，大约 {minutes} 分钟。DSH 不会接触你的账号密码，只需要最后复制出来的 API Key。',
      wizClaimable: '可领额度：', wizThreshold: '门槛：', wizOverseas: ' · 需要能访问海外网络',
      wizGoApply: '前往官网领取', wizGoKeys: '直接去 API Keys 页 ↗', wizApplyHint: '会在新标签页打开官网；领到 Key 后回到这里继续。', wizAppliedHint: '已在新标签页打开官网 —— 领到 Key 后勾选下面的「我已拿到 API Key」继续。',
      wizGenericSummary: '官网改版 / 找不到对应入口？看通用 4 步',
      wizGotKey: '我已拿到 API Key', wizGotKeySub: '勾选后进入下一步：粘贴 Key → 自动测试 → 保存启用', wizNextPaste: '下一步：粘贴 Key →',
      wizGeneric1: '打开官网，用邮箱 / 手机号注册并登录，按提示完成门槛（实名认证等）', wizGeneric2: '进入控制台，找到「API Keys / API 密钥」页面', wizGeneric3: '点击「创建 / 新建 API Key」，名称填 dsh', wizGeneric4: '立刻复制生成的 Key —— 多数平台只显示一次',
      wiz2TitleCreate: '把 API Key 粘贴到这里', wiz2TitleReplace: '粘贴新的 API Key',
      wiz2Sub: 'Key 只保存在本机 DSH 凭据库，不会上传到 DSH 服务器；向导会用它做探测，保存时还会再验证一次。',
      wiz2CurrentKey: '当前已保存：', wiz2SaveHint: '保存后界面与日志只显示脱敏值（如 {masked}）。', wiz2KeyWarn: '{hint}；当前 Key 不是这个前缀，请确认没有粘错平台 —— 仍可继续测试',
      wiz2GetKeyAgain: '还没拿到 Key？重新去官网领取', wizPrev: '← 上一步', wizTestConnect: '测试连接 →',
      wiz3Title: '正在验证这个 Key 能不能用', wiz3TitleFailed: '探测没有通过',
      wiz3Sub: '用刚才粘贴的临时 Key 真实请求一次官方接口；探测期间 Key 不会落盘。探测失败时默认不会保存，遇到 429 可以选择稍后重试，或明确选择“仍然保存（未验证）”。',
      wizProbeFormat: '检查 Key 格式与长度', wizProbeFormatDetail: '格式正常 · {masked}', wizProbeRequest: '发送测试消息「你好」', wizProbePending: '正在探测，通常几秒钟完成…',
      wizProbeOk: '连接正常 · 用时 {ms} ms', wizProbeModel: '测试模型：{model}',
      wizPickModels: '选择要启用的模型', wizPickModelsSub: '至少 1 个；以后要调整清单，可用“更换密钥”重新保存该渠道。',
      wizNativeModelsNote: 'DSH 原生通道跟随官方模型目录，暂不支持在这里裁剪模型；启用后这些模型都会可用。', wizImageTag: '图像',
      wizNextConfirm: '下一步：确认并启用 →', wizRetryTest: '重新测试', wizSaveUnverified: '仍然保存（未验证） →', wizMasked: '脱敏值：{masked}',
      wiz429Note: '这次探测返回了 429（请求过多或免费额度暂时用尽），尚未确认 Key 与模型可用。你可以稍后重试，或直接保存并在额度恢复后到“模型”里重新测试。',
      wiz4Title: '确认并启用', wiz4SubCreate: '点「保存并启用」后，插件会写入你的 DSH 配置并热刷新模型目录；下一次请求直接生效，无需重启 DSH。', wiz4SubReplace: '点「保存新密钥」后，插件会更新凭据与模型清单并热刷新，下一次请求直接生效。',
      wiz4Cred: '凭据引用', wiz4CredSub: '→ DSH 本机凭据库，仅存本机', wiz4Route: '提供商路由', wiz4RouteSubCustom: '→ llm-pi-ai.providers', wiz4RouteSubNative: '→ DSH 内置适配器，不写入 llm-pi-ai',
      wiz4BaseURL: '接入地址', wiz4Models: '启用模型', wiz4Effect: '生效方式', wiz4EffectSub: '写入后热刷新模型目录，下一次请求直接生效，无需重启 DSH',
      wiz4DefaultTitle: '设为默认模型', wiz4DefaultOn: '新会话自动使用 {model}；之后可在 DSH 模型菜单随时切换', wiz4DefaultOff: '不修改默认设置',
      wiz4MaskHint: '界面与日志只显示脱敏值 {masked}；完整 Key 仅写入本机凭据库。', wizSaveEnable: '保存并启用', wizSaveNewKey: '保存新密钥', wizSavingTitle: '正在写入 DSH 配置…', wizSavingSub: '不要关闭这个面板，通常 1 秒左右完成。', wizSavingWait: '正在保存，请稍候…', wizBackPrev: '← 上一步',
      wizDoneTitleCreate: '已启用', wizDoneTitleReplace: '新密钥已生效',
      wizDoneSubCreate: '无需重启 DSH。现在到 DSH 输入框的模型菜单里，就能看到新接入的模型了。', wizDoneSubReplace: '密钥与模型清单已更新，下一次请求会使用新的配置。',
      wizDoneDefaultHint: '新会话默认使用：{model}', wizDoneWarningRate: 'API Key 已保存，但保存时验证接口返回 429（请求过多或免费额度暂时用尽），尚未确认模型可用；恢复后可在“模型”里点“测试连接”确认。',
      wizDoneGoUse: '去 DSH 对话页试试 →', wizDoneAnother: '再领一个渠道', wizDoneStay: '完成，留在当前页',
      wizGuideTitle: '先去官网领取免费额度', wizGuideSub: '这个渠道的「自动测试 + 一键启用」接入预设还在实测中。可以先去官网把 Key 领到手，等预设上线后回到这里粘贴即可。',
      wizGuideSoon: '该渠道标记为「即将支持」：等自动接入预设实测通过后，这里会出现和首推渠道一样的 4 步向导。',
      warningDefaultSaved: '模型来源与 API Key 已保存，但默认模型设置失败；你仍可在 DSH 模型菜单中选择它。', warningDefaultUnavailable: '模型来源与 API Key 已保存，但当前环境无法保存默认模型；请在 DSH 模型菜单中选择它。',
      warningEffortReset: '默认模型切换后，原推理强度已重置为新模型的默认值；可在 DSH 模型菜单中重新选择。',
      defaultReplacedNotice: '原默认模型 {from} 已不在最新免费清单中，默认模型已自动切换为 {to}。', defaultSetSuccess: '已设为新建会话的默认模型。', defaultSetSuccessWithEffort: '已设为新建会话的默认模型；推理强度使用该模型的默认设置。',
      groupCnFree: '国内直连 · 长期免费', groupCnFreeDesc: '首选用：长期可用、按周期重置或长期不限量，无需付费',
      groupCnGrant: '国内直连 · 注册赠金', groupCnGrantDesc: '注册 / 实名后一次性发放的免费额度，有有效期',
      groupGlobalFree: '海外 · 长期免费', groupGlobalFreeDesc: '需能访问海外网络，部分要求海外手机号',
      error: {
        key: {
          empty: '还没有粘贴 API Key。', too_long: 'API Key 太长了，请确认只粘贴了 Key 本身。', too_short: 'Key 太短了（当前 {length} 位，至少 16 位），可能没复制完整。',
          characters: 'API Key 里含有空格、换行或不可见字符，请重新复制完整的 Key。', env_line: '看起来粘贴了环境变量整行（NAME=value）。请只粘贴等号后面的 Key。',
          quotes: '请去掉 Key 两边的引号后再试。', bearer_prefix: '请只粘贴 Key 本身，不要带 Bearer 前缀。',
        },
        invalid_key_format: 'API Key 格式不正确，请重新复制完整的 Key。',
        invalid_key: '密钥无效或已失效。平台没有接受这个 API Key。',
        forbidden: 'Key 被拒绝或没有调用该模型的权限。可能 Key 无效、尚未开通服务、未完成实名认证，或账号没有对应免费额度。',
        rate_limited: '平台返回了 429：请求过多或免费额度暂时用尽，本次还没有完成验证。',
        privacy_required: 'OpenRouter 要求先允许免费端点。请打开隐私设置，开启允许免费端点使用请求进行训练和发布提示词的选项；这会共享请求数据，敏感内容请勿发往免费端点。',
        region_unsupported: '当前地区或网络无法使用这个服务，请更换网络环境或选择其他免费渠道。',
        model_unavailable: '这个模型当前不可用（可能已下线、需要先开通，或你的账号还不能使用）。', model_not_free: '所选模型已经不在 OpenRouter 免费清单中，请刷新清单并换一个模型。',
        model_not_available: '所选模型不在本渠道当前可用的免费清单中，请重新选择。', models_required: '请至少选择一个要启用的模型。', model_required: '请先选择一个模型。',
        payment_required: '这个模型需要付费额度，或账号状态异常。请确认选的是免费模型，并检查提供商账户。', endpoint_not_found: '没有找到官方接口地址，可能接口已经调整。请稍后再试或选择其他渠道。',
        request_rejected: '官方接口拒绝了这次测试请求。请检查所选的 Key、模型，以及是否已开通模型服务。', provider_rejected: '官方接口拒绝了请求，请稍后再试。', provider_unavailable: '提供商暂时不可用，请稍后再试。',
        provider_error: '官方接口返回了无法识别的内容，请稍后再试。', network_error: '连接官方接口失败。请检查网络后重试；如果所在地区无法访问该服务，请换其他渠道。',
        timeout: '没有及时收到平台响应。多数情况是网络不通，或这个渠道需要能访问海外网络。', config_unavailable: '当前 DSH 配置中找不到对应的模型适配器，无法自动接入。',
        config_failed: '写入 DSH 模型配置失败，本次没有保存。', route_inactive: '模型来源没有成功启用，已自动回滚，本次没有保存。', credential_failed: 'API Key 保存失败，已自动回滚，本次没有连接。',
        rollback_failed: '保存失败，而且自动回滚没有完成。请打开 DSH「设置 → 模型」检查模型来源和 API Key。', default_unavailable: '当前环境不支持设置默认模型。', default_save_failed: '默认模型保存失败。',
        not_connected: '这个渠道还没有连接，请先完成接入向导。', model_not_configured: '这个模型不在已连接的模型清单里，请重新保存该渠道。', unknown_provider: '无法识别的模型提供商。', unsupported_channel: '这个渠道暂不支持自动接入。',
        bad_request: '请求格式不正确，请重试。', bad_origin: '请求来源校验失败，已拒绝这次操作。', auth_error: '无法通过 DSH 本机认证，请刷新页面后再试。', cancelled: '操作已取消。', internal_error: '插件内部出错，请重试。', unknown: '操作失败，请稍后再试。',
        providerDetail: '官方返回：{detail}', key_missing: '已连接的渠道找不到可用的 API Key，请重新填写。', no_fallback_default: '移除后没有其他可用的默认模型，已取消移除。请先在 DSH「设置 → 模型」里设置另一个默认模型。',
        default_switch_failed: '默认模型切换失败，已取消移除并恢复原配置。', credential_remove_failed: '凭据清理失败，已恢复原配置。', externally_managed: 'API Key 仍由启动环境提供，已取消移除并恢复原配置；请从环境变量中移除后再刷新。',
        update_source_unavailable: '暂时无法检查更新：GitHub 上的版本信息不可用。请检查网络或代理后重试。',
      },
      probe: {
        invalid_key: { title: '密钥无效或已失效', desc: '平台没有接受这个 API Key。常见原因：Key 复制不完整、在控制台里已被删除、或者粘成了别的平台的 Key。', tip1: '回控制台重新复制完整的 Key（注意前后不要带空格）', tip2: '确认创建 Key 后点过保存 / 启用', tip3: '还不行就在控制台删掉重建一个，名字填 dsh 再试', hint: '换一个 Key 再试，通常 30 秒搞定。' },
        forbidden: { title: 'Key 被拒绝，或没有调用该模型的权限', desc: '常见原因：Key 无效、还没开通模型服务、未完成实名认证，或账号里没有对应免费额度，也可能该渠道限制了当前网络。', tip1: '确认 Key 完整有效，并已保存 / 启用', tip2: '回官网完成实名认证，或点「开通服务」', tip3: '确认账号里有该模型的免费额度；也可以换一个免费渠道再试', hint: '处理完回官网点一下「开通」即可，或者换一个渠道。' },
        rate_limited: { title: '暂时被限流，尚未完成验证', desc: '平台返回了 429（请求过多或免费额度暂时用尽），这次探测无法确认 Key 是否有效。问题可能只是暂时限流，也可能与 Key 或额度有关。', tip1: '等几分钟再点「重新测试」', tip2: '免费档常有每分钟 / 每天次数限制（见渠道卡片说明）', tip3: '如果急需先保存，选择“仍然保存（未验证）”，稍后到“模型”里重新测试', hint: '未验证的配置会在本次 DSH 运行期间持续标注为“待验证”，重新测试成功后消失。' },
        timeout: { title: '没有及时收到平台响应', desc: '多数情况是网络不通，或这个渠道需要能访问海外网络。', tip1: '国内渠道一般可直连；先检查本机网络', tip2: '如果开了代理，试试关掉或换节点后重试', tip3: 'Gemini / Groq / OpenRouter 等海外渠道需要能访问海外网络', hint: '没有海外网络的话，优先选国内直连的渠道。' },
        privacy: { title: '需要先开启 OpenRouter 免费端点权限', desc: 'OpenRouter 的免费端点要求账号允许相关数据策略。请在隐私设置中开启允许免费端点使用请求进行训练和发布提示词的选项；这会共享请求数据，请勿发送敏感内容。', tip1: '打开 OpenRouter 隐私设置', tip2: '开启免费端点可能训练 / 发布提示词的相关选项', tip3: '回到这里重新测试', hint: '开启后通常会立刻生效。' },
        generic: { title: '这次探测没有通过', desc: '平台没有按预期返回可用结果。可以查看下面的官方返回信息进一步排查。', tip1: '确认 Key 与所选渠道匹配，且已复制完整', tip2: '确认账号已开通对应模型 / 服务', tip3: '稍后重新测试，或换一个免费渠道', hint: '如果仍不行，可以换一个渠道先用起来。' },
      },
    };

    const DICT_EN = {
      navCenter: "Free model center", navModels: "Models", navAbout: "About", sidebarLabel: "Free models", ariaOpen: "Open the free model center", close: "Close", showKey: "Show API key", hideKey: "Hide API key", providerPrivacy: "OpenRouter privacy settings",
      wizardKeyStored: "Saved (hidden)", listSeparator: ", ", channelsEnabledBadge: "{count} channels enabled", channelCount: "{count} channels", openAICompatible: "OpenAI compatible",
      titleCenter: "Free model center", titleModels: "Models", titleAbout: "About",
      subCenter: "{total} channels with free allowances · quotas checked {quotaChecked} · provider terms apply",
      subModels: "Manage built-in providers and free channels added by dsh-free-model",
      subAbout: "dsh-free-model v{version} · catalog schema {schema}",
      directoryUpdated: "Catalog updated {date}", quotaChecked: "Quotas checked {date}",
      refreshCatalog: "Refresh OpenRouter list", refreshing: "Refreshing OpenRouter…", loadingCatalog: "Loading the free-model catalog…", loadFailed: "Could not load the free-model catalog.", retry: "Retry",
      openRouterStaleTitle: "OpenRouter free-list refresh failed", openRouterStaleCached: "Showing the last successfully fetched {count} free models: {error}", openRouterStaleFallback: "Showing the built-in fallback of {count} free models: {error}",
      openRouterLiveLabel: "OpenRouter free list: live ({count} models, fetched {time})", openRouterStaleLabel: "OpenRouter free list: last successful fetch {time} ({count} models); latest refresh failed: {error}", openRouterFallbackLabel: "OpenRouter free list: refresh failed; using the built-in fallback ({count} models): {error}", openRouterPendingLabel: "OpenRouter free list: no successful live fetch yet; using the built-in fallback ({count} models)",
      heroTitle: "Pick a free channel and connect in 2 minutes",
      heroBody: "{total} channels offer free allowances, and {presetCount} include one-click setup. Choose Claim and configure and follow four steps: claim on the official site → paste the key → test → save. Models appear in DSH without a restart.",
      statClaimable: "Claimable channels", statPresets: "One-click presets", statEnabled: "Enabled",
      filterAll: "All", filterQuick: "No phone / real-name", searchPlaceholder: "Search channels, models, quotas…", noMatches: "No channels match. Try another search or switch to All.",
      featured: "★ Featured", statusDefault: "Default channel", statusEnabled: "Enabled", statusUnconfigured: "Not configured", statusSoon: "Coming soon", statusNeedsAttention: "Needs attention", verificationPending: "Unverified", manageUnverifiedDesc: "Saved, but the latest verification returned 429, so model availability is not confirmed. Test the connection again; the Unverified marker clears after a successful test. Restarting DSH resets this marker.",
      freeBadge: "Free", minutes: "~{minutes} min", regionCn: "Direct in China", regionGlobal: "Overseas network", typeLongTerm: "Long-term free", typeGrant: "Sign-up grant",
      adapterNativeTag: "DSH native", adapterSpecialTag: "Special adapter",
      manageChannel: "Manage channel", setDefault: "Make default", officialSite: "Website ↗", claimAndConfigure: "Claim and configure →", claimGuide: "Claim guide", officialClaim: "Claim on website ↗",
      testConnection: "Test connection", testingConnection: "Testing…", replaceKey: "Replace API key", remove: "Remove", removeChannel: "Remove channel", cancel: "Cancel", confirmRemove: "Remove", removing: "Removing…",
      modelsBannerEnabled: "{count} free channels enabled — add a backup",
      modelsBannerEmpty: "You have not claimed all the free models yet",
      modelsBannerBody: "The catalog lists {total} channels with free allowances; {presetCount} support one-click setup without a restart. Configure a second channel so you can switch when one is rate-limited.",
      browseCenter: "Browse the free model center →",
      builtinSection: "Built-in provider", builtinSectionSub: "Ships with DSH; the plugin only saves the key for you",
      pluginSection: "Free channels added by dsh-free-model", pluginSectionSub: "Written to llm-pi-ai.providers · {count} total",
      noPluginChannels: "No free channels added yet", noPluginChannelsHint: "Pick one in the free model center; setup takes about 2 minutes", goPick: "Pick a free channel →",
      otherProvidersNote: "Manage other built-in DSH providers in DSH Settings → Models.",
      builtinBadge: "Built-in", defaultChannelBadge: "Default", providerId: "Provider ID", baseURL: "Endpoint", credential: "API key", enabledModels: "Enabled models", defaultModelLabel: "Default model",
      statusLabel: "Status", normalStatus: "Working", needsAttention: "Needs attention", apiKeyLabel: "API key", credentialRef: "Credential reference",
      aboutTagline: "DSH plugin · free-model claim guide and channel manager", aboutSub: "Catalog schema {schema} · plugin v{version}",
      aboutStatsModels: "Enabled models", aboutCredTitle: "Local credentials (masked)", aboutCredSub: "Full keys live in DSH's local credential store; the plugin UI only shows masked descriptors",
      aboutNoCred: "No credentials written yet", aboutRoutesTitle: "Provider routes written", aboutRoutesSub: "llm-pi-ai.providers",
      aboutNoRoutes: "No routes yet. Finish any channel's wizard and it will appear here.", aboutNativeNote: "DSH native deepseek-official; no llm-pi-ai entry is written",
      aboutSourcesTitle: "Catalog notes and sources", aboutDirectoryNote: "Free allowances are supplied by each provider and can change; follow the provider's current terms. Some free tiers may use inputs to improve models — do not send sensitive information.",
      aboutLiveNote: "Quotas come from the prototype catalog (checked {quotaChecked}, updated {updated}); the OpenRouter free list is additionally refreshed live when reachable.", loadedBadge: "● Loaded",
      updateTitle: "Version updates", updateSub: "Only public version metadata is read from GitHub; no keys or local configuration are sent",
      updateCurrent: "Current version v{version}", updateChecking: "Checking for updates…", updateIdle: "Not checked yet", updateUpToDate: "Up to date",
      updateAvailable: "New version v{version} available", updateAvailableShort: "New version v{version}", updateFailed: "Could not check for updates",
      updateCheck: "Check for updates", updateCheckBusy: "Checking…", updateOpenSource: "View version source ↗",
      updateHint: "This only detects versions; it never downloads or installs anything. Update through DSH plugin management or the market, or reinstall the latest version as described in the install guide.",
      updateNotesTitle: "Release notes", updateCheckedAt: "Last checked: {time}", updateLastKnown: "Last successful check: v{version} ({time})",
      manageDefaultDesc: "Current default channel: new sessions use it by default. You can test the connection, replace the key, or remove the channel below.",
      manageEnabledDesc: "Enabled: choose it directly from DSH's model menu. You can test the connection, replace the key, or remove the channel below.",
      manageDisabledDesc: "Saved but currently unavailable: the model source exists, but it has no usable API key or its route is not active. Replace the key or remove this channel.",
      manageRemoveHintCustom: "Removing deletes local credential {env} and provider route {routeId}. You can claim it again later.",
      manageRemoveHintNative: "Removing clears local credential {env}; the native deepseek-official route needs no llm-pi-ai entry.",
      manageNativeModelsNote: "The native DSH route follows the official model listing; these are the models currently available.",
      routeLabel: "Provider route", apiProtocolLabel: "Protocol", modelsLabel: "Models",
      removeTitle: "Remove {name}?", removeBodyCustom: "Local credential {env} and provider route {routeId} will be deleted. This channel's {count} models will disappear from the DSH model picker. You can claim it again later.",
      removeBodyNative: "Local credential {env} will be deleted. DSH's built-in deepseek-official route will stop working without the key. You can claim it again later.",
      removeDefaultNotice: "This is the current default channel. Removing it automatically moves new sessions to another available model.",
      toastOpenedOfficial: "Opened the official site in a new tab; follow the steps to claim a key", toastTestOk: "Connection OK · {ms} ms", toastTestFailed: "Connection test failed",
      toastDefaultSet: "Set {name} as default; new sessions will use {model}", toastDefaultSetEffort: "Set {name} as default; reasoning effort now uses the new model's default",
      toastRemoved: "Removed {name}; credentials and route cleaned up", toastRemovedMoved: "Removed {name}; default moved to {provider} / {model}",
      toastSaved: "Saved and enabled; no DSH restart needed", toastSavedWarn: "API key saved, but verification returned 429; model availability is not confirmed yet", toastRefreshed: "OpenRouter free list refreshed ({count} models); catalog quotas and dates are unchanged.", toastRefreshStale: "The OpenRouter free list could not be refreshed; using the built-in or previous list.", toastUseInDsh: "Ready — pick it from the model menu in the DSH composer",
      wizRoleCreate: "Setup wizard", wizRoleReplace: "Replace API key", wizRoleManage: "Channel management", wizRoleGuide: "Claim guide · generic",
      wizStep1: "Get a key", wizStep2: "Paste key", wizStep3: "Test", wizStep4: "Save",
      wiz1Title: "Get the free key from the official site first",
      wiz1Sub: "Follow the four steps below; it takes about {minutes} minutes. DSH never sees your account password — it only needs the API key you copy at the end.",
      wizClaimable: "Available allowance: ", wizThreshold: "Requirements: ", wizOverseas: " · needs access to an overseas network",
      wizGoApply: "Open the official page to claim", wizGoKeys: "Go directly to API keys ↗", wizApplyHint: "The official site opens in a new tab; come back here once you have the key.", wizAppliedHint: "Opened the official site in a new tab — tick I have the API key below to continue.",
      wizGenericSummary: "Site redesigned or cannot find the page? See the generic four steps",
      wizGotKey: "I have the API key", wizGotKeySub: "Tick to continue: paste key → test → save and enable", wizNextPaste: "Next: paste key →",
      wizGeneric1: "Open the official site, sign up / sign in with email or phone, and complete any requirements such as real-name verification", wizGeneric2: "Find API Keys / API 密钥 in the provider console", wizGeneric3: "Choose Create / New API Key and name it dsh", wizGeneric4: "Copy the key immediately — most platforms show it only once",
      wiz2TitleCreate: "Paste the API key here", wiz2TitleReplace: "Paste the new API key",
      wiz2Sub: "The key is stored only in DSH's local credential store, never uploaded to a DSH server; the wizard probes with it and verifies once more when saving.",
      wiz2CurrentKey: "Currently stored: ", wiz2SaveHint: "After saving, the UI and logs only show a masked value (for example {masked}).", wiz2KeyWarn: "{hint}; this key does not start with the expected prefix — make sure it belongs to this provider. You can still test it",
      wiz2GetKeyAgain: "No key yet? Open the official page again", wizPrev: "← Back", wizTestConnect: "Test connection →",
      wiz3Title: "Checking whether this key works", wiz3TitleFailed: "The probe did not pass",
      wiz3Sub: "We make one real request to the official endpoint with the temporary key you pasted; the key is not stored during probing. A failed probe normally stops the save. On a 429 you can retry, or explicitly choose Save unverified.",
      wizProbeFormat: "Check key format and length", wizProbeFormatDetail: "Format OK · {masked}", wizProbeRequest: "Send the test message 你好", wizProbePending: "Probing, usually a few seconds…",
      wizProbeOk: "Connection OK · {ms} ms", wizProbeModel: "Test model: {model}",
      wizPickModels: "Choose models to enable", wizPickModelsSub: "At least one; to change this list later, replace the key and save the channel again.",
      wizNativeModelsNote: "The native DSH route follows the official catalog, so models cannot be trimmed here; all of these become available after enabling.", wizImageTag: "Image",
      wizNextConfirm: "Next: review and enable →", wizRetryTest: "Test again", wizSaveUnverified: "Save unverified →", wizMasked: "Masked value: {masked}",
      wiz429Note: "The probe returned 429 (too many requests or the free allowance is temporarily exhausted), so the key and model are not confirmed yet. Retry later, or save now and test again under Models after the limit resets.",
      wiz4Title: "Review and enable", wiz4SubCreate: "After you choose Save and enable, the plugin writes your DSH configuration and hot-refreshes the model directory. The next request uses it — no DSH restart needed.", wiz4SubReplace: "After you choose Save new key, the plugin updates the credential and model list and hot-refreshes; the next request uses the new settings.",
      wiz4Cred: "Credential reference", wiz4CredSub: "→ DSH local credential store, on this machine only", wiz4Route: "Provider route", wiz4RouteSubCustom: "→ llm-pi-ai.providers", wiz4RouteSubNative: "→ built-in DSH adapter, not written to llm-pi-ai",
      wiz4BaseURL: "Endpoint", wiz4Models: "Models to enable", wiz4Effect: "Takes effect", wiz4EffectSub: "Hot-refreshes the model directory; the next request uses it, no DSH restart needed",
      wiz4DefaultTitle: "Make default model", wiz4DefaultOn: "New sessions use {model} automatically; switch later from the DSH model menu", wiz4DefaultOff: "Leave the default unchanged",
      wiz4MaskHint: "The UI and logs only show the masked value {masked}; the full key is written only to DSH's local credential store.", wizSaveEnable: "Save and enable", wizSaveNewKey: "Save new key", wizSavingTitle: "Writing DSH configuration…", wizSavingSub: "Keep this panel open; this usually takes about a second.", wizSavingWait: "Saving, please wait…", wizBackPrev: "← Back",
      wizDoneTitleCreate: "Enabled", wizDoneTitleReplace: "New key is active",
      wizDoneSubCreate: "No DSH restart needed. Open the model menu in the DSH composer and the new models are there.", wizDoneSubReplace: "The key and model list are updated; the next request uses the new settings.",
      wizDoneDefaultHint: "Default for new sessions: {model}", wizDoneWarningRate: "The API key was saved, but verification returned 429 (too many requests or the free allowance is temporarily exhausted), so model availability is not confirmed. Once the limit resets, choose Test connection under Models.",
      wizDoneGoUse: "Try it in a DSH chat →", wizDoneAnother: "Claim another channel", wizDoneStay: "Done, stay on this page",
      wizGuideTitle: "Claim the free allowance on the official site first", wizGuideSub: "Automatic testing and one-click setup for this channel are still being verified. You can claim a key on the official site now and come back once its preset is available.",
      wizGuideSoon: "This channel is marked Coming soon. Once its automatic setup preset is verified, the same four-step wizard as the featured channels will appear here.",
      warningDefaultSaved: "The model source and API key were saved, but the default could not be set. You can still select the model in DSH.", warningDefaultUnavailable: "The model source and API key were saved, but this environment cannot save a default. Select the model in DSH.",
      warningEffortReset: "After the default changed, the previous reasoning effort was reset to the new model's default. You can choose it again from the DSH model menu.",
      defaultReplacedNotice: "The previous default {from} is no longer on the latest free list, so the default moved to {to}.", defaultSetSuccess: "Set as the default for new sessions.", defaultSetSuccessWithEffort: "Set as the default for new sessions; reasoning effort now uses that model's default.",
      groupCnFree: "Direct in China · long-term free", groupCnFreeDesc: "Best first choice: long-term or periodically reset allowances with no payment",
      groupCnGrant: "Direct in China · sign-up grants", groupCnGrantDesc: "One-off free credit after registration / verification, valid for a limited time",
      groupGlobalFree: "Overseas · long-term free", groupGlobalFreeDesc: "Requires access to an overseas network; some need an overseas phone number",
      error: {
        key: {
          empty: "Paste your API key first.", too_long: "That API key is too long. Make sure you pasted only the key itself.", too_short: "The key is too short ({length} characters; at least 16 required). It may be incomplete.",
          characters: "The API key contains spaces, line breaks, or invisible characters. Copy the complete key again.", env_line: "This looks like a whole environment-variable line (NAME=value). Paste only the key after the equals sign.",
          quotes: "Remove the quotation marks around the key and try again.", bearer_prefix: "Paste only the key itself, without a Bearer prefix.",
        },
        invalid_key_format: "The API key format is not valid. Copy the complete key again.",
        invalid_key: "The API key is invalid or has expired. The provider did not accept it.",
        forbidden: "The key was rejected or lacks permission for this model. It may be invalid, the service or real-name verification may be incomplete, or the account may lack free quota.",
        rate_limited: "The provider returned 429: too many requests or the free allowance is temporarily exhausted, so verification has not completed.",
        privacy_required: "OpenRouter requires free endpoints to be allowed first. Open privacy settings and allow free endpoints that may train on inputs and publish prompts. This shares request data, so keep sensitive content away from free endpoints.",
        region_unsupported: "This service is not available from your region or network. Try another network or free channel.",
        model_unavailable: "This model is unavailable right now (it may be retired, require activation, or be unavailable to your account).", model_not_free: "The selected model is no longer on OpenRouter's free list. Refresh the list and choose another model.",
        model_not_available: "The selected model is not in this channel's current free list. Choose again.", models_required: "Choose at least one model to enable.", model_required: "Choose a model first.",
        payment_required: "This model needs paid credit, or the account has an issue. Make sure it is free and check the provider account.", endpoint_not_found: "The official endpoint could not be found. It may have changed; try later or choose another channel.",
        request_rejected: "The official endpoint rejected this test. Check that the key and model match and that the model service is activated.", provider_rejected: "The provider rejected the request. Try again shortly.", provider_unavailable: "The provider is temporarily unavailable. Try again shortly.",
        provider_error: "The official endpoint returned something we could not recognize. Try again shortly.", network_error: "Could not reach the official endpoint. Check your network; if the service is unavailable in your region, try another channel.",
        timeout: "The platform did not respond in time. This is usually a network problem or a channel that needs overseas network access.", config_unavailable: "The matching DSH model adapter is unavailable in this profile, so automatic setup cannot continue.",
        config_failed: "Writing the DSH model configuration failed. Nothing was saved.", route_inactive: "The model source did not activate, so the change was rolled back. Nothing was saved.", credential_failed: "Saving the API key failed. The change was rolled back and nothing was connected.",
        rollback_failed: "Saving failed and automatic rollback did not finish. Open DSH Settings → Models and check the model source and API key.", default_unavailable: "This environment cannot save a default model.", default_save_failed: "Saving the default model failed.",
        not_connected: "This channel is not connected yet. Finish its setup wizard first.", model_not_configured: "This model is not in the connected model list. Save the channel again.", unknown_provider: "This model provider is not recognized.", unsupported_channel: "Automatic setup is not supported for this channel yet.",
        bad_request: "The request format is invalid. Please try again.", bad_origin: "The request origin check failed, so the operation was refused.", auth_error: "DSH could not authenticate this local request. Refresh the page and try again.", cancelled: "The operation was cancelled.", internal_error: "The plugin hit an internal error. Please try again.", unknown: "The operation failed. Please try again.",
        providerDetail: "Provider response: {detail}", key_missing: "The connected channel has no usable API key. Enter it again.", no_fallback_default: "No other default model is available after removal, so removal was cancelled. Set another default in DSH Settings → Models first.",
        default_switch_failed: "Switching the default failed, so removal was cancelled and the previous configuration was restored.", credential_remove_failed: "Cleaning up the credential failed, so the previous configuration was restored.", externally_managed: "The API key is still supplied by the ambient environment, so removal was cancelled and the previous configuration was restored. Remove it from the environment and refresh.",
        update_source_unavailable: "Could not check for updates: version information on GitHub is unavailable. Check your network or proxy and try again.",
      },
      probe: {
        invalid_key: { title: "Invalid or expired key", desc: "The platform did not accept this API key. Common causes: the key was copied incompletely, deleted in the console, or belongs to a different provider.", tip1: "Copy the complete key again (no leading or trailing spaces)", tip2: "Confirm you saved / enabled the key after creating it", tip3: "Delete and recreate it in the console, name it dsh, and try again", hint: "Try another key — usually takes 30 seconds." },
        forbidden: { title: "Key rejected or lacks permission for this model", desc: "Common causes: the key is invalid, the model service or real-name verification is incomplete, the account lacks free quota, or the network is restricted by the channel.", tip1: "Confirm the key is complete, valid, and saved / enabled", tip2: "Complete real-name verification or activate the service on the official site", tip3: "Confirm the account has free quota for this model, or try another free channel", hint: "After activating it on the official site, try again — or switch channels." },
        rate_limited: { title: "Temporarily rate limited; verification is incomplete", desc: "The provider returned 429 (too many requests or the free allowance is temporarily exhausted), so this probe cannot confirm the key. It may be temporary, or it may relate to the key or its allowance.", tip1: "Wait a few minutes and choose Test again", tip2: "Free tiers often have per-minute / daily limits (see the channel card)", tip3: 'If you need to save now, choose Save unverified and test again under Models later', hint: "An unverified configuration stays marked while this DSH process runs and clears after a successful retest." },
        timeout: { title: "The platform did not respond in time", desc: "Usually the network is blocked, or this channel requires access to an overseas network.", tip1: "Domestic channels normally work directly; check your local network first", tip2: "If a proxy is enabled, try disabling it or changing the node", tip3: "Gemini / Groq / OpenRouter and other overseas channels need overseas network access", hint: "Without overseas access, choose a domestic direct channel first." },
        privacy: { title: "Allow OpenRouter's free endpoints first", desc: "OpenRouter's free endpoints require the account to allow certain data policies. Enable free endpoints that may train on requests and publish prompts in privacy settings. This shares request data, so do not send sensitive content.", tip1: "Open OpenRouter privacy settings", tip2: "Enable the free-endpoint training / prompt-publication options", tip3: "Return here and test again", hint: "It usually takes effect immediately." },
        generic: { title: "This probe did not pass", desc: "The platform did not return a usable result. Check the provider response below for details.", tip1: "Confirm the key matches the selected channel and was copied completely", tip2: "Confirm the model / service is activated for the account", tip3: "Try again later or choose another free channel", hint: "If it still fails, switch to another channel for now." },
      },
    };

    const ERROR_CODES = new Set([
      'invalid_key_format', 'invalid_key', 'forbidden', 'rate_limited', 'privacy_required', 'region_unsupported',
      'model_unavailable', 'model_not_free', 'model_not_available', 'models_required', 'model_required', 'payment_required',
      'endpoint_not_found', 'request_rejected', 'provider_rejected', 'provider_unavailable', 'provider_error', 'network_error',
      'timeout', 'config_unavailable', 'config_failed', 'route_inactive', 'credential_failed', 'rollback_failed',
      'default_unavailable', 'default_save_failed', 'not_connected', 'model_not_configured', 'unknown_provider',
      'unsupported_channel', 'bad_request', 'bad_origin', 'auth_error', 'cancelled', 'internal_error', 'unknown',
      'key_missing', 'no_fallback_default', 'default_switch_failed', 'credential_remove_failed', 'externally_managed',
      'update_source_unavailable',
    ]);
    const KEY_REASONS = new Set(['empty', 'too_long', 'too_short', 'characters', 'env_line', 'quotes', 'bearer_prefix']);
    const PROBE_CATEGORIES = ['invalid_key', 'forbidden', 'rate_limited', 'timeout', 'privacy', 'generic'];

    const overlayStore = {
      open: false,
      listeners: new Set(),
      subscribe: (listener) => { overlayStore.listeners.add(listener); return () => { overlayStore.listeners.delete(listener); }; },
      getSnapshot: () => overlayStore.open,
      setOpen(value) {
        if (overlayStore.open === value) return;
        overlayStore.open = value;
        for (const listener of [...overlayStore.listeners]) listener();
      },
    };

    const CSS = `
      .fm-app, .fm-app * { box-sizing: border-box; }
      .fm-app { color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; display: flex; flex-direction: column; min-height: 0; min-width: 0; }
      .fm-app h1, .fm-app h2, .fm-app h3, .fm-app p { margin: 0; }
      .fm-app button, .fm-app input, .fm-app select { font: inherit; }
      .fm-app a { color: inherit; }
      .fm-app a.fm-btn { color: var(--dsw-alias-label-primary); }
      .fm-app a.fm-btn-primary, .fm-app a.fm-btn-danger-solid { color: var(--dsw-alias-bg-base); }
      .fm-app a.fm-btn-primary:hover:not(:disabled), .fm-app a.fm-btn-danger-solid:hover:not(:disabled) { color: var(--dsw-alias-bg-base); }
      .fm-app .fm-topbar, .fm-app .fm-content, .fm-app .fm-drawer, .fm-app .fm-confirm, .fm-app .fm-toast { font-family: inherit; }
      .fm-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
      .fm-topbar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; padding: 12px 20px; border-bottom: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); flex: 0 0 auto; }
      .fm-brand { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1 1 300px; }
      .fm-brand-mark { width: 34px; height: 34px; border-radius: 11px; display: inline-flex; align-items: center; justify-content: center; background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); flex: none; }
      .fm-brand-text { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
      .fm-title { font-size: 17px; line-height: 1.25; font-weight: 700; letter-spacing: -0.01em; }
      .fm-sub { font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .fm-tabs { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; order: 3; flex: 1 1 100%; padding-top: 2px; }
      .fm-tab { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 5px 11px; border-radius: 9px; border: 1px solid transparent; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 13px; font-weight: 600; cursor: pointer; white-space: nowrap; }
      .fm-tab:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, transparent); color: var(--dsw-alias-label-primary); }
      .fm-tab-on { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
      .fm-tab-badge { display: inline-flex; align-items: center; font-size: 11px; font-weight: 700; padding: 1px 7px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); border: 1px solid var(--dsw-alias-border-l1); }
      .fm-tab-badge-hot { background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); border-color: var(--dsw-alias-brand-primary); }
      .fm-top-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; margin-left: auto; }
      .fm-content { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 20px 22px 34px; display: flex; flex-direction: column; gap: 16px; }
      .fm-embed { width: 100%; max-width: 1240px; margin: 0 auto; padding: 2px 0 28px; min-width: 0; }
      .fm-embed .fm-app { height: auto; min-height: 540px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; overflow: hidden; background: var(--dsw-alias-bg-base); }
      .fm-embed .fm-content { overflow: visible; }
      .fm-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 34px; padding: 6px 13px; border-radius: 9px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); text-decoration: none; font-size: 13px; font-weight: 600; line-height: 1.2; cursor: pointer; transition: background-color 120ms ease, border-color 120ms ease; white-space: nowrap; flex: none; }
      .fm-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, var(--dsw-alias-bg-layer-1)); border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 24%, transparent); }
      .fm-btn:focus-visible, .fm-tab:focus-visible, .fm-chip:focus-visible, .fm-icon-btn:focus-visible, .fm-close:focus-visible, .fm-checkrow:focus-visible, .fm-modelrow:focus-visible, .fm-input:focus-visible, .fm-eye:focus-visible, .fm-sidebar-btn:focus-visible, .fm-link:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .fm-btn:disabled { opacity: 0.55; cursor: default; }
      .fm-btn-primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
      .fm-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 88%, var(--dsw-alias-bg-base)); border-color: var(--dsw-alias-brand-primary); }
      .fm-btn-soft { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, var(--dsw-alias-bg-layer-1)); }
      .fm-btn-ghost { background: transparent; border-color: transparent; }
      .fm-btn-white { background: var(--dsw-alias-bg-layer-1); }
      .fm-btn-danger { background: transparent; border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 36%, var(--dsw-alias-border-l2)); color: var(--dsw-alias-label-primary); }
      .fm-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1)); border-color: var(--dsw-alias-state-error-primary); }
      .fm-btn-danger-solid { background: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-bg-base); }
      .fm-btn-sm { min-height: 30px; padding: 5px 10px; border-radius: 8px; font-size: 12px; }
      .fm-btn-lg { min-height: 38px; padding: 8px 15px; border-radius: 10px; font-size: 13.5px; }
      .fm-link { display: inline-flex; align-items: center; gap: 4px; color: var(--dsw-alias-label-primary); text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--dsw-alias-label-primary) 35%, transparent); text-underline-offset: 3px; font-size: 12px; cursor: pointer; background: transparent; border: 0; padding: 0; }
      .fm-link:hover { text-decoration-color: currentColor; }
      .fm-link-muted { color: var(--dsw-alias-label-secondary); }
      .fm-spinner { width: 14px; height: 14px; border-radius: 50%; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-label-primary); display: inline-block; animation: fm-spin 0.8s linear infinite; flex: none; }
      @keyframes fm-spin { to { transform: rotate(360deg); } }
      .fm-pill { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 700; line-height: 1.5; border-radius: 999px; padding: 2px 8px; white-space: nowrap; border: 1px solid transparent; text-decoration: none; flex: none; }
      .fm-pill-accent { background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
      .fm-pill-green { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 38%, transparent); }
      .fm-pill-amber { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent); }
      .fm-pill-red { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 38%, transparent); }
      .fm-pill-blue { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
      .fm-pill-idle, .fm-pill-grey { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); border-color: var(--dsw-alias-border-l1); }
      .fm-update-pill { cursor: pointer; font-family: inherit; appearance: none; transition: background-color 150ms ease, border-color 150ms ease, transform 150ms ease; }
      .fm-update-pill:hover { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, var(--dsw-alias-bg-layer-1)); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 52%, transparent); }
      .fm-update-pill:active { transform: scale(.97); }
      .fm-update-pill:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .fm-logo { display: inline-flex; align-items: center; justify-content: center; flex: none; font-weight: 800; letter-spacing: .2px; line-height: 1; user-select: none; }
      .fm-hero { display: flex; align-items: stretch; justify-content: space-between; gap: 18px; flex-wrap: wrap; padding: 18px 20px; border-radius: 16px; border: 1px solid var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, var(--dsw-alias-bg-layer-1)); }
      .fm-hero-main { flex: 1 1 420px; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
      .fm-hero-title { font-size: 18px; font-weight: 700; line-height: 1.35; }
      .fm-hero-body { font-size: 13px; color: var(--dsw-alias-label-secondary); max-width: 760px; overflow-wrap: anywhere; }
      .fm-hero-meta { display: flex; flex-wrap: wrap; gap: 6px 10px; margin-top: 2px; font-size: 12px; color: var(--dsw-alias-label-secondary); align-items: center; }
      .fm-stats { display: flex; align-items: stretch; gap: 8px; flex-wrap: wrap; align-self: center; }
      .fm-stat { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-width: 82px; padding: 10px 12px; border-radius: 12px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); }
      .fm-stat b { font-size: 21px; line-height: 1.15; }
      .fm-stat span { font-size: 11px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
      .fm-filters { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
      .fm-chips { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; flex: 1 1 auto; min-width: 0; }
      .fm-chip { display: inline-flex; align-items: center; gap: 6px; min-height: 30px; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap; }
      .fm-chip:hover { color: var(--dsw-alias-label-primary); border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 24%, transparent); }
      .fm-chip-on { background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); border-color: var(--dsw-alias-brand-primary); }
      .fm-chip small { font-size: 11px; opacity: .8; font-weight: 600; }
      .fm-search { display: flex; align-items: center; gap: 6px; min-width: 220px; flex: 1 1 260px; max-width: 360px; margin-left: auto; padding: 0 10px; height: 34px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); }
      .fm-search input { flex: 1 1 auto; min-width: 0; border: 0; outline: none; background: transparent; color: var(--dsw-alias-label-primary); font-size: 13px; padding: 0; }
      .fm-search input::placeholder { color: var(--dsw-alias-label-secondary); opacity: .9; }
      .fm-section-head { display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px 10px; margin-top: 2px; }
      .fm-section-head b { font-size: 13.5px; }
      .fm-section-head span { font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .fm-count { margin-left: auto; font-size: 12px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
      .fm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(282px, 1fr)); gap: 14px; align-items: stretch; }
      .fm-card { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 15px 16px; border-radius: 14px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
      .fm-card-enabled { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 38%, var(--dsw-alias-border-l2)); }
      .fm-card-def { border-color: var(--dsw-alias-brand-primary); }
      .fm-card-head { display: flex; align-items: flex-start; gap: 10px; min-width: 0; }
      .fm-card-title-wrap { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; gap: 2px; }
      .fm-card-title { font-size: 14px; font-weight: 700; line-height: 1.35; overflow-wrap: anywhere; }
      .fm-card-sub { font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .fm-card-pills { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex: none; }
      .fm-quota { display: flex; align-items: flex-start; gap: 6px; font-size: 12.5px; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
      .fm-quota svg { flex: none; margin-top: 2px; color: var(--dsw-alias-label-secondary); }
      .fm-model-chips { display: flex; flex-wrap: wrap; gap: 5px; }
      .fm-mchip { display: inline-flex; align-items: center; gap: 4px; min-height: 22px; padding: 2px 7px; border-radius: 7px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-primary); font-size: 11.5px; line-height: 1.2; overflow-wrap: anywhere; }
      .fm-card-meta { display: flex; flex-wrap: wrap; gap: 5px 12px; font-size: 11.5px; color: var(--dsw-alias-label-secondary); align-items: center; }
      .fm-card-meta span { display: inline-flex; align-items: center; gap: 4px; }
      .fm-caveat { display: flex; align-items: flex-start; gap: 6px; font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; line-height: 1.5; }
      .fm-caveat svg { flex: none; margin-top: 2px; }
      .fm-card-foot { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin-top: auto; padding-top: 4px; }
      .fm-spacer { flex: 1 1 auto; min-width: 4px; }
      .fm-watch { display: flex; flex-direction: column; border-radius: 14px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
      .fm-wrow { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 11px 15px; border-bottom: 1px solid var(--dsw-alias-border-l1); font-size: 12px; }
      .fm-wrow:last-child { border-bottom: 0; }
      .fm-wrow b { font-size: 13px; }
      .fm-wrow-main { min-width: 0; }
      .fm-wrow-note { color: var(--dsw-alias-label-secondary); margin-top: 2px; line-height: 1.55; overflow-wrap: anywhere; }
      .fm-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; padding: 30px 16px; border-radius: 14px; border: 1px dashed var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); text-align: center; font-size: 12.5px; }
      .fm-empty-title { font-weight: 700; color: var(--dsw-alias-label-primary); font-size: 13.5px; }
      .fm-banner { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; padding: 16px 18px; border-radius: 16px; border: 1px solid var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, var(--dsw-alias-bg-layer-1)); }
      .fm-banner-main { flex: 1 1 460px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .fm-banner h2 { font-size: 16px; font-weight: 700; line-height: 1.35; }
      .fm-banner p { font-size: 12.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .fm-prov-list { display: flex; flex-direction: column; gap: 10px; }
      .fm-prov { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px; border-radius: 14px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); min-width: 0; }
      .fm-prov-off { background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 55%, var(--dsw-alias-bg-layer-1)); }
      .fm-prov-top { display: flex; align-items: flex-start; gap: 10px; min-width: 0; flex-wrap: wrap; }
      .fm-prov-name { font-size: 14px; font-weight: 700; display: flex; align-items: center; flex-wrap: wrap; gap: 6px; overflow-wrap: anywhere; }
      .fm-prov-sub { font-size: 11.5px; color: var(--dsw-alias-label-secondary); margin-top: 1px; overflow-wrap: anywhere; }
      .fm-kv { display: grid; grid-template-columns: 86px minmax(0, 1fr); gap: 5px 12px; font-size: 12px; align-items: start; }
      .fm-kv .fm-k { color: var(--dsw-alias-label-secondary); white-space: nowrap; }
      .fm-kv .fm-v { min-width: 0; overflow-wrap: anywhere; }
      .fm-prov-foot { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
      .fm-code { font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace; font-size: 11.5px; overflow-wrap: anywhere; }
      .fm-callout { display: flex; align-items: flex-start; gap: 8px; padding: 10px 12px; border-radius: 11px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); font-size: 12.5px; overflow-wrap: anywhere; }
      .fm-callout svg { flex: none; margin-top: 2px; }
      .fm-callout-info { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, var(--dsw-alias-bg-layer-1)); }
      .fm-callout-green { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 7%, var(--dsw-alias-bg-layer-1)); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 34%, var(--dsw-alias-border-l1)); }
      .fm-callout-amber { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, var(--dsw-alias-bg-layer-1)); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 36%, var(--dsw-alias-border-l1)); }
      .fm-callout-red { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 6%, var(--dsw-alias-bg-layer-1)); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 34%, var(--dsw-alias-border-l1)); }
      .fm-callout-grey { background: var(--dsw-alias-bg-layer-2); }
      .fm-update-card-new { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 38%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 4%, var(--dsw-alias-bg-layer-1)); }
      .fm-release-notes { margin: 0; padding: 10px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 11.5px; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; max-height: 200px; overflow: auto; }
      .fm-feedback { display: flex; align-items: flex-start; gap: 8px; padding: 10px 12px; border-radius: 11px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); font-size: 12.5px; overflow-wrap: anywhere; }
      .fm-feedback > svg { flex: none; margin-top: 2px; }
      .fm-feedback-body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .fm-feedback-title { font-weight: 700; }
      .fm-feedback-detail { font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .fm-feedback-error { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 34%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 6%, var(--dsw-alias-bg-layer-1)); }
      .fm-feedback-error > svg { color: var(--dsw-alias-state-error-primary); }
      .fm-feedback-warning { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 36%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 7%, var(--dsw-alias-bg-layer-1)); }
      .fm-feedback-success { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 34%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 6%, var(--dsw-alias-bg-layer-1)); }
      .fm-feedback-info { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, var(--dsw-alias-bg-layer-1)); }
      .fm-feedback-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 2px; }
      .fm-loading { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 56px 16px; color: var(--dsw-alias-label-secondary); text-align: center; flex: 1 1 auto; }
      .fm-backdrop { position: fixed; inset: 0; z-index: 2000; display: flex; align-items: center; justify-content: center; padding: 18px; background: color-mix(in srgb, var(--dsw-alias-state-idle-primary) 62%, transparent); overscroll-behavior: contain; font-family: inherit; }
      .fm-modal { position: relative; width: min(1240px, calc(100vw - 36px)); height: min(92vh, 920px); height: min(92dvh, 920px); max-height: min(92vh, 920px); max-height: min(92dvh, 920px); display: flex; flex-direction: column; border-radius: 18px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); overflow: hidden; outline: none; }
      .fm-modal > .fm-app { flex: 1 1 auto; height: auto; }
      .fm-close { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 9px; border: 1px solid transparent; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; flex: none; }
      .fm-close:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
      .fm-drawer-scrim { position: fixed; inset: 0; z-index: 2100; background: color-mix(in srgb, var(--dsw-alias-state-idle-primary) 55%, transparent); }
      .fm-drawer { position: fixed; top: 0; right: 0; bottom: 0; z-index: 2160; width: min(520px, 100vw); max-width: 100vw; display: flex; flex-direction: column; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); border-left: 1px solid var(--dsw-alias-border-l2); outline: none; }
      .fm-drawer-head { flex: none; display: flex; align-items: flex-start; gap: 11px; padding: 17px 18px 14px; border-bottom: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
      .fm-drawer-title-wrap { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; gap: 2px; }
      .fm-drawer-title { font-size: 15px; font-weight: 700; line-height: 1.35; overflow-wrap: anywhere; }
      .fm-drawer-sub { font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .fm-drawer-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 16px 18px 22px; display: flex; flex-direction: column; gap: 13px; overscroll-behavior: contain; }
      .fm-drawer-foot { flex: none; display: flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding: 12px 18px; border-top: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
      .fm-stepper { display: flex; align-items: center; gap: 4px; padding: 10px 16px; background: var(--dsw-alias-bg-layer-1); border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; overflow: hidden; }
      .fm-step { display: flex; align-items: center; gap: 5px; flex: 1 1 0; min-width: 0; font-size: 11.5px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
      .fm-step-n { width: 20px; height: 20px; border-radius: 50%; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); display: inline-flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; color: var(--dsw-alias-label-secondary); flex: none; }
      .fm-step-label { overflow: hidden; text-overflow: ellipsis; }
      .fm-step-on { color: var(--dsw-alias-label-primary); font-weight: 700; }
      .fm-step-on .fm-step-n { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
      .fm-step-done { color: var(--dsw-alias-label-primary); }
      .fm-step-done .fm-step-n { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, transparent); }
      .fm-step-line { flex: none; width: 12px; height: 1px; background: var(--dsw-alias-border-l2); }
      .fm-dw-title { font-size: 15px; line-height: 1.4; font-weight: 700; margin: 0; }
      .fm-dw-sub { font-size: 12.5px; color: var(--dsw-alias-label-secondary); margin: 0; overflow-wrap: anywhere; }
      .fm-apply-box { display: flex; flex-direction: column; gap: 9px; padding: 12px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
      .fm-apply-meta { font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .fm-apply-meta b { color: var(--dsw-alias-label-primary); }
      .fm-apply-actions { display: flex; flex-wrap: wrap; gap: 8px; }
      .fm-guide-list { display: flex; flex-direction: column; gap: 7px; }
      .fm-g-item { display: flex; align-items: flex-start; gap: 8px; font-size: 12.5px; overflow-wrap: anywhere; }
      .fm-g-no { width: 21px; height: 21px; border-radius: 50%; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; color: var(--dsw-alias-label-secondary); flex: none; margin-top: 1px; }
      .fm-details { font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .fm-details summary { cursor: pointer; font-weight: 600; color: var(--dsw-alias-label-primary); padding: 2px 0; }
      .fm-details-body { margin-top: 8px; display: flex; flex-direction: column; gap: 7px; }
      .fm-checkrow { display: flex; align-items: flex-start; gap: 9px; width: 100%; text-align: left; padding: 10px 11px; border-radius: 11px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); cursor: pointer; }
      .fm-checkrow:hover { border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 26%, transparent); }
      .fm-checkrow-on { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, var(--dsw-alias-bg-layer-1)); }
      .fm-cbx { width: 17px; height: 17px; border-radius: 5px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-bg-base); display: inline-flex; align-items: center; justify-content: center; flex: none; margin-top: 1px; }
      .fm-checkrow-on .fm-cbx { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
      .fm-check-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1 1 auto; }
      .fm-check-title { font-size: 12.5px; font-weight: 700; }
      .fm-check-sub { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
      .fm-field-wrap { display: flex; align-items: center; gap: 6px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-base); padding: 0 8px 0 0; min-height: 38px; }
      .fm-field-wrap:focus-within { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .fm-field-err { border-color: var(--dsw-alias-state-error-primary); }
      .fm-field-warn { border-color: var(--dsw-alias-state-warn-primary); }
      .fm-input { flex: 1 1 auto; min-width: 0; height: 36px; border: 0; outline: none; background: transparent; color: var(--dsw-alias-label-primary); padding: 0 10px; font-size: 13px; }
      .fm-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: .9; }
      .fm-eye { width: 30px; height: 30px; border: 0; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex: none; }
      .fm-eye:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
      .fm-model-list { display: flex; flex-direction: column; gap: 7px; }
      .fm-modelrow { display: flex; align-items: center; gap: 9px; width: 100%; text-align: left; padding: 9px 10px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); cursor: pointer; }
      .fm-modelrow:hover { border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 26%, transparent); }
      .fm-modelrow-on { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, var(--dsw-alias-bg-layer-1)); }
      .fm-modelrow:disabled { cursor: default; opacity: .8; }
      .fm-modelrow-main { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; gap: 1px; }
      .fm-mname { font-size: 12.5px; font-weight: 600; overflow-wrap: anywhere; }
      .fm-mid { font-size: 11px; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Consolas, monospace; overflow-wrap: anywhere; }
      .fm-mtags { display: inline-flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; flex: none; }
      .fm-probes { display: flex; flex-direction: column; gap: 7px; }
      .fm-probe { display: flex; align-items: flex-start; gap: 8px; padding: 10px 11px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
      .fm-probe-ic { width: 18px; height: 18px; flex: none; display: inline-flex; align-items: center; justify-content: center; color: var(--dsw-alias-label-secondary); }
      .fm-probe-ok .fm-probe-ic { color: var(--dsw-alias-state-success-primary); }
      .fm-probe-fail .fm-probe-ic { color: var(--dsw-alias-state-error-primary); }
      .fm-probe-main { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; gap: 2px; }
      .fm-probe-title { font-size: 12.5px; font-weight: 600; overflow-wrap: anywhere; }
      .fm-probe-detail { font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .fm-sum { display: flex; flex-direction: column; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
      .fm-sum-row { display: flex; gap: 10px; padding: 9px 11px; border-bottom: 1px solid var(--dsw-alias-border-l1); font-size: 12px; align-items: flex-start; }
      .fm-sum-row:last-child { border-bottom: 0; }
      .fm-sum-k { flex: 0 0 86px; color: var(--dsw-alias-label-secondary); }
      .fm-sum-v { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 3px; overflow-wrap: anywhere; }
      .fm-sum-ss { font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .fm-switchrow { display: flex; align-items: flex-start; gap: 10px; }
      .fm-switch { width: 38px; height: 22px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); position: relative; cursor: pointer; flex: none; margin-top: 1px; padding: 0; }
      .fm-switch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l2); transition: transform 120ms ease; }
      .fm-switch-on { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
      .fm-switch-on::after { transform: translateX(16px); border-color: var(--dsw-alias-brand-primary); }
      .fm-switchrow-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .fm-switchrow-title { font-size: 12.5px; font-weight: 700; }
      .fm-switchrow-sub { font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .fm-done { display: flex; flex-direction: column; align-items: center; gap: 9px; text-align: center; padding: 14px 0 4px; }
      .fm-done-ic { width: 54px; height: 54px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, var(--dsw-alias-bg-layer-1)); border: 1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 38%, transparent); color: var(--dsw-alias-label-primary); }
      .fm-done h2 { font-size: 18px; font-weight: 700; }
      .fm-done p { max-width: 380px; font-size: 12.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .fm-mini-sel { display: inline-flex; align-items: center; gap: 7px; max-width: 100%; padding: 6px 10px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); font-size: 12.5px; font-weight: 600; overflow-wrap: anywhere; }
      .fm-done-acts { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; margin-top: 3px; }
      .fm-saving { display: flex; flex-direction: column; align-items: center; gap: 9px; padding: 24px 8px; text-align: center; }
      .fm-confirm-scrim { position: fixed; inset: 0; z-index: 2200; display: flex; align-items: center; justify-content: center; padding: 16px; background: color-mix(in srgb, var(--dsw-alias-state-idle-primary) 55%, transparent); }
      .fm-confirm { width: min(460px, 100%); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); overflow-y: auto; padding: 18px 18px 16px; border-radius: 16px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); display: flex; flex-direction: column; gap: 11px; outline: none; }
      .fm-confirm-title { font-size: 16px; font-weight: 700; }
      .fm-confirm-body { font-size: 12.5px; color: var(--dsw-alias-label-secondary); line-height: 1.7; overflow-wrap: anywhere; }
      .fm-confirm-actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; margin-top: 2px; }
      .fm-toast { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); z-index: 2300; display: flex; align-items: center; gap: 7px; max-width: min(560px, calc(100vw - 28px)); padding: 9px 14px; border-radius: 11px; background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); font-size: 12.5px; font-weight: 600; overflow-wrap: anywhere; }
      .fm-toast-warn, .fm-toast-error { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); border: 1px solid var(--dsw-alias-border-l2); }
      .fm-footnote { padding: 10px 22px 12px; border-top: 1px solid var(--dsw-alias-border-l1); font-size: 11.5px; color: var(--dsw-alias-label-secondary); display: flex; flex-wrap: wrap; gap: 4px 12px; background: var(--dsw-alias-bg-layer-1); flex: none; }
      .fm-sidebar-btn { display: inline-flex; align-items: center; gap: 8px; box-sizing: border-box; min-height: 32px; padding: 5px 8px; border-radius: 9px; border: 1px solid transparent; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; font: inherit; font-size: 13px; font-weight: 500; line-height: 1.2; }
      .fm-sidebar-btn:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, transparent); color: var(--dsw-alias-label-primary); }
      .fm-sidebar-wide { width: 100%; justify-content: flex-start; }
      .fm-sidebar-rail { width: 34px; height: 34px; min-height: 34px; padding: 0; justify-content: center; }
      .fm-sidebar-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      /* Motion: short transform/opacity animations only; colors remain theme tokens. */
      .fm-btn { transition: background-color 150ms cubic-bezier(.2,.8,.2,1), border-color 150ms cubic-bezier(.2,.8,.2,1), color 150ms cubic-bezier(.2,.8,.2,1), transform 150ms cubic-bezier(.2,.8,.2,1); }
      .fm-btn:active:not(:disabled) { transform: scale(.97); }
      .fm-tab, .fm-chip, .fm-sidebar-btn, .fm-checkrow, .fm-modelrow, .fm-search, .fm-field-wrap { transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease, box-shadow 150ms ease, transform 150ms ease; }
      .fm-tab:active, .fm-chip:active, .fm-sidebar-btn:active { transform: scale(.97); }
      .fm-close, .fm-eye { transition: background-color 150ms ease, color 150ms ease, transform 150ms ease, border-color 150ms ease; }
      .fm-close svg { transition: transform 200ms cubic-bezier(.2,.8,.2,1); }
      .fm-close:active:not(:disabled), .fm-eye:active { transform: scale(.92); }
      .fm-link { transition: color 150ms ease, text-decoration-color 150ms ease; }
      .fm-link:hover { color: var(--dsw-alias-label-primary); }
      .fm-search:focus-within { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); }
      .fm-field-wrap:focus-within { box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent); }
      .fm-card, .fm-prov { transition: transform 180ms cubic-bezier(.2,.8,.2,1), border-color 160ms ease, background-color 160ms ease, box-shadow 180ms ease; }
      .fm-wrow { transition: background-color 150ms ease; }
      .fm-switch { transition: background-color 160ms ease, border-color 160ms ease; }
      .fm-switch::after { transition: transform 170ms cubic-bezier(.2,.8,.2,1), background-color 160ms ease, border-color 160ms ease; }
      .fm-cbx { transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease; }
      .fm-cbx svg, .fm-step-n svg { animation: fm-check-in 140ms ease-out both; }
      .fm-step-n { transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease, transform 160ms ease; }
      .fm-step-on .fm-step-n { transform: scale(1.06); }
      .fm-card .fm-pill, .fm-prov .fm-pill, .fm-drawer .fm-pill { animation: fm-pop 180ms cubic-bezier(.2,.8,.2,1) both; }
      .fm-feedback { animation: fm-feedback-in 190ms cubic-bezier(.2,.8,.2,1) both; }
      .fm-done-ic { animation: fm-pop 280ms cubic-bezier(.2,.9,.3,1.15) both; }
      .fm-done-ic svg { animation: fm-check-in 200ms 80ms ease-out both; }
      .fm-toast { animation: fm-toast-in 200ms cubic-bezier(.2,.8,.2,1) both; }
      .fm-toast-leaving { animation: fm-toast-out 130ms cubic-bezier(.4,0,1,1) both; pointer-events: none; }
      .fm-backdrop { animation: fm-scrim-in 180ms ease-out both; }
      .fm-modal { animation: fm-modal-in 240ms cubic-bezier(.2,.8,.2,1) both; }
      .fm-backdrop.fm-closing { animation: fm-scrim-out 160ms cubic-bezier(.4,0,1,1) both; }
      .fm-backdrop.fm-closing .fm-modal { animation: fm-modal-out 160ms cubic-bezier(.4,0,1,1) both; pointer-events: none; }
      .fm-drawer-scrim { animation: fm-scrim-in 180ms ease-out both; }
      .fm-drawer { animation: fm-drawer-in 250ms cubic-bezier(.2,.8,.2,1) both; }
      .fm-drawer.fm-closing { animation: fm-drawer-out 180ms cubic-bezier(.4,0,1,1) both; pointer-events: none; }
      .fm-drawer-scrim.fm-closing { animation: fm-scrim-out 170ms cubic-bezier(.4,0,1,1) both; }
      .fm-confirm-scrim { animation: fm-scrim-in 160ms ease-out both; }
      .fm-confirm { animation: fm-confirm-in 200ms cubic-bezier(.2,.8,.2,1) both; }
      .fm-confirm.fm-closing { animation: fm-confirm-out 140ms cubic-bezier(.4,0,1,1) both; pointer-events: none; }
      .fm-confirm-scrim.fm-closing { animation: fm-scrim-out 140ms cubic-bezier(.4,0,1,1) both; }
      .fm-view { display: flex; flex-direction: column; gap: 16px; min-width: 0; animation: fm-view-in 220ms cubic-bezier(.2,.8,.2,1) both; }
      .fm-step-panel { display: flex; flex-direction: column; gap: 13px; min-width: 0; animation: fm-pane-in 190ms cubic-bezier(.2,.8,.2,1) both; }
      @media (hover: hover) {
        .fm-btn:hover:not(:disabled) { transform: translateY(-1px); }
        .fm-card:hover, .fm-prov:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, var(--dsw-alias-border-l2)); box-shadow: 0 10px 24px color-mix(in srgb, var(--dsw-alias-state-idle-primary) 14%, transparent); }
        .fm-wrow:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 3%, transparent); }
        .fm-close:hover:not(:disabled) svg { transform: rotate(90deg); }
      }
      .fm-btn:hover:active:not(:disabled) { transform: scale(.97); }
      @keyframes fm-scrim-in { from { opacity: 0; } to { opacity: 1; } }
      @keyframes fm-scrim-out { to { opacity: 0; } }
      /* Keep transforms off the modal itself: a transformed ancestor would
         become the containing block for fixed drawers, confirm dialogs, and
         toasts rendered inside it and clip them while the animation runs. */
      @keyframes fm-modal-in { from { opacity: 0; } to { opacity: 1; } }
      @keyframes fm-modal-out { to { opacity: 0; } }
      @keyframes fm-drawer-in { from { opacity: 0; transform: translateX(28px); } to { opacity: 1; transform: none; } }
      @keyframes fm-drawer-out { to { opacity: 0; transform: translateX(22px); } }
      @keyframes fm-confirm-in { from { opacity: 0; transform: translateY(8px) scale(.972); } to { opacity: 1; transform: none; } }
      @keyframes fm-confirm-out { to { opacity: 0; transform: translateY(4px) scale(.986); } }
      @keyframes fm-view-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
      @keyframes fm-pane-in { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
      @keyframes fm-feedback-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
      @keyframes fm-toast-in { from { opacity: 0; transform: translate(-50%, 10px) scale(.98); } to { opacity: 1; transform: translate(-50%, 0) scale(1); } }
      @keyframes fm-toast-out { to { opacity: 0; transform: translate(-50%, 8px) scale(.98); } }
      @keyframes fm-pop { from { opacity: 0; transform: scale(.82); } to { opacity: 1; transform: none; } }
      @keyframes fm-check-in { from { opacity: 0; transform: scale(.5); } to { opacity: 1; transform: none; } }
      @media (prefers-reduced-motion: reduce) {
        .fm-app, .fm-app *, .fm-app *::before, .fm-app *::after, .fm-backdrop, .fm-backdrop *, .fm-backdrop *::before, .fm-backdrop *::after, .fm-sidebar-btn, .fm-sidebar-btn *, .fm-drawer-scrim, .fm-confirm-scrim {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
          scroll-behavior: auto !important;
        }
        .fm-spinner { animation-duration: 2s !important; animation-iteration-count: infinite !important; }
        .fm-btn:hover:not(:disabled), .fm-btn:active:not(:disabled), .fm-close:hover:not(:disabled) svg, .fm-card:hover, .fm-prov:hover, .fm-sidebar-btn:active, .fm-tab:hover, .fm-chip:hover,
        .fm-tab:active, .fm-chip:active, .fm-close:active:not(:disabled), .fm-eye:active, .fm-update-pill:active { transform: none !important; }
      }
      @media (max-width: 720px) {
        .fm-topbar { padding: 10px 12px; gap: 8px 10px; }
        .fm-brand { flex-basis: 100%; }
        .fm-top-actions { margin-left: 0; }
        .fm-tabs { order: 0; flex: 1 1 100%; overflow-x: auto; padding-bottom: 2px; }
        .fm-content { padding: 14px 12px 26px; }
        .fm-hero { padding: 14px; }
        .fm-search { max-width: none; margin-left: 0; flex-basis: 100%; }
        .fm-grid { grid-template-columns: minmax(0, 1fr); }
        .fm-footnote { padding: 9px 12px 11px; }
        .fm-embed .fm-app { border-radius: 14px; }
      }
      @media (max-width: 520px) {
        .fm-backdrop { padding: 8px; align-items: stretch; }
        .fm-modal { width: 100%; height: calc(100vh - 16px); height: calc(100dvh - 16px); max-height: calc(100vh - 16px); max-height: calc(100dvh - 16px); border-radius: 15px; }
        .fm-title { font-size: 16px; }
        .fm-hero-title { font-size: 16px; }
        .fm-stats { width: 100%; }
        .fm-stat { flex: 1 1 0; min-width: 72px; padding: 8px 6px; }
        .fm-stat b { font-size: 18px; }
        .fm-wrow { align-items: flex-start; flex-direction: column; gap: 5px; }
        .fm-kv { grid-template-columns: 78px minmax(0, 1fr); }
        .fm-drawer { width: 100vw; }
        .fm-drawer-head { padding: 14px 13px 12px; }
        .fm-drawer-body { padding: 13px 13px 18px; }
        .fm-drawer-foot { padding: 10px 13px; }
        .fm-stepper { padding: 8px 10px; gap: 2px; }
        .fm-step { font-size: 10.5px; gap: 4px; }
        .fm-step-n { width: 18px; height: 18px; font-size: 9.5px; }
        .fm-step-line { width: 5px; }
        .fm-sum-k { flex-basis: 72px; }
        .fm-btn { white-space: normal; }
        .fm-apply-actions .fm-btn { flex: 1 1 auto; }
      }
    `;

    const flattenDict = (source, prefix = '', target = {}) => {
      for (const key of Object.keys(source)) {
        const value = source[key];
        const path = prefix ? prefix + '.' + key : key;
        if (value && typeof value === 'object' && !Array.isArray(value)) flattenDict(value, path, target);
        else target[path] = String(value);
      }
      return target;
    };
    const FLAT_ZH = flattenDict(DICT_ZH);
    const FLAT_EN = flattenDict(DICT_EN);

    function fmt(t, key, vars) {
      let text = t(key);
      if (vars) for (const name of Object.keys(vars)) text = text.split('{' + name + '}').join(String(vars[name]));
      return text;
    }

    function maskKey(k) {
      k = String(k || '');
      if (k.length <= 10) return k.slice(0, 3) + '…' + k.slice(-2);
      return k.slice(0, 6) + '…' + k.slice(-4);
    }

    function exitWizardSnapshot(wizard) {
      if (!wizard || typeof wizard.key !== 'string' || wizard.key.length === 0) return wizard;
      return { ...wizard, key: maskKey(wizard.key) };
    }

    function formatDateTime(iso) {
      if (!iso) return '—';
      const date = new Date(iso);
      return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
    }

    function errorResult(t, result) {
      if (!result || typeof result !== 'object') return { main: t('error.unknown'), detail: null };
      if (result.code === 'invalid_key_format') {
        const reason = KEY_REASONS.has(result.reason) ? result.reason : 'characters';
        return { main: t('error.key.' + reason), detail: null };
      }
      const main = t(ERROR_CODES.has(result.code) ? 'error.' + result.code : 'error.unknown');
      const detail = typeof result.detail === 'string' && result.detail.trim() ? fmt(t, 'error.providerDetail', { detail: result.detail.trim() }) : null;
      return { main, detail };
    }

    /**
     * Update checks talk to GitHub rather than a model provider, so their raw
     * diagnostics use a neutral label and the localized message stays visible.
     */
    function updateCheckErrorResult(t, result) {
      if (!result || typeof result !== 'object') return { main: t('error.unknown'), detail: null };
      const main = t(ERROR_CODES.has(result.code) ? 'error.' + result.code : 'error.unknown');
      const detail = typeof result.detail === 'string' && result.detail.trim() ? result.detail.trim() : null;
      return { main, detail };
    }

    async function callApi(path, options = {}) {
      let response;
      try {
        response = await fetch(API_ROOT + path, {
          method: options.method || 'GET',
          credentials: 'same-origin',
          headers: options.body === undefined ? undefined : { 'content-type': 'application/json' },
          body: options.body === undefined ? undefined : JSON.stringify(options.body),
        });
      } catch (error) {
        return { ok: false, code: 'network_error', detail: error && error.message ? String(error.message) : undefined };
      }
      let data = null;
      try { data = await response.json(); } catch { data = null; }
      if (!response.ok) {
        if (data && typeof data === 'object' && typeof data.code === 'string') return data;
        if (response.status === 401 || response.status === 403) return { ok: false, code: 'auth_error' };
        return { ok: false, code: 'internal_error' };
      }
      if (!data || typeof data !== 'object') return { ok: false, code: 'internal_error' };
      return data;
    }

    function probeCategory(code) {
      if (code === 'invalid_key' || code === 'invalid_key_format') return 'invalid_key';
      if (code === 'forbidden') return 'forbidden';
      if (code === 'rate_limited') return 'rate_limited';
      if (code === 'privacy_required') return 'privacy';
      if (code === 'timeout' || code === 'network_error' || code === 'region_unsupported') return 'timeout';
      return 'generic';
    }

    function validateKeyInput(t, preset, raw) {
      const key = raw || '';
      const hint = preset.keyHint || '';
      if (!key) return { state: '', ok: false, msg: hint };
      if (/\s/.test(key)) return { state: 'err', ok: false, msg: t('error.key.characters') };
      if (/^Bearer\s+/i.test(key)) return { state: 'err', ok: false, msg: t('error.key.bearer_prefix') };
      if (/^["']|["']$/.test(key)) return { state: 'err', ok: false, msg: t('error.key.quotes') };
      if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(key)) return { state: 'err', ok: false, msg: t('error.key.env_line') };
      if (!/^[\x21-\x7E]+$/.test(key)) return { state: 'err', ok: false, msg: t('error.key.characters') };
      if (key.length < 16) return { state: 'err', ok: false, msg: fmt(t, 'error.key.too_short', { length: key.length }) };
      if (key.length > 512) return { state: 'err', ok: false, msg: t('error.key.too_long') };
      if (preset.keyPrefix && !key.startsWith(preset.keyPrefix)) {
        return { state: 'warn', ok: true, msg: fmt(t, 'wiz2KeyWarn', { hint }) };
      }
      return { state: 'ok', ok: true, msg: hint };
    }

    function Icon({ name, size = 16, className }) {
      const common = {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false, className: className || undefined,
      };
      const paths = {
        chat: [h('path', { key: 'p', d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' })],
        sliders: [h('path', { key: 'p', d: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6' })],
        gift: [h('path', { key: 'a', d: 'M20 12v10H4V12M2 7h20v5H2zM12 22V7' }), h('path', { key: 'b', d: 'M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z' })],
        info: [h('circle', { key: 'c', cx: 12, cy: 12, r: 10 }), h('path', { key: 'p', d: 'M12 16v-4M12 8h.01' })],
        external: [h('path', { key: 'p', d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3' })],
        check: [h('path', { key: 'p', d: 'M20 6 9 17l-5-5' })],
        x: [h('path', { key: 'p', d: 'M18 6 6 18M6 6l12 12' })],
        alert: [h('path', { key: 'p', d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01' })],
        zap: [h('path', { key: 'p', d: 'M13 2 3 14h9l-1 8 10-12h-9l1-8z' })],
        key: [h('path', { key: 'p', d: 'M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4' })],
        shield: [h('path', { key: 'p', d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' })],
        trash: [h('path', { key: 'p', d: 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6' })],
        refresh: [h('path', { key: 'p', d: 'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5' })],
        arrowUp: [h('path', { key: 'p', d: 'M12 19V5M5 12l7-7 7 7' })],
        eye: [h('path', { key: 'p', d: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z' }), h('circle', { key: 'c', cx: 12, cy: 12, r: 3 })],
        eyeoff: [h('path', { key: 'p', d: 'M9.88 9.88a3 3 0 1 0 4.24 4.24M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68M6.61 6.61A13.5 13.5 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61M2 2l20 20' })],
        clock: [h('circle', { key: 'c', cx: 12, cy: 12, r: 10 }), h('path', { key: 'p', d: 'M12 6v6l4 2' })],
        user: [h('path', { key: 'p', d: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z' })],
        globe: [h('circle', { key: 'c', cx: 12, cy: 12, r: 10 }), h('path', { key: 'p', d: 'M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z' })],
        search: [h('circle', { key: 'c', cx: 11, cy: 11, r: 7 }), h('path', { key: 'p', d: 'm21 21-4.35-4.35' })],
        plug: [h('path', { key: 'p', d: 'M12 22v-4M9 8V2M15 8V2M18 8v3a6 6 0 0 1-12 0V8z' })],
        flask: [h('path', { key: 'p', d: 'M10 2v6.5L4.6 18a2 2 0 0 0 1.8 3h11.2a2 2 0 0 0 1.8-3L14 8.5V2M8.5 2h7' })],
        checkcircle: [h('circle', { key: 'c', cx: 12, cy: 12, r: 10 }), h('path', { key: 'p', d: 'm9 12 2 2 4-4' })],
        cube: [h('path', { key: 'p', d: 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.3 7 12 12l8.7-5M12 22V12' })],
        book: [h('path', { key: 'p', d: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5' })],
        star: [h('path', { key: 'p', d: 'm12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z' })],
        chevronRight: [h('path', { key: 'p', d: 'm9 6 6 6-6 6' })],
      };
      return h('svg', common, paths[name] || []);
    }

    function Spinner() { return h('span', { className: 'fm-spinner', 'aria-hidden': true }); }

    function Logo({ channel, size = 42 }) {
      const channelId = channel?.id || '';
      const brand = channel?.brand || (channel?.name || '').slice(0, 2);
      const text = String(brand).length > 5 ? String(brand).slice(0, 5) : String(brand);
      const colors = LOGO_COLORS[channelId] || ['#eef0f5', '#475569'];
      const fontSize = Math.max(8, Math.round(size * (text.length <= 2 ? 0.36 : text.length <= 3 ? 0.31 : text.length <= 4 ? 0.27 : 0.22)));
      return h('span', {
        className: 'fm-logo',
        'aria-hidden': true,
        style: { width: size + 'px', height: size + 'px', fontSize: fontSize + 'px', borderRadius: Math.round(size * 0.28) + 'px', background: colors[0], color: colors[1] },
      }, text);
    }

    function Btn({ tone = 'default', size, href, onClick, disabled, children, ...rest }) {
      const cls = 'fm-btn' + (tone === 'primary' ? ' fm-btn-primary' : tone === 'soft' ? ' fm-btn-soft' : tone === 'ghost' ? ' fm-btn-ghost' : tone === 'white' ? ' fm-btn-white' : tone === 'danger' ? ' fm-btn-danger' : tone === 'danger-solid' ? ' fm-btn-danger-solid' : '') + (size === 'sm' ? ' fm-btn-sm' : size === 'lg' ? ' fm-btn-lg' : '');
      if (href) return h('a', { className: cls, href, target: '_blank', rel: 'noopener noreferrer', onClick, ...rest }, children);
      return h('button', { type: 'button', className: cls, onClick, disabled, ...rest }, children);
    }

    function Pill({ tone = 'grey', children }) { return h('span', { className: 'fm-pill fm-pill-' + tone }, children); }

    function Callout({ tone = 'info', children }) { return h('div', { className: 'fm-callout fm-callout-' + tone }, children); }

    function Feedback({ t, kind = 'info', main, detail, actions, code, providerId }) {
      const iconName = kind === 'success' ? 'checkcircle' : kind === 'error' ? 'alert' : kind === 'warning' ? 'alert' : 'info';
      const role = kind === 'error' ? 'alert' : 'status';
      const extra = [];
      if (code === 'privacy_required' && providerId === 'openrouter') {
        extra.push(h(Btn, { key: 'privacy', size: 'sm', href: 'https://openrouter.ai/settings/privacy' }, t('providerPrivacy') || 'OpenRouter privacy settings', h(Icon, { name: 'external', size: 13 })));
      }
      if (actions) extra.push(...actions);
      return h('div', { className: 'fm-feedback fm-feedback-' + kind, role, 'aria-live': kind === 'error' ? 'assertive' : 'polite' },
        h(Icon, { name: iconName, size: 16 }),
        h('div', { className: 'fm-feedback-body' },
          h('div', { className: 'fm-feedback-title' }, main),
          detail ? h('div', { className: 'fm-feedback-detail' }, detail) : null,
          extra.length ? h('div', { className: 'fm-feedback-actions' }, extra) : null));
    }

    function groupLabel(t, id) {
      if (id === 'cn-free') return t('groupCnFree');
      if (id === 'cn-grant') return t('groupCnGrant');
      return t('groupGlobalFree');
    }
    function groupDesc(t, id) {
      if (id === 'cn-free') return t('groupCnFreeDesc');
      if (id === 'cn-grant') return t('groupCnGrantDesc');
      return t('groupGlobalFreeDesc');
    }

    function channelIsDefault(status, defaultSel) {
      return Boolean(status && status.enabled && defaultSel && defaultSel.provider === status.routeId);
    }

    function channelSubtitle(t, channel, preset) {
      const bits = [channel.brand, channel.region === 'cn' ? t('regionCn') : t('regionGlobal'), channel.type === 'long-term' ? t('typeLongTerm') : t('typeGrant')];
      // Only a real runtime native preset may claim DSH-native setup. The
      // prototype's `adapter` field also describes provider protocols for
      // channels this plugin has not wired in yet.
      if (preset?.mode === 'native') bits.push(t('adapterNativeTag'));
      else if (!preset && channel.adapter === 'special') bits.push(t('adapterSpecialTag'));
      return bits.filter(Boolean).join(' · ');
    }

    function channelSubline(t, channel, preset) {
      const parts = [channel.region === 'cn' ? t('regionCn') : t('regionGlobal'), channel.type === 'long-term' ? t('typeLongTerm') : t('typeGrant')];
      if (preset?.minutes) parts.push(fmt(t, 'minutes', { minutes: preset.minutes }));
      return parts.join(' · ');
    }

    function groupSections(t, channels, filter, query, quick, presetByChannel) {
      const q = query.trim().toLowerCase();
      const list = channels.filter((c) => {
        if (filter !== 'all' && c.group !== filter) return false;
        if (quick && (c.threshold.includes('phone') || c.threshold.includes('realname'))) return false;
        if (!q) return true;
        const p = presetByChannel.get(c.id);
        const hay = [c.name, c.brand, c.quotaShort, c.quota, c.thresholdLabel, p ? p.displayName + ' ' + p.models.map(m => m.name).join(' ') : '', (c.freeModels || []).join(' '), (c.highlights || []).join(' ')].join(' ').toLowerCase();
        return hay.includes(q);
      });
      const sections = [];
      let current = null;
      for (const channel of list) {
        if (filter === 'all' && (!current || current.group !== channel.group)) {
          current = { group: channel.group, count: list.filter(item => item.group === channel.group).length, channels: [] };
          sections.push(current);
        } else if (filter !== 'all') {
          if (!current) { current = { group: filter, count: list.length, channels: [], noHead: true }; sections.push(current); }
        }
        current.channels.push(channel);
      }
      return sections;
    }

    function ChannelCard({ t, channel, preset, status, defaultSel, onWizard, onSetDefault, defaulting }) {
      const enabled = Boolean(status?.enabled);
      const owned = Boolean(status?.owned || enabled);
      const needsAttention = Boolean(status?.error && (status?.owned || status?.keyConfigured));
      const isDefault = channelIsDefault(status, defaultSel);
      const pendingVerification = Boolean(enabled && status?.verification === 'unverified');
      const pills = [];
      if (FEATURED.has(channel.id)) pills.push(h(Pill, { key: 'featured', tone: 'amber' }, t('featured')));
      if (isDefault) pills.push(h(Pill, { key: 'default', tone: 'accent' }, t('statusDefault')));
      else if (enabled) pills.push(h(Pill, { key: 'enabled', tone: pendingVerification ? 'amber' : 'green' }, pendingVerification ? t('verificationPending') : t('statusEnabled')));
      if (isDefault && pendingVerification) pills.push(h(Pill, { key: 'verification', tone: 'amber' }, t('verificationPending')));
      if (needsAttention) pills.push(h(Pill, { key: 'attention', tone: 'red' }, t('statusNeedsAttention')));
      if (!enabled && !needsAttention) pills.push(h(Pill, { key: 'idle', tone: preset ? 'idle' : 'grey' }, preset ? t('statusUnconfigured') : t('statusSoon')));
      const freeModels = channel.freeModels || [];
      const foot = [];
      if (enabled || (owned && preset)) {
        foot.push(h(Btn, { key: 'manage', tone: 'soft', size: 'sm', onClick: () => onWizard(channel.id, 'manage') }, t('manageChannel')));
        if (enabled && !isDefault) foot.push(h(Btn, { key: 'default', tone: 'ghost', size: 'sm', onClick: () => onSetDefault(channel.id), disabled: defaulting }, defaulting ? h(Spinner) : null, t('setDefault')));
        foot.push(h('span', { key: 'spacer', className: 'fm-spacer' }));
        foot.push(h('a', { key: 'site', className: 'fm-link fm-link-muted', href: channel.applyUrl, target: '_blank', rel: 'noopener noreferrer' }, t('officialSite')));
      } else if (preset) {
        foot.push(h(Btn, { key: 'claim', tone: 'primary', size: 'sm', onClick: () => onWizard(channel.id, 'create') }, t('claimAndConfigure')));
        foot.push(h('span', { key: 'spacer', className: 'fm-spacer' }));
        foot.push(h('a', { key: 'site', className: 'fm-link fm-link-muted', href: channel.applyUrl, target: '_blank', rel: 'noopener noreferrer' }, t('officialSite')));
      } else {
        foot.push(h(Btn, { key: 'guide', tone: 'ghost', size: 'sm', onClick: () => onWizard(channel.id, 'guide') }, h(Icon, { name: 'book', size: 14 }), t('claimGuide')));
        foot.push(h('span', { key: 'spacer', className: 'fm-spacer' }));
        foot.push(h('a', { key: 'site', className: 'fm-link fm-link-muted', href: channel.applyUrl, target: '_blank', rel: 'noopener noreferrer' }, t('officialClaim')));
      }
      return h('article', { className: 'fm-card' + (enabled ? ' fm-card-enabled' : '') + (isDefault ? ' fm-card-def' : ''), 'data-channel-id': channel.id },
        h('div', { className: 'fm-card-head' },
          h(Logo, { channel, size: 42 }),
          h('div', { className: 'fm-card-title-wrap' },
            h('div', { className: 'fm-card-title' }, channel.name),
            h('div', { className: 'fm-card-sub' }, channelSubtitle(t, channel, preset))),
          h('div', { className: 'fm-card-pills' }, pills)),
        h('div', { className: 'fm-quota' }, h(Icon, { name: 'zap', size: 15 }), h('span', null, channel.quotaShort)),
        h('div', { className: 'fm-model-chips' },
          freeModels.slice(0, 4).map((model) => h('span', { key: model, className: 'fm-mchip' }, model)),
          freeModels.length > 4 ? h('span', { className: 'fm-mchip' }, '+' + (freeModels.length - 4)) : null),
        h('div', { className: 'fm-card-meta' },
          h('span', null, h(Icon, { name: 'user', size: 13 }), channel.thresholdLabel),
          preset ? h('span', null, h(Icon, { name: 'clock', size: 13 }), fmt(t, 'minutes', { minutes: preset.minutes })) : null),
        h('div', { className: 'fm-caveat' }, h(Icon, { name: 'alert', size: 13 }), h('span', null, channel.caveat)),
        h('div', { className: 'fm-card-foot' }, foot));
    }

    function CenterView({ t, directory, statuses, defaultSel, filter, quick, query, openRouter, onFilter, onQuick, onQuery, onWizard, onSetDefault, defaultingId }) {
      const channels = directory.channels;
      const presetByChannel = new Map(directory.presets.map(p => [p.channelId, p]));
      const total = channels.length;
      const presetCount = directory.presets.length;
      const enabledCount = Object.values(statuses).filter(item => item.enabled).length;
      const easyCount = channels.filter(c => !c.threshold.includes('phone') && !c.threshold.includes('realname')).length;
      const counts = {};
      for (const channel of channels) counts[channel.group] = (counts[channel.group] || 0) + 1;
      const sections = groupSections(t, channels, filter, query, quick, presetByChannel);
      const openRouterError = openRouter?.error;
      const openRouterCount = statuses.openrouter?.models?.length || 0;
      return h(React.Fragment, null,
        openRouterError ? h(Callout, { tone: 'amber' },
          h(Icon, { name: 'alert', size: 15 }),
          h('div', null,
            h('b', null, t('openRouterStaleTitle')),
            h('div', { style: { marginTop: '2px' } }, fmt(t, openRouter?.live ? 'openRouterStaleCached' : 'openRouterStaleFallback', { count: openRouterCount, error: openRouterError })))) : null,
        h('section', { className: 'fm-hero' },
          h('div', { className: 'fm-hero-main' },
            h('h2', { className: 'fm-hero-title' }, t('heroTitle')),
            h('p', { className: 'fm-hero-body' }, fmt(t, 'heroBody', { total, presetCount })),
            h('div', { className: 'fm-hero-meta' },
              h('span', null, fmt(t, 'directoryUpdated', { date: directory.updatedAt })),
              h('span', null, '·'),
              h('span', null, fmt(t, 'quotaChecked', { date: directory.quotaCheckedAt })))),
          h('div', { className: 'fm-stats' },
            h('div', { className: 'fm-stat' }, h('b', null, total), h('span', null, t('statClaimable'))),
            h('div', { className: 'fm-stat' }, h('b', null, presetCount), h('span', null, t('statPresets'))),
            h('div', { className: 'fm-stat' }, h('b', null, enabledCount), h('span', null, t('statEnabled'))))),
        h('div', { className: 'fm-filters' },
          h('div', { className: 'fm-chips', role: 'group' },
            h('button', { type: 'button', className: 'fm-chip' + (filter === 'all' && !quick ? ' fm-chip-on' : ''), onClick: () => onFilter('all') }, t('filterAll'), h('small', null, total)),
            GROUP_ORDER.map(group => h('button', { key: group, type: 'button', className: 'fm-chip' + (filter === group && !quick ? ' fm-chip-on' : ''), onClick: () => onFilter(group) }, groupLabel(t, group), h('small', null, counts[group] || 0))),
            h('button', { type: 'button', className: 'fm-chip' + (quick ? ' fm-chip-on' : ''), title: t('filterQuick'), onClick: onQuick }, h(Icon, { name: 'zap', size: 13 }), t('filterQuick'), h('small', null, easyCount))),
          h('div', { className: 'fm-search' },
            h(Icon, { name: 'search', size: 15 }),
            h('input', { 'aria-label': t('searchPlaceholder'), placeholder: t('searchPlaceholder'), value: query, autoComplete: 'off', onChange: event => onQuery(event.target.value) }))),
        sections.length === 0
          ? h('div', { className: 'fm-empty' }, t('noMatches'))
          : sections.map(section => h(React.Fragment, { key: section.group },
            section.noHead ? null : h('div', { className: 'fm-section-head' },
              h('b', null, groupLabel(t, section.group)),
              h('span', null, groupDesc(t, section.group)),
              h('span', { className: 'fm-count' }, fmt(t, 'channelCount', { count: section.count }))),
            h('div', { className: 'fm-grid' },
              section.channels.map(channel => h(ChannelCard, {
                key: channel.id, t, channel, preset: presetByChannel.get(channel.id), status: statuses[channel.id],
                defaultSel, onWizard, onSetDefault, defaulting: defaultingId === channel.id,
              }))))),
        h('div', { className: 'fm-section-head' },
          h('b', null, t('aboutSourcesTitle')),
          h('span', null, t('aboutLiveNote') ? fmt(t, 'aboutLiveNote', { quotaChecked: directory.quotaCheckedAt, updated: directory.updatedAt }) : '')),
        h('div', { className: 'fm-watch' },
          (directory.watchlist || []).map(item => h('div', { key: item.name, className: 'fm-wrow' },
            h('div', { className: 'fm-wrow-main' }, h('b', null, item.name), h('div', { className: 'fm-wrow-note' }, item.note)),
            h('a', { className: 'fm-link', href: item.url, target: '_blank', rel: 'noopener noreferrer' }, t('officialSite'))))));
    }

    function ProviderCard({ t, channel, status, isBuiltin, isDefault, testing, defaulting, onTest, onReplace, onSetDefault, onRemove, onManage }) {
      const models = status?.activeModels || [];
      const owned = Boolean(status?.owned);
      const pendingVerification = Boolean(status?.enabled && status?.verification === 'unverified');
      return h('article', { className: 'fm-prov', 'data-provider-id': status?.channelId },
        h('div', { className: 'fm-prov-top' },
          h(Logo, { channel, size: 40 }),
          h('div', { style: { minWidth: 0, flex: '1 1 220px' } },
            h('div', { className: 'fm-prov-name' },
              status?.displayName || channel.name,
              isBuiltin ? h(Pill, { tone: 'grey' }, t('builtinBadge')) : null,
              isDefault ? h(Pill, { tone: 'accent' }, t('defaultChannelBadge')) : null),
            h('div', { className: 'fm-prov-sub' }, channel.name + ' · ' + (status?.isNative ? t('adapterNativeTag') : (status?.apiLabel || t('openAICompatible'))) + ' · ' + (status?.routeId || ''))),
          h('div', { style: { marginLeft: 'auto', display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' } },
            status?.error ? h(Pill, { tone: 'red' }, t('needsAttention')) : (status?.enabled ? h(Pill, { tone: pendingVerification ? 'amber' : 'green' }, pendingVerification ? t('verificationPending') : t('statusEnabled')) : h(Pill, { tone: 'idle' }, t('statusUnconfigured'))))),
        status?.error ? h(Callout, { tone: 'red' }, h(Icon, { name: 'alert', size: 15 }), h('span', null, status.error)) : null,
        h('div', { className: 'fm-kv' },
          h('span', { className: 'fm-k' }, t('providerId')), h('span', { className: 'fm-v' }, h('code', { className: 'fm-code' }, status?.routeId || '—')),
          h('span', { className: 'fm-k' }, t('baseURL')), h('span', { className: 'fm-v' }, h('code', { className: 'fm-code' }, status?.baseURL || '—')),
          h('span', { className: 'fm-k' }, t('apiKeyLabel')), h('span', { className: 'fm-v' }, status?.keyConfigured ? h('code', { className: 'fm-code' }, status.keyMasked || t('wizardKeyStored')) : h('span', null, t('statusUnconfigured')), ' ', h('span', { style: { color: 'var(--dsw-alias-label-secondary)', fontSize: '11.5px' } }, '← ' + t('credentialRef') + ' ' + (status?.keyEnv || '—'))),
          h('span', { className: 'fm-k' }, t('enabledModels')), h('span', { className: 'fm-v' }, h('div', { className: 'fm-model-chips' }, models.map(model => h('span', { key: model.id, className: 'fm-mchip' }, model.name + (model.inputs && model.inputs.includes('image') ? ' · ' + t('wizImageTag') : '')))))),
        status?.isDefault && status?.defaultModel ? h('div', { className: 'fm-card-sub' }, t('defaultModelLabel') + ': ' + (models.find(m => m.id === status.defaultModel)?.name || status.defaultModel)) : null,
        h('div', { className: 'fm-prov-foot' },
          status?.enabled ? h(Btn, { size: 'sm', tone: 'ghost', onClick: () => onTest(channel.id), disabled: testing || defaulting || !status.keyConfigured }, testing ? h(Spinner) : h(Icon, { name: 'plug', size: 14 }), testing ? t('testingConnection') : t('testConnection')) : null,
          status?.enabled
            ? h(Btn, { size: 'sm', tone: 'ghost', onClick: () => onReplace(channel.id), disabled: testing || defaulting }, h(Icon, { name: 'key', size: 14 }), t('replaceKey'))
            : owned
              ? h(Btn, { size: 'sm', tone: 'soft', onClick: () => onManage(channel.id, 'manage'), disabled: testing || defaulting }, t('manageChannel'))
              : h(Btn, { size: 'sm', tone: 'primary', onClick: () => onManage(channel.id, 'create'), disabled: testing || defaulting }, t('claimAndConfigure')),
          status?.enabled && !isDefault ? h(Btn, { size: 'sm', tone: 'soft', onClick: () => onSetDefault(channel.id), disabled: defaulting || testing }, defaulting ? h(Spinner) : null, t('setDefault')) : null,
          status?.enabled && isDefault ? h(Pill, { tone: 'accent' }, t('statusDefault')) : null,
          h('span', { className: 'fm-spacer' }),
          owned ? h(Btn, { size: 'sm', tone: 'danger', onClick: () => onRemove(channel.id) }, h(Icon, { name: 'trash', size: 14 }), t('remove')) : null));
    }

    function ModelsView({ t, directory, statuses, defaultSel, testingId, defaultingId, onWizard, onTest, onSetDefault, onRemove }) {
      const total = directory.channels.length;
      const presetCount = directory.presets.length;
      const statusList = Object.values(statuses).filter(s => s.owned || s.enabled);
      const enabledCount = statusList.filter(s => s.enabled).length;
      const deepseekChannel = directory.channels.find(c => c.id === 'deepseek');
      const deepseekStatus = statuses.deepseek;
      const customStatuses = statusList.filter(s => s.channelId !== 'deepseek').sort((a, b) => a.displayName.localeCompare(b.displayName));
      return h(React.Fragment, null,
        h('section', { className: 'fm-banner' },
          h('div', { className: 'fm-banner-main' },
            h('h2', null, fmt(t, enabledCount ? 'modelsBannerEnabled' : 'modelsBannerEmpty', { count: enabledCount })),
            h('p', null, fmt(t, 'modelsBannerBody', { total, presetCount }))),
          h(Btn, { tone: 'white', size: 'lg', onClick: () => onWizard(null, 'center') }, t('browseCenter'))),
        h('div', { className: 'fm-section-head' }, h(Icon, { name: 'cube', size: 15 }), h('b', null, t('builtinSection')), h('span', null, t('builtinSectionSub'))),
        deepseekStatus?.enabled
          ? h('div', { className: 'fm-prov-list' }, h(ProviderCard, { t, channel: deepseekChannel, status: deepseekStatus, isBuiltin: true, isDefault: channelIsDefault(deepseekStatus, defaultSel), testing: testingId === 'deepseek', defaulting: defaultingId === 'deepseek', onTest, onReplace: id => onWizard(id, 'replace'), onSetDefault, onRemove, onManage: onWizard }))
          : h('div', { className: 'fm-prov fm-prov-off' },
            h('div', { className: 'fm-prov-top' },
              h(Logo, { channel: deepseekChannel, size: 40 }),
              h('div', { style: { minWidth: 0 } },
                h('div', { className: 'fm-prov-name' }, 'DeepSeek 官方', h(Pill, { tone: 'grey' }, t('builtinBadge'))),
                h('div', { className: 'fm-prov-sub' }, deepseekStatus?.displayName || 'DeepSeek 官方')),),
            h(Callout, { tone: 'grey' }, h(Icon, { name: 'info', size: 15 }), h('span', null, deepseekChannel?.quotaShort || '')),
            deepseekStatus?.error ? h(Callout, { tone: 'red' }, h(Icon, { name: 'alert', size: 15 }), h('span', null, deepseekStatus.error)) : null,
            h('div', { className: 'fm-prov-foot' },
              h(Btn, { tone: 'primary', size: 'sm', onClick: () => onWizard('deepseek', 'create') }, t('claimAndConfigure')),
              h('a', { className: 'fm-link fm-link-muted', href: deepseekChannel?.applyUrl || 'https://platform.deepseek.com/', target: '_blank', rel: 'noopener noreferrer' }, t('officialSite')))),
        h('div', { className: 'fm-section-head' }, h(Icon, { name: 'gift', size: 15 }), h('b', null, t('pluginSection')), h('span', null, fmt(t, 'pluginSectionSub', { count: customStatuses.length }))),
        customStatuses.length === 0
          ? h('div', { className: 'fm-empty' }, h(Icon, { name: 'gift', size: 22 }), h('div', { className: 'fm-empty-title' }, t('noPluginChannels')), h('div', null, t('noPluginChannelsHint')), h('div', { style: { marginTop: '6px' } }, h(Btn, { tone: 'primary', size: 'sm', onClick: () => onWizard(null, 'center') }, t('goPick'))))
          : h('div', { className: 'fm-prov-list' }, customStatuses.map(status => h(ProviderCard, {
            key: status.channelId, t, channel: directory.channels.find(c => c.id === status.channelId), status,
            isBuiltin: false, isDefault: channelIsDefault(status, defaultSel), testing: testingId === status.channelId, defaulting: defaultingId === status.channelId,
            onTest, onReplace: id => onWizard(id, 'replace'), onSetDefault, onRemove, onManage: onWizard,
          }))),
        h('div', { className: 'fm-callout fm-callout-grey' }, h(Icon, { name: 'info', size: 15 }), h('span', null, t('otherProvidersNote'))));
    }

    function AboutView({ t, directory, statuses, openRouter, version, updateInfo, updateState, updateError, onCheckUpdate }) {
      const statusList = Object.values(statuses).filter(s => s.owned || s.enabled);
      const enabled = statusList.filter(s => s.enabled);
      const credentials = statusList.filter(s => s.keyConfigured);
      const totalModels = enabled.reduce((sum, s) => sum + (s.activeModels?.length || 0), 0);
      const openRouterCount = statuses.openrouter?.models?.length || 0;
      const openRouterKey = openRouter?.live && openRouter?.error
        ? 'openRouterStaleLabel'
        : openRouter?.live
          ? 'openRouterLiveLabel'
          : openRouter?.error
            ? 'openRouterFallbackLabel'
            : 'openRouterPendingLabel';
      const currentVersion = updateInfo?.current || version;
      const hasUpdate = Boolean(updateInfo?.ok && updateInfo.updateAvailable);
      const updateStatus = updateState === 'checking'
        ? t('updateChecking')
        : updateState === 'error'
          ? t('updateFailed')
          : updateInfo?.ok
            ? (hasUpdate ? fmt(t, 'updateAvailable', { version: updateInfo.latest }) : t('updateUpToDate'))
            : t('updateIdle');
      const updateTone = updateState === 'error' ? 'amber' : hasUpdate ? 'green' : 'grey';
      const sourceHref = updateInfo?.ok && typeof updateInfo.sourceUrl === 'string'
        && updateInfo.sourceUrl.startsWith('https://github.com/')
        ? updateInfo.sourceUrl
        : null;
      return h(React.Fragment, null,
        h('section', { className: 'fm-prov' },
          h('div', { className: 'fm-prov-top' },
            h('span', { className: 'fm-brand-mark', style: { width: '46px', height: '46px', borderRadius: '14px' }, 'aria-hidden': true }, h(Icon, { name: 'gift', size: 22 })),
            h('div', { style: { minWidth: 0 } },
              h('div', { className: 'fm-prov-name', style: { fontSize: '16px' } }, 'dsh-free-model ', h('span', { style: { fontSize: '12px', fontWeight: 600, color: 'var(--dsw-alias-label-secondary)' } }, 'v' + version)),
              h('div', { className: 'fm-prov-sub' }, t('aboutTagline') + ' · ' + fmt(t, 'aboutSub', { schema: directory.schema, version }))),
            h('div', { style: { marginLeft: 'auto' } }, h(Pill, { tone: 'green' }, t('loadedBadge')))),
          h('div', { className: 'fm-stats', style: { alignSelf: 'stretch' } },
            h('div', { className: 'fm-stat', style: { flex: '1 1 0' } }, h('b', null, directory.channels.length), h('span', null, t('statClaimable'))),
            h('div', { className: 'fm-stat', style: { flex: '1 1 0' } }, h('b', null, directory.presets.length), h('span', null, t('statPresets'))),
            h('div', { className: 'fm-stat', style: { flex: '1 1 0' } }, h('b', null, enabled.length), h('span', null, t('statEnabled'))),
            h('div', { className: 'fm-stat', style: { flex: '1 1 0' } }, h('b', null, totalModels), h('span', null, t('aboutStatsModels'))))),
        h('div', { className: 'fm-section-head' }, h(Icon, { name: 'refresh', size: 15 }), h('b', null, t('updateTitle')), h('span', null, t('updateSub'))),
        h('div', { className: 'fm-prov fm-update-card' + (hasUpdate ? ' fm-update-card-new' : '') },
          h('div', { className: 'fm-prov-top' },
            h('div', { style: { minWidth: 0 } },
              h('div', { className: 'fm-prov-name' }, fmt(t, 'updateCurrent', { version: currentVersion })),
              h('div', { className: 'fm-prov-sub' }, updateState === 'ready' && updateInfo?.ok ? fmt(t, 'updateCheckedAt', { time: formatDateTime(updateInfo.checkedAt) }) : t('updateSub'))),
            h('div', { style: { marginLeft: 'auto' } }, h('span', { role: 'status', 'aria-live': 'polite' }, h(Pill, { tone: updateTone }, updateState === 'checking' ? h(Spinner) : null, updateStatus)))),
          updateState === 'error' && updateInfo?.ok
            ? h('div', { className: 'fm-callout fm-callout-amber' }, h(Icon, { name: 'alert', size: 14 }), h('span', null, fmt(t, 'updateLastKnown', { version: updateInfo.latest, time: formatDateTime(updateInfo.checkedAt) })))
            : null,
          updateState === 'error' && updateError
            ? h('div', { className: 'fm-callout fm-callout-amber' }, h(Icon, { name: 'alert', size: 14 }),
              h('div', { className: 'fm-feedback-body' },
                h('span', null, updateError.main),
                updateError.detail ? h('span', { className: 'fm-sum-ss' }, updateError.detail) : null))
            : null,
          hasUpdate && updateInfo.releaseNotes
            ? h('details', { className: 'fm-details' }, h('summary', null, t('updateNotesTitle')), h('pre', { className: 'fm-release-notes' }, updateInfo.releaseNotes))
            : null,
          h('p', { className: 'fm-dw-sub' }, t('updateHint')),
          h('div', { className: 'fm-prov-foot' },
            h(Btn, {
              size: 'sm', tone: hasUpdate ? 'primary' : 'white', disabled: updateState === 'checking',
              onClick: () => { if (typeof onCheckUpdate === 'function') onCheckUpdate(true); },
            }, updateState === 'checking' ? h(Spinner) : h(Icon, { name: 'refresh', size: 14 }), updateState === 'checking' ? t('updateCheckBusy') : t('updateCheck')),
            sourceHref ? h(Btn, { size: 'sm', href: sourceHref }, t('updateOpenSource'), h(Icon, { name: 'external', size: 13 })) : null)),
        h('div', { className: 'fm-section-head' }, h(Icon, { name: 'key', size: 15 }), h('b', null, t('aboutCredTitle')), h('span', null, t('aboutCredSub'))),
        credentials.length === 0 ? h('div', { className: 'fm-empty' }, t('aboutNoCred')) : h('div', { className: 'fm-sum' },
          credentials.map(s => h('div', { key: s.channelId, className: 'fm-sum-row' },
            h('span', { className: 'fm-sum-k' }, h('code', { className: 'fm-code' }, s.keyEnv)),
            h('span', { className: 'fm-sum-v' }, h('code', { className: 'fm-code' }, s.keyMasked || t('wizardKeyStored')), h('span', { className: 'fm-sum-ss' }, '← ' + (directory.channels.find(c => c.id === s.channelId)?.name || s.displayName)))))),
        h('div', { className: 'fm-section-head' }, h(Icon, { name: 'sliders', size: 15 }), h('b', null, t('aboutRoutesTitle')), h('span', null, t('aboutRoutesSub'))),
        statusList.length === 0 ? h('div', { className: 'fm-empty' }, t('aboutNoRoutes')) : h('div', { className: 'fm-sum' },
          statusList.map(s => h('div', { key: s.channelId, className: 'fm-sum-row' },
            h('span', { className: 'fm-sum-k' }, s.isNative ? 'native' : h('code', { className: 'fm-code' }, s.routeId)),
            h('span', { className: 'fm-sum-v' },
              s.isNative ? h('span', { className: 'fm-sum-ss' }, t('aboutNativeNote')) : h('code', { className: 'fm-code' }, s.baseURL),
              h('div', { className: 'fm-sum-ss' }, (s.isNative ? t('adapterNativeTag') : (s.apiLabel || t('openAICompatible'))) + ' · ' + (s.activeModels?.length || 0) + ' ' + t('modelsLabel') + ': ' + (s.activeModels || []).map(m => m.name).join(t('listSeparator') || ', ') + (s.verification === 'unverified' ? ' · ' + t('verificationPending') : '')))))),
        h('div', { className: 'fm-section-head' }, h(Icon, { name: 'info', size: 15 }), h('b', null, t('aboutSourcesTitle'))),
        h('div', { className: 'fm-prov', style: { gap: '9px' } },
          h('p', { className: 'fm-dw-sub' }, t('aboutDirectoryNote')),
          h('p', { className: 'fm-dw-sub' }, fmt(t, 'aboutLiveNote', { quotaChecked: directory.quotaCheckedAt, updated: directory.updatedAt })),
          h('p', { className: 'fm-dw-sub' }, fmt(t, openRouterKey, {
            count: openRouterCount,
            time: formatDateTime(openRouter?.fetchedAt),
            error: openRouter?.error || '',
          })),
          h('div', { className: 'fm-model-chips' },
            (directory.sources || []).map(source => h('a', { key: source.url, className: 'fm-pill fm-pill-grey', href: source.url, target: '_blank', rel: 'noopener noreferrer' }, source.name + ' · ' + source.checkedAt + ' ↗')))));
    }

    function wizardSteps(t, current) {
      const labels = [t('wizStep1'), t('wizStep2'), t('wizStep3'), t('wizStep4')];
      const nodes = [];
      labels.forEach((label, index) => {
        const n = index + 1;
        if (index > 0) nodes.push(h('span', { key: 'line-' + index, className: 'fm-step-line', 'aria-hidden': true }));
        const cls = n < current ? 'fm-step fm-step-done' : n === current ? 'fm-step fm-step-on' : 'fm-step';
        nodes.push(h('div', { key: 'step-' + n, className: cls, 'aria-current': n === current ? 'step' : undefined },
          h('span', { className: 'fm-step-n' }, n < current ? h(Icon, { name: 'check', size: 12 }) : String(n)),
          h('span', { className: 'fm-step-label' }, label)));
      });
      return h('div', { className: 'fm-stepper' }, nodes);
    }

    function WizardDrawer({
      t, wizard, channel, preset, status, defaultSel, testingId, defaultingId, onClose, onStep, onGotKey, onToggleShowKey, onKey, onApply,
      onStartProbe, onToggleModel, onToggleAsDefault, onSave, onManageTest, onManageReplace, onManageDefault, onManageRemove, onDoneGoUse, onDoneAnother, onDoneStay, closing = false,
    }) {
      const drawerRef = useRef(null);
      const keyInputRef = useRef(null);
      const inputId = 'fm-key-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
      const wizardMode = wizard.mode;
      const step = wizard.step;
      const canClose = !wizard.saving;
      useEffect(() => {
        const previous = document.activeElement;
        return () => {
          if (previous && typeof previous.focus === 'function' && document.contains(previous)) previous.focus();
        };
      }, []);
      useEffect(() => {
        const target = wizardMode !== 'manage' && wizardMode !== 'guide' && step === 2 ? keyInputRef.current : drawerRef.current;
        if (target) target.focus();
      }, [wizard.channelId, wizardMode, step]);
      useEffect(() => {
        if (closing) drawerRef.current?.focus();
      }, [closing]);
      const onKeyDown = (event) => {
        if (closing) {
          event.stopPropagation();
          if (event.key === 'Tab') event.preventDefault();
          return;
        }
        if (event.key !== 'Tab') return;
        event.stopPropagation();
        const root = drawerRef.current;
        if (!root) return;
        const nodes = Array.from(root.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])')).filter(node => node.getClientRects().length > 0);
        if (nodes.length === 0) { event.preventDefault(); root.focus(); return; }
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      };
      const close = () => { if (canClose && !closing) onClose(); };
      const roleText = wizardMode === 'create' ? t('wizRoleCreate') : wizardMode === 'replace' ? t('wizRoleReplace') : wizardMode === 'manage' ? t('wizRoleManage') : t('wizRoleGuide');
      const title = preset ? preset.displayName : (channel?.name || '');
      const sub = roleText + ' · ' + (channel ? channelSubline(t, channel, preset) : '');
      const models = status?.models || [];
      const selectedAvailable = (wizard.selectedModels || []).filter(id => models.some(m => m.id === id));
      const current = defaultSel;
      const isNative = Boolean(preset && preset.mode === 'native');
      let body;
      let footer;

      if (wizardMode === 'guide') {
        const generic = [t('wizGeneric1'), t('wizGeneric2'), t('wizGeneric3'), t('wizGeneric4')];
        body = h(React.Fragment, null,
          h('h3', { className: 'fm-dw-title' }, t('wizGuideTitle')),
          h('p', { className: 'fm-dw-sub' }, t('wizGuideSub')),
          h(Callout, { tone: 'info' }, h(Icon, { name: 'gift', size: 16 }), h('div', null, h('b', null, t('wizClaimable') + channel.quotaShort), h('div', null, channel.quota))),
          h('div', { className: 'fm-apply-box' },
            h('div', { className: 'fm-apply-meta' }, h('b', null, channel.name), ' · ' + t('wizThreshold') + channel.thresholdLabel + (channel.overseasNetwork ? t('wizOverseas') : '')),
            h('div', { className: 'fm-apply-actions' },
              h(Btn, { tone: 'primary', size: 'lg', href: channel.applyUrl, onClick: onApply }, h(Icon, { name: 'external', size: 16 }), t('wizGoApply')),
              channel.keysUrl ? h(Btn, { tone: 'ghost', size: 'lg', href: channel.keysUrl, onClick: onApply }, t('wizGoKeys')) : null),
            h('div', { className: 'fm-callout fm-callout-info', style: { marginTop: '2px' } }, h(Icon, { name: 'info', size: 14 }), h('span', null, wizard.applied ? t('wizAppliedHint') : t('wizApplyHint')))),
          h('div', { className: 'fm-guide-list' }, generic.map((text, index) => h('div', { key: index, className: 'fm-g-item' }, h('span', { className: 'fm-g-no' }, index + 1), h('span', null, text)))),
          h(Callout, { tone: 'amber' }, h(Icon, { name: 'zap', size: 15 }), h('div', null, channel.caveat)),
          h(Callout, { tone: 'grey' }, h(Icon, { name: 'clock', size: 15 }), h('div', null, t('wizGuideSoon'))));
        footer = h(React.Fragment, null,
          h(Btn, { tone: 'ghost', onClick: close }, t('close')),
          h('span', { className: 'fm-spacer' }),
          h(Btn, { tone: 'primary', size: 'lg', href: channel.applyUrl, onClick: onApply }, h(Icon, { name: 'external', size: 16 }), t('wizGoApply')));
      } else if (wizardMode === 'manage') {
        const activeModels = status?.activeModels || [];
        const isDefault = channelIsDefault(status, current);
        const pendingVerification = Boolean(status?.enabled && status?.verification === 'unverified');
        const note = status?.isNative ? fmt(t, 'manageRemoveHintNative', { env: status.keyEnv }) : fmt(t, 'manageRemoveHintCustom', { env: status.keyEnv, routeId: status?.routeId });
        body = h(React.Fragment, null,
          h('h3', { className: 'fm-dw-title' }, status?.displayName || title),
          h('p', { className: 'fm-dw-sub' }, isDefault ? t('manageDefaultDesc') : status?.enabled ? t('manageEnabledDesc') : t('manageDisabledDesc')),
          pendingVerification ? h(Feedback, { t, kind: 'warning', main: t('verificationPending'), detail: t('manageUnverifiedDesc') }) : null,
          status?.error ? h(Feedback, { t, kind: 'error', main: t('needsAttention'), detail: status.error }) : null,
          h('div', { className: 'fm-sum' },
            h('div', { className: 'fm-sum-row' }, h('span', { className: 'fm-sum-k' }, t('statusLabel')), h('span', { className: 'fm-sum-v' }, status?.error ? h(Pill, { tone: 'red' }, t('needsAttention')) : status?.enabled ? h(Pill, { tone: pendingVerification ? 'amber' : 'green' }, pendingVerification ? t('verificationPending') : t('statusEnabled')) : h(Pill, { tone: 'idle' }, t('statusUnconfigured')), ' ', isDefault ? h(Pill, { tone: 'accent' }, t('defaultChannelBadge')) : null)),
            h('div', { className: 'fm-sum-row' }, h('span', { className: 'fm-sum-k' }, t('enabledModels')), h('span', { className: 'fm-sum-v' }, h('div', { className: 'fm-model-chips' }, activeModels.map(model => h('span', { key: model.id, className: 'fm-mchip' }, model.name + (model.inputs && model.inputs.includes('image') ? ' · ' + t('wizImageTag') : '')))))),
            h('div', { className: 'fm-sum-row' }, h('span', { className: 'fm-sum-k' }, t('providerId')), h('span', { className: 'fm-sum-v' }, h('code', { className: 'fm-code' }, status?.routeId || '—'))),
            h('div', { className: 'fm-sum-row' }, h('span', { className: 'fm-sum-k' }, t('baseURL')), h('span', { className: 'fm-sum-v' }, h('code', { className: 'fm-code' }, status?.baseURL || '—'))),
            h('div', { className: 'fm-sum-row' }, h('span', { className: 'fm-sum-k' }, t('credential')), h('span', { className: 'fm-sum-v' }, h('code', { className: 'fm-code' }, status?.keyMasked || t('wizardKeyStored')), h('span', { className: 'fm-sum-ss' }, t('credentialRef') + ': ' + (status?.keyEnv || '—'))))),
          status?.isNative ? h(Callout, { tone: 'grey' }, h(Icon, { name: 'info', size: 15 }), h('div', null, t('manageNativeModelsNote'))) : null,
          wizard.testFeedback ? h(Feedback, { t, kind: wizard.testFeedback.kind, main: wizard.testFeedback.main, detail: wizard.testFeedback.detail, code: wizard.testFeedback.code, providerId: wizard.channelId }) : null,
          h('div', { className: 'fm-prov-foot' },
            h(Btn, { tone: 'ghost', size: 'sm', onClick: onManageTest, disabled: Boolean(testingId) || Boolean(defaultingId) || !status?.enabled }, testingId ? h(Spinner) : h(Icon, { name: 'plug', size: 14 }), testingId ? t('testingConnection') : t('testConnection')),
            h(Btn, { tone: 'ghost', size: 'sm', onClick: onManageReplace, disabled: Boolean(testingId) || Boolean(defaultingId) }, h(Icon, { name: 'key', size: 14 }), t('replaceKey')),
            status?.enabled && !isDefault ? h(Btn, { tone: 'soft', size: 'sm', onClick: onManageDefault, disabled: Boolean(testingId) || Boolean(defaultingId) }, defaultingId ? h(Spinner) : null, t('setDefault')) : null,
            h('span', { className: 'fm-spacer' }),
            h(Btn, { tone: 'danger', size: 'sm', onClick: onManageRemove, disabled: Boolean(testingId) || Boolean(defaultingId) }, h(Icon, { name: 'trash', size: 14 }), t('removeChannel'))),
          h(Callout, { tone: 'grey' }, h(Icon, { name: 'shield', size: 14 }), h('span', null, note)));
        footer = h(React.Fragment, null, h('span', { className: 'fm-spacer' }), h(Btn, { tone: 'ghost', onClick: close }, t('close')));
      } else {
        const validation = validateKeyInput(t, preset, wizard.key);
        const probe = wizard.probe;
        const category = probe && probe.status === 'done' && !probe.ok ? probeCategory(probe.code) : null;
        const probeCat = category ? t('probe.' + category + '.title') : '';
        const probeDesc = category ? t('probe.' + category + '.desc') : '';
        const probeTips = category ? [t('probe.' + category + '.tip1'), t('probe.' + category + '.tip2'), t('probe.' + category + '.tip3')] : [];
        const probeHint = category ? t('probe.' + category + '.hint') : '';
        const probeModel = probe?.modelId || (selectedAvailable[0] || models[0]?.id) || '';
        const masked = maskKey(wizard.key || ((preset.keyPrefix || 'sk-') + 'xxxxxxxxxxxxxxxx'));
        let stepBody;
        if (step === 1) {
          const guide = preset.guide || [];
          const generic = [t('wizGeneric1'), t('wizGeneric2'), t('wizGeneric3'), t('wizGeneric4')];
          stepBody = h(React.Fragment, null,
            h('h3', { className: 'fm-dw-title' }, t('wiz1Title')),
            h('p', { className: 'fm-dw-sub' }, fmt(t, 'wiz1Sub', { minutes: preset.minutes })),
            h(Callout, { tone: 'info' }, h(Icon, { name: 'gift', size: 16 }), h('div', null, h('b', null, t('wizClaimable') + channel.quotaShort), h('div', null, channel.quota))),
            h('div', { className: 'fm-apply-box' },
              h('div', { className: 'fm-apply-meta' }, h('b', null, channel.name), ' · ' + t('wizThreshold') + channel.thresholdLabel + (channel.overseasNetwork ? t('wizOverseas') : '')),
              h('div', { className: 'fm-apply-actions' },
                h(Btn, { tone: 'primary', size: 'lg', href: channel.applyUrl, onClick: onApply }, h(Icon, { name: 'external', size: 16 }), t('wizGoApply')),
                channel.keysUrl ? h(Btn, { tone: 'ghost', size: 'lg', href: channel.keysUrl, onClick: onApply }, t('wizGoKeys')) : null),
              h('div', { className: 'fm-callout fm-callout-info', style: { marginTop: '2px' } }, h(Icon, { name: 'info', size: 14 }), h('span', null, wizard.applied ? t('wizAppliedHint') : t('wizApplyHint')))),
            h('div', { className: 'fm-guide-list' }, guide.map((text, index) => h('div', { key: index, className: 'fm-g-item' }, h('span', { className: 'fm-g-no' }, index + 1), h('span', null, text)))),
            preset.note ? h(Callout, { tone: 'amber' }, h(Icon, { name: 'zap', size: 15 }), h('div', null, preset.note)) : null,
            h('details', { className: 'fm-details' },
              h('summary', null, t('wizGenericSummary')),
              h('div', { className: 'fm-details-body' }, generic.map((text, index) => h('div', { key: index, className: 'fm-g-item' }, h('span', { className: 'fm-g-no', style: { width: '20px', height: '20px', fontSize: '10.5px' } }, index + 1), h('span', null, text))))),
            h('button', { type: 'button', role: 'checkbox', 'aria-checked': wizard.gotKey, className: 'fm-checkrow' + (wizard.gotKey ? ' fm-checkrow-on' : ''), onClick: onGotKey },
              h('span', { className: 'fm-cbx', 'aria-hidden': true }, wizard.gotKey ? h(Icon, { name: 'check', size: 13 }) : null),
              h('span', { className: 'fm-check-main' }, h('span', { className: 'fm-check-title' }, t('wizGotKey')), h('span', { className: 'fm-check-sub' }, t('wizGotKeySub')))));
          footer = h(React.Fragment, null,
            h('span', { className: 'fm-spacer' }),
            h(Btn, { tone: 'primary', size: 'lg', onClick: () => onStep(2), disabled: !wizard.gotKey }, t('wizNextPaste')));
        } else if (step === 2) {
          stepBody = h(React.Fragment, null,
            h('h3', { className: 'fm-dw-title' }, wizardMode === 'replace' ? t('wiz2TitleReplace') : t('wiz2TitleCreate')),
            h('p', { className: 'fm-dw-sub' }, t('wiz2Sub')),
            wizardMode === 'replace' && status?.keyMasked ? h(Callout, { tone: 'grey' }, h(Icon, { name: 'key', size: 15 }), h('div', null, t('wiz2CurrentKey') + ' ', h('code', { className: 'fm-code' }, status.keyMasked))) : null,
            h('div', { className: 'fm-field-wrap' + (validation.state === 'err' ? ' fm-field-err' : validation.state === 'warn' ? ' fm-field-warn' : '') },
              h('input', {
                id: inputId, ref: keyInputRef, className: 'fm-input', type: wizard.showKey ? 'text' : 'password', value: wizard.key,
                placeholder: preset.keyPlaceholder, autoComplete: 'off', spellCheck: false, autoCapitalize: 'off',
                'aria-label': t('apiKeyLabel'), onChange: event => onKey(event.target.value),
              }),
              h('button', { type: 'button', className: 'fm-eye', onClick: onToggleShowKey, title: wizard.showKey ? t('hideKey') : t('showKey'), 'aria-label': wizard.showKey ? t('hideKey') : t('showKey') }, h(Icon, { name: wizard.showKey ? 'eyeoff' : 'eye', size: 17 }))),
            h('div', { className: 'fm-callout ' + (validation.state === 'err' ? 'fm-callout-red' : validation.state === 'warn' ? 'fm-callout-amber' : 'fm-callout-info') },
              h(Icon, { name: validation.state === 'err' || validation.state === 'warn' ? 'alert' : 'info', size: 14 }), h('span', null, validation.msg)),
            h(Callout, { tone: 'grey' }, h(Icon, { name: 'shield', size: 14 }), h('span', null, fmt(t, 'wiz2SaveHint', { masked }))),
            h('a', { className: 'fm-link', href: channel.keysUrl || channel.applyUrl, target: '_blank', rel: 'noopener noreferrer', onClick: onApply }, h(Icon, { name: 'external', size: 13 }), t('wiz2GetKeyAgain')));
          footer = h(React.Fragment, null,
            h(Btn, { tone: 'ghost', onClick: wizardMode === 'replace' ? close : () => onStep(1) }, wizardMode === 'replace' ? t('cancel') : t('wizPrev')),
            h('span', { className: 'fm-spacer' }),
            h(Btn, { tone: 'primary', size: 'lg', onClick: onStartProbe, disabled: !validation.ok }, t('wizTestConnect')));
        } else if (step === 3) {
          const running = probe?.status === 'running';
          const done = probe?.status === 'done';
          const ok = Boolean(done && probe.ok);
          const failed = Boolean(done && !probe.ok);
          stepBody = h(React.Fragment, null,
            h('h3', { className: 'fm-dw-title' }, failed ? t('wiz3TitleFailed') : t('wiz3Title')),
            h('p', { className: 'fm-dw-sub' }, t('wiz3Sub')),
            h('div', { className: 'fm-probes' },
              h('div', { className: 'fm-probe fm-probe-ok' },
                h('span', { className: 'fm-probe-ic' }, h(Icon, { name: 'check', size: 13 })),
                h('div', { className: 'fm-probe-main' }, h('div', { className: 'fm-probe-title' }, t('wizProbeFormat')), h('div', { className: 'fm-probe-detail' }, fmt(t, 'wizProbeFormatDetail', { masked })))),
              h('div', { className: 'fm-probe ' + (running ? '' : ok ? 'fm-probe-ok' : failed ? 'fm-probe-fail' : '') },
                h('span', { className: 'fm-probe-ic' }, running ? h(Spinner) : ok ? h(Icon, { name: 'check', size: 13 }) : failed ? h(Icon, { name: 'x', size: 13 }) : h('span', { style: { width: '6px', height: '6px', borderRadius: '50%', background: 'currentColor', display: 'block' } })),
                h('div', { className: 'fm-probe-main' },
                  h('div', { className: 'fm-probe-title' }, t('wizProbeRequest')),
                  h('div', { className: 'fm-probe-detail' }, running ? fmt(t, 'wizProbeModel', { model: probeModel }) : ok ? fmt(t, 'wizProbeOk', { ms: probe.durationMs || 0 }) : failed ? ((probe.detail || '') ? fmt(t, 'error.providerDetail', { detail: probe.detail }) : '') : '')))),
            !done && !running ? h('div', { className: 'fm-pill fm-pill-idle' }, t('wizProbePending')) : null,
            running ? h('div', { className: 'fm-callout fm-callout-info' }, h(Spinner), h('span', null, t('wizProbePending'))) : null,
            failed ? h(React.Fragment, null,
              h(Callout, { tone: 'red' },
                h(Icon, { name: 'alert', size: 16 }),
                h('div', null, h('b', null, probeCat + ' · ' + (probe.code || 'error')), h('div', { style: { marginTop: '3px' } }, probeDesc))),
              h('div', { className: 'fm-guide-list' }, probeTips.map((tip, index) => h('div', { key: index, className: 'fm-g-item' }, h('span', { className: 'fm-g-no' }, index + 1), h('span', null, tip)))),
              h('div', { className: 'fm-callout fm-callout-info' }, h(Icon, { name: 'zap', size: 14 }), h('span', null, probeHint)),
              category === 'privacy' ? h(Btn, { tone: 'primary', size: 'sm', href: 'https://openrouter.ai/settings/privacy' }, h(Icon, { name: 'external', size: 14 }), t('providerPrivacy') || 'OpenRouter privacy settings') : null) : null,
            ok ? h(React.Fragment, null,
              h(Callout, { tone: 'green' }, h(Icon, { name: 'checkcircle', size: 16 }), h('div', null, h('b', null, fmt(t, 'wizProbeOk', { ms: probe.durationMs || 0 })), ' · ' + fmt(t, 'wizProbeModel', { model: probe.modelId || probeModel }))),
              h('div', { className: 'fm-pick-head' }, h('b', { style: { fontSize: '13px' } }, t('wizPickModels')), ' ', h('span', { style: { fontSize: '11.5px', color: 'var(--dsw-alias-label-secondary)' } }, t('wizPickModelsSub'))),
              isNative ? h(Callout, { tone: 'amber' }, h(Icon, { name: 'zap', size: 15 }), h('span', null, t('wizNativeModelsNote'))) : null,
              h('div', { className: 'fm-model-list' }, models.map(model => {
                const on = selectedAvailable.includes(model.id);
                return h('button', {
                  key: model.id, type: 'button', role: 'checkbox', 'aria-checked': on, disabled: isNative,
                  className: 'fm-modelrow' + (on ? ' fm-modelrow-on' : ''), onClick: () => onToggleModel(model.id),
                },
                  h('span', { className: 'fm-cbx', 'aria-hidden': true }, on ? h(Icon, { name: 'check', size: 13 }) : null),
                  h('span', { className: 'fm-modelrow-main' }, h('span', { className: 'fm-mname' }, model.name), h('span', { className: 'fm-mid' }, model.id)),
                  h('span', { className: 'fm-mtags' }, h(Pill, { tone: 'grey' }, model.context), model.inputs && model.inputs.includes('image') ? h(Pill, { tone: 'blue' }, t('wizImageTag')) : null));
              }))) : null);
          if (running) footer = h(React.Fragment, null, h('span', { className: 'fm-spacer' }), h(Btn, { tone: 'primary', size: 'lg', disabled: true }, h(Spinner), t('wizProbePending')));
          else if (failed) footer = h(React.Fragment, null,
            h(Btn, { tone: 'ghost', onClick: () => onStep(2) }, t('wizPrev')),
            h('span', { className: 'fm-spacer' }),
            probe?.code === 'rate_limited'
              ? h(Btn, { tone: 'soft', size: 'lg', onClick: () => onStep(4), disabled: selectedAvailable.length === 0 }, t('wizSaveUnverified'))
              : null,
            h(Btn, { tone: 'primary', size: 'lg', onClick: onStartProbe }, h(Icon, { name: 'refresh', size: 15 }), t('wizRetryTest')));
          else if (ok) footer = h(React.Fragment, null, h(Btn, { tone: 'ghost', onClick: () => onStep(2) }, t('wizPrev')), h('span', { className: 'fm-spacer' }), h(Btn, { tone: 'primary', size: 'lg', onClick: () => onStep(4), disabled: selectedAvailable.length === 0 }, t('wizNextConfirm')));
          else footer = h(React.Fragment, null, h(Btn, { tone: 'ghost', onClick: () => onStep(2) }, t('wizPrev')), h('span', { className: 'fm-spacer' }), h(Btn, { tone: 'primary', size: 'lg', onClick: onStartProbe }, t('wizTestConnect')));
        } else {
          if (wizard.saved) {
            const result = wizard.saveResult || {};
            const selectedModels = (wizard.selectedModels || []).map(id => models.find(m => m.id === id)).filter(Boolean);
            const first = selectedModels[0] || models[0];
            const warningText = result.warning ? t('wizDoneWarningRate') : null;
            const defaultHint = result.defaultApplied && first ? fmt(t, 'wizDoneDefaultHint', { model: first.name }) : null;
            stepBody = h('div', { className: 'fm-done' },
              h('span', { className: 'fm-done-ic' }, h(Icon, { name: 'check', size: 28 })),
              h('h2', null, wizardMode === 'replace' ? t('wizDoneTitleReplace') : t('wizDoneTitleCreate')),
              h('p', null, wizardMode === 'replace' ? t('wizDoneSubReplace') : t('wizDoneSubCreate')),
              first ? h('div', { className: 'fm-mini-sel' }, h(Logo, { channel, size: 22 }), first.name, h(Pill, { tone: 'green' }, t('freeBadge'))) : null,
              defaultHint ? h('p', null, defaultHint) : null,
              warningText ? h(Feedback, { t, kind: 'warning', main: warningText }) : null,
              result.defaultWarning === 'default_save_failed' ? h(Feedback, { t, kind: 'warning', main: t('warningDefaultSaved') }) : null,
              result.defaultWarning === 'default_unavailable' ? h(Feedback, { t, kind: 'warning', main: t('warningDefaultUnavailable') }) : null,
              result.defaultReplaced ? h(Feedback, { t, kind: 'warning', main: fmt(t, 'defaultReplacedNotice', { from: result.defaultReplaced.from, to: result.defaultReplaced.to }) }) : null,
              result.reasoningEffortReset ? h(Feedback, { t, kind: 'warning', main: t('warningEffortReset') }) : null,
              h('div', { className: 'fm-done-acts' },
                h(Btn, { tone: 'primary', size: 'lg', onClick: onDoneGoUse }, h(Icon, { name: 'chat', size: 16 }), t('wizDoneGoUse')),
                h(Btn, { tone: 'ghost', onClick: onDoneAnother }, t('wizDoneAnother')),
                h('button', { type: 'button', className: 'fm-link fm-link-muted', onClick: onDoneStay }, t('wizDoneStay'))));
            footer = h(React.Fragment, null, h('span', { className: 'fm-spacer' }), h(Btn, { tone: 'ghost', onClick: close }, t('close')));
          } else if (wizard.saving) {
            stepBody = h('div', { className: 'fm-saving' }, h(Spinner), h('h3', { className: 'fm-dw-title' }, t('wizSavingTitle')), h('p', { className: 'fm-dw-sub' }, t('wizSavingSub')));
            footer = h(React.Fragment, null, h('span', { className: 'fm-spacer' }), h(Btn, { tone: 'primary', size: 'lg', disabled: true }, h(Spinner), t('wizSavingWait')));
          } else {
            const selectedModels = (wizard.selectedModels || []).map(id => models.find(m => m.id === id)).filter(Boolean);
            const first = selectedModels[0] || models[0];
            const routeId = status?.routeId || (preset ? preset.routeId : '');
            const keyEnv = status?.keyEnv || preset?.keyEnv || '';
            const apiLabel = status?.isNative ? t('adapterNativeTag') : (status?.apiLabel || preset?.apiLabel || t('openAICompatible'));
            const baseURL = status?.baseURL || preset?.baseURL || '';
            stepBody = h(React.Fragment, null,
              h('h3', { className: 'fm-dw-title' }, t('wiz4Title')),
              h('p', { className: 'fm-dw-sub' }, wizardMode === 'replace' ? t('wiz4SubReplace') : t('wiz4SubCreate')),
              h('div', { className: 'fm-sum' },
                h('div', { className: 'fm-sum-row' }, h('span', { className: 'fm-sum-k' }, t('wiz4Cred')), h('span', { className: 'fm-sum-v' }, h('code', { className: 'fm-code' }, keyEnv), ' · ', h('code', { className: 'fm-code' }, maskKey(wizard.key)), h('span', { className: 'fm-sum-ss' }, t('wiz4CredSub')))),
                h('div', { className: 'fm-sum-row' }, h('span', { className: 'fm-sum-k' }, t('wiz4Route')), h('span', { className: 'fm-sum-v' }, h('code', { className: 'fm-code' }, routeId), ' ', h(Pill, { tone: isNative ? 'blue' : 'grey' }, apiLabel), h('span', { className: 'fm-sum-ss' }, isNative ? t('wiz4RouteSubNative') : t('wiz4RouteSubCustom')))),
                h('div', { className: 'fm-sum-row' }, h('span', { className: 'fm-sum-k' }, t('wiz4BaseURL')), h('span', { className: 'fm-sum-v' }, h('code', { className: 'fm-code' }, baseURL))),
                h('div', { className: 'fm-sum-row' }, h('span', { className: 'fm-sum-k' }, t('wiz4Models')), h('span', { className: 'fm-sum-v' }, h('div', { className: 'fm-model-chips' }, selectedModels.map(model => h('span', { key: model.id, className: 'fm-mchip' }, model.name))))),
                h('div', { className: 'fm-sum-row' }, h('span', { className: 'fm-sum-k' }, t('wiz4Effect')), h('span', { className: 'fm-sum-v' }, t('wiz4EffectSub')))),
              wizardMode === 'create' ? h('div', { className: 'fm-switchrow' },
                h('button', { type: 'button', className: 'fm-switch' + (wizard.asDefault ? ' fm-switch-on' : ''), role: 'switch', 'aria-checked': Boolean(wizard.asDefault), 'aria-label': t('wiz4DefaultTitle'), onClick: onToggleAsDefault }),
                h('div', { className: 'fm-switchrow-main' }, h('span', { className: 'fm-switchrow-title' }, t('wiz4DefaultTitle')), h('span', { className: 'fm-switchrow-sub' }, wizard.asDefault && first ? fmt(t, 'wiz4DefaultOn', { model: first.name }) : t('wiz4DefaultOff')))) : null,
              probe?.status === 'done' && probe.code === 'rate_limited'
                ? h(Callout, { tone: 'amber' }, h(Icon, { name: 'alert', size: 15 }), h('span', null, t('wiz429Note')))
                : null,
              wizard.error ? h(Feedback, { t, kind: 'error', main: errorResult(t, wizard.error).main, detail: errorResult(t, wizard.error).detail, code: wizard.error.code, providerId: wizard.channelId }) : null,
              h(Callout, { tone: 'grey' }, h(Icon, { name: 'shield', size: 14 }), h('span', null, fmt(t, 'wiz4MaskHint', { masked: maskKey(wizard.key) }))));
            footer = h(React.Fragment, null,
              h(Btn, { tone: 'ghost', onClick: () => onStep(3), disabled: wizard.saving }, t('wizBackPrev')),
              h('span', { className: 'fm-spacer' }),
              h(Btn, { tone: 'primary', size: 'lg', onClick: onSave, disabled: wizard.saving || selectedAvailable.length === 0 }, h(Icon, { name: 'check', size: 15 }), wizardMode === 'replace' ? t('wizSaveNewKey') : t('wizSaveEnable')));
          }
        }
        body = stepBody;
      }

      const probeState = wizard.probe?.status === 'done'
        ? 'done-' + (wizard.probe.ok ? 'ok' : (wizard.probe.code || 'error'))
        : (wizard.probe?.status || 'idle');
      const panelKey = wizardMode === 'guide'
        ? wizard.channelId + ':guide'
        : wizardMode === 'manage'
          ? wizard.channelId + ':manage'
          : wizard.channelId + ':' + wizardMode + ':' + (wizard.saved ? 'done' : wizard.saving ? 'saving' : 'step-' + step + ':' + probeState);

      return h(React.Fragment, null,
        h('div', { className: 'fm-drawer-scrim' + (closing ? ' fm-closing' : ''), onClick: close }),
        h('aside', {
          className: 'fm-drawer fm-app' + (closing ? ' fm-closing' : ''),
          ref: drawerRef, role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabIndex: -1, onKeyDown,
          onClickCapture: event => { if (closing) { event.preventDefault(); event.stopPropagation(); } },
        },
          h('div', { className: 'fm-drawer-head' },
            channel ? h(Logo, { channel, size: 46 }) : null,
            h('div', { className: 'fm-drawer-title-wrap' }, h('div', { className: 'fm-drawer-title' }, title), h('div', { className: 'fm-drawer-sub' }, sub)),
            h('button', { type: 'button', className: 'fm-close', onClick: close, 'aria-label': t('close'), disabled: !canClose }, h(Icon, { name: 'x', size: 17 }))),
          wizardMode === 'create' || wizardMode === 'replace' ? wizardSteps(t, step) : null,
          h('div', { className: 'fm-drawer-body' }, h('div', { key: panelKey, className: 'fm-step-panel' }, body)),
          h('div', { className: 'fm-drawer-foot' }, footer)));
    }

    function ConfirmDialog({ t, confirm, closing = false, onCancel, onConfirm }) {
      const dialogRef = useRef(null);
      useEffect(() => {
        const previous = document.activeElement;
        dialogRef.current?.focus();
        return () => {
          if (previous && typeof previous.focus === 'function' && document.contains(previous)) previous.focus();
        };
      }, []);
      useEffect(() => {
        if (closing) dialogRef.current?.focus();
      }, [closing]);
      const onKeyDown = (event) => {
        if (closing) {
          event.stopPropagation();
          if (event.key === 'Tab' || event.key === 'Enter' || event.key === ' ') event.preventDefault();
          return;
        }
        if (event.key !== 'Tab') return;
        event.stopPropagation();
        const root = dialogRef.current;
        if (!root) return;
        const nodes = Array.from(root.querySelectorAll('button:not([disabled])')).filter(node => node.getClientRects().length > 0);
        if (nodes.length === 0) { event.preventDefault(); return; }
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      };
      return h('div', { className: 'fm-confirm-scrim' + (closing ? ' fm-closing' : ''), onMouseDown: event => { if (event.target === event.currentTarget && !confirm.busy && !closing) onCancel(); } },
        h('div', { className: 'fm-confirm fm-app' + (closing ? ' fm-closing' : ''), ref: dialogRef, role: 'alertdialog', 'aria-modal': 'true', 'aria-label': fmt(t, 'removeTitle', { name: confirm.name }), tabIndex: -1, onKeyDown },
          h('div', { className: 'fm-confirm-title' }, fmt(t, 'removeTitle', { name: confirm.name })),
          h('div', { className: 'fm-confirm-body' }, confirm.body),
          confirm.isDefault ? h(Callout, { tone: 'amber' }, h(Icon, { name: 'alert', size: 15 }), h('span', null, t('removeDefaultNotice'))) : null,
          confirm.error ? h(Feedback, { t, kind: 'error', main: confirm.error.main, detail: confirm.error.detail }) : null,
          h('div', { className: 'fm-confirm-actions' },
            h(Btn, { tone: 'ghost', onClick: onCancel, disabled: confirm.busy || closing }, t('cancel')),
            h(Btn, { tone: 'danger-solid', onClick: onConfirm, disabled: confirm.busy || closing }, confirm.busy ? h(Spinner) : h(Icon, { name: 'trash', size: 14 }), confirm.busy ? t('removing') : t('confirmRemove')))));
    }

    function FreeModelsApp({ t, onClose, onLeave }) {
      const [catalog, setCatalog] = useState(null);
      const [loadState, setLoadState] = useState('loading');
      const [loadError, setLoadError] = useState(null);
      const [refreshing, setRefreshing] = useState(false);
      const [view, setView] = useState('center');
      const [filter, setFilter] = useState('all');
      const [quick, setQuick] = useState(false);
      const [query, setQuery] = useState('');
      const [wizard, setWizard] = useState(null);
      const [confirm, setConfirm] = useState(null);
      const [toast, setToast] = useState(null);
      const [toastLeaving, setToastLeaving] = useState(false);
      const [testingId, setTestingId] = useState(null);
      const [defaultingId, setDefaultingId] = useState(null);
      const [defaultOverride, setDefaultOverride] = useState(null);
      const [updateInfo, setUpdateInfo] = useState(null);
      const [updateState, setUpdateState] = useState('idle');
      const [updateError, setUpdateError] = useState(null);
      const wizardPresence = useExitPresence(wizard, motionMs(EXIT_MS.drawer), exitWizardSnapshot);
      const confirmPresence = useExitPresence(confirm, motionMs(EXIT_MS.confirm));
      const closingLayer = wizardPresence.closing || confirmPresence.closing;
      useEffect(() => {
        if (!closingLayer) return undefined;
        // Focus can fall to <body> when the clicked button becomes disabled or
        // a scrim is pressed. Guard the whole exit window, not just the
        // closing subtree, then restore the original focus on unmount.
        const block = (event) => {
          event.preventDefault();
          event.stopPropagation();
        };
        window.addEventListener('keydown', block, true);
        return () => window.removeEventListener('keydown', block, true);
      }, [closingLayer]);
      const alive = useRef(true);
      const seq = useRef(0);
      const probeSeq = useRef(0);
      const updateSeq = useRef(0);
      const tRef = useRef(t);
      tRef.current = t;

      const refreshCatalog = useCallback(async (mode, initial) => {
        const mySeq = ++seq.current;
        if (initial) setLoadState('loading');
        else setRefreshing(true);
        const result = await callApi(mode === 'refresh' || mode === 'auto' ? '/catalog?refresh=1' : '/catalog');
        if (!alive.current || mySeq !== seq.current) return;
        if (result && result.ok && result.directory && result.channels) {
          setCatalog(result);
          setLoadError(null);
          setLoadState('ready');
          setDefaultOverride(null);
          if (mode === 'refresh') {
            const openRouter = result.openRouter;
            const count = result.channels.openrouter?.models?.length || 0;
            if (openRouter?.live && !openRouter.error) {
              setToastLeaving(false);
              setToast({ type: 'ok', message: fmt(tRef.current, 'toastRefreshed', { count }) });
            } else {
              setToastLeaving(false);
              setToast({ type: 'warn', message: tRef.current('toastRefreshStale') });
            }
          }
        } else if (initial) {
          setLoadState('error');
          setLoadError(errorResult(tRef.current, result));
        } else if (mode === 'refresh') {
          const message = errorResult(tRef.current, result);
          setToastLeaving(false);
          setToast({ type: 'error', message: message.main });
        }
        if (!initial) setRefreshing(false);
      }, []);

      const checkUpdates = useCallback(async (force) => {
        const mySeq = ++updateSeq.current;
        setUpdateState('checking');
        setUpdateError(null);
        const result = await callApi('/update-check' + (force ? '?force=1' : ''));
        if (!alive.current || mySeq !== updateSeq.current) return;
        if (result && result.ok) {
          setUpdateInfo(result);
          setUpdateState('ready');
        } else {
          setUpdateError(updateCheckErrorResult(tRef.current, result));
          setUpdateState('error');
        }
      }, []);

      useEffect(() => {
        alive.current = true;
        (async () => {
          await refreshCatalog('load', true);
          if (alive.current) void refreshCatalog('auto', false);
        })();
        return () => { alive.current = false; };
      }, [refreshCatalog]);

      useEffect(() => {
        void checkUpdates(false);
      }, [checkUpdates]);

      useEffect(() => {
        if (!toast) return undefined;
        const exitMs = motionMs(EXIT_MS.toast);
        const leaveTimer = setTimeout(() => setToastLeaving(true), Math.max(0, 3000 - exitMs));
        const hideTimer = setTimeout(() => setToast(null), 3000);
        return () => {
          clearTimeout(leaveTimer);
          clearTimeout(hideTimer);
        };
      }, [toast]);

      const closeWizard = useCallback(() => {
        setWizard(prev => {
          if (prev && prev.saving) return prev;
          probeSeq.current += 1;
          return null;
        });
      }, []);

      useEffect(() => {
        const onKey = (event) => {
          if (event.key !== 'Escape') return;
          if (confirm) {
            event.preventDefault();
            event.stopPropagation();
            if (!confirm.busy) setConfirm(null);
            return;
          }
          if (wizard) {
            event.preventDefault();
            event.stopPropagation();
            if (!wizard.saving) closeWizard();
          }
        };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
      }, [confirm, wizard, closeWizard]);

      const statuses = catalog?.channels || {};
      const directory = catalog?.directory || null;
      const defaultSel = defaultOverride || catalog?.defaultSelection || null;
      const version = catalog?.version || updateInfo?.current || '0.3.0';
      const presetByChannel = directory ? new Map(directory.presets.map(p => [p.channelId, p])) : new Map();
      const channelById = directory ? new Map(directory.channels.map(c => [c.id, c])) : new Map();

      const showToast = (type, message) => {
        setToastLeaving(false);
        setToast({ type, message });
      };

      const openWizard = (channelId, mode) => {
        if (mode === 'center') { setView('center'); return; }
        if (!channelId) return;
        const status = statuses[channelId];
        const models = status?.models || [];
        const preset = presetByChannel.get(channelId);
        probeSeq.current += 1;
        let step = 1;
        let selectedModels = models.map(m => m.id);
        let asDefault = mode === 'create';
        if (mode === 'replace') {
          step = 2;
          const existing = (status?.activeModels || []).map(m => m.id).filter(id => models.some(m => m.id === id));
          selectedModels = existing.length > 0 ? existing : models.map(m => m.id);
          asDefault = false;
        }
        const wizardMode = preset ? mode : 'guide';
        setConfirm(null);
        setWizard({
          channelId, mode: wizardMode, step: wizardMode === 'guide' ? 0 : step, key: '', showKey: false, gotKey: false, applied: false,
          probe: null, selectedModels, asDefault, saving: false, saved: false, saveResult: null, error: null, testFeedback: null,
        });
      };

      const goStep = (step) => {
        setWizard(prev => {
          if (!prev) return prev;
          return { ...prev, step, error: null, ...(step === 2 ? { probe: null } : {}) };
        });
      };

      const toggleShowKey = () => setWizard(prev => prev ? { ...prev, showKey: !prev.showKey } : prev);
      const toggleGotKey = () => setWizard(prev => prev ? { ...prev, gotKey: !prev.gotKey } : prev);
      const noteApply = () => { setWizard(prev => prev ? { ...prev, applied: true } : prev); showToast('', tRef.current('toastOpenedOfficial')); };
      const onKey = (value) => setWizard(prev => prev ? { ...prev, key: value, probe: null, saved: false, error: null, testFeedback: null } : prev);
      const toggleModel = (id) => setWizard(prev => {
        if (!prev || prev.mode === 'native') return prev;
        const exists = (prev.selectedModels || []).includes(id);
        return { ...prev, selectedModels: exists ? prev.selectedModels.filter(x => x !== id) : [...(prev.selectedModels || []), id] };
      });
      const toggleAsDefault = () => setWizard(prev => prev && !prev.saving && !prev.saved ? { ...prev, asDefault: !prev.asDefault } : prev);

      const startProbe = async () => {
        const current = wizard;
        if (!current) return;
        const channelStatus = statuses[current.channelId];
        const models = channelStatus?.models || [];
        const preferred = (current.selectedModels || []).find(id => models.some(m => m.id === id)) || models[0]?.id;
        if (!preferred) { showToast('error', tRef.current('error.models_required')); return; }
        const token = ++probeSeq.current;
        setWizard(prev => prev && prev.channelId === current.channelId ? { ...prev, step: 3, probe: { status: 'running' }, error: null } : prev);
        const result = await callApi('/probe', { method: 'POST', body: { channelId: current.channelId, apiKey: current.key, modelId: preferred } });
        if (!alive.current) return;
        setWizard(prev => {
          if (!prev || prev.channelId !== current.channelId || probeSeq.current !== token) return prev;
          if (result && result.ok) {
            let selected = current.mode === 'replace'
              ? (current.selectedModels || []).filter(id => models.some(m => m.id === id))
              : models.map(m => m.id);
            if (!selected || selected.length === 0) selected = models.map(m => m.id);
            return { ...prev, selectedModels: channelStatus?.isNative ? models.map(m => m.id) : selected, probe: { status: 'done', ok: true, durationMs: result.durationMs || 0, modelId: result.modelId || preferred }, error: null };
          }
          return { ...prev, probe: { status: 'done', ok: false, code: result?.code || 'unknown', detail: result?.detail, retryable: Boolean(result?.retryable), modelId: preferred } };
        });
      };

      const saveWizard = async () => {
        const current = wizard;
        if (!current || current.saving) return;
        setWizard(prev => prev ? { ...prev, saving: true, error: null } : prev);
        const result = await callApi('/save', {
          method: 'POST',
          body: { channelId: current.channelId, apiKey: current.key, models: current.selectedModels || [], asDefault: current.mode === 'create' ? current.asDefault : false },
        });
        if (!alive.current) return;
        if (result && result.ok) {
          const firstModel = result.models && result.models[0]?.id;
          setDefaultOverride(result.defaultApplied && firstModel ? { provider: result.routeId, model: firstModel } : null);
          setWizard(prev => prev ? {
            ...prev,
            saving: false,
            saved: true,
            saveResult: result,
            error: null,
            // The host orders the saved model list. Use that order so the
            // completion page names the same first model the host made default.
            ...(Array.isArray(result.models) && result.models.length > 0
              ? { selectedModels: result.models.map(model => model.id) }
              : {}),
          } : prev);
          showToast(result.warning ? 'warn' : 'ok', tRef.current(result.warning ? 'toastSavedWarn' : 'toastSaved'));
          await refreshCatalog('silent', false);
        } else {
          setWizard(prev => prev ? { ...prev, saving: false, error: result } : prev);
        }
      };

      const handleTest = async (channelId) => {
        if (testingId) return;
        setTestingId(channelId);
        setWizard(prev => prev && prev.mode === 'manage' && prev.channelId === channelId ? { ...prev, testFeedback: null } : prev);
        const result = await callApi('/test', { method: 'POST', body: { channelId } });
        if (!alive.current) return;
        setTestingId(null);
        if (result && result.ok) {
          const message = fmt(tRef.current, 'toastTestOk', { ms: result.durationMs || 0 });
          showToast('ok', message);
          setWizard(prev => prev && prev.mode === 'manage' && prev.channelId === channelId ? { ...prev, testFeedback: { kind: 'success', main: message } } : prev);
        } else {
          const message = errorResult(tRef.current, result);
          showToast('error', tRef.current('toastTestFailed') + ' · ' + message.main);
          setWizard(prev => prev && prev.mode === 'manage' && prev.channelId === channelId ? { ...prev, testFeedback: { kind: 'error', main: message.main, detail: message.detail, code: result?.code } } : prev);
        }
        if (result?.ok || result?.code === 'rate_limited') await refreshCatalog('silent', false);
      };

      const handleSetDefault = async (channelId) => {
        if (defaultingId) return;
        setDefaultingId(channelId);
        const result = await callApi('/default', { method: 'POST', body: { channelId } });
        if (!alive.current) return;
        setDefaultingId(null);
        if (result && result.ok) {
          setDefaultOverride({ provider: result.routeId, model: result.modelId });
          const status = statuses[channelId];
          const name = status?.displayName || channelById.get(channelId)?.name || channelId;
          const model = (status?.activeModels || []).find(m => m.id === result.modelId)?.name || result.modelId;
          showToast('ok', fmt(tRef.current, result.reasoningEffortReset ? 'toastDefaultSetEffort' : 'toastDefaultSet', { name, model }));
          setWizard(prev => prev && prev.mode === 'manage' && prev.channelId === channelId ? { ...prev, testFeedback: null } : prev);
          await refreshCatalog('silent', false);
        } else {
          const message = errorResult(tRef.current, result);
          showToast('error', message.main);
          setWizard(prev => prev && prev.mode === 'manage' && prev.channelId === channelId ? { ...prev, testFeedback: { kind: 'error', main: message.main, detail: message.detail, code: result?.code } } : prev);
        }
      };

      const askRemove = (channelId) => {
        const status = statuses[channelId];
        const channel = channelById.get(channelId);
        if (!status || !channel) return;
        const isDefault = channelIsDefault(status, defaultSel);
        const body = status.isNative
          ? fmt(tRef.current, 'removeBodyNative', { env: status.keyEnv })
          : fmt(tRef.current, 'removeBodyCustom', { env: status.keyEnv, routeId: status.routeId, count: (status.activeModels || []).length });
        setConfirm({ channelId, name: status.displayName || channel.name, body, isDefault, busy: false, error: null });
      };

      const confirmRemove = async () => {
        if (!confirm || confirm.busy) return;
        setConfirm(prev => prev ? { ...prev, busy: true, error: null } : prev);
        const result = await callApi('/remove', { method: 'POST', body: { channelId: confirm.channelId } });
        if (!alive.current) return;
        if (result && result.ok) {
          if (result.defaultMoved) setDefaultOverride({ provider: result.defaultMoved.provider, model: result.defaultMoved.model });
          probeSeq.current += 1;
          setWizard(prev => prev && prev.channelId === confirm.channelId ? null : prev);
          const message = result.defaultMoved
            ? fmt(tRef.current, 'toastRemovedMoved', { name: confirm.name, provider: result.defaultMoved.provider, model: result.defaultMoved.model })
            : fmt(tRef.current, 'toastRemoved', { name: confirm.name });
          setConfirm(null);
          showToast('ok', message);
          await refreshCatalog('silent', false);
        } else {
          const message = errorResult(tRef.current, result);
          setConfirm(prev => prev ? { ...prev, busy: false, error: message } : prev);
        }
      };

      const closeWizardAndOpen = (callback) => {
        if (wizard?.saving) return;
        probeSeq.current += 1;
        setWizard(null);
        if (callback) callback();
      };

      const doneGoUse = () => {
        closeWizardAndOpen(() => { if (onLeave) onLeave(); else { setView('models'); showToast('ok', tRef.current('toastUseInDsh')); } });
      };

      const wizardDisplay = wizardPresence.value;
      const confirmDisplay = confirmPresence.value;
      const wizardChannel = wizardDisplay ? channelById.get(wizardDisplay.channelId) : null;
      const wizardPreset = wizardDisplay ? presetByChannel.get(wizardDisplay.channelId) : null;
      const wizardStatus = wizardDisplay ? statuses[wizardDisplay.channelId] : null;

      if (loadState === 'loading') {
        return h('div', { className: 'fm-app' },
          h(Style),
          h('div', { className: 'fm-topbar' }, h('div', { className: 'fm-brand' }, h('span', { className: 'fm-brand-mark' }, h(Icon, { name: 'gift', size: 18 })), h('div', { className: 'fm-brand-text' }, h('h1', { className: 'fm-title' }, t('titleCenter')), h('p', { className: 'fm-sub' }, t('loadingCatalog')))), onClose ? h('div', { className: 'fm-top-actions' }, h('button', { type: 'button', className: 'fm-close', onClick: onClose, 'aria-label': t('close') }, h(Icon, { name: 'x', size: 17 }))) : null),
          h('div', { className: 'fm-loading', role: 'status' }, h(Spinner), h('div', null, t('loadingCatalog'))));
      }
      if (loadState === 'error' || !directory) {
        return h('div', { className: 'fm-app' },
          h(Style),
          h('div', { className: 'fm-topbar' }, h('div', { className: 'fm-brand' }, h('span', { className: 'fm-brand-mark' }, h(Icon, { name: 'gift', size: 18 })), h('div', { className: 'fm-brand-text' }, h('h1', { className: 'fm-title' }, t('titleCenter')), h('p', { className: 'fm-sub' }, t('loadFailed')))), onClose ? h('div', { className: 'fm-top-actions' }, h('button', { type: 'button', className: 'fm-close', onClick: onClose, 'aria-label': t('close') }, h(Icon, { name: 'x', size: 17 }))) : null),
          h('div', { className: 'fm-content' }, h(Feedback, { t, kind: 'error', main: t('loadFailed'), detail: loadError?.detail, actions: [h(Btn, { key: 'retry', size: 'sm', onClick: () => { setLoadState('loading'); void refreshCatalog('load', true); } }, t('retry'))] })));
      }

      const enabledCount = Object.values(statuses).filter(item => item.enabled).length;
      const presetCount = directory.presets.length;
      const headerTitle = view === 'models' ? t('titleModels') : view === 'about' ? t('titleAbout') : t('titleCenter');
      const headerSub = view === 'models' ? t('subModels') : view === 'about' ? fmt(t, 'subAbout', { version, schema: directory.schema }) : fmt(t, 'subCenter', { total: directory.channels.length, quotaChecked: directory.quotaCheckedAt });
      const topPill = view === 'models'
        ? h(Pill, { tone: enabledCount ? 'green' : 'grey' }, fmt(t, 'channelsEnabledBadge', { count: enabledCount }))
        : h(Pill, { tone: 'grey' }, h(Icon, { name: 'clock', size: 12 }), fmt(t, 'directoryUpdated', { date: directory.updatedAt }));
      const headerUpdateAvailable = Boolean(updateInfo?.ok && updateInfo.updateAvailable && updateState !== 'error' && updateInfo.latest !== version);
      const onTabKeyDown = (event) => {
        const current = VIEW_ORDER.indexOf(view);
        let next = null;
        if (event.key === 'ArrowRight') next = (current + 1) % VIEW_ORDER.length;
        else if (event.key === 'ArrowLeft') next = (current - 1 + VIEW_ORDER.length) % VIEW_ORDER.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = VIEW_ORDER.length - 1;
        if (next === null) return;
        event.preventDefault();
        const tabs = event.currentTarget;
        setView(VIEW_ORDER[next]);
        requestAnimationFrame(() => tabs.querySelectorAll('[role="tab"]')[next]?.focus());
      };

      return h('div', { className: 'fm-app' },
        h(Style),
        h('header', { className: 'fm-topbar' },
          h('div', { className: 'fm-brand' },
            h('span', { className: 'fm-brand-mark', 'aria-hidden': true }, h(Icon, { name: 'gift', size: 18 })),
            h('div', { className: 'fm-brand-text' }, h('h1', { className: 'fm-title' }, headerTitle), h('p', { className: 'fm-sub' }, headerSub))),
          h('div', { className: 'fm-top-actions' },
            topPill,
            headerUpdateAvailable ? h('button', {
              type: 'button', className: 'fm-pill fm-pill-green fm-update-pill',
              title: fmt(t, 'updateAvailable', { version: updateInfo.latest }),
              'aria-label': fmt(t, 'updateAvailable', { version: updateInfo.latest }),
              onClick: () => setView('about'),
            }, h(Icon, { name: 'arrowUp', size: 12 }), fmt(t, 'updateAvailableShort', { version: updateInfo.latest })) : null,
            h(Btn, { tone: 'ghost', size: 'sm', onClick: () => refreshCatalog('refresh', false), disabled: refreshing }, refreshing ? h(Spinner) : h(Icon, { name: 'refresh', size: 14 }), refreshing ? t('refreshing') : t('refreshCatalog')),
            onClose ? h('button', { type: 'button', className: 'fm-close', onClick: onClose, 'aria-label': t('close') }, h(Icon, { name: 'x', size: 17 })) : null),
          h('nav', { className: 'fm-tabs', role: 'tablist', 'aria-label': t('navCenter'), onKeyDown: onTabKeyDown },
            h('button', { type: 'button', role: 'tab', 'aria-selected': view === 'center', tabIndex: view === 'center' ? 0 : -1, className: 'fm-tab' + (view === 'center' ? ' fm-tab-on' : ''), onClick: () => setView('center') }, h(Icon, { name: 'gift', size: 16 }), t('navCenter'), h('span', { className: 'fm-tab-badge' + (enabledCount ? ' fm-tab-badge-hot' : '') }, enabledCount + '/' + presetCount)),
            h('button', { type: 'button', role: 'tab', 'aria-selected': view === 'models', tabIndex: view === 'models' ? 0 : -1, className: 'fm-tab' + (view === 'models' ? ' fm-tab-on' : ''), onClick: () => setView('models') }, h(Icon, { name: 'sliders', size: 16 }), t('navModels')),
            h('button', { type: 'button', role: 'tab', 'aria-selected': view === 'about', tabIndex: view === 'about' ? 0 : -1, className: 'fm-tab' + (view === 'about' ? ' fm-tab-on' : ''), onClick: () => setView('about') }, h(Icon, { name: 'info', size: 16 }), t('navAbout')))),
        h('main', { className: 'fm-content' },
          h('div', { key: view, className: 'fm-view' },
            view === 'center' ? h(CenterView, { t, directory, statuses, defaultSel, filter, quick, query, openRouter: catalog.openRouter, onFilter: (value) => { setFilter(value); setQuick(false); }, onQuick: () => { setFilter('all'); setQuick(value => !value); }, onQuery: setQuery, onWizard: openWizard, onSetDefault: handleSetDefault, defaultingId }) : null,
            view === 'models' ? h(ModelsView, { t, directory, statuses, defaultSel, testingId, defaultingId, onWizard: openWizard, onTest: handleTest, onSetDefault: handleSetDefault, onRemove: askRemove }) : null,
            view === 'about' ? h(AboutView, { t, directory, statuses, openRouter: catalog.openRouter, version, updateInfo, updateState, updateError, onCheckUpdate: checkUpdates }) : null)),
        h('footer', { className: 'fm-footnote' }, h('span', null, directory.disclaimer || t('aboutDirectoryNote')), h('span', null, '·'), h('span', null, fmt(t, 'quotaChecked', { date: directory.quotaCheckedAt }))),
        wizardDisplay && wizardChannel ? h(WizardDrawer, {
          t, wizard: wizardDisplay, closing: wizardPresence.closing, channel: wizardChannel, preset: wizardPreset, status: wizardStatus, defaultSel, testingId, defaultingId,
          onClose: closeWizard, onStep: goStep, onGotKey: toggleGotKey, onToggleShowKey: toggleShowKey, onKey, onApply: noteApply,
          onStartProbe: startProbe, onToggleModel: toggleModel, onToggleAsDefault: toggleAsDefault, onSave: saveWizard,
          onManageTest: () => handleTest(wizardDisplay.channelId), onManageReplace: () => openWizard(wizardDisplay.channelId, 'replace'), onManageDefault: () => handleSetDefault(wizardDisplay.channelId), onManageRemove: () => askRemove(wizardDisplay.channelId),
          onDoneGoUse: doneGoUse, onDoneAnother: () => closeWizardAndOpen(() => setView('center')), onDoneStay: closeWizard,
        }) : null,
        confirmDisplay ? h(ConfirmDialog, {
          t, confirm: confirmDisplay, closing: confirmPresence.closing,
          onCancel: () => { if (!confirmPresence.closing && !confirmDisplay.busy) setConfirm(null); },
          onConfirm: confirmRemove,
        }) : null,
        toast ? h('div', {
          key: (toast.type || 'ok') + '|' + toast.message,
          className: 'fm-toast fm-toast-' + (toast.type || 'ok') + (toastLeaving ? ' fm-toast-leaving' : ''),
          role: toast.type === 'error' ? 'alert' : 'status', 'aria-live': 'polite',
        },
          h(Icon, { name: toast.type === 'error' ? 'alert' : toast.type === 'warn' ? 'alert' : 'check', size: 15 }), h('span', null, toast.message)) : null);
    }

    function Style() { return h('style', null, CSS); }
    function OverlayRoot({ t }) {
      const open = useSyncExternalStore(overlayStore.subscribe, overlayStore.getSnapshot, overlayStore.getSnapshot);
      const presence = useExitPresence(open, motionMs(EXIT_MS.modal));
      const visible = Boolean(presence.value);
      const modalRef = useRef(null);
      const previousFocus = useRef(null);
      useEffect(() => {
        if (!visible) return undefined;
        previousFocus.current = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => { modalRef.current?.focus(); }) : null;
        return () => {
          if (frame !== null) cancelAnimationFrame(frame);
          document.body.style.overflow = previousOverflow;
          const previous = previousFocus.current;
          if (previous && typeof previous.focus === 'function' && document.contains(previous)) previous.focus();
        };
      }, [visible]);
      useEffect(() => {
        if (!presence.closing) return undefined;
        modalRef.current?.focus();
        const block = (event) => {
          event.preventDefault();
          event.stopPropagation();
        };
        window.addEventListener('keydown', block, true);
        return () => window.removeEventListener('keydown', block, true);
      }, [presence.closing]);
      if (!visible) return null;
      const close = () => overlayStore.setOpen(false);
      const onKeyDown = (event) => {
        if (event.key === 'Escape') { event.stopPropagation(); event.preventDefault(); close(); return; }
        if (event.key !== 'Tab') return;
        const modal = modalRef.current;
        if (!modal) return;
        const focusable = Array.from(modal.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(node => node.getClientRects().length > 0);
        if (focusable.length === 0) { event.preventDefault(); modal.focus(); return; }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === modal)) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      };
      const blockWhileClosing = event => {
        if (!presence.closing) return;
        event.preventDefault();
        event.stopPropagation();
      };
      return h('div', {
        className: 'fm-backdrop' + (presence.closing ? ' fm-closing' : ''),
        onMouseDown: event => { if (event.target === event.currentTarget) close(); },
        onClickCapture: blockWhileClosing,
        onKeyDownCapture: blockWhileClosing,
      },
        h('div', { className: 'fm-modal' + (presence.closing ? ' fm-closing' : ''), ref: modalRef, role: 'dialog', 'aria-modal': 'true', 'aria-label': t('titleCenter'), tabIndex: -1, onKeyDown },
          h(FreeModelsApp, { t, onClose: close, onLeave: close })));
    }

    function SidebarAction({ wide, t }) {
      return h(React.Fragment, null,
        h(Style),
        h('button', {
          type: 'button', className: 'fm-sidebar-btn ' + (wide ? 'fm-sidebar-wide' : 'fm-sidebar-rail'), title: t('sidebarLabel'), 'aria-label': t('ariaOpen'),
          onClick: () => overlayStore.setOpen(true),
        }, h(Icon, { name: 'gift', size: 18 }), wide ? h('span', { className: 'fm-sidebar-text' }, t('sidebarLabel')) : null));
    }

    function SettingsSection({ t, close }) {
      return h('div', { className: 'fm-embed' }, h(FreeModelsApp, { t, onLeave: typeof close === 'function' ? close : undefined }));
    }

    return {
      inject: ['slots', 'locale'],
      locales: { zh: FLAT_ZH, en: FLAT_EN },
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: FLAT_ZH, en: FLAT_EN }), 'free-models-guide: dictionaries');
        const t = ctx.locale.bind(NS);
        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action', id: 'free-models-guide.open', order: -5, label: () => t('sidebarLabel'), locale: NS,
        }, SidebarAction));
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'free-models-guide.overlay', order: 20, label: () => t('titleCenter'), locale: NS,
        }, OverlayRoot));
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section', id: 'free-models-guide', order: 15, label: () => t('navCenter'), locale: NS,
        }, SettingsSection));
      },
    };
  },
});
