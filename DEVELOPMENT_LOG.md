## 2026-12-05: 沙盒第一期去掉地下暗光（全亮画面 / 消除闪屏）

按用户上午试玩反馈：进入游戏后整屏发黑，要求去掉该功能并全部亮着；下台阶或跳跃后会闪屏。上一版 `ed1b13e` 已处理点土、打怪和合成，但这层暗光还在。

### 查证结论
- 深度≥3 时会盖上一层近黑遮罩（不透明度 0.96），只留角色附近约 52 像素光圈。稍往下走或加载地下存档时，整屏看起来就是黑的。
- 深度跨过 3 时，天空色从浅蓝瞬间切到深色，并开关这层遮罩，所以下台阶或跳跃经过浅层时会闪屏。

### 修改
- 去掉地下暗光遮罩；火把仍可放置，但不再作为唯一光源。
- 背景始终使用明亮天空色；远处草色带按镜头是否还能看到地表来画，避免按深度阈值突然切换。
- 只改预览 `preview/sandbox-phase1/game.js` 与本日志；未改正式页；未提交脏 `index.html`。

## 2026-12-05: 沙盒第一期试玩优化（点土 / 打怪 / 背包合成）

按用户试玩反馈优化 `preview/sandbox-phase1`：泥土点不了、打不到怪、背包合成有意思但没做好。怪物美术与 AI 未重做。只改预览 html/css/js 与本日志；未改正式 `index.html` / `en/` / `admin.html` / `game.html`；未提交、未推送；未动脏 `index.html`、Vision、SQL、commerce。

### 查证结论
- 点土：对准公式本身沿用 `cameraY()` 后的正确换算，未重开。真正卡住的是「点一下」体感——软块仍按长按进度条挖，短按进度归零；`mousedown` 也未同步鼠标坐标；开局/旧档 `pick` 常为 0，镐配方还要铜，早期体感更钝。
- 打怪：左键只挖不打，攻击几乎只能靠 F；命中还要求 `Math.sign(dx) === face`，贴脸 `dx===0` 永久打不中；近战距离偏短。用户点怪时只会去挖脚下/空格，表现为「打不了」。
- 合成：配方不足时按钮直接 `disabled` 点不出原因；材料是一行长文字；硬岩镐要铜，开局铜为 0，早期几乎合不成镐。

### 修改
- 软块（草土/泥土/木头等 hard≤0.7）左键点下即挖；石头与矿仍按住挖，镐加速保留。
- 左键：点方块挖，点怪或空白则攻击；同步 `pointerdown`/`mousedown` 坐标；攻击自动转向准星；放宽贴脸与朝向判定，略增近战距离。
- 开局送硬岩镐，旧档 `pick===0` 也会补一把；镐配方改为木 3 / 石 6（去铜）。
- 背包材料改芯片展示；配方显示「已有/需要」，不够可点出还差什么，合成成功有提示并切到对应快捷栏。
- 文案同步到预览页操作说明。

本地 `node --check preview/sandbox-phase1/game.js` 通过。随后在本地预览目视核对：短点泥土当下挖掉（泥土 15→16）；灰石短点仍在，长按挖掉（灰石 2→3）；左键点怪后角色进入挥击动作，怪物被击退（普通怪无独立血条）。背包可见材料芯片与「已有/需要」；火把合成成功并出现提示，快栏火把 3→7；硬岩镐材料不够时提示「灰石还差 3」。另限制仅画布点击才会挖或打，避免点到背包按钮误操作。未改地形生成、光照、角色动作，未接入 ENFP，未开 ISTJ。

## 2026-12-05: 项目方向变更（网站板块暂停深入，沙盒积木世界成为当前主线）

用户决定不再继续深入「整个网站」板块。上周网站板块成果不理想，因此暂停该方向的深入开发。新的主线改为「沙盒 / 积木世界」，继续在 `preview/sandbox-phase1.html` 与 `preview/sandbox-phase1/` 内推进，不替换线上 `index.html`、`en/`、`admin.html`、`game.html`。

- 本次只更新 `PROJECT.md` 的近期路线与现状摘要，以及本日志。未改任何代码，未改正式页，未改预览沙盒代码，未删素材与历史，未写密钥，未动 Vision、商品链接、SQL 或 `commerce-config`。未提交、未推送。
- 仍有效的约束与现状：沙盒只在 preview 里做；星火游侠仍只有待机，未接入未完成动作，未开 ISTJ；`preview/v2-admin-extra-rpcs.sql` 仍未应用；Vision 未部署；商品链接仍未激活。最近已发布的沙盒预览提交仍是 `a3ee786`（武器库缩略图复用、相机垂直限位、三叉戟头裁切）。相机限位后的点击对准已确认正确，不再重开。武器库首次打开在 Slow 3G 上仍可能卡，不再另猜一套预加载。地表生成高度仍限制在 y=20–36。
- 网站相关的第二代预览、后台预览、上传/论坛预览和未上线的成品图处理工作保留在仓库中，只是不再作为当前主线。
- 根目录 `index.html` 工作区仍有既有未提交改动，本次未添加也未恢复。

下一步：按现有 `preview/sandbox-phase1/game.js` 系统推进下一期（手感、地形、怪物/头目、合成与建筑、光照与性能等）。只出计划，不改代码。星火游侠全套动作待方法锁解除后再接，本期不接；不要开 ISTJ。

## 2026-11-30: 沙盒第一期预览小修（只改预览 game.js，不替换正式页）

- 只改 `preview/sandbox-phase1/game.js`。未改 `object-fit`，未改四张 webp 或其它素材，未改 CSS。`actionFrames` 仍只有 entj/intj/intp/entp/enfj/infj/infp。星火游侠仍只有待机，未接入动作。未开 ISTJ。未提交根目录 `index.html`。未应用 SQL，未部署 Vision，未激活 commerce，未替换 `game.html`。
- 官库不再每次 `refresh()` 用 `innerHTML` 重建并写 `<img src>`。11 张预加载图在首次打开背包时插入一次，之后只切换选中态。快栏官库格改为把展示用节点 `cloneNode` 放进去，不再每次新写 `weapon.src`。Slow 3G、Disable cache 下刚打开背包时图仍可能没到，格是深色方块；不能写成首次打开已完全修好。等下载完 11 张都有积木图。
- 三叉戟 `weapon-03.webp` 为 576×1856 无透明，整图 `contain` 在 84×76 / 34×31 格里是一条竖条。现用原 webp 左上正方形（即顶部戟头）画到 168×168 再给卡和快栏看。未改文件、未改 `object-fit`。图未就绪时先放 1×1 透明 GIF，避免破图图标；解码后换成戟头。菱形光刃仍是竖条，本期未扩。
- 镜头 `cy` 下限为 `SH/2`，角色贴地时不再把人放在画面垂直居中而露出地平线以上大片空天。点地 `targetTile` 和手机瞄准/放置三处鼠标换算同时改用同一 `cameraY()`，避免镜头限制后点击对不齐。高空屏幕空间绿带是原画面，未当闪烁修。本地截图：贴地时人在画布上部；点击对准砖块未单独截到。
- 未改图：ENTJ 挥击 01 画布比其它帧矮、脚底有空隙；INFJ/INFP 走路 02/04 整个人偏小。不拉伸、不拼帧。
- 本地 `node --check` 通过。浏览器（相对路径，Disable cache）：等图到后官库 11 张有图，三叉戟卡和快栏是方形戟头不是竖条；快栏在三叉戟与键刃黄金圣剑之间切换，剑为彩色剑身，不是破图。刚打开时三叉戟节点为透明 GIF 占位（元素诊断），不是破图地址。

## 2026-11-30: 角色战场预览 v2 跑跳手感（只改预览，不替换正式页）

- 只改 `preview/character-battle-v2.js`。原先每 tick 先把 vx 清零再瞬时加减速度，跳只能在地面按着跳。现为：土狼时 0.10s，跳跃缓冲 0.12s，地面加速 2400 / 摩擦 2100，空中加速 1560 / 摩擦 360，最大水平速仍为 300。场景原有两块一方砖台，下+跳可穿过，未新造平台；在地面下+跳仍是普通跳。开局遮罩与 `live: false` 未改。本地 `node --check` 通过，物理脚本 20/20。浏览器试玩：开局两人分开满血；松键后会滑一段再停，不是瞬停；站上砖台后下+跳落到台下。土狼时和跳跃缓冲未在截图上单独证明，以脚本为准。地面按住跳仍会连跳，与原来一致。手机没有下键，下穿目前只能键盘。未改正式页，未接入星火游侠动作，未开 ISTJ。未改沙盒。

## 2026-11-29: 英文第二代预览与角色战场预览 v2（预览提交，不替换线上正式页）

- 新增 `preview/v2-en.html`、`preview/v2-en-characters.html`、`preview/v2-en.css`。INFP 用正式名 Light Chanter；线上 `en/` 仍为 Light Bard，未改。萤晶无正式英文名，未新造。
- 新增 `preview/character-battle-v2.html/.css/.js`，本页开打，不跳转首页或 `game.html`。不改 `preview/v2-battle.*`，不改沙盒 `game.js`。星火游侠仅待机立绘，未接入未完成动作组。未开 ISTJ 动作。
- `preview/index.html` 增加英文两页与角色战场预览入口。未提交根目录 `index.html`。未应用 SQL，未部署 Edge Function，未激活 commerce。
- 随后修 `character-battle-v2`：立绘解码完成并画出站姿、关掉载入遮罩后才开始对打，避免冷加载时遮罩下已经开打；开局不显示「再战一局」；战场页去掉纵向滚动条。仍只改预览，不改正式页。

# Development Log

This log records the long-running development history for Mumu Brick Weapons. New phases should be added at the top or bottom with date, goal, shipped changes, verification, and next step.

## 2026-11-29: 沙盒第一期预览与站点状态（预览提交，不替换线上正式页）

用户 2026-11-29 14:48 电话要求：该提交的提交、该上线的上线，清单上的活继续推进。本次把已可玩的沙盒第一期作为 `preview/sandbox-phase1.html` 提交，不替换线上 `game.html`、`index.html`、`en/`、`admin.html`。首页自动去背景不同步到线上首页；现行首页不引用 `weapon-autocutout.js`，该脚本仅随预览上传页提交。

- 已发布基线仍是 `72f4210`（11 张橱窗 webp）。本条记录此之后随预览提交的本地工作。
- 沙盒第一期预览可选官方积木战士。炎之统帅、暗影军师、机械奇才、诡雷策士、辉光导师、月影先知、光之咏者已接完整九帧动作并预览试玩通过。星火游侠目前只接入站立 `char-enfp-idle-right-v2.png`。已过的跳跃两帧、走路 03（仅把灰底改为纯黑，人物像素未改）、走路 04 尚未接入：走路 01/02 与挥击三帧按既定方法已用尽并停住，不拼图、不再生成。未开始 ISTJ 动作帧。提交的 `art/cropped/` 只含 `game.js` 实际引用的 104 个文件；`_boxpack/`、未裁切原稿、未引用中间文件不提交。
- 未应用、不上线：`preview/v2-admin-extra-rpcs.sql`（当日只读审查为只追加函数、不覆盖现有审核 RPC，但会扩大审核口令可写范围且无限速，暂不应用到生产库）、`docs/process-weapon-setup.sql`、`docs/ai-refinement-setup.sql`。`liveEnabled` 仍为 false。未部署 Edge Function。`commerce-config.js` 仍全部未激活、链接为空。
- Supabase 当日核查为 ACTIVE_HEALTHY。Vision `analyze-brick-weapon` 未部署，`manualVisionFunction` 仍为空。
- 推广：第 1–2 天成片已在 `promotion/`，第 3–7 天仅有脚本；`metrics.csv` 无实测。未代发抖音/快手。赞赏码与商品链接仍待站长提供。
- 随后修沙盒预览重新生成世界：已选角色时按该角色武器偏好恢复官库武器格，不再空成「当前官库武器」且数量为 0。本地核过炎之统帅恢复键刃黄金圣剑、光之咏者恢复三叉戟，名称、数量 1 与武器图都在。仍只改预览 `preview/sandbox-phase1/game.js`，不替换 `game.html`。
- 更正并修复资源路径：角色头像与官库武器图原写 `../../assets/...`，从 `preview/sandbox-phase1.html` 会解析到站点外而 404。此前本地核重新生成时能看到武器图，是测试副本改成了完整线上地址，不代表线上。已改为 `../assets/...`。按相对路径本地核过炎之统帅、光之咏者头像和武器缩略图能显示；三叉戟图本身很高，格内只占一条竖条，属原图比例不是破图。此路径问题自沙盒预览首次提交就有。仍只改预览，不替换 `game.html`。
- 随后预加载官库橱窗图：路径改对后，线上硬刷新刚打开背包时，11 张里常只有已装备和少数已下完的有图，其余是深色方块；等下载完都能显示，地址 `../assets/weapon-showcases/` 为 200，不是 404。角色动作 PNG、头像和持武 PNG 一起排队，橱窗 webp 未预加载。已在定义 `officialWeapons` 之后、角色图 `new Image()` 之前，对 11 张橱窗 webp 以 `fetchPriority = 'high'` 预加载。本地相对路径、Disable cache、Slow 3G 下刚打开背包 11 张都能看到积木武器，naturalWidth 与文件一致。未改 `object-fit`、未改三叉戟竖条、未改 `fresh()` 恢复武器格。仍只改预览，不替换 `game.html`。

