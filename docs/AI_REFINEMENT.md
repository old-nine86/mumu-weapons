> 2026-11-21：本文保留旧蒙版流程历史。新主路径为单次成品图编辑、无生成口令；见 [PROCESS_WEAPON.md](PROCESS_WEAPON.md)。旧SQL/函数没有因此部署或应用。

# 原图保真 AI 精修一期（未部署）

2026-11-17，北京时间；已完成一期实现和二期独立复审加固。本阶段仅代码、离线模拟和待批准 SQL；没有调用真实图像提供商，没有改线上数据库、secrets 或页面。

## 能做什么

- 入口：`preview/v2-ai-review.html`，从 V2 站长后仓进入；无底部 Tab，沿用马卡龙玩具橱窗风。
- 需通过本地 HTTP 静态服务器打开（ES modules 不支持直接双击 file://）：在项目根目录运行 `python3 -m http.server 8000`，再访问 `http://localhost:8000/preview/v2-ai-review.html`。本轮没有启动服务器或打开用户浏览器。
- 点击「打开离线示例」即可在本地静态服务器体验：原照 / 透明镂空 / 橱窗配图并排、模拟失败、明确费用确认后重试、确认图片、保存后仍待审。所有示例均有标签，不发网络请求、不读取真实玩家资料。
- 真实模式有双闸：`preview/ai-refinement-config.mjs` 默认 false；云端 `MUMU_AI_ENABLED` 默认 false。未配置返回明确错误，不退回浏览器密钥或本地成品。
- 玩家只交原照、名称和介绍。浏览器抠图只给属性估算；不会作为公开成品，也不触发图像 API。
- 上传原文件字节（包括相机元信息）进私有 `mumu-weapon-originals`，站长通过 5 分钟签名看原图。另存不带 EXIF 的 900px 以内 PNG 照片处理副本；这是旧上传桶中的原照副本，不是抠图。
- 新上传页依赖下述原图私有桶设置；SQL 没应用时，原文件上传失败会阻止待审插入，绝不悄悄丢原图继续提交。先上传私有原文件，成功后才传公开处理副本。失败重试在同一页面复用稳定 ID、随机对象名和已完成步骤，不重复上传；网络失败/关闭页面仍可能留下私有孤儿文件，不自动删除素材。
- 待审插入使用普通 INSERT，不用匿名 upsert/ignore-duplicates：真实离线 Postgres 证实，冲突路径受 pending 不可 SELECT 的 RLS 约束。响应丢失后仍可复用原编号重试；若收到 409，明确显示「可能已提交」和参考号，停止自动/重复提交，不冒充已读回确认。

## 处理链路与保真边界

1. 站长输入审核口令（仅当前页面内存），服务端调用现有 `list_pending_weapons_v2` 在数据库核验口令；请求只能选取该返回集中的 pending 作品。CORS、anon/publishable key 都不是站长鉴权。
2. 使用服务端存储的处理副本地址，不接受客户端原图 URL、模型、提示词、清晰度或输出地址。
3. 原子 RPC `claim_weapon_ai_job` 锁定武器、分配持久任务并计入当日上限，成功占位后才允许付费。断线后先查状态，不能把刷新页面当作重做授权。
4. 处理副本等比居中到 1024 方形画布。Images edits 仅请求黑白分割蒙版。将蒙版二值化作为透明度，存活像素的 RGB 均从原照副本复制，不采用模型重画的武器颜色。
5. Images generations 单独生成无武器、无角色、无手、无文字的空马卡龙橱窗。纯像素合成主体与背景，不让模型再次编辑武器。
6. 透明 PNG、空背景和合成配图仅进私有 `mumu-ai-candidates`。候选不会写 weapons，也不会更改 pending。
7. 原照和候选签名均可用「查看任务 / 刷新图片」续签，图片错误提供提示；懒加载避免一次解码整批原图。站长对照原照检查形状、零件、颜色、孔洞、浅色边缘、细柄。可明确接受额外费用重做，旧候选仍保存在私有桶，不删除。
8. 点击「我已对照原图，保存到待审项」会提示：接受图片后文件可以公开访问，但作品仍未上架。服务端按任务 ID 构造不可覆盖的成品路径；在导出前重新下载处理副本核对 SHA-256，在武器行锁下再核对 pending 与源地址，复用 `admin_update_weapon_ai_assets`。作品状态不变，需回站长后仓另行通过。

