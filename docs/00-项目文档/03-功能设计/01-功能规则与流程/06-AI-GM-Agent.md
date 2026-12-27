---
feature: gm-agent
status: implemented
modules: [llm, store, platform, ui]
code:
  - src/llm/generate.ts
  - src/llm/client.ts
  - src/llm/turns.ts
  - src/llm/reads.ts
  - src/llm/prompt.ts
  - src/llm/tools.ts
  - src/llm/schema.ts
  - src/llm/actions.ts
  - src/llm/transport.ts
  - src/llm/providers/openai.ts
  - src/llm/providers/anthropic.ts
  - src/store/aiSlice.ts
  - src/store/aiActions.ts
  - src/store/selectors.ts
  - src/ui/screens/SettingsScreen.tsx
  - src/ui/screens/settings/AiSettingsSection.tsx
  - src/ui/screens/settings/useSettingsForm.ts
  - src/ui/screens/InboxScreen.tsx
  - src/ui/screens/inbox/ChatTab.tsx
tests:
  - tests/llm/generate.test.ts
  - tests/llm/providers.test.ts
  - tests/llm/validation.test.ts
  - tests/llm/toolTurns.test.ts
  - tests/llm/msw.test.ts
  - tests/ui/settings.test.tsx
  - tests/ui/inbox.test.tsx
diagrams: [sequence]
last_reviewed: 2026-12-27
---

# AI GM / Agent

## 业务目标

在不破坏确定性与公平性的前提下，让 AI 把引擎已经算好的结果写成更有代入感的中文叙事，并让玩家可以用自然语言与 GM 对话、选择受约束的主动行动。AI 是可选增强，不是游戏事实的来源。

## 用户流程

1. 玩家在 `/settings` 选择 Provider（OpenAI/Anthropic/自定义）、模型、Base URL、网络模式、叙事密度与 AI 模式。
2. 玩家保存 API Key（原生安全存储 / Web 加密存储 / 仅会话），并可测试连接。
3. 开启 `aiMode = llm` 后，每周推进并完成比赛日，store 异步请求周叙事。
4. 玩家在 `/inbox` 与 GM 对话；GM 可返回一段叙事，并选择一个固定行动（谈话/休息/加练/采访/无）。主页周叙事的「继续对话」直达 `/inbox?tab=chat`，`InboxScreen` 读取 `tab` 查询参数决定初始页签，非法或缺省时为事件页。
5. 任何 AI 失败都降级到本地模板或错误提示，比赛与存档结果不受影响。

## 关键时序

```mermaid
sequenceDiagram
  participant U as 玩家
  participant UI as Settings/Inbox
  participant S as gameStore
  participant G as llm/generate
  participant C as llm/client
  participant P as 外部模型
  participant K as platform/keyStore
  participant DB as db/repository
  U->>UI: 保存 Key / 测试连接
  UI->>S: setApiKey / testAi
  S->>K: saveApiKey
  K-->>S: native / encrypted / session
  S->>C: testLlmConnection
  C->>P: 最小请求
  P-->>C: 响应
  C-->>S: 延迟 / 错误
  U->>S: 推进一周
  S->>G: narrateWeek(world, match, event)
  G->>C: callStructuredTool(submit_week + 只读查询)
  C->>P: tool_choice=auto（多步）或强制（单步）
  P-->>C: tool_use / 查询调用
  C->>C: 至多两次只读查询，逐次记用量
  C-->>G: 仅最终提交参数 + usage
  G->>G: Zod 校验 + templateId 校验 + sanitize
  alt 校验失败
    G->>C: 带错误原因重试一次（丢弃查询历史）
  end
  G-->>S: narrative / error
  S->>DB: 持久化 aiNarrative 与 usage
  U->>UI: 发送对话
  UI->>S: sendChat(text)
  S->>G: generateChatReply
  G-->>S: replyZh + actionId
  S->>S: resolveChatAction（llm 纯函数，返回提案）
  S->>S: applyChatActionProposal（engine 施加效果并记录 aiAction）
  S->>DB: 持久化 aiChat 与 usage
```