下一步：星火游侠补齐动作前不要写成完整九帧接入；角色战场预览重做与英文第二代预览仍在 `preview/` 进行；正式替换线上页、应用 SQL、部署函数、激活商业链接须另行确认。

## 2026-11-21: 多 Agent 协作体系（本地文档，未发布）

在项目工作区建立 `agents/` 人工协调说明与空任务队列，供主助手「木木的武器库」派发、收结果和验收。本期只落文档和队列，不写调度程序或业务代码，不联系三个执行方，不启动本地模型，不改线上站点，不碰密钥/数据库，不 commit/push。

- 三个执行方职责：本地模型工具人（思考类非编程）、本地影像工坊（图像生成/修改，请求必须含参考素材、用途、比例和准确像素分辨率）、Codex工具人（用户口述名 CodeTask，仅编程，额度有限）。
- 台式机共享资源互斥由主助手按队列手工执行：语言任务与图像任务不同时运行；待办语言优先；不抢占正在跑的任务；须收到明确完成/停止并确认资源释放后才发下一个。未知、断线或外部调试中不视为空闲。租约不自动过期释放。
- 执行方完成只表示待验收（`awaiting_review`）；主助手接受（`accepted`）才算完成，不达标退回 `rework`。图像计算资源释放与验收状态分离。主助手验收不等于批准发布。
- 当前用户正在调试本地影像工坊且未通知就绪，队列初始为空，桌面资源标为 `unknown` / `external_busy`，不会自动发起生成。

这套文件不是跨进程锁或后台守护，不能代替人工确认。详见 `agents/README.md` 与 `agents/task-queue.json`。

## 2026-11-21: 成品图多通道选项（本地实现、未发布）

用户认可直接生成橱窗成品图的效果，并要求后台提供多种通道：云端图像API、之后单独搭建的本地影像工坊（台式机 ComfyUI），以及可再接入的其他图像模型API；能跑用哪个，或由站长手动指定。

本阶段在已有 process-weapon 上增加通道注册，不部署、不应用SQL、不读写secrets、不commit/push，不把内置 GenerateImage 接进网站，也没有为演示再次调用生图。线上 index/admin/game/en 未改。liveEnabled 仍为 false。

- 统一通道接口：探测是否可用、提交、查询、失败原因。预览审核页可选手动或自动。
- 自动顺序为本地影像工坊 → 预留API → 云端；只自动走当前可用且不必额外确认费用的通道。若下一通道为付费，返回需确认，不静默扣费；付费结果不明则锁定，不换通道。
- 云端通道仅在显式模型与密钥已配置时显示可用，列表阶段不请求提供商。本地通道默认关闭，仅站长审核来源、本机或局域网允许网关可探测；公网上传不能访问台式机。未配置不探测，不假装工坊已接通。预留两个其他API槽位，默认空。
- 真实本地 ComfyUI /「本地影像工坊」会话尚未对接，只预留 /mumu/v1/health 与 /mumu/v1/jobs 网关契约。回执签发、生产云端API、审核后公开适配仍未接通。

验证：Node 全回归 90/90；内存 Postgres 20/20（含通道字段约束）；本机 Deno 入口 check，以及 channels+process-weapon 31/31 复跑（禁网络/环境/读写/运行）；preflight 与 git diff --check 通过。未验证真实网关、ComfyUI、生产模型、多连接 Storage、手机实机画面。

## 2026-11-21: 单接口 AI 成品图新方向（本地实现、未发布）

用户实测旧抠图仍有背景残留，要求不再填生成口令，由AI直接完成去背景与美化、一张成品图交付。此阶段替换主生成方向，不删旧素材或历史蒙版代码。11/10已发布基线仍为 cutout cleanup `52fe69f` / preview polish `f0e31a8`；之后浏览器抠图与本次AI新方向都未部署。

- 新 `supabase/functions/process-weapon/`：一条处理接口，单次官方 Images edits 返回不透明粉蓝橱窗候选；提示词针对剑尖/凸粒/孔洞的灰褐地板残边，并约束颜色/形状/比例/零件。模型必填、无猜测默认值。有效PNG重编码不等于已证明保真。
- 无生成口令；服务端256位短期回执、摘要入库、待审/原照绑定；SQL仅service_role可签发/占位。全局上海自然日默认3次、单件3次，失败计入；requestId重放和predecessor CAS防重复重做。计费未知锁定，人工核账且确认执行结束才恢复，无自动解锁。
- `preview/v2-ai-review.*` 改为收到待审回执后自动请求、并排原照/成品、原因/只读刷新/费用确认重做；无公开按钮。离线色块示例不是真AI。前端不保存回执或持有图像密钥。
- 上传预览增加处理事件与明确关闭/缺票据文案。旧匿名提交没有可信签发服务，不拿公开ID换付费生成权限；签发辅助模块可测，但上传所有权核验集成、真实后台自动队列及新成品审核后发布适配尚未接通，不能称已生产落地。
- `docs/process-weapon-setup.sql` 仅草案，未应用；候选私有，源图片与待审状态不更新。默认 `liveEnabled=false`。详见 `docs/PROCESS_WEAPON.md`。

验证：Node全回归75/75；实际内存Postgres19/19（新SQL9+旧SQL10）；本机Deno入口check、新API17/17（禁网络/环境/读写/运行）；前端语法、preflight、diff check通过。SQL单连接测试不代表线上并发，DOM不代表真实手机视觉；JPEG方向/EXIF最小化、真实模型/Storage/Edge容量和完整照片集仍是启用门槛。

实图：先核对官方套餐口径和当前用量，再用内置GenerateImage一次处理原木地板积木照片。输出1024平方JPEG，普通目视不再见原木地板残边，粉蓝橱窗与整体作品可识别；但AI重绘了表面/拼缝/凸粒，零件孔洞逐一保真未通过验收。对比图标明新方案试验/未审核/非生产API，保存在 `.local-tools/review-shots/2026-11-21-finished-image/`。没有调用第三方付费API或充值；此效果通道不证明仓库生产适配器通过。

边界：线上index/admin/game/en文件指纹保持；无commit/push/部署、无线上SQL/secrets操作。后续先完成可信签发/受控上传与审核公开适配，再经主人批准配额/美元上限/配置、隔离环境验收及发布。

## 2026-11-17: AI 精修独立复审与安全加固（第二阶段，未上线）

以审查者视角重新检查一期，而非继续增加付费能力。仍只在唯一工作区，无提交/push/部署、无线上 SQL/secrets 改动、无付费 API/真实资料上传；线上 index/admin/game/en 未动，原有未提交修改保留。

实际发现并修复：
- 刷新只续签候选、原照五分钟后仍过期：现在原照和候选一起刷新，图片失败有提示并懒加载；DOM 测试验证刷新不多调用提供商。
- 后台写回无状态条件、原 URL 内容可变：新增生成检查点、SHA-256、受限 request ID；仅 generating 可写生成结果；SQL 防终态倒退/来源篡改。接受前再取源校验指纹，变更不导出公开素材。
- 未配置原图桶先上传公开副本、失败重试多建文件：改私有原文件优先，保留页面内 ID/随机路径/完成步骤回执，分三步进度，重复点击互斥，localStorage 禁用可降级。
- 离线真实 Postgres 发现匿名 pending 不可读时 ON CONFLICT 路径会违反 RLS：不用「忽略冲突就算成功」；普通插入遇 409 明确未确认和参考号，停止重复提交，保持隐私。
- 私有原图匿名存储没有额度：SQL 草案加私有 schema 原子全局十件/上海自然日，每件八 MiB；修复历史名额在文件清理后跨日复用绕限。旧公开入口仍未迁移，不宣称全站防滥用完成。
- 不明计费状态缺排障依据：service-only 人工恢复函数要求执行已结束确认、核对记录；恢复 ready 需源指纹及三个私有文件齐备，无前端/自动恢复入口、不调用提供商。
- PNG 逐像素临时数组/视图带来 GC：去除热点分配，缩小提供商响应上限，检测明显跑出原照边框的蒙版。仍须人工检查孔洞/细柄及真实 Edge 内存。
- 审核页重绘丢键盘焦点、演练文案易误会：加焦点恢复、busy 状态/跳转入口、非 AI 色块标识、每次重做费用说明。新增 `preview/index.html` 未上线目录，无底部 Tab。

验证：
- Node：43 项核心/上传/DOM 测试通过；预检另含原有 12 项沙盒。
- 局部 Deno 2.9.6：入口 check；29 项核心回归；2 项真实回环 HTTP 测试通过。环境/文件访问禁止，HTTP 只放行 127.0.0.1。
- PGlite 0.5.16 内存 Postgres：10 项实际 SQL/角色/RLS/状态/额度/恢复集成通过。它是单连接，生产并发与真实 Storage API 仍未验证。
- 高熵合成单次 Deno 本地观察约 381ms wall、结束 RSS 约 219MiB；不是 Edge 峰值/CPU 认证。
- Playwright headless shell 下载锁更新错误，未做真实浏览器/手机截图，未删锁/绕过，未驱动桌面浏览器。DOM 测试不冒充视觉通过。

下一步优先：父级复审 SQL 权限/锁顺序及状态机；真实视觉检查手机和桌面；准备经批准的隔离 Supabase staging 验收（尤其多连接与 Storage），再决定是否允许一次付费实图。详见 `docs/AI_REFINEMENT.md`。自动玩家队列仍未实现。

## 2026-11-17: 原照保真 AI 精修一期（仅本地，未部署）

发布基线：11/10 已发布 cutout cleanup `52fe69f`、preview polish `f0e31a8`。随后浏览器自动抠图仍是未发布工作；今日改为「玩家交原照，站长按需触发 AI 蒙版 + 空背景 + 原照像素确定性合成」，也未部署。没有改线上 index/admin/game/en，原有未提交 index 改动保留。

本阶段：
- 新增 `supabase/functions/refine-weapon/`：服务端核验现有审核口令，仅 pending；配置缺失/默认关闭不计费；持久任务占位后才请求提供商。模型必须显式配置，无猜名默认值。
- 新增 `preview/v2-ai-review.*`、配置和离线示例，从 V2 站长后仓进入；并排原照/镂空/配图、失败说明、手动确认费用重试/不满意重做、确认图片保存。仅保存到待审，不自动上架。无角色手持主图、无底部 Tab。
- V2 上传保留原文件字节到待配置的私有原图桶，另交无 EXIF 的 PNG 照片副本；浏览器抠图只用于属性估算，不再当最终图。原文件上传失败阻止插入待审，不吞错。
- `docs/ai-refinement-setup.sql` 只是待批准草案：服务端专用任务表/RPC、全局每日默认 3 次与单件 3 次、私有原图/候选桶、只读公开成品桶；未应用数据库。详见 `docs/AI_REFINEMENT.md`。
- 新增 25 项离线精修/上传测试，预检纳入新模块与测试。

验证（均无付费 API、无真实资料上传）：
- `node --test tests/refinement*.test.mjs`：25/25 通过。
- 前端 `node --check` 通过；`node scripts/preflight-check.mjs` 通过（包括原有 12 项沙盒测试）；`git diff --check` 通过。
- SQL/PostgreSQL、Deno/Edge runtime、真实模型/Storage/CORS、浏览器视觉与手机截图、线上端到端未验证。不把 mock 并发成功称为线上数据库幂等已验收。

安全与限制：
- 精修默认关闭，玩家端没有审核口令/提供商 key；候选私有，站长确认后才导出公开成品并复用旧资产 RPC。
- 不自动重试或自动释放不明状态任务；超时仍可能计费，需先查账再手动确认。每日次数不是美元硬预算。
- 原始相机文件私有；兼容旧站的无 EXIF 照片副本仍在旧公开桶。匿名原图 INSERT 尚缺服务端玩家配额/限速，不可直接面向大量流量放开。
- 新上传依赖尚未批准的私有原图桶，未开通会明确失败；没有伪装成已可线上使用。
- 下步需主人批准 SQL/桶策略、secrets/模型与费用上限、函数/前端发布，以及一张实图小额验收。自动队列属二期，未实现。

