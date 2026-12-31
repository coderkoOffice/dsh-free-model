# 免费模型中心（DSH 插件）

在 DeepSeek Harness 里按原型 [dsh-free-model](https://prototype.coderko.cn/p/dsh-free-model/) 提供完整的免费渠道目录与真实接入流程：推荐可领取额度的模型渠道，提供可点击的官网链接，用四步向导引导领取、粘贴、测试和保存，并把模型真正接入 DSH。

原型内的聊天只是本地模拟；本插件不复制假聊天，而是把配置和凭据写入 DSH，让模型出现在 DSH 自己的输入框和模型菜单中。

## 安装

当前版本通过 GitHub 源码分发；插件是纯 ESM，无运行时依赖，也不需要本地构建。需要 DSH `0.4.0-rc.1` 或兼容版本。

- **在应用内安装**：打开 DSH 的 **插件 → 添加插件**，输入 `github:coderkoOffice/dsh-free-model`。安装并启用后刷新页面。
- **命令行安装**：

  ```sh
  dsh plugin --profile <profile> add github:coderkoOffice/dsh-free-model
  ```

  把 `<profile>` 换成实际使用的 profile 名（桌面端通常是 `desktop`），然后重启 DSH。

安装后从**侧栏底部“免费模型”**或**设置 → 免费模型**打开。源码里的测试命令需要在克隆后的仓库根目录执行。

## 入口

- **侧栏底部“免费模型”**：打开一个完整的弹窗式“免费模型中心”。
- **设置 → 免费模型**：内嵌同一个面板，适合从设置里管理渠道。
- 两个入口呈现同一套功能，但各自维护面板状态；保存后无需重启 DSH。

## 界面

### 免费模型中心

- 29 个可领取免费额度的渠道；分为“国内直连 · 长期免费”“国内直连 · 注册赠金”“海外 · 长期免费”。
- 顶部统计：可领取渠道、已内置的一键接入预设、当前已启用数量。
- 分组标签、无需手机/实名快捷筛选、按渠道/品牌/模型/额度/关键词搜索。
- 每张卡显示额度简介、免费模型标签、注册门槛、预计耗时、注意事项、状态（首推、未配置、已启用、默认、需处理、即将支持）。
- 每张卡都有**官网**直达链接；预设渠道显示**领取并配置 →**，非预设渠道显示**领取指引**。
- 末尾显示原型 watchlist 中待核实的渠道与官网链接。
- 目录更新日期、额度核对日期和免责声明始终可见。

### 19 个即将支持的渠道

29 个渠道中，原型只有 10 个带真实接入预设。其余 19 个在界面显示“即将支持”，只能打开**领取指引**抽屉：平台额度、门槛、注意事项、官方领取/API Key 链接和通用四步。它们不会被伪装成可一键接入，也不会被插件自动写入 DSH。

### 四步向导

1. **领取 Key**：官网领取按钮（直接去 API Keys 页；否则去控制台）、平台领取步骤、额度与门槛。用户确认“我已拿到 API Key”后进入下一步；如果官网改版，可展开通用四步。
2. **粘贴 Key**：密码框，可切换显示；实时检查空值、长度、不可见字符、环境变量整行、引号、Bearer 前缀。探测前不会保存 Key。
3. **测试连接**：通过官方接口发送一次最小测试消息；显示测试模型与耗时。成功后展示可启用模型（至少勾选一个）；失败按错误类型展示原因、三条排查建议和可能的数据策略提示。遇到 429 时，除了重试，还可以明确选择“仍然保存（未验证）”；确认页会再次说明尚未验证。
4. **保存启用**：确认凭据引用、路由、接入地址、启用模型、生效方式与脱敏 Key；可选“设为默认模型”。保存成功后展示完成页；若 429 未确认、默认模型保存失败、默认迁移或推理强度被重置，会分别提示。

### 模型

- **内置提供商**：内置 DeepSeek 卡片，启用后跟随 DSH 官方模型目录；不会写 `llm-pi-ai`。
- **由 dsh-free-model 添加的免费渠道**：列出路由 ID、接入地址、脱敏 API Key、凭据引用、启用模型和默认状态。
- 操作：测试连接、更换密钥、设为默认、移除渠道。移除需确认，并提示会删除哪些凭据/路由；若移除的是默认渠道会明确说明默认回退。
- 已保存但路由未激活或没有可用 Key 的自定义渠道会显示为“需处理”。管理抽屉使用“已保存但当前不可用”的说明，仍可更换密钥或移除，避免留下无法清理的配置。
- 其他 DSH 内置提供商提示用户到 DSH“设置 → 模型”中管理。

### 关于插件

- 插件版本、目录 schema、已启用渠道和模型数量。
- 版本更新卡片：当前版本、自动/手动检查更新、已是最新/发现新版本/检查失败状态、检查时间、更新说明与版本来源链接。
- 本机凭据的脱敏值及对应凭据引用（只列实际已配置的凭据）。
- 所有已保存的提供商路由（包括暂时不可用）、协议、接入地址和模型。
- 目录来源、目录/额度日期与免责声明。

### 版本更新

- 打开面板后后台自动检查一次；手动点击“检查更新”会带 `force=1` 绕过缓存。发现新版本时顶栏出现“新版本 vX”按钮，点击进入“关于插件”；“关于插件”里展示当前版本、检查状态、上次检查时间、更新说明（发布版提供时）和版本来源链接。
- Host 只读取公开的版本元数据：GitHub 最新正式 Release（`releases/latest`）和 `main` 分支的 `package.json`；两者都不可用时，先通过 GitHub Contents API 读取同一份文件，再用 jsDelivr 镜像作为最后回退。不会读取或上传 API Key、本机配置，也不会下载、执行或安装远程代码。
- 取 Release 与 `main` 中**更高**的版本；版本相同时采用 Release，以保留发布说明和发布页链接。这样既覆盖“从源码安装、只更新了 main”，也覆盖“只发布了 Release”。支持 `v` 前缀、预发布标识和构建元数据；无效版本不会被当作更新。
- 发布新版本时，请同步提高 `package.json` 的 `version`，并使用 `vX.Y.Z`（或 `X.Y.Z`）格式的 GitHub Release tag；其他格式的 tag 不会被当作可比对的版本。
- 成功结果缓存 10 分钟，失败缓存 60 秒；并发检查共享一个请求。`GET /update-check?force=1` 强制重新检查。
- 仓库为空、Release 不存在且 `main` 也读取不到、网络/代理不可达时，返回 `update_source_unavailable`，界面显示原因和重试入口。若此前成功检查过，界面会保留并标注“上次成功检查”，不会把旧结果一直冒充最新状态。
- 只检测，不自动升级。更新方式是由用户通过 DSH 插件管理/市场更新，或按安装说明重新安装；插件不调用安装或更新写接口。

### 动画与交互

- 主弹窗、向导抽屉、移除确认框各有进入/退出动画：主弹窗只做淡入淡出，抽屉从右侧滑入，确认框淡入并轻微上浮缩放；关闭时播放较短的退出动画后再卸载。主弹窗本身刻意不做位移/缩放，避免动画期间变成内部固定定位抽屉、确认框和 Toast 的包含块而把它们裁进弹窗。退出期间遮罩仍拦截点击，内部控件不可操作。
- 标签页切换和向导步骤内容切换有轻微的上移淡入；向导底部操作栏固定在底部。
- 按钮悬停轻微抬升、按压回缩；关闭图标悬停旋转 90 度；输入框与搜索框聚焦时显示柔和光晕；卡片在支持悬停的设备上轻微上浮并加深阴影；复选框、开关、步骤编号和完成勾选有短动效；Toast 有淡入淡出，反馈条有淡入。
- 退出动画使用关闭前的界面快照并延迟卸载，避免关闭时内容瞬间消失；打开或切换到新步骤时仍使用实时状态，不产生输入延迟。计时器比 CSS 动画略长，保证最后一个关键帧先绘制。
- 关闭期间遮罩/对话框仍保留且不可交互，根节点接管焦点，`window` 捕获阶段会拦住退出窗口内的键盘事件，卸载后再把焦点还给原触发元素。退出终点会清空旧快照；向导快照中的 Key 先替换为脱敏形式，避免完整 Key 随退出引用长期驻留。
- 关键帧只使用 `transform` 与 `opacity`，颜色、阴影、背景均引用 DSH 主题 token。`prefers-reduced-motion: reduce` 下由 CSS 把动画/过渡缩到 0.01ms、禁用悬停和按压位移，并由 `window.matchMedia` 驱使退出计时器立即结束；加载 spinner 保留慢速旋转。

## 10 个真实预设

| 渠道 ID | 显示名 | 路由 | 凭据引用 | 说明 |
| --- | --- | --- | --- | --- |
| `zhipu` | 智谱 GLM · 免费 | `zhipu-free` | `FREE_ZHIPU_API_KEY` | OpenAI 兼容 |
| `siliconflow` | 硅基流动 · 免费 | `siliconflow-free` | `FREE_SILICONFLOW_API_KEY` | OpenAI 兼容 |
| `modelscope` | 魔搭 ModelScope · 免费 | `modelscope-free` | `FREE_MODELSCOPE_API_KEY` | OpenAI 兼容 |
| `bailian` | 阿里云百炼 · 免费额度 | `bailian-free` | `FREE_BAILIAN_API_KEY` | OpenAI 兼容 |
| `hunyuan` | 腾讯混元 · 体验包 | `hunyuan-free` | `FREE_HUNYUAN_API_KEY` | OpenAI 兼容 |
| `volcengine` | 火山方舟 · 免费额度 | `volcengine-free` | `FREE_ARK_API_KEY` | OpenAI 兼容 |
| `openrouter` | OpenRouter · 免费模型 | `openrouter-free` | `FREE_OPENROUTER_API_KEY` | OpenAI 兼容；列表实时读取 |
| `gemini` | Gemini · 免费档 | `gemini-free` | `FREE_GEMINI_API_KEY` | `google-generative-ai`，附 Gemini 兼容设置 |
| `groq` | Groq · 免费档 | `groq-free` | `FREE_GROQ_API_KEY` | OpenAI 兼容；探测用 `max_completion_tokens` |
| `deepseek` | DeepSeek 官方 | `deepseek-official` | 读取 entry 的 `apiKeyEnv`，默认 `DEEPSEEK_API_KEY` | DSH 原生 API-key 适配器，不写 `llm-pi-ai` |

自定义预设会写入 `llm-pi-ai.providers[routeId]`：`displayName`、`apiKeyEnv`、`api`、`baseURL`、模型清单和通用默认值。模型条目包含 `contextWindow`、`input`，当目录提供最大输出时写入 `maxTokens`。OpenRouter 路由始终显式声明 `openai-completions`，因此即使模型刚发布、pi-ai 内置目录尚未收录，也能被使用。Gemini 路由带 `compat: { thinkingConfig: 'level', requiresToolCallId: true }`。

如果首选路由或 `routeId` 被其他配置或已激活路由占用，插件选择 `<route>-guide`、`<route>-2` 等空闲路由，不覆盖用户或别的适配器。

## 旧版兼容

0.1 版本用过的路由/凭据引用仍被识别为插件所有，能显示为已启用、测试连接、更换密钥、设为默认、移除，并在再次保存时沿用原路由和原凭据引用：

| 渠道 | 旧路由 | 旧凭据引用 |
| --- | --- | --- |
| `openrouter` | `openrouter` | `DSH_FREE_OPENROUTER_API_KEY` |
| `zhipu` | `free-zhipu` | `DSH_FREE_ZHIPU_API_KEY` |
| `gemini` | `google` | `DSH_FREE_GOOGLE_API_KEY` |
| `groq` | `groq` | `DSH_FREE_GROQ_API_KEY` |

已有的默认模型不会被插件自动改写。只有用户重新保存某个渠道、且所选模型清单不再包含当前默认模型时，默认才会迁移，并在结果中给出明确提示。

## 保存与环境

- **保存前验证**：使用所选第一个模型发一次最小请求。`401/403` 等无效凭据、OpenRouter 数据策略、模型不可用、网络/地区错误等都不会写配置。`429` 表示请求被限流或免费额度暂时用尽，**不能据此确认 Key 有效**。探测遇到 429 时界面提供“重新测试”和明确的“仍然保存（未验证）”；保存逻辑也允许 429 时写入，返回 `warning.code = "rate_limited"`。在本次 DSH 运行期间，渠道卡片、管理抽屉和“关于”页会显示“待验证”；Host 用凭据指纹关联该标记（不保留 Key 明文），同一凭据重新测试成功或保存时验证成功会清除，凭据在别处被更换会使旧标记失效。该状态只在 Host 进程内保存，重启 DSH 后重置，需要重新测试确认。
- **自定义路由**：先写配置，再写凭据；配置写入失败不动凭据；凭据写入失败回滚配置；路由没有激活时回滚配置并返回 `route_inactive`。
- **原生 DeepSeek**：只写 entry 使用的凭据（默认 `DEEPSEEK_API_KEY`），等 `deepseek-official` 激活后返回；不写 `llm-pi-ai`。如果自定义了 entry 的 `apiKeyEnv`，会遵循该配置。探测与保存的候选模型优先取 DSH 官方模型列表，并尝试读取 DSH 已解析的上下文/输出元数据；列表不可用时回退到 entry 的 `models` 或原型预设。
- **默认模型**：用 `agentDefaultModel.saveSelection()` 设置；同一路由同一模型保留已有推理强度，不同模型会重置并返回 `reasoningEffortReset`。仅更换 Key 时，面板默认不勾选“设为默认”。
- **移除**：删除插件拥有的自定义路由和凭据。默认渠道移除前先找可用回退（优先 `deepseek-account`，其次 `deepseek-official`，再其他已激活路由）；找不到回退时取消移除。若凭据在写入本机存储之外仍由启动环境/ambient 来源提供，则取消移除、恢复自定义路由（如果已删除）和原默认模型，并返回 `externally_managed`，不假称清理成功；原生渠道同样处理。已保存但缺 Key 或路由未激活的自定义渠道仍可移除。
- **重新保存**：模型清单替换为最新可用清单；当前默认模型若被移除，默认迁移到本次保存的首个模型，并返回 `defaultReplaced`。

## HTTP API

所有接口均在 DSH 同源前缀 `/free-models-api` 下，除健康检查外都需要 DSH 登录认证；POST 还检查 `Origin` 与请求 `Host` 是否一致，并限制 JSON 请求体为 32 KiB。

| 方法与路径 | 用途 |
| --- | --- |
| `GET /health` | 匿名健康检查与插件版本 |
| `GET /update-check`、`GET /update-check?force=1` | 检查 GitHub Release 与 `main` 中的版本，返回最新版本、是否可更新、发布说明与来源链接；缓存 10 分钟，`force=1` 绕过 |
| `GET /catalog`、`GET /catalog?refresh=1` | 返回目录、10 个预设状态、默认选择、OpenRouter 实时状态；刷新版会等待远程清单 |
| `POST /probe` | 用临时 Key 探测指定渠道/模型，不存储 |
| `POST /save` | 验证并保存渠道；参数为 `channelId`、`apiKey`、`models`、`asDefault` |
| `POST /test` | 用已保存凭据测试已启用渠道，不返回 Key |
| `POST /default` | 将已启用渠道的指定模型（或首个模型）设为默认 |
| `POST /remove` | 移除渠道，可能返回 `defaultMoved` |

`GET /catalog` 立即返回 DSH 状态并后台预热 OpenRouter 清单；客户端首屏渲染后主动请求 `?refresh=1`，因此 OpenRouter 不可达时最多使用内置回退列表，不阻塞首屏。顶部的刷新动作已经明确命名为“刷新 OpenRouter 清单”，不会重新核实原型目录里的额度/日期；成功会提示模型数量，失败会同时显示 Toast 和面板内的“当前使用回退/上次清单”提示。

## 数据、隐私与边界

- 目录数据是用户给定原型的随附目录：29 个渠道、10 个预设、3 个来源、4 个待核实渠道；更新日期为 2026-12-28，额度核对日期为 2026-12-06。除 OpenRouter 名单外，额度和模型 ID 没有在本次逐一再次核实。
- 刷新 OpenRouter 清单只访问公开的 `https://openrouter.ai/api/v1/models`；目录额度日期是原型数据，不会因刷新改变。
- 检查更新只访问公开版本元数据：`https://api.github.com/repos/coderkoOffice/dsh-free-model/releases/latest`、`https://raw.githubusercontent.com/coderkoOffice/dsh-free-model/main/package.json`、回退用的 `https://api.github.com/repos/coderkoOffice/dsh-free-model/contents/package.json?ref=main`，以及最后的 `https://cdn.jsdelivr.net/gh/coderkoOffice/dsh-free-model@main/package.json`。只读取版本号、发布日期、发布说明和发布页地址；不会向这些请求附加 Key 或 DSH 配置。
- 用户粘贴的 Key 只由 Host 发送到所选渠道的官方接口用于测试；保存后仅写入本机 DSH 凭据库。前端、日志、错误详情和结果里只显示脱敏值。
- OpenRouter 免费端点可能使用请求数据。遇到相关错误时界面会明确提示训练/发布提示词的共享风险，并提供隐私设置链接。
- 停用插件不会删除已保存的模型来源或本机凭据；可在“模型”里移除，或到 DSH“设置 → 模型”管理。
- 本插件只面向 DSH Web；当前环境版本要求见 `package.json` 的 `engines.dsh`。
- 未完成可视验证：本会话的 Computer Use 授权超时，没有截图或真实点击走查；真实 Key 的成功保存与对话也未由用户真实 Key 验证。版本更新检查的真实 GitHub 成功路径已在 Host 层验证，但更新卡片和顶栏提示未目视确认。具体验证边界和网络探针结果见仓库根 README。

## 目录

- `index.js`：Host 入口，注册同源 prefix 路由与健康检查匿名策略。
- `lib/catalog.js`：原型目录数据（29 个渠道、10 个预设、来源和 watchlist）。
- `lib/providers.js`：预设、免费模型过滤、Key 格式校验、请求构造、错误分类、凭据引用和路由避让。
- `lib/runtime.js`：配置/凭据编排、回滚、默认模型、移除、版本更新检查与 HTTP API。
- `client.js`：中心页、模型页、关于页、四步向导、管理抽屉、确认框、Toast 与中英文字典。
- `locale/*.json`：插件管理器元数据（标题与说明）。
- `tests/`：Host、Client 测试和合成 Key 网络探针。
- `icon.svg`：插件图标。

## 开发与测试

宿主端是纯 ESM，无第三方运行时依赖；浏览器端是 DSH Client 工厂模块，不加载任何内部 Client 包，只引用 DSH 主题 token。

```powershell
node --check index.js
node --check lib/providers.js
node --check lib/runtime.js
node --check client.js
node tests/providers.test.mjs
node tests/runtime.test.mjs
node tests/client.test.mjs
node tests/live-probe.mjs --only=openrouter,groq,zhipu --links
```

在受管沙箱中，`node --test` 的子进程启动可能被拦截；直接运行各测试文件即可在当前进程执行。网络探针只发送合成 Key，不读写 DSH 配置。