## 规则与边界

### 模式

- `aiMode = template`：完全不调用模型，使用本地模板叙事。
- `aiMode = llm` 且 `narrativeDensity != off`：周叙事走模型。
- `narrativeDensity = off`：不生成周叙事，即使 `aiMode = llm`。
- 没有 Key 时：周叙事提示“使用本地模板”，聊天提示先配置 Key。
- AI 对话要求 `aiMode = llm` 且存在 Key。

### 周叙事

- 输入：推进后的 `world`、本周 `match`、本周 `event`、`weekPlayed`、`seasonPlayed`、API Key、设置。
- 使用 `submit_week` 工具提交；提交前可至多两次调用 `read_person` / `read_match` 只读查询核对事实（见 X03）。
- 模型只能：
  - 写 `headlineZh`（≤24 字）。
  - 写 `narrativeZh`（≤800 字）。
  - 在引擎有事件时改写标题/正文，且 `templateId` 必须匹配。
  - 写一条 NPC 观察（≤60 字）与下一步建议（≤30 字）。
- 模型不能新增事件、改变选项、比分、属性、合同、赛程、伤病或奖项。
- 通过后写入 `world.aiNarrative`；事件文案改写只在事件仍为 `open` 且模板匹配时生效，`source` 标记为 `llm`。
- 重试：校验失败最多 2 次尝试；传输层对 429/5xx/408/网络/超时最多 3 次。

### 对话与行动

- 输入经 `sanitizeText(message, 400)`；空文本拒绝。
- 回车发送、Shift+回车换行；输入法组字中的回车（`isComposing` 或 keyCode 229）不触发发送。
- 使用 `submit_action` 工具，返回 `replyZh`（≤400 字）与固定 `actionId`；提交前同样可至多两次只读查询（见 X03）。
- 行动效果由 `src/llm/actions.ts` 固定：

| actionId | 效果 |
|---|---|
| `none` | 无 |
| `talk_coach` | 教练信任 +2，士气 +1 |
| `rest` | 体能 +4，锐度 −1 |
| `extra_training` | 锐度 +3，体能 −4，教练信任 +1 |
| `media_interview` | 媒体声望 +2，球迷声望 +1 |

- 每周最多一次主动行动，`world.aiAction` 记录 `season + week + actionId`。
- 行动只在玩家发送对话时的 `season/week` 仍有效时应用；跨周结果丢弃。
- 对话保留最近 40 条。

### 并发与过期

- `store` 用单调递增的 `aiTaskSeq` 忽略旧请求结果。
- 叙事结果写回前校验 `saveId`、`season`、`week` 未变化，否则丢弃。
- `aiBusy` 防止同时发起多次聊天。
- 请求超时 45 秒；测试连接 20 秒。

### 成本

- `aiUsage` 累计 prompt/completion token、调用次数与估算美元。
- 价格表按模型名匹配，匹配不到使用保守默认值（输入 $1 / 百万 token，输出 $3 / 百万 token）。
- 成本只做展示，不阻断调用。周叙事和对话按每次可解析的工具响应分别估算，包含字段或事件模板校验失败的响应。回退到模板前的请求仍可能计费，未收到可解析响应时无法推算供应商费用。
- X04 起可选封顶：设置 `aiBudgetUsd` 后，`aiUsage.costUsd` 达到预算即不再发起周报与对话请求，直接保留离线模板并提示。预算按本档生涯累计口径比较，不按自然月重置。
- CHG-20261226-014 由 `tests/store/aiUsage.test.ts` 核验按模型累计、回退保存、断网及跨存档隔离，`tests/ui/settings.test.tsx` 核验设置说明。

### 契约（提案化）