## 2026-11-09: 第二代预览进度与下一步计划

Goal:
- 根据当前第二代预览进度写下下一步工作计划，标出高优先级与等有富裕流量再做的事项。本次只更新计划文档，不改线上站，不提交，不发布。

Current status:
- 第二代九个预览页已齐，全部只在 `preview/`：首页、角色图鉴、后台后仓、上传、论坛、战场、说明书、世界树、沙盒。风格统一为已认可的马卡龙橱窗风；角色图鉴方向已获认可，后续前台预览按同样感觉来。
- 世界树头像对齐已完成：16 位战士都坐进对应积木圆框。橙色树枝尖上多出一个装饰空框，是原图装饰，不是缺角色。
- 约 390px 手机宽度已整理：预览标签可横向滑动，没有底栏的页面补回了可滑动导航，说明书和沙盒改为单列，战场「打开线上战场」「去沙盒建造」已改回一行。前台和后台可见文案已去掉数据表名、接口名等技术标识。
- 后台预览已有七块：总览、待审武器、已通过、推广证明、论坛审核、上传配额、审核履历。待审、已通过和推广证明可对接现有审核能力；总览统计、论坛隐藏/恢复、修改上传配额和完整审核履历，依赖尚未上线的 `preview/v2-admin-extra-rpcs.sql`，这份 SQL 还没有应用到线上数据库。
- 上传页和论坛前台已有第二代预览，尚未正式接入线上对应页面。
- AI 精修工作台仍使用线上 `admin.html`，没有搬进第二代后台预览。
- 线上站未改。本地 `main` 比远程超前 1 个提交（双语手册 + 隐藏未激活商品区），`preview/` 尚未提交。

High priority（本周优先推进；仍只在预览里做，不改线上站、不发布）:
1. 前台继续按已认可的人物图鉴风格，优化首页、角色页和其他预览页的美术与交互，保持精品玩具橱窗气质。
2. 后台功能落地准备：把总览、论坛审核、上传配额、审核履历继续接到真实数据。主人点头后，再把 `preview/v2-admin-extra-rpcs.sql` 应用到 Supabase，让论坛隐藏和修改上传配额能对真实数据生效。未要求发布前，不替换线上 `admin.html`。
3. 上传页和论坛前台预览继续按同一风格打磨，为以后正式接入线上对应页面做准备。正式替换线上页需要另一次明确同意。

When usage allows（等有富裕流量再做）:
- 把 AI 精修工作台从线上后台搬进第二代后台预览。
- 做英文第二代预览页。
- 部署 Vision 云函数，并用一张中文和一张英文实图测试；密钥只放在 Supabase secrets。
- 继续把沙盒画布渲染从 `game.html` 拆成模块。
- 在主人确认商品链接后再开通商品区。
- 账号体系，以及更严格的身份、配额和反滥用。
- 经明确要求后，再把第二代页面正式接入线上并发布；发布前跑 `node scripts/preflight-check.mjs`。

Constraints:
- 本次只更新 `DEVELOPMENT_LOG.md` 与 `PROJECT.md` 的近期路线图。
- 不提交、不 push、不改线上站。

## 2026-11-08: V2 Manual / World Tree / Sandbox Landings

Shipped (preview only):
- `preview/v2-manual.html`: manual workshop landing with live copy and the 11 built-in weapon showcases; links into live generator (steps are generated live, none invented).
- `preview/v2-world-tree.html`: interactive restyle using the live WORLD_TREE positions, group meta, branch guide and 30 relations plus character data.
- `preview/v2-sandbox.html`: sandbox V7 entry linking to unchanged `game.html`.
- Unified nav across all V2 preview pages; admin kept on preview-flag only.

## 2026-11-08: V2 Frontend Upload / Forum / Battle Previews

Goal:
- Continue spending remaining weekly usage on V2 frontend pages in the approved toy-cabinet style, without waiting for admin acceptance.

Shipped (preview only):
- `preview/v2-upload.html` (+ css/js): dedicated upload showcase with quota read from `upload_quota_rules`, promotion proof submit, pending weapon cloud submit path matching live public inserts.
- `preview/v2-forum.html` (+ css/js): public approved topics/replies list, composer, replies; empty state for 0-row forum.
- `preview/v2-battle.html` (+ css/js): character battle landing / picker that links to live `index.html` battle; does not rewrite the engine or `game.html`.
- Shared `preview/v2-pages.css` and consistent V2 nav across home / characters / admin preview-flag bars. Admin is not exposed as a consumer feature on upload/forum nav.

Verification:
- Desktop screenshots under `preview/_shots/v2-upload-desktop.png`, `v2-forum-desktop.png`, `v2-battle-desktop.png`.
- Live site files untouched; no commit/push; no SQL applied.

Next:
- manuals, world tree, sandbox landing previews if weekly usage remains before reset.

## 2026-11-08: V2 Admin Preview (Toy-Shop Back Room)

Goal:
- Spend remaining weekly usage on the planned but unfinished admin vision, in the approved V2 soft premium toy-cabinet art direction, without touching live site files.

Shipped (preview only under `preview/`):
- Added `preview/v2-admin.html`, `preview/v2-admin.css`, `preview/v2-admin.js` — 总览 / 待审武器 / 已通过 / 推广证明 / 论坛审核 / 上传配额 / 审核履历.
- Added review-key login that clears the input after submit and does not echo the key; real writes only after live login.
- Added a no-secret 「查看预览结构」 mode with clearly labeled 示例 cards so art can be reviewed without the review key.
- Ported pending approve/reject, bilingual edit/save, approved list save, and promotion approve/reject against existing RPCs; AI 精修工作台 kept as a link to live `admin.html` rather than a risky full port.
- Added `preview/v2-admin-extra-rpcs.sql` (not applied live) for dashboard stats, forum list/hide, promotion full list, moderation history, and quota update — UI degrades gracefully until deployed.
- Linked the admin preview from V2 home/characters preview-flag bars only.

Verification:
- Confirm live `index.html`, `en/`, `game.html`, `commerce-*.js`, `supabase-config.js`, and `admin.html` are untouched.
- Open `preview/v2-admin.html?preview=1` for design review screenshots under `preview/_shots/`.
- Do not commit/push in this batch.

Next:
- After admin preview is accepted, continue V2 frontend pages: upload, forum, battle, manuals, world tree, sandbox landing — same art system.
- Optionally deploy `preview/v2-admin-extra-rpcs.sql` in Supabase SQL Editor when the owner wants live forum hide + quota write + full dashboard counts.

## 2026-07-19: Sandbox Runtime Modularization

Goal:
- Finish separating player, combat, input, and HUD behavior from the sandbox page without changing its visual framing or controls.

Shipped:
- Added `game/player.mjs` for initial player state, movement, ladder intent, vitals, healing, and terrain effects.
- Added `game/input.mjs` for keyboard aliases, one-shot actions, number-key tools, Canvas pointers, and mobile hold/tap controls.
- Added `game/combat.mjs` for enemy profiles, sword and blaster attacks, cooldowns, energy, contact damage, rewards, and enemy motion.
- Added `game/ui.mjs` for progression steps, goal selection, HUD view models, synchronized rendering, and mobile bag state.
- Fixed low-energy blaster attacks so they no longer become accidental melee attacks.
- Made enemy defeat rewards idempotent so overlapping hits cannot grant duplicate score or drops.
- Moved mobile notices above the build palette so periodic enemy messages no longer cover status values.
- Added six runtime tests and expanded preflight coverage to all seven sandbox modules and twelve tests.

Verification:
- Passed all 12 sandbox tests covering world, inventory, recipes, placement, mining, persistence, movement, input, terrain, attacks, rewards, and HUD progression.
- Loaded all seven browser modules with no desktop or mobile console errors.
- Fired the blaster through the desktop Canvas and mobile attack button; both visibly reduced energy from 100.
- Reconfirmed quick wood placement reduces inventory and the HUD updates through the new view model.
- Verified the 390 x 844 mobile notice, status grid, build palette, toolbelt, and touch controls do not overlap.
- Passed the expanded project preflight and whitespace checks.

Next:
- Move Canvas backgrounds, tiles, actors, effects, lighting, and minimap drawing into rendering modules.
- Keep gameplay state mutation out of rendering and add render smoke tests.

## 2026-07-19: Sandbox Core Modularization

Goal:
- Start replacing the sandbox's single inline script with testable modules while preserving the live desktop and mobile game.

Shipped:
- Extracted deterministic terrain generation, biome boundaries, tile colors, world dimensions, and collision tile data into `game/world.mjs`.
- Extracted inventory, recipes, affordability, crafting, placement, overlap, mining hardness, protected tiles, and drops into `game/rules.mjs`.
- Added `game/persistence.mjs` with a validated V4 save format, V2/V3 migration, bounded values, selected-material persistence, and saved world edits.
- Fixed star-core altar progression so materials are charged during crafting only once; activation no longer double-charges or creates negative inventory.
- Made quick desktop pointer presses execute the selected tool immediately while retaining held mining and combat.
- Added six focused Node tests and connected them to the project preflight.

Verification:
- Passed all six world, recipe, placement, mining, persistence, and migration tests.
- Passed module syntax checks, the expanded project preflight, and whitespace checks.
- Loaded all three modules in the browser and confirmed the canvas renders a nonblank live world.
- Selected wood and placed a block with a quick click, reducing inventory from 10 to 9.
- Waited for autosave, reloaded the game, and confirmed the count remained 9 and the same occupied tile did not consume another block.
- Verified the settled 390 x 844 mobile view keeps status, materials, tools, and touch controls visible without overlap.

Next:
- Extract player movement and combat simulation from the remaining inline runtime.
- Move HUD rendering and input bindings into dedicated modules with view-model and input-state tests.

## 2026-07-19: Verified Commerce Configuration

Goal:
- Replace misleading purchase placeholders with a shared, maintainable, and privacy-light commercial configuration.

Shipped:
- Added `commerce-config.js` as the single bilingual source for product, affiliate, and creator-support destinations.
- Added `commerce.js` to render both sites, require active and verified HTTPS destinations, and keep unavailable actions clearly disabled.
- Preserved the useful forum, promotion, and creator-gallery support actions instead of treating them as purchase links.
- Added current-device outbound click counts that store only item IDs and totals, with no identity data.
- Updated the Chinese and English status copy so visitors can distinguish previews from real verified destinations.

Verification:
- Passed JavaScript syntax checks, project preflight, and whitespace checks.
- Confirmed HTTPS destinations are accepted while unsafe protocols and unverified records are rejected.
- Confirmed two local clicks increment only the selected item count.
- Verified Chinese and English mobile commerce sections render three disabled product actions and one disabled creator-support action, with no active outbound link while configuration is empty.
- Visually checked the mobile product and support layouts without text overlap.

Next:
- Add owner-approved product and support destinations to `commerce-config.js`, then activate them one at a time after mobile testing and disclosure review.
- Deploy and evaluate the prepared cloud vision function.

## 2026-07-19: Secure Vision AI Bridge

Goal:
- Prepare real build-manual vision analysis without exposing an OpenAI API key in the public static site or sacrificing offline reliability.

Shipped:
- Added shared `manual-vision.js` client logic for authenticated Supabase Function calls, image resizing, timeouts, response validation, and exact part-total normalization.
- Added `supabase/functions/analyze-brick-weapon/index.ts`, which accepts image input, calls the OpenAI Responses API with a strict JSON schema, normalizes results, limits origins and image formats, and reads provider credentials only from server environment variables.
- Defaulted the server model to `gpt-5.6-luna`, with `OPENAI_VISION_MODEL` available as a server-side override.
- Connected both build-manual studios to cloud-vision-first behavior when configured, with immediate local results, request race protection, and automatic fallback on timeout or invalid output.
- Added visible Chinese and English source labels so local estimates are not presented as cloud AI results.
- Added deployment instructions and updated the project roadmap to match the current product state.

Verification:
- Verified the shared client with a mocked cloud response and confirmed normalized parts total exactly matches the AI brick estimate.
- Checked the Edge Function with Deno 2.9.3 / TypeScript 6.0.3.
- Verified both public pages still generate 177-piece local manuals with matching part totals and no browser errors while cloud vision is disabled.
- Ran the project preflight and whitespace checks.

Next:
- Deploy the Edge Function, set `OPENAI_API_KEY` in Supabase secrets, and enable `manualVisionFunction` only after a live Chinese and English image test.
- Add lightweight server-side usage controls before broad public rollout.

## 2026-07-19: English Build Manual Sync

Goal:
- Bring the stable build-manual workflow to the English site without losing desktop, mobile, modal, or deep-link behavior.

