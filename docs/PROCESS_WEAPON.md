# 单接口橱窗成品图 · 2026-11-21 新方向（未发布）

**这是本地实现，不是云端已开通。** 不部署、不应用 SQL、不读取/更改 secrets；前端 `liveEnabled=false`，后端 `MUMU_PROCESS_ENABLED` 默认关闭。唯一工作区不变，线上首页/admin/game/en 未替换；历史素材和旧蒙版实现保留。11/10 已发布基线仍是 `52fe69f` / `f0e31a8`，之后浏览器抠图与 AI 实现未发布。

## 2026-11-21 补充：多通道注册（仍未发布）

站长预览可选择：自动、云端图像API、本地影像工坊、两个预留「其他图像API」槽位。统一接口为探测可用性、提交任务、查询状态和失败原因。内置 GenerateImage 只用于此前效果试验，**不是**网站生产通道，也未注册进该目录。

可用性判定：
- 云端：显式模型名与服务端密钥都已配置才显示可用；列表/探测不会向图像提供商发请求。未配置则说明原因。
- 本地影像工坊：默认关闭。需同时打开开关、配置允许的本机或局域网网关（http 仅限 127.0.0.1/localhost/RFC1918，禁止探测元数据地址与任意公网 http），并对 `/mumu/v1/health` 探测成功。仅 `MUMU_PROCESS_REVIEW_ORIGINS` 中的站长预览来源可用；公网上传来源即使网关可达也被拒绝。未配置时不探测台式机，不假装已接通「本地影像工坊」。真实 ComfyUI 工作流/该机器人会话尚未对接，只预留了网关契约：`POST /mumu/v1/jobs` 与可选轮询。
- 预留槽位：默认空。以后用同类网关配置接入，默认可计费、默认仅审核来源，避免被自动模式拿去扣费或被公网直连局域网。

自动回退：顺序为本地影像工坊 → 自定义1 → 自定义2 → 云端。只自动尝试当前可用且无需额外付费确认的通道。若只有付费通道可用，或免费通道明确失败后下一个是付费通道，返回 `PAID_CONFIRMATION_REQUIRED`，不静默扣费。付费通道一旦开始请求且结果不明确，锁定为 uncertain，不改走下一通道。手动指定某一通道则只走该通道。

`channels` 动作可在同一处理接口列出通道状态；处理请求可带 `channel` 与 `confirmPaidFallback`。任务记录所选/实际通道与尝试列表。SQL 仍是未应用草案。

## 与旧路径的差别 / 取舍

旧：审核口令触发 → AI 黑白蒙版 → 另画空背景 → 贴回原照RGB，最多两次请求。11/18 实图发现剑尖/凸粒有灰褐色地板残边。

新：原照作为图像编辑输入 → **一次 `/images/edits` 输出一张完整、不透明的马卡龙橱窗候选图**。不使用旧蒙版、不贴回带地板的源像素，也不再索要生成口令。提示词明确清除木地板/阴影/孔洞残边、保留真实形状/色彩/比例/凸粒/细尖/零件、不加角色或手持图。服务端验证实际 PNG/尺寸/全不透明后去元数据重编码；不谎称它能证明语义保真或清背景成功。

取舍：整体背景更完整，但 AI 可能重绘零件、孔洞、比例和质感。因此响应固定 `fidelityVerified:false`，原照与候选并排，**生成成功绝不等于可公开**。本期不额外生成透明镂空图，避免第二次费用和重新引入蒙版失败点。

## 对外一个处理接口

`POST /functions/v1/process-weapon`，JSON ≤2048 bytes：

```json
{"action":"process","weaponId":"pending-weapon-id","requestId":"<UUID>"}
```

Header：`Content-Type: application/json`、`x-upload-receipt: <服务端签发的256位短期回执>`；平台需要时附公开 `apikey`，它不具有生成授权能力。不接受 URL、prompt、模型、价格、目标桶、输出地址或审核口令。**原照是已核验私有上传记录的输入，不让匿名调用者传任意图片URL。**

同一路径：
- `status` + `weaponId`：只读任务与续签图片，不调用图像服务。
- `retry` + `weaponId` + 新 `requestId` + `previousJobId` + `confirmExtraCost:true`：操作者核对费用后重做一次。相同请求ID重放返回已有任务；不同ID但过时 predecessor 会被阻止。

成功形状：
```json
{
  "weaponId":"pending-weapon-id",
  "publication":"pending","reviewRequired":true,
  "original":"https://<project>/storage/v1/object/sign/<private-original>?…",
  "job":{"id":"<UUID>","state":"ready","attempt":1,"stage":"artifacts_saved",
    "requestId":"<UUID>","providerRequestId":"<safe request id or null>",
    "showcase":"https://<project>/storage/v1/object/sign/mumu-process-candidates/<UUID>/showcase.png?…",
    "expiresIn":300,"aiEdited":true,"fidelityVerified":false}
}
```