聊天动作已改为“Agent 只返回提案”：`src/llm/actions.ts` 的 `resolveChatAction` 是纯函数，仅根据当前世界与 `actionId` 返回 `ChatActionProposal`（类型定义在 `src/domain/chatAction.ts`），不修改任何游戏事实；实际的 `applyEffects` 与 `aiAction` 记录由 `src/engine/chatAction.ts` 的 `applyChatActionProposal` 完成，`store` 负责两步编排。llm→engine 违规已消除，`docs/modules.yaml` 中 llm 的 `knownViolations` 清零。（`src/llm/prompt.ts` 原直接读 engine 积分榜的违规已随 `computeLeagueTable` 下沉 domain 而消除。）

## 数据与接口

读写：

- `world.settings`：Provider、模型、Base URL、网络模式、token 参数、温度、叙事密度、AI 模式、`rememberKey`。
- `world.settings.streamNarrative`（可选布尔，缺省关闭）与 `world.settings.aiBudgetUsd`（可选美元预算，缺省或 ≤0 不限）。两者是只影响请求方式与调用前闸门的兼容扩展字段，旧档缺字段按默认值运行，不升存档版本。
- `world.aiNarrative`、`world.aiChat`、`world.aiUsage`、`world.aiAction`。
- `events[].title/body/source`（受约束改写）。

调用：

- `narrateWeek`、`generateChatReply`
- `callStructuredTool`、`testLlmConnection`
- `applyWeekNarrative`、`accumulateUsage`
- `resolveChatAction`、`actionUsedThisWeek`、`applyChatActionProposal`
- `loadApiKey`、`saveApiKey`、`clearApiKey`、`getLoadedApiKey`

工具契约详见 [Agent 工具契约](../../04-接口与数据/02-Agent工具契约.md)。

## 失败与降级

| 场景 | 行为 |
|---|---|
| 无 Key | 周叙事保留模板；聊天提示配置 Key |
| `aiMode = template` | 不调用模型 |
| `narrativeDensity = off` | 不生成叙事 |
| 未开启 AI 模式就聊天 | 提示先在设置开启 |
| HTTP 401/403 | 提示 Key 无效或无权限 |
| HTTP 429 | 提示请求受限，稍后重试 |
| 5xx/408/网络/超时 | 自动重试；仍失败则提示 |
| 模型返回非 JSON 或无工具调用 | 校验失败，重试一次后降级 |
| 查询越界参数/重复编号/并行提案/超额查询 | 立即终止并降级，不重试、不追加工具消息 |
| 字段超长/缺失 | Zod 拒绝，重试一次后降级 |
| 模型新增事件/改 templateId | 校验失败，不写入 |
| 模型试图改比分 | 协议没有该字段，无法写入 |
| 写作期间玩家推进 | 通过版本校验丢弃过期结果 |
| 流式中途取消 | 立即终止读取，按取消处理，保留本地模板，迟到分片丢弃 |
| 费用达到预算上限 | 不再请求模型，周报与对话改用离线模板并提示 |
| 端点忽略流式开关回整段 JSON | 按非流式响应重新解析，不影响结果 |
| Web CORS 失败 | 提示改用代理或 Android 原生模式 |
| 费用/额度耗尽 | 显示供应商错误，保留本地结果 |

## 平台差异

| 平台 | 网络 | Key | 说明 |
|---|---|---|---|
| Web/PWA | `fetch` 直连或自建代理 | AES-GCM + IndexedDB，失败则会话 | 浏览器 CORS 可能阻断直连 |
| Android | CapacitorHttp 原生 HTTP | SecureStorage | 可绕过 CORS，设置里可选 `native` |
| iOS | 原生 HTTP（规划） | Keychain（规划） | 复用同一工具契约 |
| 微信小程序 | 小程序 request（规划） | 小程序 storage（需评估） | 需要合法域名与包体评估 |

核心 prompt、工具 schema、校验与降级逻辑与平台无关。

宽屏对话布局：

- `≥768px` 且已启用 GM 时，收件箱锁定 `100svh` 减去 `--bottom-nav-h`（`≥1024` 为整屏高度），消息区 `overflow-y-auto` 独立滚动，Composer 作为 flex 尾部吸底。
- 平板保留底部导航，锁定高度时扣除 `--bottom-nav-h`，避免输入框被底栏遮挡。
- `<768px` 不锁定高度，保持整页滚动与软键盘默认行为。