Shipped:
- Added the English `Build Manual` navigation entry, responsive studio, local photo analysis, library picker, calibrated brick estimate, distinct color palette, parts table, six build steps, copy action, and print action.
- Added `?panel=manual&manual=<weapon-id>` support and a `Generate Build Manual` action inside English weapon details.
- Fixed English dynamic IDs for weapon voting, comments, modal voting, and forum replies by using the existing safe inline-argument encoder.
- Updated the English plan board to show the build manual as live, sandbox building as current, and real AI plus commerce as next.
- Removed the English mobile hero overflow inherited from the earlier layout.

Verification:
- Generated the Keyblade Golden Sword manual from both a deep link and the weapon detail modal.
- Confirmed its calibrated estimate and parts total both equal 177, with seven distinct English color groups.
- Verified copy feedback, modal closure, mobile result scrolling, and zero horizontal overflow at 390 x 844.
- Verified the English desktop flow at 1280 x 800 and found no browser console errors.

Next:
- Add a real vision-analysis service while retaining local estimation as an offline fallback.
- Connect verified commercial/support destinations instead of placeholders.
- Continue modularizing the sandbox before adding larger world systems.

## 2026-07-19: Manual And Sandbox Interaction QA

Goal:
- Turn the new build-manual and sandbox-material interfaces into verified, reliable user flows on desktop and mobile.

Shipped:
- Fixed dynamic weapon IDs that broke manual generation, voting, comments, promotion actions, and forum replies when inserted into inline handlers.
- Calibrated manual brick estimates against existing weapon counts, deduplicated color categories, and analyzed the same showcase image shown in the picker.
- Added mobile result scrolling after manual generation and removed a 10 px horizontal overflow from the mobile hero.
- Stopped the sandbox HUD from rebuilding interactive material and crafting buttons every frame.
- Fixed sandbox placement collision checks so blocks can be placed beside existing terrain while still preventing placement inside the player.

Verification:
- Generated a 177-piece manual from the 168-piece keyblade source; its part quantities total 177 and its palette contains seven distinct color categories.
- Verified the manual deep link on a 1280 x 800 viewport and the full manual flow on a 390 x 844 viewport.
- Verified five sandbox materials on desktop and mobile, selected wood, switched to the block tool, and placed a block that reduced wood inventory from 10 to 9.
- Confirmed the tested pages have no horizontal overflow at 390 x 844 or 1280 x 800.

Next:
- Sync the stable manual workflow to the English site.
- Replace local color/shape estimation with a real vision model when the AI service is ready.
- Split the single-file sandbox into maintainable modules before the next large gameplay expansion.

## 2026-07-03: Build Manual Studio And Sandbox Build Palette

Goal:
- Continue polishing the product loop by turning weapon images into practical brick-building guidance and making sandbox building less limited.

Shipped:
- Added a Chinese `拼装说明书` panel that can analyze an uploaded image or an existing weapon image with local Canvas sampling.
- Generated estimated brick counts, color palettes, part lists, step-by-step build instructions, copyable manual text, and a print action.
- Added weapon-modal entry points and deep-link support for opening the manual generator from a weapon.
- Added a material palette to `game.html` so players can choose dirt, stone, wood, brick, or torch placement instead of only defaulting to dirt/brick.
- Updated the in-site master plan board so the current main line reflects build manuals and sandbox construction polish.

Verification:
- Ran the project preflight check after replacing the inline print call with a named function.
- Ran diff whitespace checks.

Next:
- Browser-test the manual generator and sandbox build palette on desktop and mobile.
- Sync the new manual experience to the English site after the Chinese flow is stable.
- Replace the local Canvas estimate with real vision AI when the recognition path is ready.

## 2026-05-31: Sandbox Arena V4 Blueprint Systems

Goal:
- Start implementing the V3 target art as actual gameplay systems, not only scenery.

Shipped:
- Upgraded `game.html` to V4 with a base NPC, workbench, furnace, anvil, and blueprint progress panel.
- Added interactions for NPC guidance/healing, workstation crafting boosts, chest opening, and shrine-based Boss activation.
- Expanded minimap markers and base visuals so the target art reads as a playable home base.

Verification:
- Parsed the `game.html` inline script.
- Captured local desktop and mobile smoke-test screenshots for V4.
- Ran `git -c core.fsmonitor=false diff --check -- game.html DEVELOPMENT_LOG.md`.

Next:
- Break the single-file game into modules, add real sprite sheets, and make the blueprint chain drive saved world state and NPC dialogue.

## 2026-05-31: Sandbox Arena V3 Target Art And World Features

Goal:
- Generate a visual target for the game and start implementing the world features shown in that target.

Shipped:
- Generated the original target concept image `assets/game/sandbox-v3-target.png` for the brick sandbox survival direction.
- Updated `game.html` to V3 with a stronger core-base silhouette, tower/ladder structure, platforms, treasure chests, water pools, lava pockets, crystal shrine tiles, and a minimap.
- Added chest opening rewards, V3 local save key, ladder climbing, liquid slowdown/damage, and visible minimap markers for player/core/camera.

Verification:
- Parsed inline scripts in `game.html`, `index.html`, and `en/index.html`.
- Captured local desktop and mobile smoke-test screenshots for V3.
- Ran `node scripts/preflight-check.mjs` and `git diff --check`.

Next:
- Convert the target concept into modular sprite sheets and split the game script into maintainable systems.

## 2026-05-31: Sandbox Arena V2

Goal:
- Push the standalone arena toward a full side-scrolling sandbox survival game instead of a simple battle demo.

Shipped:
- Rebuilt `game.html` as a larger procedural world with forests, desert, highland, shadow biome, caves, ore layers, trees, and underground tunnels.
- Added day/night time flow, biome/depth tracking, enemy spawning by time and region, item drops, pickup attraction, mining hardness, and mining progress.
- Added inventory, crafting, persistent progress, upgraded sword/pick/blaster unlocks, brick/torch crafting, boss-summon progression, and a star-core boss win condition.
- Kept the mobile controls and added a compact mobile inventory/crafting panel.

Verification:
- Parsed inline scripts in `game.html`, `index.html`, and `en/index.html`.
- Captured local desktop and mobile smoke-test screenshots for V2.
- Ran `node scripts/preflight-check.mjs` and `git diff --check`.

Next:
- Split the game into modules and add richer NPCs, armor/accessories, biome bosses, chests, map/minimap, and saved world edits.

## 2026-05-31: Sandbox Arena V1

Goal:
- Rebuild the weapon battlefield as a standalone side-scrolling brick sandbox game page.

Shipped:
- Added `game.html` with pixel-style terrain, movement, jumping, mining, block placement, melee/ranged attacks, material inventory, enemy waves, and crystal-core defense.
- Added Chinese and English navigation entries that open the standalone game page.
- Updated tab binding so non-panel navigation buttons do not trigger an empty panel switch.

Verification:
- Parsed inline scripts in `index.html`, `en/index.html`, and `game.html`.
- Captured local desktop and mobile smoke-test screenshots for `game.html`.
- Ran `node scripts/preflight-check.mjs` and `git diff --check`.

Next:
- Tune controls, difficulty, and mobile layout after live testing.

## 2026-05-31: Final Plan Sweep

Goal:
- Finish the remaining plan items in one pass: English deep sync, duplicate-file cleanup, and promotion / commerce loop.

Shipped:
- Added English comic full-screen reading, per-comic hash links, image save, link copy, keyboard navigation, and dossier jumps.
- Added an English world-tree relationship panel with selectable fighters and bonds.
- Added a Chinese promotion / commerce funnel explaining the play, post, proof, and reward loop.
- Archived 470 duplicate-looking untracked files into `duplicate-review/` without committing them.
- Updated `DUPLICATE_FILE_CLEANUP.md` with the archive result.

Verification:
- Parsed inline scripts in `index.html` and `en/index.html`.
- Checked diff formatting.
- Confirmed duplicate-looking files were archived under `duplicate-review/` and not staged.

Next:
- Deploy and re-test Chinese and English pages online.

## 2026-05-31: World Tree V3

Goal:
- Continue the next plan by making `人格世界树` read like a relationship map, not only a decorative tree.

Shipped:
- Added relationship-line highlighting for the selected character.
- Dimmed unrelated nodes and paths so active bonds are easier to scan.
- Added a relationship list inside the character detail card, with each item clickable.
- Enhanced relation clicks so the selected line and its two characters stay highlighted.
- Added active styling to the selected branch guide card.

Verification:
- Parsed inline scripts in `index.html`.
- Checked diff formatting.
- Ran static checks for the new relation highlight, dimming, selected relation, and relation-list hooks.

Next:
- Verify, deploy, and smoke-test the live GitHub Pages tree.

## 2026-05-31: Comic Library V3

Goal:
- Start the next plan by upgrading the comic library into a stronger reading and sharing surface.

Shipped:
- Added a full-screen comic reader with previous/next controls, keyboard navigation, original-image download, link copy, and dossier jump.
- Added per-comic hash links such as `#comic-ENTJ`, so a comic can be opened directly and shared.
- Updated comic share text to point to the selected comic URL.

Verification:
- Parsed inline scripts in `index.html`.
- Checked diff formatting.
- Ran static checks for the new full-screen reader, per-comic hash links, copy-link action, and original-image download action.
- Local in-app browser access to `localhost:8001` was blocked by the browser client, so final interaction verification will happen on GitHub Pages after deploy.

Next:
- Deploy and test the live GitHub Pages URL.

## 2026-05-29: Content Loop V2

Goal:
- Continue the full project plan in order: comics, world tree, English sync, duplicate cleanup plan, and master plan board.

Shipped:
- Upgraded the Chinese comic library with group filters, a spotlight reader, previous/next navigation, chapter beats, character jumps, world-tree jumps, and share-copy text.
- Added world-tree branch guide cards and richer detail actions for dossier, comics, quiz, and battle entry.
- Upgraded the master plan page into a status board with live/now/next lanes.
- Synced the English site with World Tree, Comics, and Plan navigation panels plus immediate static rendering.
- Added `DUPLICATE_FILE_CLEANUP.md` with counts, examples, and safe review/deletion commands for duplicate-looking untracked files.

Verification:
- Parsed inline scripts in `index.html` and `en/index.html`.
- Checked diff formatting.
- Browser-tested local Chinese site: 16 character cards, 16 comic cards, 5 comic filters, 4 world-tree branch cards, and 5 plan lanes render immediately.
- Browser-tested local English site: World Tree, Comics, and Plan nav entries render with 4 branch cards, 16 comic cards, and 4 plan cards.

Next:
- Deploy and re-test GitHub Pages.

## 2026-05-29: Live Smoke Test Fixes

Goal:
- Fix issues found while smoke-testing the live GitHub Pages site.

Shipped:
- Changed startup so built-in weapons, characters, comics, world tree, quiz, and promotion center render immediately without waiting for Supabase cloud requests.
- Kept cloud uploads, forum data, promotion bonuses, and studio state loading asynchronously and refreshing the UI after they arrive.
- Added responsive default zoom for `人格世界树`, so narrow viewports start with a full-tree overview instead of clipped node edges.

Verification:
- Parsed scripts in `index.html`.
- Checked diff formatting.
- Browser-tested the local page: immediate render now shows 11 built-in weapons, 16 characters, 16 comic cards, and 16 world-tree nodes before cloud data completes.

Next:
- Push to GitHub Pages and re-test the live URL after deployment finishes.

## 2026-05-29: World Tree Layout Tuning

Goal:
- Review the new `人格世界树` page in-browser and make the first layout easier to read.

Shipped:
- Reduced desktop world-tree node size so the generated tree background stays visible.
- Pulled the far-left NT/NF nodes and far-right ESFP node back inside the viewport.
- Kept the 16 character nodes, relationship lines, zoom, drag, and detail-card interactions intact.

Verification:
- Parsed scripts in `index.html`.
- Browser-measured the world-tree viewport after tuning: all 16 nodes render inside the visible tree canvas bounds.

Next:
- Add branch-specific decorations or labels if the world tree needs stronger visual grouping after mobile review.

## 2026-05-29: MBTI World Tree V1

Goal:
- Start the Obsidian-like dynamic relationship map requested for the character world.
- Present the 16 MBTI brick characters as residents of a large beautiful brick world tree.

Shipped:
- Generated a premium pastel brick world-tree background with imagegen and saved it as `assets/world-tree/world-tree-bg.png`.
- Added a new `人格世界树` navigation tab.
- Added a draggable, zoomable world-tree canvas with 16 character nodes on different branches.
- Added animated relationship lines with three filters: faction branches, weapon schools, and battle bonds.
- Added a tree detail card for character nodes and relationship lines, with shortcuts to role profiles and battle.

Verification:
- Parsed scripts with the project preflight check.
- Checked the generated background and front-avatar assets visually.

Next:
- Tune exact node placement after reviewing the live page, then generate branch-specific decorative assets if needed.