保证的是不生成新主体 RGB，不是保证 AI 蒙版绝对准确：蒙版仍可能漏件、错孔洞或保留背景；缩放也影响细节。必须人工对照，不能把本阶段称为真实图像质量已验收。角色手持图不作为本流程输出。
旧 RPC 参数 `handheld_showcase_url` 是兼容字段，本流程填的是确定性橱窗配图，并写 `showcase_kind=deterministic-original-composite`，不是手持图。

## 费用、幂等与重试

- 每次尝试最多两次提供商请求，n=1、1024×1024、low、PNG；分割失败不再生成背景。
- 默认每日最多 3 次尝试（全站合计，不是每名玩家），上海时区自然日重置；配置只接受 1–10。每件最多 3 次尝试，失败和主观不满意重做都计入。
- SQL 全局事务 advisory lock 串行化占位，`unique(weapon_id,attempt)` 加武器行锁。多个 Edge 实例不能同时为同一件创建付费任务；前端禁重复点击只是额外体验保护。
- generating / ready / attached 的普通重复请求返回现有任务，不再次调用提供商。只有明确确认额外费用的 retry，且最近状态 failed 或 ready，才能新建有上限的尝试。
- 持久检查点记录 source_validated / mask_requested / cutout_saved / background_requested / artifacts_saved、不可变源 SHA-256，以及经过格式过滤的提供商 request ID，方便账单核对。生成写入只允许 state=generating；数据库触发器禁止倒退覆盖终态、篡改来源、编号和创建日期。
- 不做 HTTP 自动重试。超时/429/提供商拒绝/未知错误均停止，错误不包含提供商原始响应、口令或密钥。
- 不能声称提供商 exactly-once 扣费：请求可能已被接受但客户端/Edge 超时。明确重试会重新请求、可能再次收费；先查账单。
- isolate 被杀或 ready 持久化失败时保持 generating，不因超时自动释放锁。维护者应先检查提供商请求、私有候选与数据库，确认旧执行已终止后，人工决定标 failed 或恢复 ready；不得仅凭时间解锁。没有自动补偿/重放。现提供仅 service_role 可调用的 `reconcile_weapon_ai_job`：必须确认旧执行终止、留下 20–1000 字符核对记录；恢复 ready 还要求源指纹和三个私有候选对象齐全。它本身不调用提供商，没有前端入口。
- 成品上传成功但数据库保存失败可重试保存，不再付费。成品路径不覆盖；只接受预期的 Storage Duplicate 返回。可能遗留站长已接受但尚未关联的公开图片；未自动清理。
- 数据库当日次数不是美元硬预算。部署前还需在提供商侧设独立项目预算/提醒、检查计费和账户权限。重置周用量不代表图像 API 免费。

## 安全边界

- 提供商地址固定 `https://api.openai.com/v1/images/edits` 与 `/generations`，不接受自定义代理地址；密钥只读 Supabase secrets。
- 处理图 URL 必须 HTTPS、与 `SUPABASE_URL` 同源、位于指定公开图片桶路径；拒绝凭证、查询串、fragment、百分号编码和异常路径。所有外部 fetch 使用 redirect:error 和超时，不跟随 30x。
- 处理源仅 PNG，8MB、2048×2048 / 4194304 像素上限，检查 MIME 与签名；真正 PNG 解码校验 CRC、格式与解压后的精确长度。只支持 8-bit 非交错 PNG，异常格式失败退出，不尝试不受控转换。
- 提供商响应有字节上限，只收 base64 PNG；不下载提供商返回的任意 URL。JSON 响应上限 8MiB、base64 字段上限 6MiB，输出须 1024×1024；全白/全黑/异常覆盖率、明显跑出原照居中边框的蒙版拒绝。
- 候选桶与原文件桶非公开。SQL 对 anon/authenticated 增加 restrictive 策略，防已有宽泛 permissive 策略放开读写。候选和公开成品仅 service_role 可写；私有原图允许按格式匿名 INSERT，但不允许 SELECT/list/update/delete。
- 新私有原文件桶已有 SQL 全局每日最多 10 个成功新对象的额度，单个 8MiB，私有额度函数按上海日期原子保留名额，防旧日期名额在清理后绕过。但匿名仍可恶意占满额度造成不可用；这不是每名玩家身份配额。既有旧公开桶/旧直接提交入口未迁移，不能宣称全站匿名滥用都已解决。广泛上线仍需身份、签名上传、限速与完整存储预算；本机次数不是安全边界。
- 为兼容现站，900px 无 EXIF 原照处理副本仍在既有公开桶中：审核限制的是列表上架，而不是保证副本 URL 不可访问。若要求待审作品的任何像素都私密，需另做私有处理输入与已批准发布迁移，不能直接宣称此项已完成。
- 仍使用站长共享口令，需高熵口令、入口限速；没有新增账户/JWT 管理员体系。本轮未改旧线上 admin 的浏览器 AI-key 流程，不能声称旧入口也已迁移安全。
- 每次只展示最新 25 件，避免无限并行签名请求。签名图片失效后可「查看任务 / 刷新图片」，不产生图像费用。