## 验收与测试映射

| 规则/场景 | 测试 |
|---|---|
| 工具 schema、长度、templateId | `tests/llm/validation.test.ts` |
| 叙事生成、重试、事件改写 | `tests/llm/generate.test.ts` |
| OpenAI/Anthropic 请求与解析 | `tests/llm/providers.test.ts` |
| 受限多步查询：上限、编号、越权参数、用量 | `tests/llm/toolTurns.test.ts` |
| 故障注入与取消回退（MSW） | `tests/llm/msw.test.ts` |
| 流式回合：两协议拼装、开关、中途取消、SSE 与部分 JSON 原语 | `tests/llm/stream.test.ts` |
| 费用预算闸门与流式预览/取消的 store 编排 | `tests/store/aiBudget.test.ts`、`tests/llm/budget.test.ts` |
| 浏览器流式端口：分片回调、取消、非 2xx 回读、原生缺省 | `tests/platform/http.test.ts` |
| store 编排、Key、降级、并发 | `tests/store/store.test.ts` |
| 设置页与聊天 UI 烟测 | `tests/ui/smoke.test.tsx`、`tests/ui/settings.test.tsx`、`tests/ui/inbox.test.tsx` |
| 主页「继续对话」直达聊天页 | `tests/ui/inboxTab.test.ts`、`tests/ui/smoke.test.tsx` |

手动验收：

1. 不配置 Key，确认每周仍使用模板叙事。
2. 配置错误 Key，确认显示鉴权错误且比赛结果正常。
3. Web 直连失败，切代理或 Android 原生模式后连接成功。
4. 周叙事生成期间刷新/推进，确认旧结果被丢弃。
5. 连续发送两段聊天，确认第二次被 `aiBusy` 拒绝。
6. 确认导出存档不包含 API Key。
7. 768px 与 1440px 宽度下确认消息区独立滚动、Composer 吸底且不被底栏/侧栏遮挡。

## 变更记录

| 日期 | 变更 | 关联 |
|---|---|---|
| 2026-10-26 | 初版：模式、工具契约、校验、重试、行动、成本与降级 | ADR 0001 |
| 2026-10-28 | `prompt.ts` 改从 `src/domain/leagueTable.ts` 读积分榜，消除 llm→engine 深引 | 全量重构提交 3 |
| 2026-10-29 | 叙事与聊天动作迁入 `store/aiActions.ts`，LLM 默认值与行动文案经 `store/selectors.ts` 暴露给 UI，消除 ui→llm 直接依赖 | 全量重构提交 10 |
| 2026-10-30 | 宽屏对话改为视口锁定 + 消息区内滚 + Composer flex 吸底（`md:` 起），手机保持整页滚动 | 响应式改造 |
| 2026-10-29 | 设置页拆为 `ui/screens/settings/*`（AI 参数、Key、连接测试、用量、隐私、本地数据、危险操作），收件箱拆为 `ui/screens/inbox/*`（事件/对话/新闻），主组件只编排；页面行为与文案不变 | 全量重构提交 12 |
| 2026-10-29 | 对话输入框回车发送前检查输入法组字状态，避免中文上屏误发送 | 缺陷修复 P6 |
| 2026-10-29 | 主页「继续对话」改为直达 `/inbox?tab=chat`，收件箱按查询参数初始化页签，缺省仍为事件页 | 缺陷修复 P8 |
| 2026-11-02 | 周快照的【时间】行改用日标签（`第 3 周 · 周六 08-15`），【球员】与关系人一律取 `displayName`，与界面口径一致 | M1.4 中文人名 |
| 2026-12-27 | X03：周报与聊天支持至多两次只读工具查询，协议上限、严格校验与逐次计量 | CHG-20261227-029 |
| 2026-12-27 | X04：周报可选流式显示（SSE 拼装、逐段预览、可取消），新增费用预算上限，达到后周报与对话改走离线模板；原生传输自动退回非流式 | CHG-20261227-031 |