## 2026-05-26: Comic Full View and Avatar-Only Character Preview

Goal:
- Fix the character comic modal so the full four-panel comic image is visible.
- Make MBTI character preview modals show a clean single character avatar instead of the full dossier sheet.

Shipped:
- Moved the Chinese comic story block out of the narrow character info column and into a full-width modal section.
- Kept comic images in full aspect ratio with no crop/clip behavior.
- Switched Chinese and English character profile preview art to `*-avatar.webp` assets when available.
- Added avatar-only modal styling so each MBTI character opens with one clear standalone figure.

Verification:
- Parsed scripts and ran the project preflight check.
- Browser smoke-tested the Chinese comic modal and Chinese/English avatar profile previews.

Next:
- Continue tuning the character story/comic flow after reviewing the live GitHub Pages result on mobile.

## 2026-05-24: Admin AI Refinement Workbench

Goal:
- Move the hard upload cleanup work into the admin review flow, where one reviewer can run AI refinement before approving a player weapon.

Shipped:
- Added an OpenAI API key field to `admin.html`; the key is stored only in the local admin browser, not in the public config file.
- Added an `AI 精修工作台` to pending and approved weapon cards.
- Added `只生成描述属性` to inspect the uploaded weapon image and fill weapon name, type, rarity, brick count, battle stats, skill, descriptions, and recommended MBTI metadata.
- Added `一键 AI 全流程` to run recognition, transparent cutout, card-background generation, and LEGO-style character handheld showcase generation.
- The full workflow uploads generated assets to Supabase Storage, replaces the public weapon subject image, sets the handheld image as the showcase image, and saves AI asset metadata.
- Added the `admin_update_weapon_ai_assets` Supabase RPC to preserve refined image URL, card background URL, handheld showcase URL, and AI metadata in `weapons.analysis`.
- Connected Chinese and English weapon detail windows to use AI-generated card backgrounds when present.

Verification:
- Parsed scripts in `index.html`, `admin.html`, and `en/index.html`.

Next:
- Run the updated `supabase-schema.sql` in production Supabase, then test one pending upload through `一键 AI 全流程` before approving it.

## 2026-05-24: Full Project Health Check

Goal:
- Re-check previous work before starting the next major plan phase.

Checked:
- Parsed scripts in `index.html`, `admin.html`, and `en/index.html`.
- Checked static asset references and duplicate IDs.
- Checked key GitHub Pages URLs and core image assets.
- Confirmed the promotion QR image exists and is served online.
- Confirmed the quiz, battle, weapon, and promotion-center code is present online.

Fixed:
- Removed a stale zero-byte `.git/index.lock` file that was causing local Git status/check commands to hang.

Known gaps:
- The English site has not yet been synced with the newer Chinese `漫画馆`, `总计划`, and `推广中心` loops.
- Purchase links and creator support entries are still placeholders until real links/QR assets are provided.

Next:
- Start the commercialization/configuration phase: make support QR codes and product links manageable from the project/admin flow.

## 2026-05-23: Weapon Promotion Loop

Goal:
- Make every weapon showcase usable as a short-video content prompt.

Shipped:
- Added a weapon promotion material kit inside each weapon showcase modal.
- Added ready-to-copy weapon video caption and pinned-comment text.
- Added actions to send the selected weapon into the promotion center proof form.
- Added a promotion-center shortcut for the upload-weapon task to bring in the currently opened weapon.

Verification:
- Parsed scripts in `index.html`.
- Checked diff formatting.

Next:
- Add real product/purchase links and creator support assets, then connect them to weapon showcase CTAs.

## 2026-05-23: Battle Promotion Loop

Goal:
- Turn arena results into short-video publishing material instead of only a share image.

Shipped:
- Added a battle promotion material kit to the arena result card.
- Added ready-to-copy battle video caption and pinned-comment text.
- Added actions to copy the battle caption, copy the pinned comment, or send the latest battle result into the promotion center.
- Added a promotion-center shortcut for the `战场随机对决` task to prefill proof text from the latest finished battle.

Verification:
- Parsed scripts in `index.html`.
- Checked diff formatting.

Next:
- Add the same promotion loop to uploaded weapon cards, so each approved player weapon can become a one-click content prompt.

## 2026-05-22: Quiz Promotion Loop

Goal:
- Connect the MBTI weapon match quiz directly to short-video promotion and reward proof submission.

Shipped:
- Added a promotion material kit to quiz results with ready-to-post title/body copy and pinned-comment text.
- Added result actions for copying the promotion caption, copying the pinned comment, and sending the quiz result into the promotion center.
- Added a promotion-center shortcut that can prefill proof text from the latest quiz result.

Verification:
- Parsed scripts in `index.html`.
- Checked diff formatting.

Next:
- Add the same result-to-growth loop for battle result share cards and uploaded weapon cards.

## 2026-05-22: Promotion Task Center

Goal:
- Turn the promotion loop from a small upload textarea into a visible product workflow.

Shipped:
- Added a `推广中心` navigation tab to the Chinese site.
- Added a seven-day Douyin/Kuaishou content task board with hooks, recording structure, and reusable captions.
- Added one-click copy for video captions and a proof form that reuses the existing promotion-review backend.
- Added a QR/site-entry panel that can automatically show `promotion/site-qr.png` when a working QR asset is provided.

Verification:
- Parsed scripts in `index.html`.
- Checked diff formatting.

Next:
- Add a real, scannable QR image at `promotion/site-qr.png` and sync the promotion center to `/en/` if needed.

## 2026-05-22: Master Plan Hub

Goal:
- Start the project master plan as a visible product hub instead of leaving it only in documentation.

Shipped:
- Added a `总计划` navigation tab to the Chinese site.
- Added a master-plan hub connecting the main product loops: upload weapon, comic gallery, weapon match quiz, arena battle, and support/commercialization entry.
- Added quick actions from the hub to the upload station, comic gallery, quiz, battlefield, and support area.

Verification:
- Parsed scripts in `index.html`.
- Checked diff formatting.
- Confirmed the local static server returns the new master-plan markup.

Next:
- Replace placeholder support/purchase links with real creator support QR images and affiliate/product URLs when ready.

## 2026-05-22: Comic Gallery Entry

Goal:
- Make the generated MBTI comic pages easy to find from the main navigation.

Shipped:
- Added a `漫画馆` nav tab to the Chinese site.
- Added a comic gallery panel showing all 16 generated image2 four-panel comic pages from `assets/comics/`.
- Each comic card links into the matching character profile so users can read the full comic story, subtitles, and share-card tools.

Verification:
- Parsed scripts in `index.html`.
- Checked diff formatting.
- Smoke-tested the local Chinese site in the in-app browser.

Next:
- Sync the comic gallery to `/en/` once the English page can be read and edited reliably.

## 2026-05-21: Quiz Result Share Card

Goal:
- Continue the promotion loop by making the MBTI weapon match quiz produce a shareable result image.

Shipped:
- Added a `生成分享卡` action to the Chinese `配武器测试` result panel.
- Built an in-browser vertical PNG generator for quiz results with matched character, MBTI identity, recommended weapon, personality tag, battle style, quote, and site link.
- Added an inline preview under the quiz result so users can long-press/save the generated image for Douyin, Kuaishou, Xiaohongshu, or chat sharing.

Verification:
- Parsed scripts in `index.html`.
- Smoke-tested the local Chinese quiz flow in the in-app browser.

Next:
- Sync the same quiz share-card flow to `/en/` after the local English page file stops timing out on direct reads.

## 2026-05-21: Project Workspace Packaging

Goal:
- Make the project easier to continue later and easier for another agent to understand.

Shipped:
- Added `README.md` as the main project entry file.
- Added `PROJECT_WORKSPACE.md` to explain where future work should happen, what to read first, and how to keep files organized.
- Clarified that all code, assets, promotion files, plans, and logs should stay in the `mumu-weapons` project folder.

Verification:
- Confirmed the repository folder contains `.git`, source files, assets, project plan, and development log.

Next:
- Continue product updates from this workspace and keep the project logs current.

## 2026-05-21: Weapon Showcase Modal 2.0

Goal:
- Move away from upload-tool work and make weapon details feel like a premium collectible display window.

Shipped:
- Added recommended MBTI character matching to weapon detail modals.
- Added collectible weapon ID, richer analysis rows, and character synergy copy.
- Added modal actions for sharing the showcase, jumping to the character/battle area, and a purchase-link placeholder.
- Added share text generation using Web Share API or clipboard fallback.

Verification:
- Parsed scripts in `index.html` and `admin.html`.
- Checked diff formatting.

Next:
- Add real affiliate/purchase URLs and creator support payment links when assets are ready.

## 2026-05-21: Upload Quality Guidance

Goal:
- Make upload cleanup easier to judge before submission.

Shipped:
- Added upload quality chips under the recognition result.
- The upload flow now comments on recognition confidence, weapon size in the frame, subject centering, and edge spacing.
- The guidance tells users when to confirm the type, re-shoot, leave more margin, or use one-click smart keep.

Verification:
- Parsed scripts in `index.html` and `admin.html`.
- Checked diff formatting.

Next:
- Add a zoomed edge inspector if users still cannot tell whether small brick pieces were removed.

## 2026-05-21: One-Click Smart Cutout Keep

Goal:
- Make the new polygon cutout workflow usable without manual point editing for most uploads.

Shipped:
- Added `一键智能保留` to the upload cutout editor.
- The one-click action runs automatic outline tracing, polygon keep, and two smart edge expansions in sequence.
- Existing manual controls remain available for correction after reset.

Verification:
- Parsed scripts in `index.html` and `admin.html`.
- Checked diff formatting.

Next:
- Test the one-click workflow against real user weapon photos and tune edge expansion if it keeps too much floor.

## 2026-05-21: Auto Outline Cutout Helper

Goal:
- Reduce manual work in the polygon cutout editor.

Shipped:
- Added `自动圈选` to trace the current cutout subject and generate outline points automatically.
- The helper samples the visible weapon silhouette from top, right, bottom, and left edges, then expands the outline by the brush size.
- Users can accept the outline with `闭合保留` or adjust it with manual polygon points.

Verification:
- Parsed scripts in `index.html` and `admin.html`.
- Checked diff formatting.

Next:
- Test with more real weapon photos and tune the outline sampling density if needed.

## 2026-05-21: Polygon Cutout Editor

Goal:
- Make manual cutout easier than brush-only editing, especially for long brick weapons.

Shipped:
- Added a `圈选武器` tool to the upload cutout editor.
- Users can tap/click points around the weapon outline, then use `闭合保留` to keep the polygon area.
- The polygon keep operation expands outward based on the brush size, making it easier to include weapon edges.
- Added `撤销点`, point counter, and visible outline preview.
- Added `智能扩边` to automatically restore a small edge band from the original photo around the current cutout.

Verification:
- Parsed scripts in `index.html` and `admin.html`.
- Checked diff formatting.

Next:
- Add an optional server-side cutout job for fully automatic cleanup after upload.

## 2026-05-20: Comic Viewing And Character Preview Cleanup

Goal:
- Make the image2 comic pages easier to view completely on the web.
- Simplify character card previews so they look like clean front/avatar portraits.

Shipped:
- Removed the comic image height cap and centered each long comic page in a readable column.
- Kept Chinese subtitle overlays aligned to the actual comic image width.
- Changed character cards from large cropped dossier covers to compact avatar portraits with a clean toy display background.

Verification:
- Parsed scripts in `index.html` and `admin.html`.
- Checked diff formatting.

Next:
- Visually review mobile and desktop card density after more user feedback.

## 2026-05-20: Full Image2 Comic Batch With Chinese Subtitles

Goal:
- Finish image2 comic pages for all MBTI characters.
- Make the comic readable by adding stable Chinese dialogue on top of the generated comic images.

Shipped:
- Generated and added image2 four-panel comic pages for the remaining 12 MBTI characters.
- Connected all 16 MBTI characters to full comic page images.
- Added web-rendered Chinese subtitle/dialogue overlays on each image2 comic, so the story text is reliable and legible.

Verification:
- Checked generated assets exist in `assets/comics`.
- Parsed scripts in `index.html` and `admin.html`.
- Checked diff formatting.

Next:
- Review the 16 comic images visually in-browser and replace any weaker image with a regenerated version.

## 2026-05-20: Image2 Comic Pages Pilot

Goal:
- Replace the text-only comic feel with real image2 generated comic artwork.

Shipped:
- Generated and added full four-panel comic page images for ENTJ, INTJ, INTP, and ENTP.
- Connected comic images into character profile modals as the primary "image2 漫画正片" above the story breakdown.
- Kept structured story panels underneath as readable backup and share-card source.

Verification:
- Visually checked generated comic assets before wiring them into the site.
- Parsed scripts and checked formatting before publishing.