## 配置与部署（必须先获用户明确批准，本轮未执行）

1. 在隔离测试 Supabase 项目审阅并应用 `docs/ai-refinement-setup.sql`，确认现有 `admin_update_weapon_ai_assets` 和 `list_pending_weapons_v2` 合约一致。检查新表 grants/RLS、三只桶 visibility/MIME/size 与真实 Storage 策略。
2. Edge 需要项目注入的 `SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY`。用 secrets 设置 `OPENAI_API_KEY`；不要把值写进前端、仓库、日志或聊天。
3. `MUMU_IMAGE_MODEL` 必填，无默认模型、无猜测回退。操作者须依据当时官方文档和经批准的最小测试，确认该具体账户/模型同时支持 Images edits 与 generations、PNG、1024×1024、low、base64 输出。不把离线测试中的占位模型当成支持声明。
4. `MUMU_AI_ORIGINS` 为确切 HTTPS origin 逗号列表，不含路径、不用 `*`。静态预览的 localhost origin 仅测试时明确加白名单。可配置 `MUMU_AI_INPUT_BUCKET`（默认 mumu-weapon-images）和 `MUMU_AI_DAILY_LIMIT`（默认 3，最大 10）。
5. 自定义审核口令鉴权需要函数网关允许请求进入处理器，在已有 `supabase/config.toml` 合并下段（不要覆盖其他函数配置），且必须部署本实现的服务端核验：

   ```toml
   [functions.refine-weapon]
   verify_jwt = false
   ```

   这不是公开免费生成端点；无审核口令/核验失败必被应用拒绝。即使另加网关 JWT 检查，也不能取消站长鉴权。
6. 在 secrets 中先保持 `MUMU_AI_ENABLED=false`。审查代码、离线测试、SQL 并完成 staging 部署。最后经批准设 true，前端 `liveEnabled` 也设 true。
7. 经批准才用一张真实照片做小额验收（包括使用失败/中断测试）。单次上游超时 65s，两次顺序调用加下载/存储可能接近或超过 Edge wall-clock；必须在所用套餐实测运行时、CPU、内存与响应超时，未通过不得放开。
8. 上线前分别验收：无口令、有 anon key 但无口令、错误口令、重复并发、跨作品 ID、失败/超时后重试、每日全局限额、原照私密、候选私密、修改源后的拒绝、保存时审核竞态、已通过作品不可被本流程改图。前端正式替换/上线另需明确批准。

## 已验证与未验证

本机 Node v22，无第三方依赖，所有测试的网络/provider 均为 mock，未上传真实资料：

```sh
node --test tests/refinement*.test.mjs
node --check preview/v2-upload.js
node --check preview/v2-admin.js
node --check preview/v2-ai-review.mjs
node scripts/preflight-check.mjs
git diff --check
```

43 项 Node 核心/上传/DOM 行为测试通过，预检包含它们及原有 12 项沙盒测试。
覆盖鉴权、关闭/未配置、并发重复、失败/同意重试、三次上限、原文件字节保留、PNG 副本而非浏览器抠图、待审不自动公开、源 URL 和字节指纹、防陈旧执行写回、蒙版 RGB 与边框、PNG 多格式/过滤器/坏数据/解压上限、MIME/响应大小/重定向、原照与候选续签、不可覆盖成品保存、失败上传续传、禁用 localStorage、显式插入冲突、键盘焦点与退出竞态。完整 runtime adapter 桥接测试走真实 PNG 编解码和模拟提供商 HTTP，而不只调用演练桩。

### 局部 Deno 与真实离线 Postgres 验证

工具仅安装在被 `.gitignore` 忽略的 `.local-tools/`，无全局安装/配置。版本：Deno 2.9.6、PGlite 0.5.16。