## 2026-12-26 规则更新

**异步隔离**（CHG-20261226-001）。切档、新建和导入令之前的请求失效，旧结果不得覆盖当前进度。快照按真实开球日期选下一场，并区分国内杯和联赛、现金和欠款。无模型时本地确定性结算照常执行。回归见 tests/llm/cupSnapshot.test.ts 与 tests/store/writeOrdering.test.ts。

## M5.2 动态短评

周叙事快照附本周最新一条社交动态原文。可选 mediaTitleZh 经清洗并核对最新动态编号和赛季周后，显示为 AI 短评。引擎原文与反馈始终保留，离线、过期或请求失败时沿用原文。沿用现有提交工具和用量统计。验证见 tests/llm/generate.test.ts。

## M5.3 角色提案校验

动作定义由领域层维护。聊天模型只能选择已登记动作编号，不能提交关系数值。应用在本地生成独立效果副本并绑定人物和当前赛季周。引擎重新核对后执行，失败仅保留聊天文本。见 tests/llm/actions.test.ts 与 tests/engine/contacts.test.ts。

## M5.5 周报时间

周结后生成回顾。周报先写明已结束赛季周的周日截止日，再标注当前世界的赛季和日期。下一场、排名、合同、余额和个人统计均取结算后的世界。跨季时不得把新赛季开局统计写成上季成绩。回顾周决定叙事归属和动态短评匹配，当前世界决定实际可见的下一场。验证见 tests/llm/generate.test.ts 与 tests/store/offFieldSeason.test.ts。

## X02 故障与回退

周报和聊天共用可选 signal。取消后不重试，不把迟到响应作为本轮结果。非法 JSON、缺失工具、字段超长和模板不符共享一次校验重试。HTTP 限流按传输策略处理。周报失败保留模板，对话动作仍需白名单校验。测试见 tests/llm/msw.test.ts 和 tests/platform/http.test.ts。

## X03 受限多步工具查询

周报和聊天允许模型先做至多两次只读查询（`read_person` 查固定角色关系、`read_match` 查已完赛统计），再提交一次最终结果。查询串行、每轮一个调用，编号缺失/重复、越界参数、未知工具、并行提案都立即终止并走既有降级。查询额度在提交校验重试间共享；轮次历史只存活于本次任务内存，重试和下一次任务都会丢弃。每个请求逐次经 `onUsage` 计量，取消后停止发起后续请求。查询只读快照，不写世界、不落盘，最终行动仍由引擎校验并结算。测试见 tests/llm/toolTurns.test.ts，协议细节见 Agent 工具契约的 X03 节。

## X04 流式叙事与费用预算

`streamNarrative` 打开且传输层支持时，周报的 `submit_week` 请求改带各协议流式开关（OpenAI `stream + stream_options.include_usage`，Anthropic `stream`），`src/llm/stream.ts` 解析 SSE：工具参数增量拼接、`narrativeZh` 字段用部分 JSON 前缀提取回调到 store 的 `aiStreamText`，主页叙事骨架逐段显示并提供取消。拼装完成后仍走与非流式完全相同的 Zod 校验、事件模板核对与 `applyWeekNarrative` 提交，流式只搬运预览文本，不产生任何游戏事实；中途取消按 `cancelled` 终止并保留本地模板。Android 原生 HTTP 不支持 SSE，自动退回非流式；忽略流式开关回整段 JSON 的兼容端点同样按非流式重解析。`aiBudgetUsd` 是调用前闸门：周报与对话在发起请求前比较本档 `aiUsage.costUsd`，达到预算即不再请求模型，保留离线模板并提示。测试见 tests/llm/stream.test.ts、tests/llm/budget.test.ts 与 tests/store/aiBudget.test.ts。

### 流式周报的触控与保存

设置页中，点击复选框或整行文案都可切换流式周报。可点击区域高至少 44 像素，切换不改预算。tests/ui/narrativeBudgetFields.test.tsx 验证设置更新，scripts/career-e2e.cjs 在默认与大字体下测量可点击区域。