Next:
- Generate image2 comic pages for the remaining 12 MBTI characters in batches.

## 2026-05-20: Visual Character Comic Stories

Goal:
- Turn the character comic section from text-only notes into real four-panel visual stories.
- Give every MBTI character a logical mini story with setup, conflict, twist, and ending.

Shipped:
- Rebuilt `CHAR_COMICS` into structured story data for all 16 MBTI characters.
- Added visual comic panel rendering with character art, scene labels, action badges, effect marks, dialogue, and story wrap-up.
- Updated character share-card generation to use the new story arcs instead of old plain text arrays.

Verification:
- Parsed scripts in `index.html` and `admin.html`.
- Checked diff formatting.

Next:
- Add richer generated comic images for selected main characters if stronger poster-quality storytelling is needed.

## 2026-05-20: Funny Character Comic Share Cards

Goal:
- Turn character comic stories into shareable funny images for social posting.

Shipped:
- Added funny MBTI meme lines for all 16 characters.
- Added `生成搞笑漫画分享图` button inside each character comic section.
- Built an in-browser vertical share-card generator combining character avatar, MBTI identity, four comic panels, meme copy, personality skill, and site link.
- Added preview output under the character page so users can long-press/save the generated image.

Verification:
- Parsed JavaScript in `index.html` and `admin.html` with Node.
- Ran `git diff --check`.
- Confirmed the local static page serves the funny comic share-card code and button text.

Next:
- Add a QR code or platform-specific short link to the generated share card once the final promotion entry is chosen.

## 2026-05-19: Character Comic Stories

Goal:
- Give every MBTI character a story moment on their character page instead of only a static dossier.

Shipped:
- Added a four-panel comic story section to every character profile modal.
- Wrote unique comic mini-stories for all 16 MBTI characters, matching their personality, weapon preference, and combat trait.
- Styled the comic panels as clean collectible-toy story cards so they load quickly without adding more heavy images.

Verification:
- Parsed JavaScript in `index.html` and `admin.html` with Node.
- Ran `git diff --check`.
- Confirmed the local static page serves the comic-story code and story UI strings.

Next:
- Later, replace selected comic panels with generated illustrated comic pages if a character becomes a promotion focus.

## 2026-05-19: Character Dossier Batch And Battle Share Cards

Goal:
- Ship a larger update that advances upload quality, admin refinement, character art, and gameplay shareability together.

Shipped:
- Generated and added four new premium brick-character dossier boards and avatar crops: ENTJ, INTP, ENTP, and INFJ.
- Wired the four new characters into the Chinese character gallery, character profile modal, arena picker, and VS intro.
- Added image-only dossier support so characters can have a premium positioning board before their promo animation is ready.
- Updated cloud upload payloads to keep both the original uploaded photo and the refined cutout image in Supabase Storage metadata.
- Added a richer arena victory settlement card with MVP moment, stage, remaining durability, weapon, and action buttons.
- Added an in-browser battle share-card generator for posting match results to short-video/social platforms.

Verification:
- Parsed JavaScript in `index.html` and `admin.html` with Node.
- Ran `git diff --check` on the changed files.

Next:
- Sync the same character and share-card update to `/en/` after the local English page file stops timing out on read.
- Run the Supabase `supabase-admin-image-refinement.sql` upgrade on production and test one full upload -> admin refine -> approve -> public display cycle.

Follow-up:
- Generated and added the remaining 10 premium dossier boards and avatar crops: ENFJ, INFP, ENFP, ISFJ, ESTJ, ESFJ, ISTP, ISFP, ESTP, and ESFP.
- The Chinese site now has premium dossier images for all 16 MBTI characters.

## 2026-05-18: Admin Image Refinement Pipeline

Goal:
- Let approved reviewers clean or replace uploaded weapon subject images after submission, while preserving the original upload.
- Prepare the static GitHub Pages admin workflow for a future server-side image cleanup job.

Shipped:
- Added an admin-side weapon image refinement panel to pending and approved weapon cards.
- Added original/current image comparison previews in the admin page.
- Added browser-side automatic cutout for admin refinement.
- Added manual replacement upload for transparent PNG/WebP or regular photos.
- Added a new Supabase RPC, `admin_replace_weapon_image`, to replace `image_url` and store `original_image_url` / `refined_image_url` in `analysis`.
- Added `supabase-admin-image-refinement.sql` as a small copy-paste migration for the live database.

Verification:
- Parsed JavaScript in `index.html`, `en/index.html`, and `admin.html` with Node.
- Ran `git diff --check` on the changed project files.
- Started a local static server on `http://127.0.0.1:8010/`.
- Verified the local admin page serves the new refinement controls and the standalone Supabase SQL upgrade serves correctly.

Next:
- Run the Supabase SQL upgrade on production, then test one pending upload through auto refinement, approval, and public display.

## 2026-05-18: Manual Cutout Editor

Goal:
- Provide a reliable solution when automatic background removal still leaves floor texture or removes weapon pieces.

Shipped:
- Added an in-browser manual cutout editor after upload preview.
- Added erase and restore brush tools so users can remove leftover background or recover missing brick pieces.
- Added brush size control, reset, and apply actions.
- The upload payload now uses the manually edited transparent weapon image after `Apply edit`.
- Synced the editor to Chinese and English pages.

Verification:
- Parsed JavaScript in `index.html` and `en/index.html` with Node.
- Ran `git diff --check`.

Next:
- Move automatic background removal to a server-side cleanup job while keeping the manual editor as the final fallback.

## 2026-05-18: Smart Cutout Tool V2

Goal:
- Stop uploaded weapon photos from losing colored brick pieces during background removal.
- Add a reusable local cutout program so the workflow can be tested outside the browser.

Shipped:
- Changed the default upload cleanup mode from `Standard` to `Smart tool`.
- Rebuilt the browser cutout algorithm with median border sampling, chroma comparison, edge checks, and explicit brick-color protection.
- Made component cleanup more permissive so separated weapon pieces are kept instead of being treated as noise.
- Added `scripts/cutout_tool.py`, a local Pillow/OpenCV-capable background remover for batch testing real photos.
- Synced the upload cutout changes to Chinese and English pages.

Verification:
- Parsed JavaScript in `index.html` and `en/index.html` with Node.
- Ran `git diff --check`.
- Installed and tested optional OpenCV support locally.
- Ran the new cutout tool against sample brick weapon photos in `promotion/source-images/`.

Next:
- For best public upload quality, move image cleanup to a server-side job that can run the OpenCV tool after each Supabase upload and save the cleaned image back to storage.

## 2026-05-17: AI-Generated Weapon Showcase V2

Goal:
- Replace the remaining weak weapon showcase backgrounds with newly generated card-specific display scenes.
- Match each weapon to a cleaner background based on weapon type, mood, and card rarity.

Shipped:
- Generated a new `imagegen` contact sheet of 12 premium brick-toy display backgrounds.
- Split the generated sheet into individual `assets/generated-card-bg/v2/card-bg-v2-xx.webp` background assets.
- Rebuilt all 11 built-in weapon showcase cards on top of the new V2 backgrounds.
- Preserved the existing `assets/weapon-showcases/weapon-01.webp` through `weapon-11.webp` filenames so the website picks up the upgraded cards without more code churn.
- Added a local contact sheet at `assets/generated-card-bg/v2-showcase-contact.jpg` for visual review.

Verification:
- Visually reviewed the V2 showcase contact sheet.
- Confirmed all rebuilt showcase cards are 640x860 WebP files.

Next:
- Use the same generated-background pipeline for approved cloud weapons when they receive a dedicated showcase image.

## 2026-05-17: Per-Weapon Showcase Cards

Goal:
- Stop weapon cards from reusing and cropping a shared background image.
- Give every built-in weapon its own checked showcase image.

Shipped:
- Generated standalone 640x860 WebP showcase images for the 11 built-in weapons.
- Added `assets/weapon-showcases/weapon-01.webp` through `weapon-11.webp`.
- Changed Chinese and English weapon cards to render the standalone showcase image first.
- Kept dynamic background composition only as a fallback for cloud uploads that do not yet have a configured showcase image.
- Updated detail modals so built-in weapons also use the new standalone showcase window.

Verification:
- Reviewed the generated showcase contact sheet locally before wiring it into the UI.
- Parsed JavaScript in `index.html` and `en/index.html` with Node.
- Ran `git diff --check`.

Next:
- Add a backend/admin workflow to generate or upload a standalone showcase image for each approved cloud weapon.

## 2026-05-17: Promo Audio And Card Background Smoothing

Goal:
- Fix newly added character promo videos appearing silent.
- Remove the washboard-like distortion from weapon card backgrounds.

Shipped:
- Removed forced `autoplay muted` playback from character dossier promo videos.
- Changed promo videos to user-started playback with visible controls and a short audio hint.
- Changed generated weapon card backgrounds from forced `100% 100%` stretching back to proportional `cover` rendering.
- Kept the fixed 640/860 card frame and added a subtle soft-light overlay to reduce visible banding.
- Synced the fixes to Chinese and English pages.

Verification:
- Parsed JavaScript in `index.html` and `en/index.html` with Node.
- Ran `git diff --check`.
- Opened local site on `http://127.0.0.1:8007/`.
- Verified weapon cards render, keep a 640/860 aspect ratio, and compute `background-size: cover, cover`.
- Verified character dossier videos compute `muted=false`, `autoplay=false`, `controls=true`, and `preload=metadata`.

Next:
- If a future uploaded MP4 file itself has no audio track, replace that source video with an exported version that includes audio.
- Continue checking generated card backgrounds against real uploaded weapons before expanding the background pool.

## 2026-05-17: Weapon Background And Cutout Stability

Goal:
- Fix weapon card backgrounds feeling mismatched or cropped like the wrong card version.
- Make upload background removal preserve colorful brick pieces more reliably.

Shipped:
- Changed card background selection from score/name-length offsets to stable type-based mapping within each rarity tier.
- Changed card background rendering from cover cropping to full portrait card scaling.
- Retuned all upload cleanup modes to be less destructive.
- Added explicit protection for red, yellow, blue, cyan, pink, brown/dark brick-like pixels before flood-fill background removal.
- Reduced the chance that small separated weapon components are discarded as noise.
- Synced the changes to Chinese and English pages.

Verification:
- Parsed JavaScript in `index.html` and `en/index.html` with Node.
- Ran `git diff --check`.
- Ran synthetic color-protection checks against wood/gray floor colors and common brick colors.
- Opened local site on `http://127.0.0.1:8002/`.
- Verified weapon cards render and the card background computed size is `100% 100%`.
- Checked the local smoke-test URL for browser console errors.

Next:
- Test again with several real phone photos when fresh examples are available, especially pale yellow and light cyan bricks on wood floors.

## 2026-05-17: Arena V4 And MBTI Weapon Match

Goal:
- Make the next gameplay update larger than a small visual patch.
- Add a shareable personality-style mini game beyond arena battles.

Shipped:
- Added a new `配武器测试 / Weapon Match` navigation tab.
- Built a 6-question MBTI weapon matching quiz.
- Quiz results recommend a fighter, role, trait, and weapon, with actions to view the dossier or start a battle.
- Added a VS intro before arena battles with both fighters' art/avatar, MBTI identity, trait, quote, countdown, and skip button.
- Synced the feature to Chinese and English pages.

Verification:
- Parsed JavaScript in `index.html` and `en/index.html` with Node.
- Ran `git diff --check`.
- Opened local site on `http://127.0.0.1:8001/`.
- Verified Chinese quiz result generation.
- Verified Chinese quiz result can launch the VS intro and then enter the arena.
- Verified English quiz result generation and VS intro path.
- Fixed a missing `addBattleLog` helper found during arena smoke testing.
- Checked the current local smoke-test URL for browser console errors.

Next:
- Add a richer victory settlement card with MVP skill, remaining durability, and buttons for rematch / switch fighters / view dossier.
- Add share-card generation for quiz results so users can post their matched MBTI weapon type.

## 2026-05-17: Character Dossier V3 Arena Link

Goal:
- Make the upgraded character art useful inside gameplay, not only visible in the character card modal.
- Show users clearly how many premium character dossiers are completed.

Shipped:
- Added a character dossier progress panel to the Chinese and English character galleries.
- Added `Complete / In progress` status chips to every character card.
- Rebuilt the arena fighter picker into a grid plus preview layout.
- The picker preview now shows the selected fighter's avatar, MBTI role, quote, trait tags, stat bars, and a direct dossier button.
- INTJ and ISTJ use their supplied avatar crops inside the arena picker preview; unfinished characters keep the unified placeholder flow.
- Synced the upgrade to `/en/`.