```sh
# 如换机器需重新准备；安装会访问公开 npm，之后下列测试不访问外网。
npm --cache .local-tools/npm-cache install --prefix .local-tools --no-save --package-lock=false deno@2.9.6 @electric-sql/pglite@0.5.16
DENO_DIR=.local-tools/deno-cache .local-tools/node_modules/.bin/deno check --no-remote supabase/functions/refine-weapon/index.ts
DENO_DIR=.local-tools/deno-cache .local-tools/node_modules/.bin/deno test --no-remote --deny-net --deny-env --deny-read --deny-write tests/refinement.test.mjs
DENO_DIR=.local-tools/deno-cache .local-tools/node_modules/.bin/deno test --no-remote --allow-net=127.0.0.1 --deny-env --deny-read --deny-write tests/refinement-deno-http.integration.mjs
node --test tests/refinement-postgres.integration.mjs
DENO_DIR=.local-tools/deno-cache .local-tools/node_modules/.bin/deno run --no-remote --deny-net --deny-env --deny-read --deny-write scripts/benchmark-refinement.mjs
```

- Deno 入口 check 通过，29 项核心回归在 Deno 运行通过（与 Node 同一批，不重复算新增功能测试）。另 2 项真实 Deno.serve / 回环 HTTP 验证鉴权、并发、CORS 和关闭状态；只允许 127.0.0.1，环境和文件权限关闭。
- PGlite 是真实嵌入式 Postgres，不是字符串 SQL mock。10 项离线集成通过：整份 SQL 编译执行、anon/service 角色权限、每日/单件限额、已有真实资产 RPC、源/状态约束、故意宽泛 Storage 策略下的 restrictive 防护、原图十件上限和跨日旧名额、人工恢复、匿名 pending 冲突。测试只用内存数据库及虚构表/角色/资料，未连接 Supabase。
- PGlite 只有单连接，不能证明生产多连接锁竞争；Storage 元数据表为最小夹具，不能替代真实 Storage API、迁移权限、平台网关或 CORS 验收。
- 高熵合成基准一次 Deno 本机观察：900×675 输入、1024 输出，全流程本地处理约 381ms wall time，结束时 RSS 229867520 字节（约 219MiB）。不是峰值内存，也不是 Supabase Edge CPU/内存预算认证；真实提供商 JSON 解码、运行时基线和超时仍需 staging。
- Playwright 1.65.1 包已局部安装，但 headless shell 下载在约 40% 因 `Unable to update lock within the stale threshold` 失败。未删锁/绕过、未调用真实桌面浏览器。现有 DOM 单元测试不等于 headless 或视觉验收；手机/桌面布局仍需父级或后续视觉检查。

未做真实模型/计费/图像质量、真实 Supabase 多连接/RLS/Storage/平台鉴权、浏览器截图或上线端到端验收。不称已部署、全自动或真实效果达标。

## 二期，不冒充已经完成

玩家提交后全自动队列尚未实现。二期需要：可信玩家身份、签名上传、服务端每日配额/金额预算、私有输入迁移、数据库队列/worker、阶段性 checkpoint 与显式恢复、失败退款/补偿流程、审核质量指标。必须另行设计与批准 schema、部署及费用上限；不得从现有玩家上传页直接调用付费函数。

## 实现前查阅的官方资料

- Supabase Edge Functions authentication: https://supabase.com/docs/guides/functions/auth.md
- OpenAI image generation/edit API guide: https://platform.openai.com/docs/guides/image-generation

资料用于确认 API 形态和鉴权边界，不替代模型可用性、账户权限和实际质量验收。没有把模型文档中的名称写成默认支持保证。

## 人工恢复和孤儿文件操作边界

- 先查任务 stage / provider request ID 和账单，确认旧执行确已结束，再检查私有桶的三个对应任务文件及源照片。超时不代表未收费，失败也不等于可立即重做。
- 如文件齐全且经过人工对照，可由维护者经批准调用 service-only reconciliation 恢复 ready；文件不齐则可明确核对后标 failed，再由站长另行确认额外费用重做。恢复函数不出现在玩家端/站长网页，不自动解锁。
- 原文件可按 `analysis.original_file_path` 与私有桶对象名对照制作「未关联候选」清单；候选按 job ID 关联，公开成品按人工接受任务关联。关闭页面的上传回执只在内存，无法保证永无孤儿。
- 本轮未读取线上清单，也未删除任何存储对象。清理需单独审批，先排除「插入成功但回执丢失」及仍在运行任务；不要仅按文件年龄批量删除。匿名旧桶迁移属于后续独立工作。