常见错误：401 `UNAUTHORIZED`；503 `NOT_CONFIGURED`/`BACKEND_NOT_READY`；409 `NOT_PENDING`/`SOURCE_CHANGED`/`DAILY_LIMIT`/`ATTEMPT_LIMIT`/`RETRY_BLOCKED`/`STALE_RETRY`；400 格式或费用确认缺失；502 生成失败/计费不明。已有处理中任务返回202；其它幂等返回200。客户端仍需读JSON错误，HTTP 200也不意味着人工审核通过。

## 无口令，但绝不是匿名无限生图

- 浏览器不持有提供商/API service key，不保存回执到 localStorage/URL/日志；只在内存里使用。
- `receipts.mjs` 是 **仅服务端的签发辅助函数**：`verifyOwnedSubmission` 必须由可信提交后端实现（核验上传所有权/服务器上传回执、待审记录、私有文件），然后 CSPRNG 32字节随机回执；SQL只存SHA-256。前端不能用“知道一个待审ID”换授权。
- `issue_weapon_process_grant` 只允许 service_role：再核对待审/路径/实际 Storage 对象；固定15分钟有效，签发每日全局最多10次。它本身不能证明匿名文件的所有权；禁止把这个RPC包成无鉴权的“按ID领票”入口。
- 每次请求服务端核验摘要、有效期、作品绑定、待审和原照路径。CORS只是允许本站前端访问，不是身份校验；无 Origin 请求仍须有效回执。
- 所有占位/重试SQL只给 service_role，RLS开启，任务和摘要对 anon/authenticated 不可读写。全局事务锁+作品行锁，单件最多3次，上海自然日默认最多3次（配置只能1–10）；失败也占次数。每日次数不是美元硬上限，提供商美元限制仍要单独批准。
- 重试使用 requestId 唯一约束和 previousJobId CAS；重复点击、同票并发、页面重入都不能新建同一逻辑尝试。PGlite是单连接，真实多实例并发仍需验收。
- 调用提供商前持久化阶段；超时、5xx、存图失败、无效结果等进入 `uncertain`，禁止自动付费重试。进程被杀/最终提交失败保留 generating，也不自动解锁。只能服务端人工核对执行已结束、提供商请求/账单与私有文件后调用 `reconcile_weapon_process`。不得按过期定时器直接释放。
- 不返回后端原始错误或提供商响应正文，只存受限请求编号，图片签名5分钟。

## 外部图像与公开边界

- 原照只从配置项目、固定私有桶 `mumu-weapon-originals`、严格文件名路径读取。无任意域名/内网URL、编码路径、重定向、客户端回写地址。
- 输入 PNG/JPEG ≤8MiB，每边≤2048、≤4,194,304像素；PNG实解码校验CRC/压缩边界。WebP/HEIC及大相机原片暂不支持，会明确拒绝而不是先请求提供商。JPEG目前只做头/尺寸校验，不承诺服务端像素解码、EXIF旋转或元数据清理；启用前需可信上传端做方向规范化、删除敏感EXIF的处理副本，并同时保管原文件。不能把当前JPEG路径称已完成隐私/旋转验收。
- 提供商固定官方 edits 地址、`n=1`、1024平方、PNG、不透明、medium；模型必须显式指定并人工确认支持该组合，**没有默认猜测模型**，也没验证任何真实账户API支持。
- 提供商返回只收一个base64 PNG，拒绝URL-only/无效格式/错误尺寸/透明结果；流式限长与超时、禁止重定向；不自动获取提供商返回URL。PNG解码后重编码只证明文件有效，不能识别重设计/残边。
- `mumu-process-candidates` 私有，restrictive policies挡住旧 broad policy 的读写。原照不可由anon/auth覆盖/删除；此API从不写 weapons 的图片字段/公开状态，不导出公共资产。
- **本期没有新成品格式的“审核后发布/导出”适配**，旧 mask attach 不能拿来冒充可用。上线前必须补一个有站长权限的接受操作、再次核对原照/候选与版本，再复用现有资产审核流程；不能持久化5分钟签名URL为公开图片。生成授权与公开权限分离。

## 本地预览 / 可信提交端缺口（重要）

打开 `preview/v2-ai-review.html`，点“模拟作品进入待审并自动处理”。自动请求本地同一 handler 的 mock 提供商；勾选拒绝/计费未知查看失败与重试。两张色块图明确不是AI成果。支持原照/成品并排、失败原因、只读刷新、费用确认重做、手机单列和键盘焦点恢复；没有生成口令或公开按钮。

真实 host 未来在可信提交成功/进入待审时发：
```js
window.dispatchEvent(new CustomEvent('mumu:pending-weapon', {detail: {
  weaponId: serverReceipt.weaponId,
  processingReceipt: serverReceipt.processingReceipt
}}));
```