Verification:
- Parsed JavaScript in `index.html` and `en/index.html` with Node.
- Ran `git diff --check`.
- Opened local site on `http://127.0.0.1:8001/`.
- Verified Chinese character progress shows `2/16 已完成`.
- Verified Chinese arena picker preview opens the INTJ full dossier.
- Verified English character progress shows `2/16 completed`.
- Verified English arena picker preview opens the INTJ full dossier.
- Checked browser console for JavaScript errors.

Next:
- Add a VS intro screen before each battle that uses the two selected fighters' dossier art and promo animation snippets.
- Continue replacing the remaining 14 character dossiers as new positioning boards and animations arrive.

## 2026-05-16: Character Dossier Media

Goal:
- Add user-provided positioning images and promo animations for the first two premium character dossiers.
- Make character cards feel closer to collectible toy marketing material.

Shipped:
- Added INTJ Architect/Strategist dossier image and compressed promo video.
- Added ISTJ Inspector dossier image and compressed promo video.
- Added character-card media buttons for INTJ and ISTJ.
- Added a character dossier modal that shows the full positioning board, quote, role tags, and autoplay muted promo animation.
- Renamed ISTJ display from the old guard-style identity to `检查员 / Inspector` to match the supplied positioning art.
- Synced the feature to Chinese and English pages.

Verification:
- Parsed JavaScript in `index.html` and `en/index.html` with Node.
- Ran `git diff --check`.
- Verified local HTTP responses for both pages and all four new media files.

Next:
- Add dossier media for the remaining MBTI characters as their positioning images and animations are produced.
- Consider replacing the SVG avatar on each upgraded character card with a crop from the positioning image once more character art is available.

Follow-up:
- Made upgraded character cards fully clickable, not only the small dossier button.
- Replaced INTJ and ISTJ card avatars with cropped images from the supplied positioning boards.
- Added lightweight WebP avatar crops for faster card rendering.
- Upgraded to Character Dossier V2: all 16 characters now have clickable dossier slots.
- Characters without supplied art show a `资料制作中 / Dossier in progress` placeholder instead of doing nothing.
- Arena character selection now uses supplied avatar crops for upgraded characters.

## 2026-05-16: Player Studio And Creator Gallery

Goal:
- Make the next update bigger and more platform-like, not just a small visual tweak.
- Give players a persistent local identity, a place to track their uploads, and a way to browse creator collections.

Shipped:
- Added a new `我的馆 / Studio` navigation tab on Chinese and English sites.
- Added local player profile with creator name and local player ID.
- Auto-fills upload creator and forum name from the saved player profile.
- Records each submitted weapon into `myUploads` with local/pending/published status.
- Added `我的上传记录 / My Upload Records` with thumbnail, type, time, brick count, AI power, and review status.
- Made weapon creator names clickable on cards and detail modals.
- Added creator public gallery so clicking a creator shows all approved weapons by that creator.
- Synced the same Studio experience to `/en/`.

Verification:
- Parsed JavaScript in `index.html` and `en/index.html` with Node.
- Ran `git diff --check`.
- Opened local site on `http://127.0.0.1:8001/`.
- Verified saving player name updates the Studio profile.
- Verified clicking a weapon creator opens Studio and shows creator public works.
- Verified English Studio tab opens on `http://127.0.0.1:8001/en/`.

Next:
- Add a real cloud account/login layer when strict cross-device identity and anti-abuse are needed.
- Consider exposing rejected/pending cloud review status from Supabase through a safe RPC if full multi-device upload tracking becomes necessary.
- Continue with a larger gameplay update: weapon collection bonuses, creator pages, and longer arena progression.

## 2026-05-14: MBTI Battle Personality Depth

Goal:
- Make the 16 MBTI fighters feel more distinct in both card identity and arena behavior.
- Move beyond simple stat differences by adding personality-specific battle moments.

Shipped:
- Added role and combat style labels to every MBTI character card.
- Added role chips to the character card skill area.
- Added personality-triggered arena effects such as command combo damage, predictive strikes, overclock energy, trap bursts, morale repair, prepared shields, low-HP ideal echoes, precision snipes, dance combo energy, and opening rush pressure.
- Synced the character depth and arena behavior to the Chinese and English sites.

Verification:
- Parsed scripts in `index.html`, `en/index.html`, and `admin.html`.
- Checked diff formatting.

Next:
- Play several arena matches and tune any personality effect that feels too frequent or too strong.

## 2026-05-13: Premium Weapon Showcase Modal

Goal:
- Make the weapon detail popup feel like a premium collectible display window.
- Use admin showcase images when available and fall back gracefully to the weapon image.

Shipped:
- Rebuilt the weapon modal into a two-column display case layout on desktop and stacked layout on mobile.
- Added large rarity medal, card score, creator, brick count, AI power, signature skill, feature chips, and analysis chips.
- Added showcase-image background treatment for weapons with admin/AI showcase art.
- Synced the upgraded modal to the Chinese and English sites.

Verification:
- Parsed scripts in `index.html`, `en/index.html`, and `admin.html`.
- Checked diff formatting.

Next:
- Test one weapon with an uploaded admin showcase image and tune the crop/contrast if needed.

## 2026-05-13: Upload Cutout Controls

Goal:
- Make uploaded weapon cutouts cleaner without forcing one aggressive background-removal setting on every photo.
- Improve handling of pale floors, warm wood floors, gray backgrounds, and soft shadows.

Shipped:
- Added four upload cleanup modes: keep more, standard, cleaner, and strong.
- Reprocesses the selected photo when the user changes cleanup strength.
- Tuned background flood fill to remove more connected floor/shadow pixels while protecting saturated brick colors.
- Synced the upload cleanup controls to the Chinese and English sites.

Verification:
- Parsed scripts in `index.html`, `en/index.html`, and `admin.html`.
- Checked diff formatting.

Next:
- Test with real uploaded brick photos and tune the mode thresholds if strong mode removes small weapon details.

## 2026-05-11: Admin Card Override Workflow

Goal:
- Let the admin review page control each uploaded weapon's collectible-card rarity and score.
- Keep automatic recognition as the fallback when no manual value is set.

Shipped:
- Added admin fields for card rarity and card score.
- Updated Chinese and English frontend loading so public cards prefer admin rarity/score overrides.
- Updated Supabase schema and admin RPCs with `card_rarity` and `card_score`.

Verification:
- Live Supabase SQL migration applied successfully in the dashboard.
- Pending admin save smoke test with a real uploaded weapon.

Next:
- Use the admin page to set one real weapon to SSR/SR and confirm the public card updates.

## 2026-05-11: Upload Final Card Preview

Goal:
- Let users see the final collectible card result before submitting an uploaded weapon for review.

Shipped:
- Added a third upload preview panel showing the generated weapon card with matched rarity background.
- Displayed auto rarity, rarity score, estimated brick count, and AI power inside the preview card.
- Kept the preview synced with name, type, and skill edits.
- Applied the same upload preview experience to the Chinese and English pages.

Verification:
- Parse scripts in `index.html`, `en/index.html`, and `admin.html`.
- Check diff formatting.

## 2026-05-10: Arena Battle Pacing Upgrade

Goal:
- Make arena battles longer, more readable, and more fun to watch.

Shipped:
- Slowed the default battle rhythm and added fast mode as an optional control.
- Raised fighter durability, reduced burst damage, added a minimum 9-round battle window, and capped battles at 18 rounds.
- Added active-fighter highlighting, floating damage numbers, brick burst particles, crit/special screen shake, and longer attack/hit animations.
- Fixed timeout wins so the fighter with the higher remaining durability ratio wins instead of always picking player one.
- Applied the same pacing and visual feedback changes to the Chinese and English pages.

Verification:
- Parse scripts in `index.html`, `en/index.html`, and `admin.html`.
- Check diff formatting.

## 2026-05-10: Weapon Card Background Fix

Goal:
- Fix generated weapon background art being cropped awkwardly in the weapon grid.

Shipped:
- Changed weapon showcase panels to use the same portrait ratio as the generated card backgrounds.
- Kept rarity ribbons, score badges, effects, and weapon images above the background art.
- Applied the same fix to the Chinese and English pages.

Verification:
- Parse scripts in `index.html`, `en/index.html`, and `admin.html`.
- Check diff formatting.

## 2026-05-10: Legacy Weapon Data Upgrade

Goal:
- Bring the original built-in weapons up to the same standard as newly uploaded weapons.

Shipped:
- Added estimated brick count, AI power, complexity, balance, confidence, color count, and shape analysis to all 11 built-in weapons.
- Assigned built-in weapons to SSR, SR, and R rarity tiers through the same rarity formula used by uploaded weapons.
- Updated built-in weapon feature lists with rarity and AI estimate tags.
- Cleaned up English built-in weapon names, descriptions, skills, and feature text.

Verification:
- Parse scripts in `index.html`, `en/index.html`, and `admin.html`.
- Check diff formatting.

Next:
- Tune individual weapon stats after looking at the new card backgrounds and battle balance.

## 2026-05-10: Generated Card Background Set

Goal:
- Replace simple CSS card backgrounds with a richer generated collectible-card background set.

Shipped:
- Used `imagegen` to generate a unified 5x4 sheet of 20 premium brick-toy card backgrounds.
- Cropped the sheet into 20 WebP assets under `assets/card-bg/`.
- Added 5 SSR backgrounds, 5 SR backgrounds, 5 R backgrounds, and 5 N backgrounds.
- Added automatic background matching by rarity, weapon type, score, and weapon identity.
- Synced card background matching to the English site.

Verification:
- Review generated contact sheet at `assets/card-bg/contact-sheet.webp`.
- Parse scripts in `index.html`, `en/index.html`, and `admin.html`.
- Check diff formatting.

Next:
- Test several uploaded weapons and tune background selection if some types feel mismatched.

## 2026-05-10: Auto Rarity Weapon Cards

Goal:
- Turn uploaded weapons into collectible cards with automatic SSR/SR/R/N rarity and matching backgrounds.

Shipped:
- Added automatic weapon rarity scoring based on AI power, estimated brick count, complexity, and detection confidence.
- Added SSR, SR, R, and N rarity badges to weapon cards.
- Added rarity-specific card backgrounds and shimmer treatment for high-rarity cards.
- Added rarity score and rarity label in weapon cards and weapon detail modal.
- Added rarity tag to uploaded weapon analysis so approved uploads keep their collectible identity.
- Synced the feature to the English site.

Verification:
- Parse scripts in `index.html`, `en/index.html`, and `admin.html`.
- Check diff formatting.

Next:
- Tune rarity thresholds after testing several real uploaded weapons.
- Optionally add admin override for rarity.

## 2026-05-10: Upload Quality Preview Upgrade

Goal:
- Make the upload experience clearer and make background cleaning easier to judge before submission.

Shipped:
- Added upload photo guidance chips: lay the weapon flat, use a clean background, use even lighting, and fill the frame.
- Added side-by-side upload preview: original image and cleaned cutout.
- Improved background removal thresholds for pale backgrounds, warm floor colors, shadows, and low-saturation background edges.
- Synced the same upload UI and cleaning behavior to the English site.

Verification:
- Parse scripts in `index.html`, `en/index.html`, and `admin.html`.
- Check diff formatting.

Next:
- Test with real uploaded brick weapon photos and tune the cutout thresholds if some weapon colors are removed too aggressively.

## 2026-05-10: Project Memory And Roadmap

Goal:
- Preserve the long-term project plan inside the repository.
- Make future development easier to continue without relying only on chat history.

Shipped:
- Added `PROJECT.md` as the project master plan.
- Added `DEVELOPMENT_LOG.md` as the ongoing phase-by-phase development record.
- Captured completed phases, near-term roadmap, long-term roadmap, and operating rules.

Verification:
- Documentation-only change.

Next:
- Continue with upload quality upgrade: cleaner background removal, better preview, and admin showcase workflow.

## 2026-05-09: Upload Recognition Upgrade

Goal:
- Make uploaded weapon recognition more accurate than the original filename/aspect-ratio heuristic.

Shipped:
- Added shape-based scoring for sword, gun, and spear/polearm.
- Added image metrics: silhouette shape, fill, color layers, center of mass, end-mass skew, symmetry, complexity, and balance.
- Added recognition confidence.
- Updated Chinese and English upload feedback.

Verification:
- Parsed scripts in `index.html`, `en/index.html`, and `admin.html`.
- Checked diff formatting.
- Published through GitHub Pages successfully.

Next:
- Improve background removal and upload preview quality.

## 2026-05-09: Upload Allowance Increased

Goal:
- Make upload quota less restrictive for early users.

Shipped:
- Changed default cloud upload allowance from 2 to 50 in Chinese site.
- Changed default cloud upload allowance from 2 to 50 in English site.
- Updated Supabase schema default from `free_per_ip = 2` to `free_per_ip = 50`.

Verification:
- Parsed scripts in `index.html`, `en/index.html`, and `admin.html`.
- Checked diff formatting.
- Published through GitHub Pages successfully.

