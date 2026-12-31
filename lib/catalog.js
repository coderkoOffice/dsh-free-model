/**
 * Free-model directory reproduced from the user-supplied dsh-free-model prototype.
 * Quotas and availability are provider-owned and change over time; keep the
 * verifiedAt/quotaCheckedAt markers and the disclaimer visible in the UI.
 */

export const CATALOG = {
  "schema": "dsh-free-model/catalog@1",
  "version": "0.1.0",
  "updatedAt": "2026-12-28",
  "quotaCheckedAt": "2026-12-06",
  "disclaimer": "免费额度由各平台提供并可能随时调整，请以官网当期规则为准；部分免费档的数据可能被用于改进模型，请勿发送敏感信息。",
  "sources": [
    {
      "name": "MeetNewAI 免费 AI API Key 与额度汇总",
      "url": "https://meetnewai.com/zh/free-tokens",
      "checkedAt": "2026-12-06"
    },
    {
      "name": "白白嫖记 · 免费开发者 API 工具推荐",
      "url": "https://baipiaoji.com/c/api",
      "checkedAt": "2026-11-15"
    },
    {
      "name": "FreeLLMAPI · Best free LLM APIs in 2026",
      "url": "https://freellmapi.net/compare/best-free-llm-apis-2026",
      "checkedAt": "2026-12-24"
    }
  ],
  "groups": [
    {
      "id": "cn-free",
      "label": "国内直连 · 长期免费",
      "desc": "首选用：长期可用、按周期重置或长期不限量，无需付费"
    },
    {
      "id": "cn-grant",
      "label": "国内直连 · 注册赠金",
      "desc": "注册 / 实名后一次性发放的免费额度，有有效期"
    },
    {
      "id": "global-free",
      "label": "海外 · 长期免费",
      "desc": "需能访问海外网络，部分要求海外手机号"
    }
  ],
  "channels": [
    {
      "id": "zhipu",
      "name": "智谱开放平台",
      "brand": "GLM",
      "group": "cn-free",
      "type": "long-term",
      "region": "cn",
      "threshold": [
        "phone",
        "realname"
      ],
      "thresholdLabel": "手机号注册 + 实名认证",
      "overseasNetwork": false,
      "quotaShort": "长期免费不限量 · 并发 1",
      "quota": "GLM-4.7-Flash、GLM-4.6V-Flash 长期免费、不限总量（并发 1）；注册另送约 2,000 万 tokens 体验包，通常 1 个月有效",
      "freeModels": [
        "GLM-4.7-Flash",
        "GLM-4.6V-Flash"
      ],
      "highlights": [
        "国内直连",
        "无需绑卡",
        "含视觉模型 GLM-4.6V-Flash"
      ],
      "caveat": "免费模型并发上限为 1；注册体验包到期后，长期免费模型仍可继续使用",
      "adapter": "native",
      "nativeProviderId": "zai",
      "applyUrl": "https://open.bigmodel.cn/",
      "keysUrl": "https://open.bigmodel.cn/usercenter/apikeys",
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "siliconflow",
      "name": "硅基流动 SiliconFlow",
      "brand": "SF",
      "group": "cn-free",
      "type": "long-term",
      "region": "cn",
      "threshold": [
        "phone",
        "realname"
      ],
      "thresholdLabel": "手机号注册 + 实名认证",
      "overseasNetwork": false,
      "quotaShort": "9B 及以下长期免费 · 实名送 16 元代金券",
      "quota": "9B 及以下小模型长期免费调用、不占额度；新用户注册送 14 元平台额度，完成实名再得 16 元通用代金券（活动至 2026-12-31，以官网为准）",
      "freeModels": [
        "Qwen3-8B",
        "GLM-4-9B-Chat"
      ],
      "highlights": [
        "国内直连",
        "模型超市：Qwen / GLM / DeepSeek 等",
        "OpenAI 兼容"
      ],
      "caveat": "免费模型参数较小；代金券为活动权益、有时效",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://cloud.siliconflow.cn/",
      "keysUrl": "https://cloud.siliconflow.cn/account/ak",
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "modelscope",
      "name": "魔搭 ModelScope",
      "brand": "MS",
      "group": "cn-free",
      "type": "long-term",
      "region": "cn",
      "threshold": [
        "phone",
        "realname"
      ],
      "thresholdLabel": "注册并绑定阿里云账号（需实名）",
      "overseasNetwork": false,
      "quotaShort": "免费推理约 2,000 次/天",
      "quota": "注册并绑定阿里云账号后可用社区免费推理，约 2,000 次/天，覆盖 Qwen、DeepSeek 等热门开源模型",
      "freeModels": [
        "Qwen3-235B-A22B",
        "DeepSeek-V4-1-Flash"
      ],
      "highlights": [
        "国内直连",
        "开源模型齐全",
        "额度每天重置"
      ],
      "caveat": "需绑定阿里云账号；高峰期可能排队",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://modelscope.cn/",
      "keysUrl": "https://modelscope.cn/my/myaccesstoken",
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "iflytek",
      "name": "讯飞星火",
      "brand": "讯飞",
      "group": "cn-free",
      "type": "long-term",
      "region": "cn",
      "threshold": [
        "phone",
        "realname"
      ],
      "thresholdLabel": "手机号注册 + 实名认证",
      "overseasNetwork": false,
      "quotaShort": "Lite 模型长期免费 · QPS 较低",
      "quota": "Spark Lite API 长期免费，QPS 较低，适合低频轻量任务",
      "freeModels": [
        "Spark Lite"
      ],
      "highlights": [
        "国内直连",
        "长期免费"
      ],
      "caveat": "QPS 低，不适合高频 / 并发任务；接入协议与模型 ID 落地前需实测核实",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://console.xfyun.cn/",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "streamlake",
      "name": "快手万擎 StreamLake",
      "brand": "万擎",
      "group": "cn-free",
      "type": "long-term",
      "region": "cn",
      "threshold": [
        "email"
      ],
      "thresholdLabel": "邮箱即可注册",
      "overseasNetwork": false,
      "quotaShort": "KAT-Coder-Air 长期免费 · 邮箱即可",
      "quota": "KAT-Coder-Air 长期免费；Pro 新用户约 2,000 万 tokens",
      "freeModels": [
        "KAT-Coder-Air"
      ],
      "highlights": [
        "国内直连",
        "邮箱即可（免实名）",
        "编码模型 KAT-Coder-Air"
      ],
      "caveat": "接入地址与模型 ID 以控制台文档为准，插件接入前需实测",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://www.streamlake.com/",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "bailian",
      "name": "阿里云百炼",
      "brand": "百炼",
      "group": "cn-grant",
      "type": "signup-grant",
      "region": "cn",
      "threshold": [
        "phone",
        "realname"
      ],
      "thresholdLabel": "阿里云账号 + 实名认证",
      "overseasNetwork": false,
      "quotaShort": "每款模型 100 万 tokens · 90 天",
      "quota": "新用户每款模型各赠 100 万免费 tokens（不同模型额度独立），有效期 90 天，覆盖 70+ 款模型",
      "freeModels": [
        "Qwen-Plus",
        "Qwen-Turbo"
      ],
      "highlights": [
        "国内直连",
        "通义 Qwen 全系",
        "额度按模型独立计算"
      ],
      "caveat": "90 天后未用完作废；用完后按量计费，注意别超额",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://bailian.console.aliyun.com/",
      "keysUrl": "https://bailian.console.aliyun.com/?apiKey=1",
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "volcengine",
      "name": "火山方舟（豆包）",
      "brand": "方舟",
      "group": "cn-grant",
      "type": "signup-grant",
      "region": "cn",
      "threshold": [
        "phone",
        "realname"
      ],
      "thresholdLabel": "火山引擎账号 + 实名认证",
      "overseasNetwork": false,
      "quotaShort": "每模型约 50 万 tokens · 高校认证最高 1 亿",
      "quota": "新用户每个模型约 50 万免费 tokens；完成高校认证最高约 1 亿 tokens（以活动页为准）",
      "freeModels": [
        "Doubao-Seed-Flash"
      ],
      "highlights": [
        "国内直连",
        "豆包 Seed 系列",
        "支持视觉"
      ],
      "caveat": "需在模型广场手动开通要用的模型；模型 ID / 接入点以控制台为准",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://console.volcengine.com/ark",
      "keysUrl": "https://console.volcengine.com/ark/region:ark+cn-beijing/apiKey",
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "hunyuan",
      "name": "腾讯混元",
      "brand": "混元",
      "group": "cn-grant",
      "type": "signup-grant",
      "region": "cn",
      "threshold": [
        "phone",
        "realname"
      ],
      "thresholdLabel": "腾讯云账号 + 实名认证",
      "overseasNetwork": false,
      "quotaShort": "首次开通体验包 · 约 1 年有效",
      "quota": "首次开通混元大模型服务即送体验包（各模型赠送额度不同，约 1 年有效）",
      "freeModels": [
        "Hunyuan-TurboS",
        "Hunyuan-Lite"
      ],
      "highlights": [
        "国内直连",
        "有效期长",
        "OpenAI 兼容"
      ],
      "caveat": "需在控制台手动点击「开通服务」；不同模型赠送额度不同",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://console.cloud.tencent.com/tokenhub",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "deepseek",
      "name": "DeepSeek 开放平台",
      "brand": "DS",
      "group": "cn-grant",
      "type": "signup-grant",
      "region": "cn",
      "threshold": [
        "email"
      ],
      "thresholdLabel": "邮箱即可注册",
      "overseasNetwork": false,
      "quotaShort": "新用户约 500 万 tokens · 30 天",
      "quota": "新用户注册赠送约 500 万 tokens，有效期 30 天；DSH 内置 DeepSeek 通道，可直接填 Key 使用",
      "freeModels": [
        "deepseek-flash",
        "deepseek-v4-pro"
      ],
      "highlights": [
        "国内直连",
        "DSH 原生通道",
        "官方 deepseek-flash / deepseek-v4-pro"
      ],
      "caveat": "赠送额度 30 天有效；用完后按量计费，需充值才能继续",
      "adapter": "native",
      "nativeProviderId": "deepseek",
      "applyUrl": "https://platform.deepseek.com/",
      "keysUrl": "https://platform.deepseek.com/api_keys",
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "moonshot",
      "name": "Kimi 开放平台（月之暗面）",
      "brand": "Kimi",
      "group": "cn-grant",
      "type": "signup-grant",
      "region": "cn",
      "threshold": [
        "phone",
        "realname"
      ],
      "thresholdLabel": "手机号注册 + 实名认证",
      "overseasNetwork": false,
      "quotaShort": "认证后约 15 元体验金",
      "quota": "完成认证后约 15 元体验金（以平台当期活动为准）",
      "freeModels": [
        "Kimi 系列"
      ],
      "highlights": [
        "国内直连",
        "DSH 原生支持 moonshotai",
        "长上下文"
      ],
      "caveat": "体验金有效期以平台为准；用完后按量计费",
      "adapter": "native",
      "nativeProviderId": "moonshotai",
      "applyUrl": "https://platform.moonshot.cn/",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "longcat",
      "name": "美团 LongCat",
      "brand": "龙猫",
      "group": "cn-grant",
      "type": "signup-grant",
      "region": "cn",
      "threshold": [
        "phone",
        "realname"
      ],
      "thresholdLabel": "手机号注册 + 实名认证",
      "overseasNetwork": false,
      "quotaShort": "实名约 1,000 万 tokens · 30 天",
      "quota": "实名认证后约 1,000 万 tokens，30 天有效",
      "freeModels": [
        "LongCat 系列"
      ],
      "highlights": [
        "国内直连",
        "编码模型 LongCat"
      ],
      "caveat": "额度与有效期以平台当期规则为准",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://longcat.chat/platform/",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "minimax",
      "name": "MiniMax 开放平台",
      "brand": "MM",
      "group": "cn-grant",
      "type": "signup-grant",
      "region": "cn",
      "threshold": [
        "phone",
        "realname"
      ],
      "thresholdLabel": "手机号注册 + 实名认证",
      "overseasNetwork": false,
      "quotaShort": "实名代金券 · 约 90 天",
      "quota": "实名认证后发放代金券，约 90 天有效（以平台为准）",
      "freeModels": [
        "M2.7 系列"
      ],
      "highlights": [
        "国内直连",
        "M2.7 系列",
        "语音 / 视频多模态"
      ],
      "caveat": "代金券面额与有效期以平台当期活动为准",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://platform.minimaxi.com/",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "qianfan",
      "name": "百度千帆",
      "brand": "千帆",
      "group": "cn-grant",
      "type": "signup-grant",
      "region": "cn",
      "threshold": [
        "phone",
        "realname"
      ],
      "thresholdLabel": "百度智能云账号 + 实名认证",
      "overseasNetwork": false,
      "quotaShort": "每模型约 100 万 tokens · 约 3 个月",
      "quota": "每个模型约 100 万 tokens，约 3 个月有效",
      "freeModels": [
        "文心 / 开源模型"
      ],
      "highlights": [
        "国内直连",
        "文心与开源模型"
      ],
      "caveat": "额度与有效期以控制台当期展示为准",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://console.bce.baidu.com/qianfan/ais/console/applicationConsole/application",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "ctyun",
      "name": "天翼云息壤",
      "brand": "息壤",
      "group": "cn-grant",
      "type": "signup-grant",
      "region": "cn",
      "threshold": [
        "phone",
        "realname"
      ],
      "thresholdLabel": "手机号注册 + 实名认证",
      "overseasNetwork": false,
      "quotaShort": "约 2,500 万 tokens · 1–3 个月",
      "quota": "体验包约 2,500 万 tokens，有效期 1–3 个月",
      "freeModels": [
        "息壤平台模型"
      ],
      "highlights": [
        "国内直连",
        "额度较大"
      ],
      "caveat": "接入方式以控制台文档为准",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://www.ctyun.cn/",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "ppio",
      "name": "PPIO 派欧云",
      "brand": "PPIO",
      "group": "cn-grant",
      "type": "signup-grant",
      "region": "cn",
      "threshold": [
        "email"
      ],
      "thresholdLabel": "邮箱即可注册",
      "overseasNetwork": false,
      "quotaShort": "新用户约 5 元代金券",
      "quota": "新用户约 5 元代金券（以官网为准）",
      "freeModels": [
        "平台开源模型"
      ],
      "highlights": [
        "国内直连",
        "邮箱即可注册"
      ],
      "caveat": "代金券面额与有效期以官网为准",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://ppio.com/",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "gemini",
      "name": "Google AI Studio（Gemini API）",
      "brand": "Gemini",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "email",
        "overseas"
      ],
      "thresholdLabel": "Google 账号 + 可访问海外网络",
      "overseasNetwork": true,
      "quotaShort": "免费档 · 1M 上下文 · 多模态",
      "quota": "Gemini API 免费档：按项目与模型计算限额、免绑卡，支持 1M 上下文与多模态（图片 / 音频 / 视频）",
      "freeModels": [
        "Gemini 3.8 Flash"
      ],
      "highlights": [
        "多模态最强",
        "1M 上下文",
        "免绑卡"
      ],
      "caveat": "免费档内容可能被用于改进 Google 产品；限额按项目计算，多建 Key 不增加配额",
      "adapter": "native",
      "nativeProviderId": "google",
      "applyUrl": "https://aistudio.google.com/",
      "keysUrl": "https://aistudio.google.com/apikey",
      "verifiedAt": "2026-12-15"
    },
    {
      "id": "groq",
      "name": "Groq",
      "brand": "groq",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "email",
        "overseas"
      ],
      "thresholdLabel": "邮箱 / Google 账号 + 可访问海外网络",
      "overseasNetwork": true,
      "quotaShort": "10 次/分 · 100 次/天 · 20 万 tokens/天",
      "quota": "gpt-oss 120B / 20B：每分钟 10 次、每天 100 次；同时受每分钟 8,000、每天 200,000 tokens 限制",
      "freeModels": [
        "gpt-oss-120b",
        "gpt-oss-20b"
      ],
      "highlights": [
        "推理速度极快",
        "免绑卡",
        "OpenAI 兼容"
      ],
      "caveat": "按组织计限额，多建 Key 绕不过；高峰期限流",
      "adapter": "native",
      "nativeProviderId": "groq",
      "applyUrl": "https://console.groq.com/",
      "keysUrl": "https://console.groq.com/keys",
      "verifiedAt": "2026-12-15"
    },
    {
      "id": "openrouter",
      "name": "OpenRouter",
      "brand": "OR",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "email",
        "overseas"
      ],
      "thresholdLabel": "邮箱即可注册 + 可访问海外网络",
      "overseasNetwork": true,
      "quotaShort": ":free 模型约 20 次/分 · 50 次/天",
      "quota": "带 :free 后缀的模型 $0 调用；免费账户约 20 次/分钟、50 次/天；累计充值满 $10 后免费模型升至 1,000 次/天",
      "freeModels": [
        "DeepSeek-V4 (:free)",
        "Gemma-4-27B (:free)",
        "Nemotron-550B (:free)"
      ],
      "highlights": [
        "一个 Key 用 20+ 免费模型",
        "免绑卡",
        "DSH 原生支持"
      ],
      "caveat": "免费模型高峰期可能排队；部分模型会记录请求",
      "adapter": "native",
      "nativeProviderId": "openrouter",
      "applyUrl": "https://openrouter.ai/",
      "keysUrl": "https://openrouter.ai/settings/keys",
      "verifiedAt": "2026-12-15"
    },
    {
      "id": "nvidia",
      "name": "NVIDIA NIM",
      "brand": "NV",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "email",
        "phone",
        "overseas"
      ],
      "thresholdLabel": "NVIDIA 开发者账号（要手机验证）",
      "overseasNetwork": true,
      "quotaShort": "100+ 模型 · 约 40 次/分",
      "quota": "100 多个模型（含 GLM、Nemotron 等），约 40 次/分钟；加入 NVIDIA 开发者计划后领取",
      "freeModels": [
        "GLM",
        "Nemotron"
      ],
      "highlights": [
        "模型多",
        "速率较高",
        "含 GLM 与 Nemotron"
      ],
      "caveat": "注册门槛相对高（要手机验证）；需海外网络",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://build.nvidia.com/explore/discover",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "cloudflare",
      "name": "Cloudflare Workers AI",
      "brand": "CF",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "email",
        "overseas"
      ],
      "thresholdLabel": "Cloudflare 账号 + 可访问海外网络",
      "overseasNetwork": true,
      "quotaShort": "每天 10,000 Neurons",
      "quota": "每天 10,000 Neurons，Llama、Gemma、GLM、gpt-oss 等共用，每天 00:00 UTC（北京时间 08:00）重置",
      "freeModels": [
        "Llama",
        "Gemma",
        "GLM",
        "gpt-oss"
      ],
      "highlights": [
        "每天重置",
        "免费计划自带",
        "含嵌入 / 图像 / 语音模型"
      ],
      "caveat": "接入需要 Account ID（不是普通 OpenAI 兼容三件套），插件需单独适配",
      "adapter": "special",
      "nativeProviderId": null,
      "applyUrl": "https://dash.cloudflare.com/",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "mistral",
      "name": "Mistral AI",
      "brand": "Mi",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "email",
        "phone",
        "overseas"
      ],
      "thresholdLabel": "手机验证 + 同意数据用于训练",
      "overseasNetwork": true,
      "quotaShort": "免费档约 $10/月",
      "quota": "免费档（Experiment）默认开启，公开清单记录约每月 $10 额度；限额以控制台 Admin Console 为准",
      "freeModels": [
        "Mistral 全系",
        "Codestral"
      ],
      "highlights": [
        "全系模型可用",
        "无需绑卡"
      ],
      "caveat": "必须同意「输入数据用于模型训练」才能开免费档",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://console.mistral.ai/",
      "keysUrl": "https://console.mistral.ai/api-keys",
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "ollama",
      "name": "Ollama Cloud",
      "brand": "OL",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "email",
        "overseas"
      ],
      "thresholdLabel": "邮箱即可注册 + 可访问海外网络",
      "overseasNetwork": true,
      "quotaShort": "按会话 / 每周额度",
      "quota": "DeepSeek V4、Kimi、MiniMax、gpt-oss 等；按会话与每周额度",
      "freeModels": [
        "DeepSeek V4",
        "Kimi",
        "MiniMax",
        "gpt-oss"
      ],
      "highlights": [
        "热门开源模型",
        "云端按需"
      ],
      "caveat": "额度按会话与周重置，细节以官网为准",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://ollama.com/",
      "keysUrl": "https://ollama.com/settings/keys",
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "cohere",
      "name": "Cohere",
      "brand": "Co",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "email",
        "overseas"
      ],
      "thresholdLabel": "邮箱即可注册 + 可访问海外网络",
      "overseasNetwork": true,
      "quotaShort": "Trial Key · 1,000 次/月",
      "quota": "Trial Key：约 20 次/分钟、1,000 次/月，限非商业使用",
      "freeModels": [
        "Command 系列"
      ],
      "highlights": [
        "每月 1,000 次",
        "Trial Key 即领即用"
      ],
      "caveat": "仅限非商业用途；协议与 OpenAI 不完全兼容，需单独适配",
      "adapter": "special",
      "nativeProviderId": null,
      "applyUrl": "https://dashboard.cohere.com/api-keys",
      "keysUrl": "https://dashboard.cohere.com/api-keys",
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "sambanova",
      "name": "SambaNova",
      "brand": "SN",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "email",
        "overseas"
      ],
      "thresholdLabel": "邮箱即可注册 + 可访问海外网络",
      "overseasNetwork": true,
      "quotaShort": "约 20 次/分 · 20 次/天",
      "quota": "DeepSeek、MiniMax 等模型，约 20 次/分钟、20 次/天",
      "freeModels": [
        "DeepSeek",
        "MiniMax"
      ],
      "highlights": [
        "含 DeepSeek / MiniMax"
      ],
      "caveat": "每日请求数较少，适合备用",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://cloud.sambanova.ai/apis",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "llm7",
      "name": "LLM7.io",
      "brand": "L7",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "none"
      ],
      "thresholdLabel": "免注册（领取 token 需登录）",
      "overseasNetwork": true,
      "quotaShort": "领 token 后约 60 次/分",
      "quota": "免 Key 可调用 turbo 模型；领取免费 token 后约 60 次/分钟",
      "freeModels": [
        "turbo 模型"
      ],
      "highlights": [
        "免注册即可试",
        "速率较高"
      ],
      "caveat": "免 Key 模型仅限 turbo；稳定性一般",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://token.llm7.io",
      "keysUrl": "https://token.llm7.io",
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "kilo",
      "name": "Kilo Code",
      "brand": "KC",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "email",
        "overseas"
      ],
      "thresholdLabel": "邮箱即可注册 + 可访问海外网络",
      "overseasNetwork": true,
      "quotaShort": "免费池约 200 次/小时",
      "quota": "网关免费池，约 200 次/小时；请求可能被上游记录",
      "freeModels": [
        "网关免费池模型"
      ],
      "highlights": [
        "约 200 次/小时",
        "编码场景"
      ],
      "caveat": "请求可能被上游记录；模型清单会变",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://app.kilo.ai/profile",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "opencode",
      "name": "OpenCode Zen",
      "brand": "OC",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "email",
        "overseas"
      ],
      "thresholdLabel": "邮箱即可注册 + 可访问海外网络",
      "overseasNetwork": true,
      "quotaShort": "免费模型池 · 名单会变",
      "quota": "编码客户端内的免费模型（含 DeepSeek V4 Flash）；名单会变",
      "freeModels": [
        "DeepSeek V4 Flash"
      ],
      "highlights": [
        "编码向免费模型",
        "含 DeepSeek V4 Flash"
      ],
      "caveat": "面向编码客户端场景；名单会变",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://opencode.ai/zen",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "ovh",
      "name": "OVHcloud AI Endpoints",
      "brand": "OVH",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "none"
      ],
      "thresholdLabel": "免注册（匿名额度）",
      "overseasNetwork": true,
      "quotaShort": "匿名 2 次/分 · 欧洲机房",
      "quota": "匿名 2 次/分钟，Qwen、Llama、Mistral 等，欧洲机房",
      "freeModels": [
        "Qwen",
        "Llama",
        "Mistral"
      ],
      "highlights": [
        "免注册",
        "欧洲机房"
      ],
      "caveat": "匿名额度极低；国内访问延迟高",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://www.ovhcloud.com/en/public-cloud/ai-endpoints/catalog/",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    },
    {
      "id": "aion",
      "name": "Aion Labs",
      "brand": "Aion",
      "group": "global-free",
      "type": "long-term",
      "region": "global",
      "threshold": [
        "email",
        "overseas"
      ],
      "thresholdLabel": "邮箱即可注册 + 可访问海外网络",
      "overseasNetwork": true,
      "quotaShort": "15 次/分 · 2 万 tokens/天",
      "quota": "角色与叙事模型，约 15 次/分钟、每天 2 万 tokens",
      "freeModels": [
        "角色 / 叙事模型"
      ],
      "highlights": [
        "角色与叙事场景"
      ],
      "caveat": "偏角色扮演 / 叙事场景，通用能力有限",
      "adapter": "openai-compatible",
      "nativeProviderId": null,
      "applyUrl": "https://www.aionlabs.ai/app/api-keys/",
      "keysUrl": null,
      "verifiedAt": "2026-12-06"
    }
  ],
  "presets": [
    {
      "channelId": "zhipu",
      "routeId": "zhipu-free",
      "displayName": "智谱 GLM · 免费",
      "mode": "custom",
      "api": "openai-completions",
      "apiLabel": "OpenAI Chat Completions",
      "baseURL": "https://open.bigmodel.cn/api/paas/v4",
      "keyEnv": "FREE_ZHIPU_API_KEY",
      "keyPrefix": "",
      "keyHint": "智谱的 Key 形如 xxxxxxxx.xxxxxxxx（中间有一个点）",
      "keyPlaceholder": "粘贴 API Key，例如 xxxxxxxx.xxxxxxxx",
      "minutes": 2,
      "models": [
        {
          "id": "glm-4.7-flash",
          "name": "GLM-4.7-Flash",
          "context": "200K",
          "input": [
            "text"
          ]
        },
        {
          "id": "glm-4.6v-flash",
          "name": "GLM-4.6V-Flash",
          "context": "128K",
          "input": [
            "text",
            "image"
          ]
        }
      ],
      "guide": [
        "用手机号注册并登录，按提示完成实名认证",
        "左侧菜单进入「API 密钥」（API Keys）",
        "点击「创建 API Key」，名称填 dsh 即可",
        "复制生成的 Key —— 只显示一次，关掉就看不到了"
      ],
      "note": "新账号若提示先开通模型服务，按引导点「开通」即可；免费模型按 0 元计费，不会扣钱。"
    },
    {
      "channelId": "siliconflow",
      "routeId": "siliconflow-free",
      "displayName": "硅基流动 · 免费",
      "mode": "custom",
      "api": "openai-completions",
      "apiLabel": "OpenAI Chat Completions",
      "baseURL": "https://api.siliconflow.cn/v1",
      "keyEnv": "FREE_SILICONFLOW_API_KEY",
      "keyPrefix": "sk-",
      "keyHint": "硅基流动的 Key 以 sk- 开头",
      "keyPlaceholder": "粘贴 API Key（sk-…）",
      "minutes": 2,
      "models": [
        {
          "id": "Qwen/Qwen3-8B",
          "name": "Qwen3-8B",
          "context": "32K",
          "input": [
            "text"
          ]
        },
        {
          "id": "THUDM/glm-4-9b-chat",
          "name": "GLM-4-9B-Chat",
          "context": "128K",
          "input": [
            "text"
          ]
        }
      ],
      "guide": [
        "用手机号注册并登录硅基流动控制台",
        "左侧菜单进入「API 密钥」",
        "点击「新建 API 密钥」，描述填 dsh",
        "复制以 sk- 开头的 Key 并妥善保存"
      ],
      "note": "实名认证后才能领取 16 元代金券；不实名也能直接调用长期免费的小模型。"
    },
    {
      "channelId": "modelscope",
      "routeId": "modelscope-free",
      "displayName": "魔搭 ModelScope · 免费",
      "mode": "custom",
      "api": "openai-completions",
      "apiLabel": "OpenAI Chat Completions",
      "baseURL": "https://api-inference.modelscope.cn/v1",
      "keyEnv": "FREE_MODELSCOPE_API_KEY",
      "keyPrefix": "ms-",
      "keyHint": "魔搭的 Access Token 以 ms- 开头",
      "keyPlaceholder": "粘贴 Access Token（ms-…）",
      "minutes": 3,
      "models": [
        {
          "id": "Qwen/Qwen3-235B-A22B",
          "name": "Qwen3-235B-A22B",
          "context": "128K",
          "input": [
            "text"
          ]
        },
        {
          "id": "deepseek-ai/DeepSeek-V4-1-Flash",
          "name": "DeepSeek-V4-1-Flash",
          "context": "256K",
          "input": [
            "text",
            "image"
          ]
        }
      ],
      "guide": [
        "用阿里云账号登录 modelscope.cn（自动完成绑定）",
        "右上角头像 →「个人中心」→「访问令牌」",
        "点击「新建访问令牌」，复制以 ms- 开头的令牌",
        "回到这里粘贴即可"
      ],
      "note": "如果看不到「访问令牌」入口，先按页面提示完成阿里云账号绑定与实名认证。"
    },
    {
      "channelId": "bailian",
      "routeId": "bailian-free",
      "displayName": "阿里云百炼 · 免费额度",
      "mode": "custom",
      "api": "openai-completions",
      "apiLabel": "OpenAI Chat Completions",
      "baseURL": "https://dashscope.aliyuncs.com/compatible-mode/v1",
      "keyEnv": "FREE_BAILIAN_API_KEY",
      "keyPrefix": "sk-",
      "keyHint": "百炼的 API Key 以 sk- 开头",
      "keyPlaceholder": "粘贴 API Key（sk-…）",
      "minutes": 3,
      "models": [
        {
          "id": "qwen-plus",
          "name": "Qwen-Plus",
          "context": "128K",
          "input": [
            "text"
          ]
        },
        {
          "id": "qwen-turbo",
          "name": "Qwen-Turbo",
          "context": "1M",
          "input": [
            "text"
          ]
        }
      ],
      "guide": [
        "用阿里云账号登录百炼控制台（需实名）",
        "右上角进入「API-KEY」管理页面",
        "点击「创建我的 API-KEY」",
        "复制以 sk- 开头的 Key"
      ],
      "note": "首次开通百炼会自动发放各模型免费额度，无需手动领取；若提示未开通，点「立即开通」即可。"
    },
    {
      "channelId": "hunyuan",
      "routeId": "hunyuan-free",
      "displayName": "腾讯混元 · 体验包",
      "mode": "custom",
      "api": "openai-completions",
      "apiLabel": "OpenAI Chat Completions",
      "baseURL": "https://api.hunyuan.cloud.tencent.com/v1",
      "keyEnv": "FREE_HUNYUAN_API_KEY",
      "keyPrefix": "sk-",
      "keyHint": "混元 API Key 形如 sk-xxxx",
      "keyPlaceholder": "粘贴 API Key",
      "minutes": 4,
      "models": [
        {
          "id": "hunyuan-turbos-latest",
          "name": "Hunyuan-TurboS",
          "context": "32K",
          "input": [
            "text"
          ]
        },
        {
          "id": "hunyuan-lite",
          "name": "Hunyuan-Lite",
          "context": "256K",
          "input": [
            "text"
          ]
        }
      ],
      "guide": [
        "用腾讯云账号登录混元控制台（需实名）",
        "按页面提示点击「开通服务」",
        "进入「API Key」页面，点击「新建 API Key」",
        "复制生成的 Key"
      ],
      "note": "开通服务本身免费，只要不超出赠送额度就不会产生费用。"
    },
    {
      "channelId": "volcengine",
      "routeId": "volcengine-free",
      "displayName": "火山方舟 · 免费额度",
      "mode": "custom",
      "api": "openai-completions",
      "apiLabel": "OpenAI Chat Completions",
      "baseURL": "https://ark.cn-beijing.volces.com/api/v3",
      "keyEnv": "FREE_ARK_API_KEY",
      "keyPrefix": "",
      "keyHint": "方舟的 API Key 是一串 UUID 形式的字符",
      "keyPlaceholder": "粘贴 API Key",
      "minutes": 4,
      "models": [
        {
          "id": "doubao-seed-1.6-flash",
          "name": "Doubao-Seed-Flash",
          "context": "256K",
          "input": [
            "text",
            "image"
          ]
        }
      ],
      "guide": [
        "用火山引擎账号登录方舟控制台（需实名）",
        "左侧菜单「系统设置 → API Key」",
        "点击「创建 API Key」，名称填 dsh",
        "复制生成的 Key（UUID 形式）"
      ],
      "note": "在「模型广场」里选择支持免费额度的模型并点「开通」即可。"
    },
    {
      "channelId": "deepseek",
      "routeId": "deepseek",
      "displayName": "DeepSeek 官方",
      "mode": "native",
      "api": null,
      "apiLabel": "DSH 内置 DeepSeek 适配器",
      "baseURL": "https://api.deepseek.com",
      "keyEnv": "DEEPSEEK_API_KEY",
      "keyPrefix": "sk-",
      "keyHint": "DeepSeek 的 Key 以 sk- 开头",
      "keyPlaceholder": "粘贴 API Key（sk-…）",
      "minutes": 2,
      "models": [
        {
          "id": "deepseek-flash",
          "name": "deepseek-flash",
          "context": "1M",
          "input": [
            "text",
            "image"
          ]
        },
        {
          "id": "deepseek-v4-pro",
          "name": "deepseek-v4-pro",
          "context": "256K",
          "input": [
            "text"
          ]
        }
      ],
      "guide": [
        "用邮箱注册并登录 DeepSeek 开放平台",
        "左侧菜单进入「API keys」",
        "点击「创建 API key」，名称填 dsh",
        "立刻复制保存 —— 关闭后无法再看到完整 Key"
      ],
      "note": "DSH 自带 DeepSeek 卡片：本插件会直接把 Key 写入官方凭据，不需要新建自定义提供商。"
    },
    {
      "channelId": "openrouter",
      "routeId": "openrouter-free",
      "displayName": "OpenRouter · 免费模型",
      "mode": "custom",
      "api": "openai-completions",
      "apiLabel": "OpenAI Chat Completions",
      "baseURL": "https://openrouter.ai/api/v1",
      "keyEnv": "FREE_OPENROUTER_API_KEY",
      "keyPrefix": "sk-or-v1-",
      "keyHint": "OpenRouter 的 Key 以 sk-or-v1- 开头",
      "keyPlaceholder": "粘贴 API Key（sk-or-v1-…）",
      "minutes": 2,
      "models": [
        {
          "id": "deepseek/deepseek-v4:free",
          "name": "DeepSeek-V4 (:free)",
          "context": "128K",
          "input": [
            "text"
          ]
        },
        {
          "id": "google/gemma-4-27b:free",
          "name": "Gemma-4-27B (:free)",
          "context": "128K",
          "input": [
            "text"
          ]
        },
        {
          "id": "nvidia/nemotron-550b:free",
          "name": "Nemotron-550B (:free)",
          "context": "128K",
          "input": [
            "text"
          ]
        }
      ],
      "guide": [
        "用邮箱或 Google 账号登录 openrouter.ai",
        "点击右上角头像 →「Keys」",
        "点击「Create Key」，名称填 dsh",
        "复制以 sk-or-v1- 开头的 Key"
      ],
      "note": "不需要绑卡。想要更高免费额度可以一次性充值 $10，免费模型日限额提升到 1,000 次。"
    },
    {
      "channelId": "gemini",
      "routeId": "gemini-free",
      "displayName": "Gemini · 免费档",
      "mode": "custom",
      "api": "google-generative-ai",
      "apiLabel": "Gemini API",
      "baseURL": "https://generativelanguage.googleapis.com/v1beta",
      "keyEnv": "FREE_GEMINI_API_KEY",
      "keyPrefix": "AIza",
      "keyHint": "Google 的 Key 以 AIza 开头",
      "keyPlaceholder": "粘贴 API Key（AIza…）",
      "minutes": 2,
      "models": [
        {
          "id": "gemini-3.8-flash",
          "name": "Gemini 3.8 Flash",
          "context": "1M",
          "input": [
            "text",
            "image"
          ]
        }
      ],
      "guide": [
        "用 Google 账号登录 aistudio.google.com",
        "点击左下角「Get API key」",
        "点击「Create API key」，选择或新建一个项目",
        "复制以 AIza 开头的 Key"
      ],
      "note": "如果页面提示当前地区不可用，需要切换网络环境后再试。"
    },
    {
      "channelId": "groq",
      "routeId": "groq-free",
      "displayName": "Groq · 免费档",
      "mode": "custom",
      "api": "openai-completions",
      "apiLabel": "OpenAI Chat Completions",
      "baseURL": "https://api.groq.com/openai/v1",
      "keyEnv": "FREE_GROQ_API_KEY",
      "keyPrefix": "gsk_",
      "keyHint": "Groq 的 Key 以 gsk_ 开头",
      "keyPlaceholder": "粘贴 API Key（gsk_…）",
      "minutes": 2,
      "models": [
        {
          "id": "openai/gpt-oss-120b",
          "name": "gpt-oss-120b",
          "context": "128K",
          "input": [
            "text"
          ]
        },
        {
          "id": "openai/gpt-oss-20b",
          "name": "gpt-oss-20b",
          "context": "128K",
          "input": [
            "text"
          ]
        }
      ],
      "guide": [
        "用邮箱或 Google 账号登录 console.groq.com",
        "左侧菜单进入「API Keys」",
        "点击「Create API Key」，名称填 dsh",
        "复制以 gsk_ 开头的 Key"
      ],
      "note": "Groq 不需要绑卡；限额按组织计算，多建 Key 不能绕过。"
    }
  ],
  "watchlist": [
    {
      "name": "Cerebras",
      "note": "$5 免费额度，发放后 30 天到期，需绑定并验证支付方式；免费档上下文 8,192 tokens",
      "url": "https://cloud.cerebras.ai/",
      "verified": false
    },
    {
      "name": "Together AI",
      "note": "注册送免费额度，可调用百余种开源模型（额度以官网为准）",
      "url": "https://www.together.ai/",
      "verified": false
    },
    {
      "name": "Hugging Face Inference Providers",
      "note": "免费账号有有限的 Serverless 推理额度，速率受限",
      "url": "https://huggingface.co/",
      "verified": false
    },
    {
      "name": "小米 MiMo",
      "note": "第三方导航站标注免费，细则待核实",
      "url": "https://xiaof.com/",
      "verified": false
    }
  ]
};

export const CHANNELS = CATALOG.channels;
export const CHANNEL_BY_ID = new Map(CHANNELS.map(channel => [channel.id, channel]));
export const PRESET_BY_CHANNEL = new Map(CATALOG.presets.map(preset => [preset.channelId, preset]));