新 `ProcessClient` 收到有效回执会自动请求（首次 process，已有job则status）。签名过期用status续图；回执过期由可信原提交入口续领，同件内存支持更换新回执。不会自行轮询、后台队列或费用重试。

当前 `v2-upload.js` 的旧匿名REST插入只有作品ID，没有可信所有权票据/签发端，成功后会发送待审事件但明确提示没有回执/真实处理未开启，**不会偷偷用公开ID换票调用付费接口**。`process-upload.mjs` 已接事件/关闭态/结果文案；后台页能展示成品，上传端暂不显示候选私图或提供付费重做。不能声称生产自动队列、跨页面后台续领、或真实上传自动生图已开通。

建议用现有纯静态本地HTTP服务查看，不为本次创建新项目/新账号。

## 配置（只列名字，不读值、不配置线上）

- 现有服务端：`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `OPENAI_API_KEY`。
- 新方向：`MUMU_PROCESS_ENABLED=true`（默认false）、`MUMU_PROCESS_IMAGE_MODEL`（云端通道必填，显式验证）、`MUMU_PROCESS_ORIGINS`（站点origin允许表）、`MUMU_PROCESS_DAILY_LIMIT`（默认3）。
- 本地/预留通道只写名称，不写值：`MUMU_LOCAL_IMAGE_ENABLED`、`MUMU_LOCAL_IMAGE_GATEWAY`、`MUMU_LOCAL_IMAGE_TOKEN`、`MUMU_PROCESS_REVIEW_ORIGINS`；`MUMU_CUSTOM_IMAGE_1_ENABLED` / `GATEWAY` / `TOKEN` / `LABEL` / `BILLED` / `AUDIENCE`，以及对应的 `_2_` 槽位。全部默认关闭或空。
- Supabase平台如需使用自定义回执而非JWT：未来仅本函数设置 `verify_jwt=false`，然后由代码每次查库鉴权。**绝不能只关闭平台JWT而省略回执校验，也不能把publishable key当生成权限。** 此次没有修改部署配置。
- `docs/process-weapon-setup.sql` 仅待批准SQL方案；原照私有桶/受控上传、可信签发提交后端仍是前置依赖。

官方依据（2026-11-21查阅）：
- https://supabase.com/docs/guides/functions/auth.md （自定义鉴权时须自行完整验证；CORS不够）
- https://platform.openai.com/docs/api-reference/images/createEdit （单次图像编辑、multipart输入与base64输出；不保证指定模型在账户可用）

## 实图效果试验（与生产API分开）

11/21 用已有木地板背景原照1024×1364，通过**内置 GenerateImage 一次**生成1024×1024 JPEG橱窗图。先查官方 https://cursor.com/pricing 的Bot/Imagine共享套餐用量口径：查询时Premium共享周用量52%，额外额度$0，11/22 18:45北京时间重置。不充值、不调用第三方付费API。

结果：普通视觉检查不再看到原木地板和旧灰褐色残边；粉蓝橱窗方向达成，作品主体整体可识别。但表面/拼缝/凸粒细节是AI重绘，不保证零件、孔洞及比例逐一一致；未验收。输出不透明是成品图要求，不声称有透明alpha。对比图显著标明“新方案试验 / 未审核 / 非生产API”。

原始生成文件完整保留，未移除水印/来源标记。材料只在 `.local-tools/review-shots/2026-11-21-finished-image/`（含报告与对比图）；可附送box材料 `/workspace/review-shots/2026-11-21-finished-image/`。**该通道不等于仓库OpenAI适配器，不能用效果试验宣称生产API/Storage/SQL端到端成功。**

## 验证 / 部署前需要点头

- Node全回归90/90（含通道注册、自动回退、预览多选项与既有处理/上传/蒙版/沙盒）；内存Postgres 20/20；Deno 对 channels+process-weapon 31项复跑及入口check；preflight与diff check通过。无付费网络请求，也未再调用内置生图。
- 这些不证明真实多连接锁、Supabase部署/Storage平台、生产模型支持、真实手机布局、JPEG方向/敏感元数据或完整照片集保真。DOM测试不是浏览器视觉，Deno本机不是Edge容量认证。
- 启用前需主人批准：①可信提交/回执签发与私有上传所有权/限速方案；②SQL/桶策略及平台鉴权配置；③明确云端模型/账户、服务端secrets和美元费用硬上限；④本地影像工坊网关与审核来源（本机或局域网，默认关闭）；⑤经审核后持久化/公开资产适配；⑥隔离环境Storage/并发/故障恢复、实图保真、本地网关联调及手机视觉验收；⑦最后才部署函数、改开关/发布预览。不修改线上主页。