Next:
- If the live Supabase `upload_quota_rules` row still has 2, run a one-line SQL update in Supabase.

## Earlier Phases: Product Foundation

Goal:
- Turn the original page into a cute brick weapon platform.

Shipped:
- Rebuilt visual design into cute premium brick style.
- Added generated hero and category assets.
- Reworked 16 MBTI characters into a unified brick-character style.
- Improved battle system and character battle identity.
- Added user uploads.
- Added Supabase cloud backend.
- Added admin review tools.
- Added forum system.
- Added showcase image support.
- Added bilingual English site.
- Prepared promotion materials for Douyin and Kuaishou.

Verification:
- Tested local pages during development.
- Pushed and deployed each major milestone to GitHub Pages.

Next:
- Continue improving upload quality, showcase window, character depth, and promotion loop.

## 2026-05-24 - 后台批量资料补全工具

- 后台新增批量补全入口，可对当前已加载的待审核/已通过武器自动补中文、英文、等级、数值、主体图、卡片背景和手持展示图。
- 批量流程默认切到本地自动模式，不消耗 OpenAI/Gemini/OpenRouter API。
- 批量补全会跳过资料和图片已经完整的武器。

## 2026-05-25 - 后台 Apple 风重做

- 后台改成浅色产品控制台风格：粘性顶栏、干净控制面板、柔和白色卡片和更克制的按钮系统。
- 武器卡片重构为摘要优先，复杂功能折叠进“精修工作台 / 主体图与橱窗 / 资料编辑”三个分组。
- 待审核和已通过卡片显示不同默认展开区，减少后台视觉噪音。

## 2026-05-25 - 橱窗图匹配正式背景和角色

- 后台本地橱窗生成器改为优先使用网站内已有的 card-bg 精美背景。
- 橱窗左下角改为 16 MBTI 角色头像，并按推荐 MBTI 或武器类型自动匹配适合角色。
- 后台批量工具新增“重做全部橱窗”，可以强制刷新以前生成不搭的展示图。

## 2026-05-25 - 旧橱窗自动重做识别

- 后台一键补全现在会把旧版 local/openrouter/gemini/ai handheld 橱窗识别为需要重做。
- 顶部操作改成“一键补全/重做旧图”“重做已通过橱窗”“刷新后台数据”，避免用户误以为代码更新后数据库旧图会自动变化。

## 2026-05-25 - 后台卡牌等级和背景手动选择

- 审核后台资料编辑区新增卡牌背景选择器，按 SSR/SR/R/N 分组列出前端网站使用的 20 张 card-bg 背景。
- 背景选择带即时预览，并跟随卡片等级自动显示对应等级默认背景。
- 保存武器信息时会同步保存手动选择的 card_background_url 到 Supabase AI assets，前端卡牌会使用该背景。

## 2026-05-25 - 后台分栏切换和橱窗构图控制

- 后台新增待审核/已通过/推广证明顶部切换，避免已通过武器被长页面埋住。
- 主体图与橱窗区新增构图控制，可调武器左右中心、上下中心、缩放和旋转。
- 本地橱窗生成器会读取构图参数，点击“按构图重做橱窗”即可重新生成。
- 构图参数会写入 Supabase AI assets，便于后续继续调整。

## 2026-05-25 - 内置武器纳入已通过管理

- 后台“已通过武器”现在会合并显示网站原始 11 把内置武器和云端审核通过武器。
- 内置武器按统一标准补齐等级、战力、积木数、背景、展示图和推荐 MBTI 角色。
- 内置武器可在后台调整资料、卡牌背景和橱窗构图，修改先保存到本机后台，避免已通过列表空白。

## 2026-05-25 - 背景缩略图和构图控制显性化

- 卡牌背景选择从纯下拉框升级为 20 张可见缩略图网格，点击图片即可选择背景。
- 背景区域保留大图预览，方便对比当前卡牌效果。
- 主体图与橱窗面板默认展开，武器左右、上下、缩放、旋转滑杆显示实时数值。

## 2026-05-25 - 已通过后台布局减负

- 已通过武器区改为更宽松的两列/单列管理布局，避免桌面端挤成三列。
- 已通过卡片图片列加宽，编辑区留出更多呼吸空间。
- 背景图库默认折叠，平时只显示当前背景预览，需要更换时再展开选择。

## 2026-05-25 - 武器构图数值输入

- 橱窗构图控制新增数字输入框，可直接输入左右、上下、缩放和旋转数值。
- 武器缩放范围调整为 35%-220%，方便把小武器放大或把大武器收小。
- 本地橱窗生成器明确只把缩放应用到武器主体图层，背景和角色保持固定。

## 2026-05-25 - 卡牌背景残留修复

- 检查了 20 张卡牌背景，发现 06-20 存在从背景拼图切片带来的上一排图像残留。
- 重新从原图裁切并恢复 640x860 尺寸，清除了顶部残留边缘。
- 同步更新背景 contact sheet，方便后续继续检查背景图库质量。

## 2026-05-25 - 卡牌背景整套重做

- 因旧背景来自拼图切片，裁修后仍可能有边缘残影，整套 20 张背景改为单张独立生成。
- 新背景按 SSR/SR/R/N 分组统一设计，保留中心武器展示空间，不包含武器、角色或上一张图残留。
- 重新生成 contact-sheet.webp，用于后台背景图库检查。

## 2026-05-25 - Image2 高级卡牌背景

- 使用图片生成工具重新制作 20 张更精致的卡牌背景，替换程序绘制版本。
- SSR/SR/R/N 分级明显区分：SSR 金粉晶体、SR 蓝色水晶/天空、R 紫色梦幻、N 温暖玩具房。
- 所有背景逐张独立生成并统一裁切为 640x860，避免拼图残留和尺寸错误。

## 2026-05-25 - 内置武器橱窗分层重建

- 从 index.html 的内置 IMG 数据抽出 11 张原始武器图，保存为 weapon-originals。
- 为内置武器生成透明主体 weapon-cutouts，并用最新卡牌背景重新合成 weapon-showcases。
- 后台内置武器数据改为原图、透明主体、展示图分开引用，后续换背景和调构图不会再被旧背景绑住。

## 2026-05-25 - 自检修复：弹窗和后台缓存

- 修复武器详情弹窗把“合成橱窗图”同时当背景和图片重复叠加的问题。
- 后台内置武器读取本机保存设置时，不再允许旧 image_url/showcase_url 覆盖新版分层资源。
- 保留用户在后台调过的文字、背景选择和构图数值，避免旧图缓存继续造成显示混乱。

## 2026-05-26 - 继续找 bug：按钮与云端函数预检

- 预检脚本新增 `onclick` 函数存在性检查，防止页面按钮指向不存在的函数。
- 预检脚本新增静态重复 `id` 检查，避免表单和按钮误操作第一个同名元素。
- 预检脚本把前台和后台使用到的 RPC 都纳入 SQL 对齐检查，不再只检查后台页面。
- 自动点测中英文主导航，确认各标签页可打开、无坏图、无横向溢出。
- 修复角色卡按钮文案误导：只有 INTJ/ISTJ 这种有视频的角色显示“播放宣传动画 / Play promo”，其它角色显示“漫画小剧场 / Comic story”。

## 2026-05-26 - 按进度继续：移动端和反馈体验

- 中文站分享橱窗不再用浏览器 `alert` 打断用户，改为底部轻提示，并同步写入推广中心状态。
- “战斗结果带入推广证明”缺少战斗结果时，也改为轻提示并打开角色选择，不再弹窗打断。
- 中文角色选择预览不再统一写“定位图 + 动画”，会按素材状态显示“定位图已接入”或“定位图 + 动画”。
- 中英文站新增 520px 以下窄屏优化：弹窗单列、按钮铺满、战场控制区网格化、角色资料标签更紧凑。
- 后台手机端继续优化：顶部导航纵向排列、批量按钮铺满、面板更紧凑、背景图库选择器更适合小屏。
- 预检脚本新增 CSS 大括号平衡检查，避免样式块被截断后仍然误以为通过。

## 2026-05-26 - 继续自检：英文角色与可用性修复

- 预检脚本不再把标准 `640x860` 武器橱窗误报为低分辨率警告，改为检查尺寸一致性。
- 预检新增 CSS 素材缺失检查和静态空图片 `src` 检查，避免隐藏坏图影响后续发布。
- 中英文上传预览图初始状态改为 `aria-hidden`，真正生成预览后再参与展示，减少空图误报和无障碍噪音。
- 英文站 16 个 MBTI 角色全部接入现有定位图和头像，不再只有 INTJ/ISTJ 完成。
- 修复英文角色弹窗在没有宣传视频时可能生成 `video src="undefined"` 的问题，改为展示角色定位图并提示动画待补充。
- 弹窗、战场和角色选择关闭控件从 `div` 改为真正按钮，补充 `aria-label`，并支持 ESC 快速关闭。

## 2026-05-26 - 14 项自检修复第一轮

- 中文站移除购买/赞助占位死链接，改成论坛推荐、推广中心和作者馆等可用入口。
- 英文站清理可见中文残留，修复战场文案、论坛分类、评论匿名显示和英文脚本语法错误。
- 后台 AI Key 改为 sessionStorage 本次会话保存，不再长期写入 localStorage；保留服务商和图片质量设置。
- 后台增加“复制内置修改”按钮，方便把本机调好的内置武器资料交给 Codex 固化发布。
- 新增 `scripts/preflight-check.mjs`，发布前自动检查 base64 图片、占位文案、缺失素材、脚本语法、英文残留和后台 Key 持久化风险。
- README 增加发布前预检步骤，方便以后其他 agent 接手。

## 2026-05-25 - 自检修复：橱窗和上传链路

- 武器详情弹窗的橱窗图改为完整卡面铺满展示，避免被二次缩小成“卡中卡”。
- 本机上传模式补齐 pieceCount、aiPower、analysis、cardRarity、cardScore、showcaseUrl，避免本地测试时丢失识别结果。
- 后台“按构图重做橱窗”会优先使用当前手动选择的卡牌背景，不再擅自按等级重新换背景。

## 2026-11-08 11:42 CST · preview only · world-tree node alignment polish

- Cause: (1) earlier V2 used 16/10 + object-fit:cover cropping a 2:1 map; (2) after switching to aspect-ratio 2/1, an 8px border on `.tree-canvas` under global `box-sizing:border-box` made the content box non-2:1, so object-fit stretched the art and % nodes missed studded frames; (3) live `WORLD_TREE_POS` also miss a few frames for V2’s center transform, so V2 preview POS were frame-calibrated (template match + branch regions) without changing lore/relations.
- Fix: borderless canvas (ring via box-shadow), exact 2/1 + object-fit:cover; calibrated `WORLD_TREE_POS` in `preview/v2-world-tree.html` only.
- Shots: `preview/_shots/v2-world-tree-desktop.png`, `preview/_shots/v2-world-tree-map-only.png`.
- Nav wrap at ~1100px already OK via `preview/v2-pages.css`; upload/forum/battle no overflow. Live index/admin/game/supabase untouched. No commit.

## 2026-11-08 11:50 CST · preview only · V2 mobile ~390 polish

- Looked at all 9 V2 pages at 390×844. Real issues: crowded multi-line `.preview-flag` (hard to tap); main `.nav-links` hidden ≤720px left secondary pages (upload/forum/battle/world-tree/admin/manual/sandbox) with no tabbar; manual/sandbox `.g3` stayed 2-col and squeezed step cards.
- Fixes in `preview/v2-pages.css` (≤720): preview-flag → single horizontal chip scroller; restore scrollable `.nav-links` only when `body:not(:has(.tabbar))`; `.g3` → 1 col; page-actions tighten; world-tree node min 44px + modes wrap. Linked `v2-pages.css` into home/characters/admin.
- Shots: `preview/_shots/v2-*-mobile.png` (+ `*-mobile-before.png` for home/battle/world-tree). Desktop world-tree still 2:1 / node ~52. Live files untouched. No commit.

## 2026-11-08 11:54 CST · preview only · CTA nowrap + scrub tech UI copy

- Battle `.page-actions` CTAs: `white-space:nowrap` + `min-width:max-content` in `v2-pages.css` (and battle/upload/forum inline) so labels like「打开线上战场」不再末字单独换行。
- Consumer/admin copy: removed visible table/RPC/SQL identifiers (`upload_quota_rules`, `admin_*`, `list_admin_*`, `.sql`, `reviewed_at`, `free_per_ip`…); Chinese-only status text. Functionality unchanged; SQL file remains for the owner.
- Shots: `preview/_shots/v2-battle-mobile.png`, `v2-battle-cta-mobile.png`, `v2-upload-mobile.png`. Live untouched. No commit.
