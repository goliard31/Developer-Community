# 社区项目站 · 完整应用

> 状态：**可运行**（2026.11.23）。Next.js 15 + React 19 + TypeScript + Tailwind 3.4，数据与文件保存在服务器的 data/ 与 storage/ 目录（已部署到阿里云 ECS 47.93.131.117）。
> 早期静态线框 / discourse.org 风格 Demo 已于 2026.11.23 升级为完整应用时删除，备份在 `D:\Blog\backups\web-app-demo-20261123.zip`。

## 这是什么

集中展示各开发组（项目组 / 研发组 / 设计组）项目的社区站点：注册登录后上传自己的项目，网页按上传内容渲染出 **GitHub 风格的仓库浏览**，代码可看、Markdown 图文可读、视频可播。

- 视觉：discourse.org 设计语言 + 紫色系（用户确认采用），展示字体用开源 **Noto Sans SC**（SIL OFL 1.1）
- 按钮：五档「有手感的实体材质」（primary 近黑 slate / secondary 白键 / tertiary 柔灰 / ghost / text），全部长度随字号等比缩放
- 账号：注册 / 登录 / 退出；第一个注册用户为管理员；种子管理员 `admin` / `abc123`
- 上传：选择文件或**整个文件夹**（保留相对路径）、可追加文件、单文件 ≤ 2GB
- 浏览：目录树 + 文件表、代码高亮、Markdown 渲染、图片、视频（HTTP Range 边下边播）、下载
- 项目管理：封面（上传 / 选用项目内图片）、标签增删、标题简介修改、追加文件、删除单个文件
- 首页卡片：三个等尺寸大幅开发组图文卡片，有「书本开合影」悬停效果，静止态统一
- 首页第一屏：WebGPU 波浪点阵背景（React Bits ShapeWaves 组件移植，`lib/vgpu.ts` 自写封装，无 WebGPU 的浏览器降级为紫色渐变），无操作按钮或滚动控件
- 品牌标识：用户上传的狐狸水彩图（`public/media/logo-huli.png`）。导航与页脚用小尺寸头部特写 `public/media/logo-head.png`（30 / 36px 下才看得清轮廓），首屏品牌标记用整幅 `public/media/logo-mark.png`（96px 白底圆角方块），favicon / iOS 图标由 `scripts/make-logo-icons.py` 从原图裁切生成 `app/icon.png`、`app/apple-icon.png`
- 首页结构：无额外标题区、三张等尺寸开发组大卡片直接占据第二屏 → 最近上传的项目 → 深色 CTA 四屏；末屏 CTA 与页脚本屏显示
- 详情页：项目说明（保留文档侧栏且正文占主要宽度）、讲解视频、项目文件分别独立页面；视频/文件页使用满屏内容区，不再重复显示说明性副标题；文件页只显示当前目录的直系子项，在旁边渲染当前目录的 README.md，并显示每个文件最近更新时间
- README 渲染：项目根目录 `README.md` 自动渲染在详情页，相对图片与链接可直接访问
- 管理后台：统计、用户角色 / 删除、项目置顶 / 删除

## 生产模式（自己电脑上当服务器用）

```bash
npm run build      # 构建（约 1–2 分钟）
npm start          # 生产服务器：http://localhost:3000
```

生产模式是"自用/上线"的正式运行方式：开发模式会编译得慢、内存占用高；`npm start` 直接跑构建产物。
数据、上传文件和开发模式完全共用同一份 `data/`、`storage/`。

## 部署到云服务器（可选）

完整步骤见 [docs/DEPLOY.md](docs/DEPLOY.md)，产物都已备好：

| 文件 | 用途 |
| --- | --- |
| `scripts/deploy-init.sh` | 服务器一次性初始化（Node 22 + swap + PM2 + 防火墙） |
| `scripts/publish.sh` | 在自己电脑上：本地构建 → rsync 同步 → 服务器装依赖 → PM2 重载 |
| `scripts/backup.sh` | 打包 `data/` + `storage/`，建议挂 crontab 每天跑 |
| `ecosystem.config.cjs` | PM2 进程守护配置（含 `DATA_DIR` / `STORAGE_DIR`；`COOKIE_SECURE` 留空走自动判断） |
| `deploy/nginx.conf` | Nginx 反代模板（大文件上传参数已调好） |

要点：**构建放自己电脑，服务器只跑**（2 核 2G 构建容易 OOM）；中国大陆地域服务器对外提供网站服务需要 ICP 备案，不想备案就选香港/海外地域。

**当前线上地址（2026.11.24）**：`https://47.93.131.117`（HTTPS 已配好，IP 证书由 acme.sh 自动续期；`http://47.93.131.117` 也仍可用）。
域名 `kskblzdjd.homes` 已解析到这台服务器，但**备案通过前 80/443 都会被阿里云拦截**（403 `Non-compliance ICP Filing`），所以暂时只能用 IP 访问。
上 HTTPS 的原因：首页第一屏的 ShapeWaves 背景依赖 WebGPU，而 WebGPU 只在安全上下文（HTTPS 或 localhost）开放，`http://IP` 下 `navigator.gpu` 不存在、会按设计走紫色渐变兜底。
HTTPS 后 `COOKIE_SECURE` 不再写死，改由 Nginx 转发的 `x-forwarded-proto` 自动判断（HTTPS 下 cookie 带 `Secure`，HTTP 下不带），两种访问都能正常登录。

## 快速开始

```bash
cd D:\Blog\web-app
npm install                  # 首次安装依赖
npm run seed:admin           # 创建 / 重置管理员（默认 admin / abc123）
npm run dev                  # 开发服务器：http://localhost:3000
```

生产模式：`npm run build && npm start`。

自检：

```bash
npm run typecheck              # TypeScript 校验
node scripts/e2e-check.mjs     # 端到端自检（注册/登录/上传/浏览/管理/清理）
node scripts/e2e-editing.mjs   # 项目编辑能力自检（封面/标签/追加文件/README 渲染）
node scripts/e2e-detail.mjs    # 详情页自检（文档站三栏/侧边栏跳转/讲解视频/代码块/删除文件/权限）
node scripts/e2e-download.mjs # 批量下载自检（打包 zip / 整包排除视频）
```

截图自检（脚本在 `C:\Users\atom2\.dsh\skills\copycat\scripts\`，不属于本仓库）：

```bash
node shot-waves.mjs http://127.0.0.1:3000   # 首页第一屏 WebGPU / 降级 / 移动端三场景
node shot-tactile-buttons.mjs http://127.0.0.1:3000   # 五档按钮材质 / 三态 / 尺寸 / 禁用 / 焦点
node shot-cardnav.mjs http://127.0.0.1:3000           # 顶部导航 CardNav（13 项断言，本地与公网）
```

生成演示项目（含封面与标签，用于截图或体验）：

```bash
node scripts/seed-demo-editing.mjs   # 上传「社区项目站源码」并设置封面 + 置顶
```

> 端口占用时用 `npm run dev -- -p 3001`。
> 环境变量：`ADMIN_USERNAME` / `ADMIN_PASSWORD`（仅 `npm run seed:admin` 读取）；`DATA_DIR` / `STORAGE_DIR`（数据与上传目录，部署到服务器时用）；`COOKIE_SECURE`（HTTPS 上线后已删除该固定值，改为按 Nginx 转发的 `x-forwarded-proto` 自动判断：HTTPS 下 cookie 带 Secure、HTTP 下不带）；会话 Cookie 为 `cp_session`（7 天）。

## 账号

| 账号 | 口令 | 角色 | 说明 |
| --- | --- | --- | --- |
| `admin` | `abc123` | 管理员 | `npm run seed:admin` 创建；**初始口令较弱，对外使用前必须修改** |
| 自己注册 | 自设（≥6 位） | 普通用户 | 注册邮箱必填；注册后进入**待审核**，需管理员在管理后台「同意」后才能登录；首个注册用户自动成为管理员且免审核 |

> 审核流程：新用户在 `/register` 填用户名 / 邮箱 / 昵称 / 密码 → 提示"请等待管理员审核通过后再登录" → 管理员在 `/admin` 的「待审核用户」面板看到该用户（用户名 / 邮箱 / 注册时间）→ 点**同意**即可登录，点**拒绝**会清除其全部会话并阻止登录。用户管理支持按用户名或邮箱搜索。

## 数据与文件位置

| 内容 | 位置 | 是否入库 |
| --- | --- | --- |
| 用户 / 项目 / 会话 | `data/db.json` | 否（`.gitignore` 忽略） |
| 上传文件本体 | `storage/projects/<项目 id>/<相对路径>` | 否 |
| 项目封面图 | `storage/projects/<项目 id>/.meta/cover/*` | 否（不出现在项目文件列表里） |
| 字体 | `app/fonts/files/*.woff2` | 是 |
| 测试素材 | `scripts/fixtures/` | 是 |
| 截图 | `screens/app-*.png` | 是 |

> 备份 = 复制 `data/` 与 `storage/` 两个目录。

## 目录结构

```
app/            页面与 API（App Router）
components/     客户端组件（头部 / 页脚 / 表单 / 播放器 / 项目管理面板 / 删除文件按钮 /
                书本开合影卡片 / 级联菜单 / 环形卡片 / ShapeWaves WebGPU 背景 /
                FooterSpacer 页脚高度测量 / CardNav 顶部导航）
                按钮不是 React 组件：是 app/globals.css 的 .btn 类体系
                （五档材质令牌 + u=字号/14 缩放，详见「全站按钮实体材质」）
lib/            数据、认证、存储、渲染、纯函数（含 vgpu.ts 自写 WebGPU 封装、ring/ 渲染引擎与
                cascade-* 几何与计时）
scripts/        seed-admin.mjs、e2e-check.mjs、e2e-editing.mjs、e2e-detail.mjs、seed-demo-editing.mjs、
                e2e-download.mjs、e2e-reveal.mjs、e2e-cascade.mjs、test-cascade-geometry.mjs、
                shot-book.mjs、fixtures/、deploy-init.sh、publish.sh、backup.sh
                （截图与诊断脚本 shot-ring*.mjs / shot-hero.mjs / diag-*.mjs / verify-ring-map.mjs /
                 mk-demo-projects.mjs 放在 C:\Users\atom2\.dsh\skills\copycat\scripts\，不进仓库）
deploy/         nginx.conf 反代模板
ecosystem.config.cjs  PM2 进程配置（部署用）
data/ storage/  运行期生成（不入库）
docs/           PRD / TECH_STACK / TASKS / sitemap / design / DEPLOY
screens/        Playwright 截图
```

详见 [docs/TECH_STACK.md](docs/TECH_STACK.md)。

## 页面与接口

| 路径 | 说明 |
| --- | --- |
| `/` | 首页：社区介绍、三组入口卡片、最新项目、CTA |
| `/groups/project`、`/groups/rd`、`/groups/design` | 组项目主页（置顶区 + 项目列表 + 空状态） |
| `/projects/[id]` | 项目说明页（根目录 README 与项目介绍） |
| `/projects/[id]/video` | 讲解视频页 |
| `/projects/[id]/files` | GitHub 风格项目文件页：当前目录直系条目 + 目录 README 预览 |
| `/projects/[id]/blob/[...path]` | 文件浏览页（代码 / Markdown / 图片 / 视频 / 下载） |
| `/login`、`/register` | 登录 / 注册 |
| `/upload` | 上传项目（`?group=project` 预选组，`?project=[id]` 追加文件） |
| `/dashboard` | 我的项目 |
| `/admin` | 管理后台（仅管理员） |
| `POST /api/projects` | 新建项目（multipart：files + paths + title/description/group/tags） |
| `POST /api/projects/[id]` | 追加文件（owner 或 admin；同名路径跳过） |
| `PATCH /api/projects/[id]` | 更新标题 / 简介 / 标签（数组）/ 封面（项目内图片路径；`null` 清除）；admin 可置顶 |
| `DELETE /api/projects/[id]` | 删除项目与磁盘目录（owner 或 admin） |
| `DELETE /api/projects/[id]/files` | 删除单个文件（body `{ path }`；删元数据 + 删磁盘；被删文件是当前封面时封面置空，返回 `coverCleared: true`） |
| `POST /api/projects/[id]/cover` | 上传封面图（≤10MB，存 `.meta/cover/`） |
| `DELETE /api/projects/[id]/cover` | 清除封面 |
| `GET /api/files/[项目 id]/<相对路径>` | 文件内容（图片 / 视频 inline，视频支持 Range 206） |
| `/api/auth/*`、`/api/admin/users/[id]` | 注册 / 登录 / 退出；用户角色与删除（admin） |

## 项目管理（每个项目）

项目所有者与管理员可在项目详情页展开「管理此项目」：

- **修改封面**：上传一张图片（≤10MB，存到 `.meta/cover/`，不进文件列表），或直接选用项目内已有的图片；可一键清除恢复占位。封面只显示在首页与组主页的项目卡片上，详情页不再显示大封面。
- **追加文件**：选文件或选整个文件夹上传，已存在的路径自动跳过，逐条报告跳过原因。
- **删除文件**：管理面板「项目文件（删除）」逐文件列出并可删除；文件表每行也有删除按钮。删除会同时移除磁盘文件且不可恢复，删除前有确认提示；被删文件若正是当前封面，封面一并置空。
- **修改标签**：标签以 chip 展示，点 × 即删，输入后回车或点「添加」即增（最多 8 个，单个 ≤20 字，自动去重）。
- **标题与简介**：可直接在页面内修改保存。

## 详情页版式（文档站阅读版式）

项目详情页 `/projects/[id]` 自 2026.11.24 起改为**文档站阅读版式**（学习 [sanbu-blog 的 roadmap 页](https://sanbu-blog.vercel.app/ai/Agent/Vibe-Coding/algorithm-to-architect/00-roadmap)，保留本站紫色系与 Noto Sans SC）：

- **文档页头**：面包屑（组 → 项目）+ 大标题 + 元信息行（项目组 / 上传者 / 文件数与总大小 / 更新时间）+ 标签 + 「项目简介」导语卡 + 项目操作按钮（取消置顶 / 追加文件 / 删除项目）。
- **三栏**：
  - 左栏「本页导航」：**项目说明**、**讲解视频**、**项目文件** 三个入口，窄屏时「项目说明」之下还会按 README 标题 h1~h6 **分级**列出每个标题锚点（层级越深缩进越多）；下方是「项目信息」与「返回项目组 / 追加文件」快捷链接。桌面端吸附在视口内、内容过长可滚动。
  - 中间主体：项目说明（README 渲染）→ 讲解视频 → 管理面板（所有者 / 管理员）→ 项目文件（目录树 + 文件表）。
  - 右栏「本篇内容」（On this page）：只放 README 的分级标题，随滚动**高亮当前所在节**（scroll-spy）；仅在 ≥ 80em（1280px）宽屏显示，窄屏自动隐藏（此时分级标题回到左栏），无 README 时整体退化为两栏。
- **讲解视频**：取项目内第一个视频文件（文件名含「讲解 / 介绍 / 演示 / demo」者优先），紧跟项目说明用站内播放器渲染，支持 Range 边下边播；项目没有视频时该区块与左右两栏入口一起隐藏。
- **Markdown 排版**：标题带悬浮 `#` 锚点（hover 才显示）；代码块渲染为带**语言标题栏 + 复制按钮**的 figure（复制支持键盘 Enter / Space）；行高、标题间距、链接下划线、表格表头、引用块均按文档阅读习惯重排。
- 移动端三栏堆叠为单列（左栏在最上方）。

## README 渲染

项目根目录的 `README.md` / `README.markdown` 会自动渲染在项目详情页顶部（GitHub 风格表格、代码块、列表、引用齐全）：

- 文中相对路径的图片（如 `![图](images/diagram.png)`）会自动改写为 `/api/files/<项目 id>/images/diagram.png`，直接显示。
- 相对路径的链接改写为项目内文件查看页（如 `[文档](docs/guide.md)` → `/projects/[id]/blob/docs/guide.md`）。
- 按 Markdown 文件所在目录解析相对路径；越界路径（`../` 出项目根）保持原样不改写。
- 渲染结果经 `sanitize-html` 白名单消毒，脚本与事件属性全部剥离。
- 超过 512KB 的 README 不内联渲染，只给查看链接。

## 上传与安全

- 相对路径经 `safeRelativePath()` 过滤（拒绝 `..`、绝对路径、非法字符），落盘后再校验前缀，防目录穿越。
- 上传失败自动回滚（删除已落盘目录），不留半成品项目。
- Markdown 渲染结果经 `sanitize-html` 白名单消毒。
- 口令用 `scrypt` 加盐散列存储；接口不返回 `passwordHash` / `salt`。
- **会话 Cookie 的 `Secure` 只会在真实 HTTPS 连接下才加**（`lib/auth.ts` 的 `wantsSecure()` 读 `x-forwarded-proto`）。即使 `COOKIE_SECURE` 被误设成 `true`，只要走的是 `http://` 也不会加 `Secure`，不会再把用户锁在登录页外（2026.11.23 曾因该配置回归出现"admin 登录不上"，已按此硬化）。

## 验收自查（2026.11.23）

- `npm run typecheck`、`npm run build` 通过（17 条路由）
- `node scripts/e2e-check.mjs` → **ALL_E2E_OK**（注册 / 登录 / 未登录 401 / 上传 6 文件 / 仓库页 / 代码 / Markdown / 图片 / 视频 206 / 置顶 / 删除 / 用户管理）
- `node scripts/e2e-editing.mjs` → **ALL_EDITING_OK**（上传封面并可访问、选用项目内图片作封面、`.meta` 不进文件列表、增删标签、追加文件、详情页与 blob 页 README 相对图片改写、非所有者 403、清理后磁盘目录删除）
- `node scripts/e2e-detail.mjs` → **ALL_DETAIL_OK**（文档站三栏 `shell-inner project-layout project-layout--rail`、右栏「本篇内容」含 README 分级锚点、一级标题进侧边栏且二级标题缩进 30px、标题悬浮锚点 ≥5、代码块语言标题栏与复制按钮、README 图片改写地址、讲解视频渲染且视频地址可访问、删除单个文件（接口 / 页面 / 磁盘 / 重复删 404）、封面被引用时删除图片后封面置空、非所有者删除 403、删视频后讲解视频区块隐藏、清理后磁盘目录删除）
- Playwright 截图（桌面 + 移动）全部 200、无 console / page 错误：`screens/app-*.png`，其中项目编辑能力相关 4 张：`app-project-detail-desktop.png`（封面 + README + 文件表）、`app-project-detail-editor-desktop.png`（管理面板展开）、`app-home-covers-desktop.png`、`app-group-covers-desktop.png`；详情页改版相关 4 张：`app-detail-desktop.png`、`app-detail-video.png`、`app-detail-editor.png`、`app-detail-mobile.png`；文档站版式相关 6 张：`app-detail-head.png`（文档页头 + 三栏）、`app-detail-rail.png`（滚到正文时左右两栏高亮）、`app-detail-editor.png`（管理面板，含逐文件删除）、`app-detail-mobile.png`（390px 单列）
- 首页删减与末屏同屏（2026.11.24）：`npx tsc --noEmit` 与 `npm run build` 通过；`scripts/probe-start.mjs` 六档视口（1920×1080 / 1440×900 / 1280×800 / 1024×768 / 820×1180 / 390×844）滚到最底部后实测 CTA 与页脚本屏相接——CTA[0,699]+页脚[699,1080]、CTA[0,519]+页脚[519,900]、CTA[0,419]+页脚[419,800]、CTA[77,387]+页脚[387,768]、CTA[0,495]+页脚[495,1180]，`--footer-h` 实测 381px / 685px（JS 生效），0 console / 0 page 错误；grep 确认代码中已无 `#about` 引用；四套 e2e 无回归（ALL_E2E_OK / ALL_EDITING_OK / ALL_DETAIL_OK / ALL_DOWNLOAD_OK）；截图 `screens/app-start-footer-{desktop,wide}.png`（CTA 与页脚同框）、`screens/app-home-panels-{desktop,mobile}.png`、`screens/app-groups-check.png`（三个开发组卡片仍在）
- 公网复验（2026.11.24 晚，阿里云 ECS 47.93.131.117）：`scripts/publish.sh` 发布成功（PM2 online）；首页 `#about` 出现 0 次、「关于本站」仅剩页脚「说明」列的导航标签（指向 `/#top`，非死链）；服务器上四套 e2e 重跑全绿（ALL_E2E_OK / ALL_EDITING_OK / ALL_DETAIL_OK / ALL_DOWNLOAD_OK）；`shot-panels.mjs` 对公网跑完 0 bad——四屏定位正确、1280×800 末屏 CTA 419px + 页脚 381px 同屏、1440×620 与 390×844 自动退化为普通滚动；公网截图 `screens/public-start-footer-{desktop,wide}.png`（CTA[0,519]+页脚[519,900]、CTA[0,699]+页脚[699,1080]）、`screens/public-home-panels-{desktop,mobile}.png`，0 console / page 错误
- 生产模式复检（`npm run build && npm start`）：首页 / 三个组页 / 登录 / 注册 / 上传 / 我的项目 / 管理后台全部 200（未登录访问后三者按预期 307 跳登录）；e2e 脚本对生产服务重跑一次同样 **ALL_E2E_OK**；RSC 预取与 `_next/static` 资源均 200
- 公网验证（阿里云 ECS 47.93.131.117）：安全组放行后首页 / 组页 / 仓库页 / 代码 / Markdown / 视频 Range 206 / API 登录 / 上传→下载→删除全通过；真实浏览器登录验证见下
- 首页第一屏 ShapeWaves 背景：`shot-waves.mjs` → **ALL_WAVES_OK**（WebGPU 场景画布铺满 hero、`data-ready=true`、opacity=1、hero 高 828px；降级场景 `data-ready=false`、opacity=0、文案与位置不变；移动端 390×844 正常），截图 `screens/app-hero-waves-{webgpu,fallback,mobile}.png`
- 人工验收请对照 `docs/PRD.md` 第 09 章 T-01~T-43

## 注册审核与用户管理验收记录（2026.11.23 晚）

按用户要求补齐"邮箱必填 + 注册后需管理员审核 + 用户列表搜索"：

| 需求 | 实现 | 验证 |
| --- | --- | --- |
| 注册邮箱必填 | `/register` 增加邮箱必填框（格式校验、≤100 字、邮箱不可重复），注册后**不再自动登录**，提示等待审核 | e2e [1/8] 断言缺邮箱 400、非法邮箱 400、重复邮箱 409 |
| 注册后需管理员同意 | 新用户 `status=pending`，登录返回 403；管理后台顶部独立「待审核用户」面板，含**同意 / 拒绝**按钮；拒绝同时清除该用户全部会话 | e2e [2/8]：待审核登录 403 → 管理员同意 → 登录成功；`e2e-editing.mjs` [10/10] 覆盖"拒绝后再次登录被 403" |
| 用户列表搜索 | 用户管理面板搜索框按用户名或邮箱模糊匹配（大小写不敏感），标题显示筛选计数 | e2e：`q=test` 与 `q=tester@example.com` 均命中；截图 `public-admin-review-desktop.png` |

- 附带：`readDb()` 现在顺手清理已过期会话（管理后台"有效会话"不再无限增长）；老账号数据自动迁移（无 email 视为空串、状态视为已通过）。
- 截图：`screens/public-register-email-desktop.png`（注册页含邮箱必填框与审核提示）、`screens/public-admin-review-desktop.png`（5 张统计卡 + 待审核面板 + 搜索框 + 角色/状态徽章 + 项目管理表）。
- 线上终态（2026.11.23 晚，阿里云 ECS 47.93.131.117）：`scripts/publish.sh` 发布新构建 → PM2 reload → 服务器上重跑 `e2e-check.mjs` 与 `e2e-editing.mjs` 均全绿（含"待审核登录 403 → 同意 → 登录成功 → 拒绝 → 再次 403"与用户搜索）→ 重新上传演示项目「社区项目站源码」（6 文件 + 封面 + 置顶）→ 公网截图 `screens/public-home-final-desktop.png`、`public-group-final-desktop.png`、`public-register-email-desktop.png`、`public-admin-review-desktop.png`，全部 200、无 console / page 错误。

## 项目编辑能力验收记录（2026.11.23 晚）

按用户要求为每个项目补齐 4 项能力，全部通过脚本与真实浏览器验证：

| 需求 | 实现 | 验证 |
| --- | --- | --- |
| 修改项目封面 | 上传封面（≤10MB，`.meta/cover/`）或选用项目内图片；可清除 | e2e 3/5 步 + `app-project-detail-editor-desktop.png` |
| 追加文件 | 详情页管理面板内选择文件 / 文件夹上传，同名跳过 | e2e 7 步（追加后详情页出现该文件） |
| 修改标签 | chip 形式增删，最多 8 个 | e2e 6 步（增"新增标签/临时"→删"临时"→列表同步） |
| README 渲染到详情页 | 根目录 README 自动渲染，相对图片 / 链接改写为站内地址 | e2e 8/9 步 + `app-project-detail-desktop.png` |

> 附带的真实 bug 修复：追加文件接口原先写成了不存在的 `/api/projects/[id]/files`（Next 返回 404），已改为 `POST /api/projects/[id]`；封面文件原先会被 `listProjectFiles()` 列进项目文件列表，已在遍历时跳过 `.meta/` 目录，`/api/files` 也单独校验 `.meta` 只允许封面图片。
>
> 线上复验（2026.11.23，阿里云 ECS 47.93.131.117 生产服务）：`scripts/publish.sh` 发布新构建 → PM2 reload → 为演示项目上传封面（`POST /api/projects/<id>/cover`，字段名是 `cover`）→ 公网详情页 / 首页 / 组页面包均含封面且 README 正常渲染；`BASE_URL=http://127.0.0.1:3000 DATA_DIR=/var/www/community-projects/data node scripts/e2e-editing.mjs` 在服务器上重跑同样 `ALL_EDITING_OK`；Playwright 从公网 IP 截图 `screens/public-project-detail-desktop.png`、`public-home-covers-desktop.png`、`public-group-covers-desktop.png`，无 console / pageerror。

## 项目详情页改版验收记录（2026.11.23 晚）

按用户要求把详情页改成「侧边栏快速跳转 + 讲解视频 + 删除文件、封面只在卡片显示」：

| 需求 | 实现 | 验证 |
| --- | --- | --- |
| 侧边栏快速跳转 | 左侧 `.toc` 侧边栏列出「项目说明 / 讲解视频 / 项目文件」；项目说明下按 README 标题 h1~h6 分级列出每个标题锚点（层级缩进），桌面端吸附、移动端堆叠在主体上方 | e2e [3/9]：三入口齐全、分级标题锚点 ≥5、一级标题进侧边栏、二级标题 `padding-left:30px`；截图 `app-detail-desktop.png`、`app-detail-mobile.png` |
| 项目说明下面渲染讲解视频 | `findIntroVideo()` 取项目内第一个视频（文件名含「讲解 / 介绍 / 演示 / demo」优先），用 `<VideoPlayer>` 渲染；无视频时区块与侧边栏入口一起隐藏 | e2e [3/9] `<video>` + 视频地址 200；[8/9] 删除视频后 `id="video"` 与 `href="#video"` 均消失 |
| 不需要放项目封面 | 详情页删除大封面渲染（`project-cover` 计数为 0），封面仅在首页 / 组主页项目卡片显示；封面的上传与清除仍保留在管理面板 | e2e [3/9] 断言页面不含 `project-cover`；目视 `app-detail-desktop.png` |
| 支持删除文件 | 新增 `DELETE /api/projects/[id]/files`（删元数据 + `fs.rmSync` 删磁盘，被删文件是当前封面时封面置空并返回 `coverCleared`）；`components/DeleteFileButton.tsx`（确认后删除，仅所有者 / 管理员可见）；管理面板新增「项目文件（删除）」区块 | e2e [4/9]~[7/9]：删除后面页消失、下载 404、磁盘已删、重复删 404、非所有者 403、封面置空 |

> 附带的真实坑：① 删除按钮最初内联在服务器组件页面里，`build` 报 `You're importing a component that needs useState. This React Hook only works in a Client Component`，必须拆到独立 `'use client'` 文件；② `sanitize-html` 默认会剥掉标题的 `id`，侧边栏锚点全部失效，需在 `allowedAttributes` 放行 `h1~h6: ['id']`；③ `text-accent-red` 在 Tailwind 里不存在，改用任意值 `text-[#d5342a]`。
>
> 线上复验（2026.11.23 晚，阿里云 ECS 47.93.131.117）：`scripts/publish.sh` 发布新构建 → PM2 reload → 服务器上 `BASE_URL=http://127.0.0.1:3000 DATA_DIR=/var/www/community-projects/data node scripts/e2e-detail.mjs` 重跑同样 **ALL_DETAIL_OK**（9 步全过）→ 重新生成演示项目「社区项目站源码」→ Playwright 从公网 IP 截图 `screens/public-detail-desktop.png`、`public-detail-video-desktop.png`、`public-detail-mobile.png`，全部 200、无 console / page 错误；页面断言 `project-layout=2`、`toc__link--top=6`、标题锚点 7 个、`<video>` 1 个、`project-cover=0`（大封面已移除）、`file-name--danger=6`（每行删除按钮）。

## 侧边栏贴边与整包下载排除视频验收记录（2026.11.24）

| 用户要求 | 实现 | 验证 |
| --- | --- | --- |
| 侧边栏往两边移动，给中间部分留下足够的空 | ≥ 80em 宽屏下页头与三栏容器铺满视口（`app/globals.css` 新增 `.doc-page` 与 `.project-layout--rail .project-main`，`app/projects/[id]/page.tsx` 三栏态追加 `doc-page`），左右两栏贴屏幕两侧、中间主体居中并限宽 60rem；< 80em 仍是 1148px 容器两栏 | `scripts/probe-cols.mjs` 四档视口实测：1600 下 cols=`230px 1064px 210px`、`.toc` x=24、`.toc-rail` x=1366 贴右、`.project-main` x=330 w=960 居中；1200 下右栏隐藏、容器回 1148px；390 下单列堆叠 |
| 下载整个项目时，不要把讲解视频下上 | `app/api/projects/[id]/download/route.ts` 整包（未传 files）过滤 `kind='video'`，空结果 400 提示单独勾选，响应头 `X-Excluded-Videos` / `X-Excluded-Bytes`；`components/BatchDownload.tsx` 按钮旁显示「不含 N 个视频文件」、完成后 toast 报告排除情况 | `scripts/e2e-download.mjs` → ALL_DOWNLOAD_OK（zip 内无视频、条目数 = 文件数 - 1、X-Excluded-Videos=1、非法路径 400）；公网实测按钮显示「不含 1 个视频文件」，视频仍可在文件表中单独下载 |

真实坑：① `scripts/e2e-download.mjs` 的 `walk()` 返回的是对象数组 `{abs, rel}`，直接拿对象做正则恒为 false，导致「源（除视频）」数量算错——断言必须用 `f.rel`；② 详情页三栏的 class 断言因为新增 `doc-page` 而失败，同步更新即可。

线上复验（2026.11.24，阿里云 ECS 47.93.131.117）：`scripts/publish.sh` 发布 → 服务器上 `cd /var/www/community-projects && BASE_URL=http://127.0.0.1:3000 DATA_DIR=/var/www/community-projects/data node scripts/e2e-download.mjs` → ALL_DOWNLOAD_OK；公网 1680 视口截图 `screens/public-detail-doc-wide.png`、`public-detail-doc-wide-files.png`（三栏铺满、整包下载不含视频提示、0 console / 0 page 错误）。

## 详情页文档站版式验收记录（2026.11.24）

用户要求"学习 https://sanbu-blog.vercel.app/ai/Agent/Vibe-Coding/algorithm-to-architect/00-roadmap 的设计方式，把这种设计应用于项目详情页"。

| 需求 | 实现 | 验证 |
| --- | --- | --- |
| 文档页头 | `app/projects/[id]/page.tsx` 头部改为 `nav.breadcrumb--doc` + `div.doc-head`（h1 + `p.doc-meta` 元信息行 + 标签）+ `blockquote.doc-callout`（项目简介导语卡）+ 操作按钮 | e2e [3/9] 断言 `breadcrumb--doc` / `doc-title` / `doc-callout` / `doc-meta` |
| 三栏 + 右侧本篇内容 | `div.shell-inner.project-layout.project-layout--rail`：`aside.toc`（本页导航 + 项目信息 + 快捷链接）/ `div.project-main`（README → 讲解视频 → 管理面板 → 文件表）/ `aside.toc-rail`（本篇内容，仅 ≥ 80em）；`tailwind.config.ts` 增 `screens.wide = "80em"` | e2e [3/9] 断言三栏类名与右栏含 README 分级锚点；Playwright 量 `.toc`(230px) / `.project-main` / `.toc-rail`(210px) 的 x/w 与 `gridTemplateColumns = 230px 612px 210px`（1440 视口），1200 视口右栏隐藏 |
| 标题分级目录与 scroll-spy | `lib/render.ts` 的 `renderMarkdownWithToc()` 给标题注入 `id="sec-N"` + `<a class="md-anchor">#</a>`；`components/DocBehaviors.tsx` 用 IntersectionObserver 切换 `toc__link--active`（左右两栏都覆盖） | e2e [3/9] 断言 `md-anchor ≥5`、右栏含 `sec-3`、一级标题进侧边栏、二级标题缩进 `padding-left:30px` |
| 代码块语言标题栏 + 复制 | `lib/render.ts` 新增 `renderCodeBlock()`：`figure.code-block` + `figcaption.code-block__head`（`span.code-block__lang` + `span.code-block__copy`）；复制走 document 级事件委托 + `navigator.clipboard` | e2e [3/9] 断言 `code-block__lang">bash`、`code-block__copy` |
| Markdown 排版重排 | `app/globals.css` 的 `.markdown-body` 全面重排（行高 1.75、h2/h3 间距、链接下划线 offset、表格表头浅紫底、引用浅紫底圆角）+ 新增 `.doc-head/.doc-meta/.doc-callout/.toc-rail/.code-block/.md-anchor` 等组件类 | 目视 `app-detail-head.png`、`app-detail-editor.png` |

- 三套 e2e 全绿：`node scripts/e2e-detail.mjs` → **ALL_DETAIL_OK**（含新增断言），`node scripts/e2e-check.mjs` → **ALL_E2E_OK**，`node scripts/e2e-editing.mjs` → **ALL_EDITING_OK**（无回归）；`npx tsc --noEmit` 与 `npm run build` 通过（18 条路由）。
- 截图 6 张：`screens/app-detail-desktop.png`、`app-detail-head.png`、`app-detail-rail.png`、`app-detail-video.png`、`app-detail-editor.png`、`app-detail-mobile.png`，全部 200、0 console / 0 page 错误。
- 真实踩坑（已修复）：① JSX 里多一个 `</div>` 会让 `aside.toc-rail` 掉到 `.project-layout` 之外，`build` 报 `TS17008: JSX element 'div' has no corresponding closing tag`，而浏览器里表现为三栏只剩两列——用 Playwright 量 `.toc` / `.project-main` / `.toc-rail` 的 `getBoundingClientRect()` 与 `getComputedStyle(.project-layout).gridTemplateColumns` 才能定位；② `sanitize-html` 默认会剥掉 `a` / `span` / `figure` / `figcaption` 上的 `class`，导致 md-anchor 与代码块标题栏消失，需在 `allowedAttributes` 逐标签放行；③ 服务器组件页面不能内联需要 hooks 的组件，删除按钮等必须放在独立 `'use client'` 文件里。

> 线上复验（2026.11.24，阿里云 ECS 47.93.131.117）：`scripts/publish.sh` 发布新构建（18 条路由）→ PM2 reload → 服务器上 `cd /var/www/community-projects && BASE_URL=http://127.0.0.1:3000 DATA_DIR=/var/www/community-projects/data node scripts/e2e-detail.mjs` 重跑同样 **ALL_DETAIL_OK**（9 步全过）→ 重新生成演示项目「社区项目站源码」（id=p_mwtgv7av0o6ctwbi）→ Playwright 从公网 IP 截图 `screens/public-detail-doc-head.png`（文档页头 + 三栏）、`public-detail-doc-rail.png`、`public-detail-doc-editor.png`、`public-detail-doc-video.png`、`public-detail-doc-mobile.png`（390px 单列），全部 200、0 console / 0 page 错误。
>
> 注意：`e2e-*.mjs` 用 `process.cwd()` 解析 `scripts/fixtures`，在服务器上必须 `cd /var/www/community-projects` 后再跑，否则报 `Cannot find module '/root/scripts/e2e-detail.mjs'`。

## 文案清理记录（2026.11.23 晚）

按用户要求删掉已不需要的"本机存储 / 本地演示"类文案：

| 位置 | 删除内容 | 替换为 |
| --- | --- | --- |
| 首页「关于本站」 | 本站运行在你自己的电脑上：数据保存在本地 data/db.json，上传的文件保存在本地 storage/projects/ 目录，不需要外部服务器。 | 集中展示各开发组的项目：注册登录后上传自己的项目，在网页里直接查看代码、Markdown 图文与视频。 |
| 页脚「说明」列 | 本地服务器版 / 数据与文件保存在本机 | 关于本站 / 开发组 |
| 页脚底行 | © 2026 社区项目站 · 本地演示应用，文件保存在本机 storage/ 目录 | © 2026 社区项目站 |
| 上传页 | 文件保存在本机 storage/projects/ 目录，不会上传到外部服务器。 | 上传后即可在网页中查看代码、图文与视频。 |

公网复验：首页 / 上传 / 登录 / 注册 / 组页均无残留文案，截图 screens/public-home-final2-desktop.png。

## 批量下载文件（2026.11.24 追加）

项目详情页的文件表现在每一行前面都有复选框：

- 勾选任意文件后，页面底部出现操作条「已选 N 个文件 · 合计大小 / 取消选择 / 打包下载 ZIP」；
- 点「打包下载 ZIP」由服务端流式打包成 zip 下载，文件名形如 `<项目ID>-Nfiles.zip`；
- 不勾选任何文件时，操作条上的「下载整个项目」可一次打包项目全部文件，但**默认不含视频文件**（讲解视频体积大、打包与下载都慢）：按钮旁会显示「不含 N 个视频文件」，下载完成后的提示里会说明排除了几个视频、多少字节；需要视频请在文件表里单独勾选。

实现：`POST /api/projects/[id]/download`，请求体 `{ "files": ["路径1", "路径2"] }`，空数组表示整包。服务端用 `fflate` 的 `AsyncZipDeflate` 边读边压、通过 `ReadableStream` 输出，不在内存里拼整个 zip；单次最多 500 个文件、合计不超过 2GB，路径不属于该项目或文件已丢失的会被跳过或直接拒绝。整包下载时服务端会先过滤掉 `kind === 'video'` 的文件，过滤后为空则返回 400 提示在文件表中单独勾选，并在响应头 `X-Excluded-Videos` / `X-Excluded-Bytes` 中报告排除情况。

## 邮箱查重（大小写不敏感，2026.11.24 追加）

注册时邮箱统一转成小写后入库，`lib/db.ts` 的 `findUserByEmail` 做大小写不敏感查重：`ADMIN@x.com` 与 `admin@x.com` 视为同一个邮箱，重复注册返回 409 并在邮箱输入框下方红字提示「该邮箱已被注册，请更换邮箱或直接登录」。

按用户要求（2026.11.24）：注册页的邮箱字段**只写「邮箱」**，不再预先写「一个邮箱只能注册一个账号」这类提示，只在邮箱真的被占用时才提示。

## 网页加载优化（2026.11.24）

用户反馈"网页加载缓慢"。定位到两个原因：

1. 开源中文字体 Noto Sans SC 的 404 条 `@font-face`（101 个 unicode-range 子集 × 4 字重）原本全部打进主 CSS，**渲染阻塞**了首屏；
2. `--font-noto-sans-sc` 这个 CSS 变量其实从未定义，导致 `font-family` 整条声明无效——字体根本没生效，却白下载了 128KB。

改造：

- 字体文件与样式从 `app/fonts/` 移到 `public/fonts/`，`components/FontLink.tsx` 用 `<link media="print">` + `useEffect` 翻成 `all` 的方式**异步低优先级加载**，不再阻塞首屏；
- 修正 `--font-display: 'Noto Sans SC', system-ui, sans-serif`（标题真正用上开源中文字体），正文 `--font-body` 改用系统字体栈（`PingFang SC` / `Microsoft YaHei` 等），中文渲染好且不下载额外字节；
- `deploy/nginx.conf` 给 `/fonts/` 加 `expires 1y` + `Cache-Control: public, immutable`。

效果（Playwright 实测）：渲染阻塞的 CSS 从 **450KB 降到 10KB（gzip）**；本地冷加载 477ms → 226ms，热缓存 61ms；字体实际下载 8 个子集约 484KB，但完全不阻塞首屏，文字先用系统字体显示、字体到位后无缝替换。

## 动效与交互反馈（2026.11.23 追加）

用户要求"优化和完善应用，适当增加一些动效"。已实现的动效全部遵循 `prefers-reduced-motion: reduce`（系统开启减少动态效果时自动降级为直接显示）。

| 动效 | 实现 | 说明 |
| --- | --- | --- |
| 操作结果 Toast | `components/Toast.tsx` + `.toast-stack/.toast` | 登录成功、上传完成、封面更新、置顶/取消置顶、删除文件/项目/用户、审核通过/拒绝等都有右上角提示，4 秒自动消失，可手动关闭，`aria-live="polite"` |
| 按钮 Loading | `.btn__spinner` | 所有提交类按钮在请求中显示旋转指示，并保持禁用，避免重复提交 |
| 上传进度条 | `.progress/.progress__bar` + `XMLHttpRequest.upload.onprogress` | 新建项目、追加文件都有真实百分比；服务器处理阶段显示"服务器处理中…" |
| 滚动进入视口 | `components/Reveal.tsx` + `[data-reveal]`/`.stagger` | 区块标题淡入上移，卡片网格按 60ms 递进依次出现 |
| 统计数字滚动 | `components/CountUp.tsx` | 首页四个统计卡进入视口后从 0 数到终值（easeOutCubic 900ms） |
| 详情页目录高亮 / 代码块复制 | `components/DocBehaviors.tsx`（替代 TocSpy） | 滚动到对应章节时左栏「本页导航」与右栏「本篇内容」同时高亮当前节；代码块标题栏「复制」点击后变「已复制」1.6s 还原，支持键盘 Enter / Space |
| 回到顶部 | `components/BackToTop.tsx` | 滚动超过 600px 出现右下角圆形按钮 |
| 微交互 | `.btn:active` / `.project-card:active` 缩放、全局 `focus-visible` 焦点环 | 点击有轻微反馈，键盘导航可见焦点 |

Hero 的标题/描述/按钮/Logo 带按 120/240/360ms 依次淡入。

动效验收记录（2026.11.23）：`npx tsc --noEmit` 与 `npm run build` 通过；`node scripts/e2e-check.mjs`、`node scripts/e2e-editing.mjs`、`node scripts/e2e-detail.mjs` 三套脚本全部通过；截图 `screens/fx-home-desktop.png`（滚动后整页，含统计数字滚动结果）、`screens/fx-upload-desktop.png`、`screens/fx-detail-desktop.png`、`screens/fx-toast-desktop.png`（上传成功 Toast 与进度条实测可见），公网 `screens/public-fx-home-desktop.png`、`public-fx-dashboard-desktop.png`、`public-fx-detail-desktop.png`（0 console / page 错误）。已发布到 47.93.131.117。

## 修复「内容不刷新一下不出现」（2026.11.24）

用户反馈：网站里有的内容要手动刷新一下才出现。

**根因**：首页/分组页的滚动入场动效（`data-reveal` / `.stagger`，CSS 默认 `opacity: 0`，由 IntersectionObserver 加 `is-visible` 后淡入）的观察逻辑写在 `components/Reveal.tsx` 里，而这个组件挂在全局 layout 上、**客户端点链接导航时不会重新挂载**，于是新页面里刚渲染出来的元素从来没被观察过，就一直停在 `opacity: 0`——只有整页刷新（F5）后才生效。

**修复**：

1. `components/Reveal.tsx` 改为监听 `usePathname()`，每次客户端导航后重新扫描并观察新元素；
2. 增加 `MutationObserver` 兜底，`router.refresh()` 在同一路径插入的新节点也会被观察；
3. `app/layout.tsx` 的 `<head>` 里加内联脚本给 `<html>` 加 `reveal-on` 类，CSS 的隐藏规则改成 `html.reveal-on [data-reveal]` 才生效——万一 JS 没加载，内容保持可见，不会再出现"整块内容消失"。

**回归自检**：`node scripts/e2e-reveal.mjs [baseUrl]`（Playwright）会点链接做客户端导航，断言视口内的 `[data-reveal]` / `.stagger` 元素都带上了 `is-visible`，并检查 `html.reveal-on` 与控制台干净。
本地与公网均通过（ALL_REVEAL_OK）；另用「禁用 JavaScript」的浏览器截图确认内容依然完整可见。

## 级联菜单与文件目录联动（2026.11.24 追加）

项目详情页「项目文件」面板的标题行里有一个**级联菜单**（可复用组件 `components/CascadeMenu.tsx`）：点触发器展开根目录，文件夹行向右展开子菜单，可以在里面逐级下钻并直接选中某个目录。选中后右栏文件表、面包屑、文件计数都只显示该目录下的内容，点面包屑的任意一段（或「全部」）返回上级。

> 版式说明：详情页原本左侧还有一栏静态「文件目录」树，2026.11.24 已去掉——级联菜单接管了目录选择，文件面板因此占满中间栏的整个宽度（约 904px），文件表更宽松。

它解决的是「斜着移动鼠标时子菜单被别人抢走」这个经典难题，做法是**安全区 + 四个延迟**：

| 机制 | 取值 | 作用 |
| --- | --- | --- |
| 打开延迟 | 220ms（拖拽时 420ms） | 悬停一行要停够时间才生效，路过不会误开 |
| 安全区 | 从指针上一个位置到子菜单近边两角构成的三角形，宽度取 `min(90px, max(56px, 43% × 父级宽度))` | 斜向移动时即使穿过别的行，那些行也不高亮、不抢子菜单 |
| 安全窗口 | 每 80ms 复检，最多 1200ms | 指针停在安全区里不会卡住，超时后按当前所在行生效 |
| 关闭延迟 | 360ms | 手滑移出菜单不会立刻全关，回来就取消 |

指针一旦进入已打开的子菜单，所有保护立即结束（此时本该由子菜单接管）。

实现要点（详见 `docs/TECH_STACK.md`）：每一级都是 `popover="manual"`，靠 `showPopover()` 进浏览器顶层，所以子菜单永远不会被父级滚动裁切、也不会压在 sticky 页头下，不需要 z-index；定位用 CSS anchor positioning（`position-anchor` + `anchor(right)` + `position-try-fallbacks: flip-inline` 自动翻边），不支持的环境自动退回 JS 按 `getBoundingClientRect()` 放置；进出场用 `@starting-style` + `transition-behavior: allow-discrete`，关闭动画播完才离开顶层。

行高亮完全由 React 状态驱动（`hovered / active / skipped`），**没有用 CSS `:hover`**，否则安全区内被穿过的行还是会亮。

键盘与无障碍：`role="menu"` / `role="menuitem"`，文件夹行带 `aria-haspopup="menu"` 与 `aria-expanded`；方向键在行间移动，`Right` / `Enter` 展开文件夹，`Left` 返回上一级，`Escape` 全关并把焦点还给触发器。

明暗主题走 CSS 变量（`prefers-color-scheme` 与 `[data-theme]` 双路），切换时颜色、边框、阴影约 500ms 交叉淡变；深色是中性灰、不带蓝色调。

安全区的几何计算（点在三角形内用三条边叉积符号判断）放在纯函数 `lib/cascade-geometry.ts`，配 18 项断言的单元测试：`node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/test-cascade-geometry.mjs`。所有计时值集中在 `lib/cascade-timing.ts` 的 `CASCADE_TIMING` 常量里。

调试：默认关闭。需要时在浏览器控制台执行 `window.__CASCADE_DEBUG__ = true` 并派发 `cascade-debug` 事件，或用 `<CascadeMenu debug>`，即可看到安全区三角形（蓝色 16% 填充 + 虚线轮廓）、作用区间与当前计时。

验收自检：`scripts/e2e-cascade.mjs`（75 项断言）本地与公网均 **ALL_CASCADE_OK**，覆盖打开/取消延迟、安全区斜穿、1200ms 安全窗口、360ms 关闭、拖拽 420ms、键盘全流程、几何（子菜单与父行重叠 8px、首行对齐）、目录联动过滤、触摸立即生效、禁用 JS 仍可用、控制台干净。截图 `screens/cascade-{open,nested,safe,debug,root,nojs}-desktop.png`、`screens/browser-{root,src}-desktop.png` 与公网 `screens/public-cascade-*.png`、`screens/public-browser-*.png`。

> 公网慢网络下有一类偶发失败：`picker.click()` 触发的平滑滚动没播完，指针被留在原处、触发器被滚走 → `pointerleave` → 360ms 后菜单自己关了，随后取行盒子拿到 `null`。e2e 里已在点击后补「等滚动停稳 + 把鼠标放回触发器 + 必要时重开」，本地与公网连续多跑稳定。

## 环形卡片（首页「最近上传的项目」区块，2026.11.24 追加）

首页原来的项目卡片网格换成了一段 **WebGL2 环形卡片**：22 张 180×300 的卡片排成一个环，可拖动、可键盘操作，并在两个视图间切换。整段占满 **100vw × 100vh**（`100dvh`）的首屏 hero，网站头部与页面区块依次叠在它上面/后面，标题、切换条、拖动提示、当前卡片与参数面板都叠加在画布上。

| 视图 | 表现 |
| --- | --- |
| **Inside**（默认） | 环朝观众弯，画面中央 3 张完整卡片，左右各 1 张从两侧 160px 的玻璃边缘滑过（带七采样色散与高光） |
| **Outside** | 环反向弯、从正面看，卡片由远及近依次翻面露出背面图片；中间锐利，两侧与远侧按景深逐渐模糊、朝白渐隐 |

交互：拖动一行对一像素，松手按释放速度滑行后吸附到最近一张卡；点按某张卡 760ms 带到正面，**在前置卡上再次点按进入该项目详情页**；`←` / `→` 方向键等价于拖动一格。首次进入视口会播放一次 16 张卡的扫入动效。右下角「参数」按钮展开设置面板（Inside 五项：透视 860 / 玻璃边 160 / 色散 25% / 流速 20% / 圆角 32；Outside 五项：透视 1500 / 景深模糊 14 / 远侧渐隐 50% / 流速 / 圆角），拖动滑块立即生效并停止演示动画，「重置为默认值」恢复初始值。

卡片正面是按卡序号取种子的流体渐变（fBm 3 层 + 两次域扭曲 + 六套调色板轮换），背面是**项目封面图**（`storage/projects/<id>/.meta/cover/`，经 `/api/files/...` 提供，按 `mod(cardId, 封面数)` 循环复用；纹理层与封面数组一一对应，卡 0 对应第一个项目的封面）。无 WebGL2 的环境自动降级为静态渐变卡片网格。

**铺满整屏的做法**：引擎新增 `uScale`（世界→屏幕的整体缩放），只乘在屏幕坐标上——玻璃带宽度与景深半径仍是屏幕像素、剔除仍按世界单位；缩放值 `clamp(画布高 / 760, 0.7, 1.5)`，1440×1000 下为 1.316（卡片 237×395，仍正好 5 张可见）。玻璃带宽度按画布宽封顶 `min(rim, 宽 × 0.2)`，避免手机竖屏时 160px 玻璃带吃掉大半个画面。样式类 `.ring-hero` / `.ring--hero` 在 `app/globals.css` 的「环形卡片：整屏 hero 变体」段。

实现：`lib/ring/shaders.ts`（两趟 GLSL ES 3.00 着色器 + 六套调色板）、`lib/ring/engine.ts`（与 React 解耦的渲染引擎：几何/投影/补间/命中测试/拖拽）、`components/RingCards.tsx`（React 外壳：生命周期、指针与键盘、参数面板、降级）。样式在 `app/globals.css` 的「环形卡片」段。`prefers-reduced-motion` 下关闭流场与翻牌、切换瞬切、滑动 ≤200ms。

自检截图：`screens/hero-{inside,outside,outside-drag,panel}-desktop.png`、`screens/hero-mobile-*.png`、`screens/ring4-{inside,outside,outside-drag,inside-drag,panel}-desktop.png`。

## 首页开发组卡片书本开合影效果（2026.11.24 追加）

首页「三个开发组」的三张卡片，静止时和普通项目卡片完全一样，**鼠标悬停（或键盘 Tab 聚焦、触摸设备按下）时像一本小书绕左侧装订边翻开；触摸设备抬手后正常进入该开发组页**。

| 参数 | 取值 |
| --- | --- |
| 样式 | Default：静止态与普通产品卡一致，只有 hover 才看出是书 |
| 强度 | book，满角 A = 42deg |
| 页数 | 4（加上封面与背板共 6 层） |
| 装订边 | 左 |
| 触发 | hover（键盘 focus、触摸 press 等价） |
| 阴影 | 来自上方，强度 normal |
| 圆角 | 设计令牌（卡片 16px、书页 8px） |
| 动效手感 | default |
| 减弱动效 | 只做 2px 小上浮，不旋转 |

层级与角度：封面 `n=0` 旋转满角，第 `n` 页角度 = `A×0.7^n`（实测 42.00° / 29.40° / 20.58° / 14.41° / 10.08°），背板永不动；Z 抬高 `(N+1-n)×0.6px`；展开错峰 `28ms×n`、收起反向错峰 `28ms×(N-n)`；页阴影透明度 `= clamp(相邻层角度差/6,0,1)×max(0,1-角度差/30)`。

实现：`components/GroupBookCard.tsx`（服务端组件，无 `use client`，全部由 CSS 过渡驱动，角度/层级/延迟/shadow 由模块级纯函数算成 CSS 变量）+ `app/globals.css` 的 `.book-card*` 43 条规则（`perspective:1100px` + `perspective-origin:30% 50%`，静止 `rotateY(0)` → 展开 `rotateY(var(--ao))`）。项目里没有弹簧库，按规格允许的降级方案改用 CSS 过渡 `420ms cubic-bezier(0.3,1.2,0.5,1)`，无 rAF 循环。

自检：`shot-book.mjs` → **ALL_BOOK_OK**，截图 `screens/book-{rest,hover-first,hover-third,focus,mobile,reduced-motion}.png`，另有改动前基线 `book-BEFORE-rest.png` 用于对比静止态。

## 首页第一屏 ShapeWaves WebGPU 背景（2026.11.24 追加）

首页第一屏（hero）的背景层换成 React Bits 的 **ShapeWaves** 波浪点阵，原来的标题「一个社区，任何可能。」、副标题、「浏览开发组」「注册账号」两个按钮、4 个合作机构 Logo 占位全部留在原位，没有被遮挡也没有被改动。

| 参数 | 取值 |
| --- | --- |
| 形状 | `shapes="mixed"`（暗带三角形 / 中带圆形 / 亮带方形，按噪声自动分带） |
| 点阵 | `cellSize=10`、`dotSize=0.75` |
| 配色 | 点 `#8b6df8`、悬停高亮 `#ffffff`、底色 `#33254f`（沿用本站紫色系） |
| 噪声 | `scale=1.15`、`contrast=1`、`brightness=0.4`、`fade=0.3` |
| 交互 | 鼠标移动与点击产生涟漪（`splashRadius=40`、`splashStrength=0.4`）、`glow=0.4` |
| 入场 | 1.6s 开场动画（`intro`、`introDuration=1.6`），`prefers-reduced-motion: reduce` 时不播放 |

### 为什么没有装官方的 vgpu 包

官方 `vgpu` 就是 React Bits 这类 WebGPU 组件的运行时，但实测 `npm i vgpu@0.6.0` 在干净目录会装入 **99MB node_modules**：`webgpu` 原生绑定 68M、`@modelcontextprotocol/server` 7.6M、`zod` 8.1M，还有 pixelmatch、wgpu-matrix、`@vgpu/adapter-node` 等，其中 `webgpu` 与 `@vgpu/adapter-node` 带 postinstall 编译脚本。这些绝大部分只有 Node CLI 用得上，对一个纯前端背景动画是纯浪费，也会拖慢 ECS 上每次发布的 `npm install --omit=dev`。

因此改为**按同一调用约定自写最小封装 `lib/vgpu.ts`**（约 595 行，零新增依赖），只实现组件真正用到的 8 个函数：`init` / `surface` / `target` / `uniforms` / `storage` / `sampler` / `effect` / `frame`。逐条对着 vgpu 的 dist 源码核对过语义：`effect()` 在源码没有 `@vertex` 时自动拼上全屏三角形顶点阶段；uniform 布局用正则从 WGSL `struct Params{...}` 推导；绑定组按 WGSL 里声明的**名字**匹配 set 对象，并用 WeakMap 资源 id 做 key 缓存，资源没变就不重建绑定组（组件每帧都要 `params.set`，不能每帧建绑定组）；WebGPU 常量在文件内自持，绕开 TS 5.9 的 lib.dom 不含 WebGPU 类型的问题。

### 降级与实现约束

- 浏览器没有 WebGPU（或 `requestAdapter()` 返回 null）时组件自己捕获异常，渲染 `data-ready="false"`、`data-error="WebGPU 适配器获取失败（requestAdapter 返回 null）"`，画布 opacity 保持 0；`.hero` 原有的紫色渐变保留作兜底，标题与按钮的位置和文字完全不变。
- `app/page.tsx` 里删掉了原来整块 `.hero__icons`（3 个 blob + 6 个浮动图标），换成 `<div className="hero-waves">`；`app/globals.css` 新增 `.hero--waves`（`min-height: calc(100vh - 72px)` + flex 居中）、`.hero-waves`（`absolute inset-0 z-0`）、标题 `text-shadow`、`@supports (height:100svh)` 与移动端降级。
- **不能给服务端组件页面传事件处理器**：一开始给 `app/page.tsx` 的 `<ShapeWaves onError={...}>` 传了箭头函数，首页直接 500，报 `Error: Event handlers cannot be passed to Client Component props`（Next 15 限制）。已移除，改成组件内部用 `data-error` 属性暴露降级原因。

### 自检

`shot-waves.mjs`（在 `C:\Users\atom2\.dsh\skills\copycat\scripts\` 下）→ **ALL_WAVES_OK**，截图 `screens/app-hero-waves-{webgpu,fallback,mobile}.png`。三个场景都断言：画布铺满 hero、hero 高 ≥ 800px（视口 900）、首屏文案含「一个社区，任何可能。」、0 console / page 错误。

> **WebGPU 只在安全上下文开放（HTTPS 或 localhost）**——这是 2026.11.24 公网「没有 ShapeWaves」的真正原因：`http://IP` 下 `navigator.gpu` 根本不存在，组件按设计走紫色渐变兜底，并不是部署漏文件（服务器三个文件都在、`app/page.tsx` 仍在用、`.next` 也是新构建）。解决办法是给服务器 IP 签证书让 `https://IP` 成为合法 HTTPS，步骤与坑见 [docs/DEPLOY.md](docs/DEPLOY.md) 的「备案没下来、又想先用 HTTPS 看效果：给服务器 IP 签证书」。

> **公网复验（2026.11.24 晚）**：`node shot-waves-public.mjs https://47.93.131.117` → **ALL_WAVES_PUBLIC_OK**——`isSecureContext=true`、`navigator.gpu` 存在、`data-ready=true`、opacity=1、画布 1440×900（桌面）/ 390×712（移动）、hero 满屏 900、末屏 CTA 与页脚本屏（页脚 381px）、0 console / 0 page 错误；截图 `screens/public-waves-webgpu-1440x900.png`、`public-waves-mobile-390x844.png`。HTTPS 与 HTTP 两种方式用真实浏览器登录都成功（HTTPS 下 cookie 为 `Secure; HttpOnly; SameSite=lax`，HTTP 下不带 `Secure`），服务器上四套 e2e 全绿。

> 本机跑 WebGPU 的注意点：Playwright 自带的 Chromium 与 `channel:'chromium'` 的 `requestAdapter()` 都返回 null，只有 **Edge（`channel:'msedge'`）+ `--enable-unsafe-webgpu --use-webgpu-adapter=swiftshader --enable-features=Vulkan,WebGPU`** 能拿到软件适配器；另外 `about:blank` 上 `isSecureContext=false`、`navigator.gpu` 根本不暴露，必须先跳到 `http://127.0.0.1:3000/`（localhost 属于 potentially trustworthy origin）才能测。

## 首页整屏面板与滚轮切屏（2026.11.24 追加，2026.12.08 改为邻近吸附）

首页是「几个大屏」，每屏内容垂直居中铺满视口；桌面端滚动时靠近某一屏边缘会吸附对齐，滚到两屏之间则**允许停在中间态**（不再强制「要么第一屏、要么第二屏」）。

| 面板 | 锚点 | 内容 |
| --- | --- | --- |
| 第 1 屏 | `#top` | 第一屏 hero（ShapeWaves WebGPU 波浪背景 + 主标题 + 按钮 + 合作机构 Logo 占位） |
| 第 2 屏 | `#groups` | 三个开发组入口卡片 |
| 第 3 屏 | `#latest` | 环形卡片两视图（见上一节） |
| 第 4 屏 | `#start` | 深色 CTA「上传你的第一个项目」 + 页脚（同一屏显示） |

- **第 2 屏卡片尺寸（2026.12.08 微调）**：三张卡仍等大并居中占主视觉，但卡片组最大宽收为 1300px，桌面行高改为 `minmax(520px, calc(100svh - 96px))`；1440×900 实测单卡 417×804（原先约 435×852），上下留白更舒展。
- **实现方式：纯 CSS scroll-snap，没有写任何 JS 滚动逻辑。** 首页 5 个 `<section>` 加 `panel` 类并包进一个 `<div className="page-panels">`，`app/globals.css` 新增「首页整屏面板」段。
- 只在 `@media (min-width: 48em) and (min-height: 50em)`（桌面且视口够高）下开启：`html:has(.page-panels) { scroll-snap-type: y proximity; scroll-padding-top: 0 }`，`.page-panels > .panel { min-height: 100vh; scroll-snap-align: start; display: flex; flex-direction: column; justify-content: center }`。**2026.12.08 起由 `mandatory` + `scroll-snap-stop: always` 改为 `proximity` 且移除 `always`**：靠近边缘才吸附，中间位置自然停留，允许两屏之间的过渡态。窄屏 / 矮视口自动退化成普通滚动。
- 首屏 hero 里加了 `<a className="scroll-hint" href="#groups">`（鼠标图标 + 滚轮动画 + 「滚动切换下一屏」文案）提示可以滚轮切换；`prefers-reduced-motion: reduce` 时关掉滚轮动画并 `scroll-snap-type: none`。
- 原第 2 屏「关于本站 / 认识社区」区块已按用户要求整块删除（含四张统计卡），首页现在是四屏；连带清理了 4 处失效的 `#about` 锚点（页头导航卡删掉「认识社区」项、页脚两处改指 `/#top`、首屏滚轮提示改指 `#groups`）。
- **末屏 CTA 与页脚本屏**：CTA 高度不是写死的，而是「视口高 - 页脚实际高」。页脚是响应式的（实测桌面 381px、平板竖屏 685px、手机 1009px），写死像素会在某个宽度把页脚挤出屏外，因此用 `components/FooterSpacer.tsx`（`'use client'`，ResizeObserver 实测 `.site-footer` 并写入 CSS 变量 `--footer-h`）+ `app/globals.css` 的 `min-height: max(12rem, calc(100vh - var(--footer-h, 24rem)))`；JS 不可用时退回 24rem。

### 三个关键约束（改动首页前必读）

1. **必须用 `html:has(.page-panels)` 而不是全局 `html`**——全局开 `proximity` 也会影响项目详情页、分组页、登录页等非整屏页面的滚动手感；`mandatory` 更会把内容比一屏长的页面拽住、滚不动。
2. **必须给 `.site-footer` 单独设 `scroll-snap-align: end`**——否则末屏与页脚之间的吸附位置异常，可能影响页脚滚动到底。
3. **`.page-panels > .panel.ring-hero { display: block }`**——环形卡片那屏的子元素全是绝对定位，不能被面板默认的 flex 布局影响。

### 踩坑

- 全局 `scroll-padding-top: 96px`（为固定头部留位）会让每次吸附后视口顶部露出上一屏 96px 边条 → 面板页内 `scroll-padding-top: 0`。
- `.ring-hero` 原有 `scroll-margin-top: -96px`（为 `#latest` 锚点抵消 scroll-padding）在面板页会让它吸附到 `3000 + 96` → 面板页内 `html:has(.page-panels) .ring-hero { scroll-margin-top: 0 }`。
- 「返回顶部」按钮（`fixed bottom-6 right-6 z-40`）会盖住环形卡片工具条右端的「参数」按钮（工具条只有 `z-10`），Playwright 报 `<button class="back-top"> intercepts pointer events` → `components/RingCards.tsx` 里加第三个 IntersectionObserver，进出视口时 `document.body.classList.toggle('ring-hero-visible')`，`globals.css` 用 `body.ring-hero-visible .back-top { @apply bottom-[6.5rem] }` 把按钮抬到工具条上方。
- 截图脚本里 Playwright 的 `click` 会触发 `scroll-behavior: smooth`（页面滚走 771px，面板测量全偏）→ 先记录 `heroDocTop`，截图前 `window.scrollTo({ top, behavior: 'instant' })` 回去。

### 自检

`shot-panels.mjs`（在 `C:\Users\atom2\.dsh\skills\copycat\scripts\` 下）→ **panels done, errors: 0, bad: 0**，截图 `screens/panels-*.png`。断言：面板数量与顺序、除末屏外每屏都占满视口、面板首尾相接无缝隙、**滚轮每滚一次正好切一屏（1000 → 2000 → 3000）**、顺序经过 groups → latest → start 不跳屏、滚到最底部能看到完整页脚、1280×800 仍开启 snap、1440×620 矮视口自动关闭 snap 且仍能滚动、手机 390×844 不开 snap、`REDUCED=1` 全关、环形卡片画布位置正常、无 console / page 错误。

## 顶部导航换成 CardNav（React Bits，2026.11.24 追加）

全站顶部导航从原来的「固定白条 + 横向菜单 + 汉堡」换成 React Bits 的 **CardNav**：一条毛玻璃圆角横条，
点左下的汉堡后向下展开若干卡片，每张卡片内放分组链接。
导航形态在同一日内经历「原站点导航 → CardNav → GooeyNav → CardNav」：GooeyNav（WebGL2 药丸 + 液滴）版本
已按用户要求换回 CardNav，`components/GooeyNav.tsx` 与 `components/gooey-nav.css` 已删除。

- **组件**：`components/CardNav.tsx`（源码的 TypeScript 移植，约 560 行）+ `components/card-nav.css`（源码 CSS 原样 + 末尾「本站适配」段）。行为、类名、弹簧动画曲线全部与源码一致。
- **形状按源码默认值**：`--cn-bar: 60px` / `--cn-inset: 8px` / `--cn-radius: 18px` / `--cn-logo: 24px`，`cardHeight=150`。`.site-top` 只做 fixed 定位外壳并加 `padding-top: 12px`，让 60px 的磨砂圆角条浮在视口顶部（60 + 12 = 72px，与 `.hero.hero--waves` 的 `calc(100vh - 72px)` 和各处 `rootMargin -72px` 对齐）；`.site-top__inner` 高 60px。
- **四张卡**（2026.11.25 按用户要求重排）：**Home**（首页 `/` + 关于我们 `/about`）、**开发组**（项目组 `/groups/project`、研发组 `/groups/rd`、设计组 `/groups/design`）、**项目**（已登录：上传项目 `/upload` + 我的项目 `/dashboard` + 仅管理员 管理后台 `/admin`；未登录：最新项目 `/#latest`）、**账号**（未登录：登录 `/login` + 注册 `/register`；已登录：退出登录）。「关于我们」是独立页 `app/about/page.tsx`（社区介绍 + 三个开发组卡片 + 团队成员，成员内容待补充）。
- **CTA**：未登录「登录」`/login`，已登录「我的项目」`/dashboard`（文案与目的地一致；管理员另有「项目」卡里的「管理后台」`/admin`）。
- **换肤手法（不碰组件就能换配色）**：源码把 `--cn-panel` 等 16 个令牌内联写在根元素上、靠 CSS 继承传给面板，`card-nav.css` 在 `.card-nav__panel` 上直接写同名属性——「直接应用的声明胜过继承值」——即可覆盖内联令牌。
- **顶栏透明度（2026.11.24 追加）**：用户要求「导航页稍微透明一点」，`.card-nav__panel` 的 `--cn-panel` 从 `rgba(255,255,255,.9)` 调到 **`rgba(255,255,255,.72)`**，能透出深色 hero 的紫调；同时 `--cn-highlight` `.9 → .5`（顶部高光太亮会显得不透明）、`--cn-edge` `.22 → .3`（更透明后描边要更明显才勾得出圆角轮廓）、`--cn-shadow` 加深到 `0 16px 34px -14px rgba(74,53,116,.34)`（保证浮起层次）。`--cn-blur` 仍是源码 `blur(20px) saturate(1.6)`，未动。**验证时注意：`shot-mobile.mjs` 与 `shot-cardnav.mjs` 读的是环境变量 `BASE`，不是 `BASE_URL`**（写错会静默打到本地服务；`e2e-*.mjs` 才读 `BASE_URL`）。
- **删掉的旧样式**：`app/globals.css` 顶部导航段只保留 `.site-top`（纯 fixed 定位 + 12px 上内边距）、`.site-top__inner`（flex + `height:60px`）、`.site-top__name`、`.site-logo__mark`（后者被 `components/SiteFooter.tsx` 复用）。

### 与源码的差异

1. `import` 改 `./card-nav.css`；
2. props 补 TypeScript 类型（`CardNavProps` / `CardNavItem` / `CardNavCta` / `CardNavLink`）；
3. **新增 `linkComponent`**（传 Next `Link` 保持客户端导航），并用 `renderAnchor(target, extra, children)` 分成两条独立 JSX 分支，而不是动态 Tag（动态 Tag 会触发 union 类型的 TS2322 / TS2367）；
4. `useLayoutEffect` 换成同构版本 `typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect`，避免 SSR 警告；
5. **删除 `SiteHeader.tsx` 里对 `--cn-bar` / `--cn-inset` / `--cn-radius` 的内联覆盖**，让三个令牌回到源码默认值，形状才与提示词一致。

### 关键约束

1. **`data-shown` 与 `data-open` 不同步移除**：关闭时 `data-open` / `aria-expanded` 立即失效、焦点还给汉堡，但 `data-shown` 要等弹簧高度动画播完（约 900ms）才移除。自动化断言要查 `data-open`，或对 `data-shown` 用 `waitForFunction` 轮询。
2. **React 19 不再在 DOM 上暴露 `__react*` 属性**（`window.next` 也是 undefined），「等 `__react` 出现再点」的 hydrate 探测法会永久超时。可靠信号是引擎 effect 已把面板高度写进行内样式：`document.querySelector(".card-nav__panel")?.style.height` 非空即已 hydrate。
3. **顶栏合计 72px 是硬约定**：`.hero.hero--waves { min-height: calc(100vh - 72px) }` 依赖它。视觉条 60px + `.site-top` 的 12px 上内边距 = 72px，改任一项都要同步改 hero。
4. **本地起服务**：MSYS 下 `nohup npm start` 会报 `%1 is not a valid Win32 application` 且服务根本没重启；用 `powershell -Command "Get-NetTCPConnection -LocalPort 3000 -State Listen | … Stop-Process"` 杀进程，再 `(PORT=3000 nohup node node_modules/next/dist/bin/next start -p 3000 &)`。重启后核对 curl 到的 chunk 名与磁盘一致，否则 React 不 hydrate、菜单点不开。

### 自检

`shot-cardnav.mjs`（在 `C:\Users\atom2\.dsh\skills\copycat\scripts\`，支持 `BASE` / `OUT` / `PREFIX` / `PASSWORD`）→ **SHOT_CARDNAV_OK**，13 项断言全过、0 console / page 错误。
断言覆盖：菜单可展开且卡片渲染、卡片 4 张、未登录 CTA 为「登录」、Escape 与点击外部可关闭（查 `data-open`）、logo 指向 `/`、已登录含上传项目 / 管理后台 / 退出登录、已登录 CTA 为我的项目、窄屏 `data-narrow` 置位且卡片 `flex-direction=column`、点卡片链接可客户端导航到分组页。
截图 `screens/cardnav-*.png`（本地 9 张）与 `screens/public-cardnav-*.png`（公网 9 张）。

复验：六套 e2e 全绿（ALL_E2E_OK / ALL_EDITING_OK / ALL_DETAIL_OK / ALL_DOWNLOAD_OK / ALL_REVEAL_OK / ALL_CASCADE_OK）；本地与公网 `scripts/shot-mobile.mjs` 均 **ALL_MOBILE_OK（102 项）**，其中 `[nav @ 390] 顶栏高 60px、溢出 false`。

## 移动端适配（2026.11.24 追加）

用户要求（原文）「做移动端适配」。先建摸底脚本把问题量化，再逐项修，最后用同一脚本验收。

**摸底脚本**：`scripts/shot-mobile.mjs`，4 个手机视口（390×844 / 375×667 / 414×896 / 360×800）× 8 个页面（首页 / 分组页 / 详情页 / 登录 / 注册 / 上传 / 我的项目 / 管理后台，后三者用 admin 登录）+ 导航展开态 + 详情页级联展开态，每页断言三类：无横向滚动、无元素超出视口、可见按钮与链接高度 ≥ 32px；顺带 fullPage 截图。

**首跑结果**：55 项 ok / 47 项 FAIL、0 console / page 错误。问题分两类。

### 修掉的真问题

| # | 问题 | 根因 | 修法 |
| --- | --- | --- | --- |
| 1 | 文件表「操作」列整列被裁掉，390 视口下表格 right=443 | `.repo-panel { @apply card overflow-hidden }` 裁掉 min-content 超宽的表格；5 列各 20px 左右内边距共 200px，再加 `whitespace-nowrap` 的徽章 | 新增通用包裹类 `.table-scroll`（`overflow-x:auto` + `overscroll-behavior-x: contain`），四张表（详情页 FileBrowser、我的项目、管理后台两张、上传预览）各包一层 |
| 2 | 同样被裁的还有 `.admin-table`（6 列） | 同上 | 同样包 `.table-scroll` |
| 3 | 窄屏下列太挤 | 5 列在 360px 下放不下 | 窄屏（<48em）`.file-table th/td` 内边距 px-5 → px-3；隐藏「类型」列（文件图标已能表达类型）；隐藏与文件名重复的「查看」链接（文件名本身就是指向 blob 的链接）；操作列改 `flex-nowrap`；6 列的「我的项目 / 项目管理」表隐藏「更新时间」列 |
| 4 | 导航链接触控高度不足（CardNav 源码 `.card-nav__link { padding: 3px 0 }` 只有 25px 高，手机点不准） | `card-nav.css` 末尾 `.card-nav[data-narrow] .card-nav__link` 与 `@media (pointer: coarse)` 双路把链接抬到 38px |
| 5 | 表格里的行内链接 20px、面包屑 20px、代码块「复制」24px、页脚「返回顶部」16px | 这些元素自身没有高度，只有行高 | `.file-name` / `.repo-crumbs__item` / `.breadcrumb a`（窄屏）/ `.code-block__copy` / `.site-footer__bottom a` 统一补 `min-height: 32px`，`span` 形态的补 `display:inline-flex` |
| 6 | 输入框与按钮偏小 | 32px 目标 | 窄屏 `.input` 抬到 44px、`.btn` `min-height:44px`、`.card.p-7` 收紧内边距 |

### 明确不动的（判定为非问题）

- 代码块在 360 视口下 right=372：其祖先 `<code>` 是 `overflow-x:auto` 的合法横向滚动容器，不是溢出。
- README 里的 Markdown 表格在 360 下宽 278px，放得下。
- `.ring__front a`（环形卡片的可访问性兜底链接）与段落内的行内链接：跟随正文排版，整卡由 canvas 手势接管，不算触控目标。

### 关键教训

1. **Tailwind 3.4 没扩展 `minHeight` 刻度，`min-h-*` 不是合法工具类，`@apply min-h-8` 会静默失效**——本轮第一版写了 `@apply min-h-8`，build 不报错、CSS 里什么都没有，触控目标一项都没变。涉及 `min-height` 的规则必须写原生 CSS。
2. 溢出审计不能只看元素自身的 `overflowX`，要沿父链找 `overflow-x: auto/scroll` 的祖先，否则合法横向滚动容器里的表格与代码块会被大量误报。
3. `inline-flex` 的子元素作为 flex item 会被 blockification 成 `flex`，读到的计算样式是 `flex` 而非 `inline-flex`，属正常现象。

**验收**：修完后本地与公网各跑一次 `node scripts/shot-mobile.mjs`（公网加 `BASE=http://47.93.131.117 PREFIX=public-`）→ **ALL_MOBILE_OK，102 项断言全过、0 FAIL**；六套旧 e2e 无回归（ALL_E2E_OK / ALL_EDITING_OK / ALL_DETAIL_OK / ALL_DOWNLOAD_OK / ALL_REVEAL_OK / ALL_CASCADE_OK）。截图 `screens/mobile-*.png`（34 张本地 + 公网同套）与 `screens/public-mobile-{detail,cascade}-390.png`。

## 全站按钮实体材质（2026.11.24 追加）

用户要求（原文）「把所有按钮做成这种有手感的」，并附完整规格：五档变体 primary / secondary / tertiary / ghost / text；冷静精确风格、只用中性灰、光从正上方；五层材质；三条硬约束（所有 inset 写在按钮自己的 `box-shadow` 里且位于落影之前、静止与按下保持相同层数 inset、长度全部用 `u = 标签字号 / 14` 的倍数）；悬停 / 按下 / focus-visible / disabled 状态与 120 / 140 / 160ms 计时。

**没有新增任何 React 组件。** 站点按钮本来就是 `app/globals.css` 里的 `.btn` 类体系（被 `<a>` / `<button>` / `<Link>` 直接用），按规格「通过既有 variant 与 token 体系改造、保持 API 与可访问性不变」执行，只改 CSS，一个 class 名都没动。

### 五档变体

| 变体 | 面（180° 渐变，上亮下暗） | 边 1px | 字 |
| --- | --- | --- | --- |
| primary | `#404859 → #273042` | `#12161f` | 白 + `0 -1px 0 rgba(0,0,0,.28)` |
| secondary | `#FFFFFF → #F4F5F7` | `rgba(15,23,42,.14)` | 深灰 `#273042` |
| tertiary | `#F3F4F6 → #E7E9EC` | `rgba(15,23,42,.1)` | 深灰 |
| ghost | 无（悬停一层 `rgba(15,23,42,.06)`，按下凹井） | — | 深灰 |
| text | 无（灰字 + 细下划线 + 悬停右移箭头） | — | `#4b5563` → `#273042` |
| danger（保留） | 白底红字红边，悬停面翻红 `#d5342a → #b4261d` | `#8f1d16` | 红 / 悬停白 |

`.btn--light`（深色 hero 上在用）保留类名，材质改成白键、与 secondary 同值。

### 五层材质与三条硬约束

填色变体共用同一套令牌，只改取值：`--btn-face-top/bottom`（面）、`--btn-edge`（边）、`--btn-hi`（顶部高光 `inset 0 1px 0 白`）、`--btn-shade`（底部暗边 `inset 0 -1px 0 黑`）、`--btn-contact` + `--btn-lift`（双层落影 `0 1px 2px` + `0 4px 10px -3px`）。基类默认值即 primary，变体只写几行覆写。

- **inset 必须写在按钮自己的 `box-shadow` 里、位于落影之前**：inset 按「外圆角减边框」的内圆角绘制，与按钮圆角天然对齐；伪元素是独立矩形，圆角会对不上。
- **静止与按下保持相同层数的 inset**（不足补 `inset 0 0 0 transparent`），阴影才是过渡而非跳变。ghost 同理给 4 条透明阴影占位。
- **长度全部是 u 的倍数**：`--btn-u: calc(var(--btn-label)/14)`，高度 `calc(40*var(--btn-u))`、内边距 `0 calc(18*var(--btn-u))`、圆角 `calc(10*var(--btn-u))`、边框 `calc(1*var(--btn-u))`、1px 按压位移、每个阴影的偏移 / 模糊 / 扩散。改 `--btn-label` 就整体缩放：md 14px → 高 40 / 圆角 10；lg 16px → 高 45.7 / 圆角 11.4 / 悬浮投影 `0 4.57px 11.43px -3.43px`；sm 13px → 37.14；xs 12px → 34.28。

### 状态

悬停 = 面提亮一档 + 投影长到 `0 8px 16px -5px`；按下 = `translateY(1px)` + 渐变翻转（上暗下亮）+ 外影塌缩到 `0 1px 1px` + 顶部高光翻成 `inset 0 1px 2px 黑`，浅色面额外保留 `0 1px 0 rgba(255,255,255,.9)` 一条白线（像按键压进纸里）。计时：位移 120ms / 阴影 140ms / 颜色 160ms。禁用与键盘焦点沿用站内既有约定（`opacity .6` + `cursor-not-allowed`；全局 `ring-2 ring-primary ring-offset-2`）。

### 三个真问题

1. **既有的 `.active:scale-[0.97]` 会覆盖按压下沉**：`app/globals.css` 原第 767 行有一条 `.btn:not([disabled]):active { @apply scale-[0.97]; }`，特异性与按压规则相同但更靠后，把 `translateY` 覆盖成缩放（实测 `matrix(0.97,0,0,0.97,0,0)`）。已删除并注明按压下沉由按钮段负责。
2. **tailwind v3 的 purge 会连 `@layer components` 里的自定义规则一起删**：`.btn--tertiary` / `.btn--text` / `.btn--lg` / `.btn__icon` 四条规则在 `npm run build` 后从产物 CSS 里整条消失（`tsc` 与 build 都通过、无任何报错），页面退回 `.btn` 基类默认值。修复是在 `tailwind.config.ts` 加 `safelist`。**教训：本项目新增任何未在页面中出现过的 class，都必须同时登记 safelist。**
3. 自检脚本 6 处断言因 Chrome 序列化差异误报（`180deg` 省略、`rgba(255,255,255,1)` 变 `rgb(255,255,255)`、ghost 悬停读错属性、`:focus-visible` 无法程序化触发、lg 圆角返回 `11.4286px` 完整精度、按下内阴影「颜色在前」），已全部修正。

### 验收

`node shot-tactile-buttons.mjs http://127.0.0.1:3000`（脚本在 `C:\Users\atom2\.dsh\skills\copycat\scripts\`，用法 `node shot-tactile-buttons.mjs [baseUrl]`）：在 /login 注入 10 个按钮测试台，逐个读 `getComputedStyle` 断言五层材质各值 / 悬停 / 按下 / inset 层数守恒 / ghost 与 text / u 缩放 / 禁用 / 焦点约定 → **ALL_TACTILE_OK（33 项断言全过）**，16 张截图 `screens/btn-tactile-*.png`。四套 e2e 无回归：ALL_E2E_OK / ALL_EDITING_OK / ALL_DETAIL_OK / ALL_DOWNLOAD_OK。

## 主按钮颜色改成站点主色紫（2026.11.24 追加）

用户要求「改一下按钮颜色，不要黑色，和整个网页主颜色适配」。

**问题**：`.btn--primary`（全站 17 处主按钮：首页 hero 的「浏览开发组」与「注册账号」、分组页「上传项目」、登录/注册页提交、上传页提交、我的项目页「上传项目」、管理后台「同意」「通过」、项目编辑器的「添加标签」「保存」、文件表「打包下载 ZIP」、视频播放器按钮、导航 CTA 等）用的是深灰近黑渐变 `#404859 → #273042`、描边 `#12161f`，和站点紫色系（`--color-primary #7b5fe2`、`--color-link #503281`、`--color-purple-700 #4a3574`）完全脱节。

**做法**：只改 `app/globals.css` 里的取值，不动 `.btn` 的类体系、结构、尺寸与全部状态逻辑（符合上一轮「通过既有 variant 与 token 体系改造，不新增组件」的约定）。改动两处——`.btn` 基类的默认材质取值与 `.btn--primary` 变体覆写，两者原本就是同一组 slate 值，现在同步换成同一组紫值：

| 令牌 | 改前（近黑 slate） | 改后（站点主色紫） |
| --- | --- | --- |
| `--btn-face-top` / `--btn-face-bottom` | `#404859` / `#273042` | `#8b6df8` / `#503281` |
| `--btn-face-top-hover` / `--btn-face-bottom-hover` | `#4b5566` / `#2f3b4e` | `#9b7dfb` / `#5b3a91` |
| `--btn-edge` / `--btn-edge-hover` | `#12161f` | `#4a3574` |
| `--btn-ink` | `#ffffff` | `#ffffff`（不变） |
| `--btn-ink-shadow` | `0 -1px 0 rgba(0,0,0,.28)` | `0 -1px 0 rgba(51,37,79,.35)` |
| `--btn-hi` / `--btn-shade` / `--btn-hi-press` | 18% 白 / 22% 黑 / 40% 黑 | 22% 白 / 28% 深紫 / 42% 深紫 |
| `--btn-contact` / `--btn-lift` | `rgba(15,23,42,.18)` / `rgba(15,23,42,.28)` | `rgba(74,53,116,.22)` / `rgba(74,53,116,.3)` |

**配色来源**：`#8b6df8` 是 `--color-primary-hover`、`#503281` 是 `--color-link`、`#4a3574` 是 `--color-purple-700`、阴影统一用 `#33254f`（`--color-purple-800`）与 `#4a3574` 的透明度变体——全部取自站点既有令牌，不引入新颜色。

**验收**：`npx tsc --noEmit` 干净、`npm run build` 成功；Playwright 读计算样式确认本地与公网一致——静止 `linear-gradient(rgb(139,109,248), rgb(80,50,129))` + 描边 `rgb(74,53,116)` + 白字，悬停提亮为 `linear-gradient(rgb(155,125,251), rgb(91,58,145))`，五层材质与按压逻辑不变；六套 e2e 全绿（ALL_E2E_OK / ALL_EDITING_OK / ALL_DETAIL_OK / ALL_DOWNLOAD_OK / ALL_REVEAL_OK / ALL_CASCADE_OK）；本地与公网 `scripts/shot-mobile.mjs` 均 ALL_MOBILE_OK（102 项）；截图 `screens/btn-{home,login,groups}-desktop.png` 目视确认 hero 主按钮为紫色渐变、导航 CTA「登录」为紫色药丸。已发布 47.93.131.117。

## 登录 / 注册页：文字缩小 + 全部居中（2026.11.25 追加）

用户要求“登录页文字缩小，然后登录/注册按钮和上方的文字居中，保证登录/注册按钮位置相同”。变更：

| 项 | 改动 |
| --- | --- |
| 标题 | `text-3xl`(40px) → `text-[1.5rem]`(24px)，并居中 |
| 副标题 | `text-sm`(14px) → `text-xs`(12px)，并居中 |
| 字段标签 | `text-sm`(14px) → `text-xs`(12px)，并居中（`.fx-form__body .field__label`） |
| 输入框 | `text-md`(16px) → `text-sm`(14px)，`py-2.5` → `py-2`；仍通牅，文字**不**居中 |
| 页脚 | `text-sm`(14px) → `text-xs`(12px)（本就居中） |
| 提交按钮 | 加 `btn--sm`，标签字号 14 → 13px；仍通牅（`w-full` + `mt-auto`） |

“按钮位置相同”依然靠桌面固定高 `42rem` + 字段区 `flex-1` + `mt-auto`：实测登录（2 字段）与注册（4 字段）的按钮距表单底部均为 **76px**（= 36px 内边距 + 40px 页脚行）。

自检新增 12 项断言（字号各档 / 四处 `text-align:center` / 标题、副标题、标签、按钮四者水平中心偏移 ≤ 2px / 输入框仍通牅 / 登录与注册按钮位置相同），`shot-login-layout.mjs` 共 **68 项全过**；四套 e2e 无回归。

注：左卡那句“一个社区，任何可能。”保持 `text-3xl`(40px) 表格字号不动——它是首屏主方案，不属于表单文字；如果你要一起缩，告诉我。

## 登录 / 注册页的 ASCII / Dither 效果（2026.11.24 追加）

登录页与注册页（`/login`、`/register`）左侧是一个**实时可调的 ASCII / ordered-dither 效果画布**，右侧是原登录表单。效果只作用于画布内的素材，不碰表单与其他页面。

- **素材**：`public/media/cover-1.png`（项目封面示意，900×1500）。画布与素材同尺寸同圆角，`devicePixelRatio` 上限 1.6x、总量不超过约 2048×2048。
- **两种滤镜**（面板里用页签切换，每个滤镜各存一套参数）：
  - **ASCII**：把素材 cover-fit 后画进约 480px 长边的采样画布，每帧取约 12,000 个均匀采样点求亮度的 8 / 92 百分位作为黑白场；按字号与网格步长逐格画字符（`"  .,:;-=+xX08S#&@"` 由空到满共 17 个），字符颜色取采样色并做 HSV 提亮，暗部/亮部采样倾向可切。
  - **Dither**：Bayer 4×4 有序抖动，按「像素块大小 / 图案缩放 / 保留级数 / 混合度」把采样值量化成 2-8 级，写进小画布后关平滑放大。
- **蒙版**：纵向渐变（色标在顶部 / 42% / 底部），`蒙版强度` 0-100 控制不透明度，亮色页面用白底三档 54 / 20 / 38%。
- **调色板**：Original（不重着色）+ 五套（meadow 草甸 / blue 湖蓝 / amber 琥珀 / lavender 薰衣草 / mono 单色），选中后先用 256 项 LUT 按亮度重着色采样层，再走滤镜。
- **交叉淡入**：换滤镜或换配色时，上一帧与下一帧交叉淡入 150ms。
- **降级**：无 `getContext('2d')` 时直接显示原图。

**控制面板**（画布下方，约 420px 宽）：`蒙版强度` 滑块 / `滤镜`（ASCII｜Dither 页签）/ `配色`（6 个圆形色板）/ `采样倾向`（暗部｜亮部，仅 ASCII 显示）/ `采样强度` / `尺寸` / `间距`，另有一个「恢复推荐值」按钮。推荐值：ASCII = 蒙版 90 / 原色 / 暗部 / 强度 100 / 尺寸 37 / 间距 0；Dither = 蒙版 88 / 原色 / 强度 100 / 尺寸 15 / 间距 0。

**实现文件**：

| 文件 | 作用 |
| --- | --- |
| `lib/effects/palettes.ts` | 六套调色板定义 + `buildLut()` 生成 256 项查找表 |
| `lib/effects/sampling.ts` | 采样层：cover-fit 映射、白底合成、LUT 重着色、8/92 百分位 |
| `lib/effects/render.ts` | ASCII 字符渲染、Bayer 4×4 抖动、蒙版渐变、分层合成 |
| `components/EffectStage.tsx` | 画布覆盖层（同尺寸同圆角）、防抖重绘、交叉淡入、视频帧回调 |
| `components/EffectPanel.tsx` | 参数面板（滑块 / 页签 / 圆形色板） |
| `components/AuthForm.tsx` | 左右两栏容器：左卡（点阵图 + 重置 / 调整效果 + 衬线文案）+ 右表单，持有「每个滤镜各一套」的参数状态 |

**已知取舍**：Dither 在推荐 `采样强度 = 100` 时每通道只保留 2 级（1 bit），再叠 88% 白蒙版，整体偏淡——这是规格给定公式的必然结果，想看得更清楚可以把 `采样强度` 调低（级数变多）或把 `蒙版强度` 调低。

**自检截图**：`screens/fx-login-{ascii,dither,amber,reset,mobile}.png`、`screens/fx-dither-blue.png`、`screens/fx-ascii-size80.png`、`screens/fx-register-ascii.png`。

**验收**：`npx tsc --noEmit` 干净、`npm run build` 成功（/login 与 /register 115kB）；本地 `shot-fx2.mjs` 8 场景 errors: 0；`diag-fx25.mjs` 定量核对六个配色逐一正确；目视截图确认两种滤镜、配色切换、「采样倾向」行仅 ASCII 显示、重置回推荐值；五套 e2e 无回归。**已发布 47.93.131.117（2026.11.24）**：公网 /login、/register、/media/cover-1.png 均 200，公网 `shot-fx2.mjs` 同样 errors: 0。

## 登录 / 注册页左图右表版式（2026.11.24 晚追加）

用户贴出 Lumno 登录页参考图后，把登录 / 注册页从「图在上、表单在下、参数面板在最下」的纵向堆叠改成**左右两栏**：

- **左侧**是一张大圆角卡片（圆角用设计令牌 `lg` = 16px），ASCII / ordered-dither 点阵图**铺满整卡**；卡片左上角是「↺ 重置」小药丸（把两个滤镜一起送回推荐值），右上角是「调整效果 / 收起参数」小药丸，底部压一句衬线体文案「一个社区，/ *任何可能。*」并带一层自下而上的渐变压底保证可读。
- **右侧**是表单卡片：标题「欢迎回来 / 注册账号」（衬线体）+ 一句副标题 + 字段 + 通栏主按钮 + 底部「还没有账号？去注册」；密码框右侧有眼睛图标切换明文 / 掩码。
- **整页背景**是同一张素材放大 1.25 倍、模糊 64px 后的暖色底（纯装饰）。
- **参数面板默认收起**（参考图里没有面板，但它是 ASCII / Dither 的控制面，所以保留成卡片右上一颗药丸按需展开），展开时排在卡片正下方、与卡片同宽。

**实现文件**（`lib/effects/*`、`EffectStage`、`EffectPanel` 一行未改，改的只是容器）：

| 文件 | 改动 |
| --- | --- |
| `components/AuthForm.tsx` | 重写：新增 `showPwd`（密码显隐）与 `panelOpen`（面板展开，默认 false）两个 state、`resetEffect()`（两个滤镜一起回推荐值 + toast） |
| `components/Icon.tsx` | 新增 `reset` / `sliders` / `eye` / `eyeOff` 四个图标 |
| `app/globals.css` | 登录页段改写：`.fx-page{relative isolate overflow-hidden}`、`.fx-page__bg{absolute inset-0 -z-10}`、`.fx-auth{desktop:grid-cols-[minmax(0,24rem)_minmax(0,22rem)]}`、`.fx-card{aspect-ratio:6/7}` + `.fx-card .fx-stage{absolute inset-0}`、`.fx-card__reset` / `.fx-card__tune` / `.fx-card__quote`、`.fx-form` 系列、`.fx-passwrap` |
| `tailwind.config.ts` | `fontFamily.serif`；`:root` 的 `--font-serif: Georgia, 'Times New Roman', 'Songti SC', 'Noto Serif SC', SimSun, serif`（不额外加载字体文件） |

**三个决策**：① 参数面板默认收起，入口做成卡片右上「调整效果」药丸，首屏保持干净；② 卡片圆角用设计令牌 `lg`（16px）而不是参考图的 24px，与右侧表单卡片一致；③ 文案用站点自己的「一个社区，任何可能。」（衬线 + 第二行斜体，对应参考图 roman + italic 结构），不照抄参考站文案。

**踩坑**：① `.fx-page` 不加 `isolate` 造堆叠上下文，`-z-10` 的背景图会被 body 背景整块盖住（页面只剩一片粉底）；② 卡片文案在 384px 宽度下会断出「能。」孤字，加 `<br/>` 强制两行；③ 眼睛按钮不能放进 `<label>` 里，要用 `.fx-passwrap` 包输入框、按钮放 wrapper 外。

**验收**：`npx tsc --noEmit` 干净、`npm run build` ✓（22 条路由）；`C:\Users\atom2\.dsh\skills\copycat\scripts\shot-login-layout.mjs` 30 项断言 → **ALL_LOGIN_LAYOUT_OK**（卡片 384×448 与画布位图同尺寸、点阵不透明像素 16800/16800、圆角 16px、文案与衬线体、面板默认收起 / 展开后与卡片同宽、重置回 37、密码显隐与 aria-label、登录按钮通栏、移动端单列堆叠无横向溢出、注册页同版式 4 字段、0 console / page 错误）；上一轮的 `shot-fx-login.mjs` 34 项断言改成先点「调整效果」再测面板后仍 **ALL_FX_OK**；四套 e2e 无回归（ALL_E2E_OK / ALL_EDITING_OK / ALL_DETAIL_OK / ALL_DOWNLOAD_OK）。

**自检截图**：`screens/fx-login-new-{desktop,panel,mobile}.png`、`screens/fx-register-new-1440x900.png`。


## 登录 / 注册页左卡点阵蝴蝶（2026.11.25 追加）

- 左卡里不是图片，而是 `lib/effects/butterfly.ts` **每帧现画**的一张 600×700 画布，再当普通素材喂给既有的 ASCII / ordered-dither 管线（`buildSampler` + `renderEffect`）。所以参数面板的滤镜、配色、尺寸、间距对蝴蝶和照片行为完全一致。
- 造型：两对翅（上前翅高耸近三角 + 翅尖浅斑 + 外缘深色边带与边饰点；下后翅圆润 + 三圈眼斑 + 翅脉）、分节腹部、复眼、带棍棒的触角、14 粒漂浮微粒。两对翅在体侧留出间距，不会糊成一团。
- 动画：扇动周期约 1.15s（下后翅相位 −0.55），整只蝴蝶缓慢漂浮、轻微摇摆、呼吸缩放；收拢时压暗模拟受光变化。`prefers-reduced-motion` 时只画一帧静态。
- 整页底色是纯色 `--fx-page-bg: #f3eefc`（`.fx-page` 只写 `background-color`，不写 `background-image`）。以后要换成图片，只改这一处，并把 `components/AuthForm.tsx` 的 `kind="butterfly"` 换回 `src` + `kind="image"`。
- 左卡与右表单之间间距 ≥ 48px（当前 64px），卡片带 1px 边界和 16px 圆角，视觉上不再连成一片。
- 自检：`node "C:/Users/atom2/.dsh/skills/copycat/scripts/shot-login-layout.mjs" [baseUrl] [outDir]`（必须 `channel: "msedge"`）→ 47 项断言，含左右镜像相关 > 0.8、翅面比边缘暗、两帧 260ms 后不同（在动）、减弱动效两帧相同、页面 `background-image` 为 none。

> 换配色就是换蝴蝶的颜色：蝴蝶画布自己着色（`ink(luma)`），`renderEffect` 的 `lut` 在蝴蝶模式下传 `null`，避免二次映射。

## 登录 / 注册页酷炫背景：ColorBends 流体色带（2026.11.25 追加）

用户要求「给登录界面加一个酷炫的背景」。做法是移植 React Bits 的 **ColorBends**（JavaScript + CSS 变体，MIT 许可），用 three.js 的 WebGL 着色器在登录 / 注册页首屏画流动的紫色色带。

| 文件 | 职责 |
| --- | --- |
| `components/ColorBends.tsx` | 源码完整 TypeScript 移植：fragment shader（旋转 / 频率 / 曲流 / 指针视差 / 八色渐变 / 可选噪声）+ three.js 渲染循环；props 与源码一致（`colors` / `rotation` / `speed` / `scale` / `frequency` / `warpStrength` / `mouseInfluence` / `parallax` / `noise` / `iterations` / `intensity` / `bandWidth` / `transparent` / `autoRotate` / `mouseInfluence`） |
| `components/color-bends.css` | 源码 CSS 原样 + 末尾「本站适配」段 |
| `components/AuthForm.tsx` | 在 `.fx-page` 里挂 `<ColorBends className="fx-page__bends" …/>` |

接入与取舍：

- **配色直接取站点紫色系** `[#c4b5fd, #8b5cf6, #4c1d95]`（浅紫 → 紫 → 深紫），与 hero、主按钮、页头描边同一套色，不引入第五种色相。
- **参数**：`rotation={90}`（色带竖向流动，与整屏面板的滚动方向一致）、`speed={0.2}`、`scale={1}`、`frequency={1}`、`warpStrength={1}`、`mouseInfluence={1}`、`noise={0.15}`、`parallax={0.5}`、`iterations={1}`、`intensity={1.5}`；指针会以视差方式轻微牵引色带。
- **画布透明 + 纯色兜底**：`.fx-page` 自己保留 `--fx-page-bg:#f3eefc` 纯色底（`background-color`，不写 `background-image`），ColorBends 画布 `position:absolute; inset:0; z-index:0; pointer-events:none` 叠在其上。这样 WebGL 不可用、着色器编译失败或渲染抛错时组件不挂画布，页面退化成干净的浅紫纯色，绝不会出现黑屏或花屏。
- **背景层不吃指针事件**（`pointer-events:none`），表单与左卡交互完全不受影响；内容层 `.shell-inner` 是 `z-index:10`，稳稳压在背景之上。
- **性能**：`rAF` 循环 + `ResizeObserver` 跟随容器；标签页隐藏时停笔（`document.visibilitychange`）；`prefers-reduced-motion` 下退化为静止画面。

自检：`web-app/scripts/shot-bends.mjs`（本地与公网各跑一次，需 `BASE=` 环境变量，**不是 `BASE_URL`**）：画布已挂载且铺满视口、背景层 `z-index:0` 与 `pointer-events:none`、内容层 `z-index:10`、登录表单仍可聚焦、对同一块纯背景区域连拍两次确认画面在动、桌面与移动端均无 console / page 错误、注册页同样挂了背景。

## 登录 / 注册页：一个框 + 点阵背景也出字符（2026.11.25 追加）

用户原话（m08097）：「登录页两个框要连在一起，放到一个框里，然后ascii画的背景也是字符，只不过颜色比蝴蝶的要浅」。

- **一个框**：`components/AuthForm.tsx` 把原来的「左卡 + 右卡」合并成单个 `.fx-shell`（`app/globals.css`），
  宽屏 `grid-cols-[24rem_22rem]`、`overflow-hidden`、圆角用设计令牌 `lg`（16px），右半用 `desktop:border-l`
  画 1px 分隔线；窄屏纵向堆叠时改用上边线。参数面板展开时与整框同宽（`desktop:max-w-[46rem]`）。
- **背景也出字符**：`lib/effects/butterfly.ts` 的背景从近白渐变改成中明度紫渐变
  `#9b83de → #bda6ea → #d6c8f5`（亮度约 0.58~0.82）＋ 26 块大小不一的亮 / 暗斑打散，
  蝴蝶整体压暗到 0.04~0.52 保证对比。
- **为什么背景不能是近白**：`lib/effects/render.ts` 的 `drawAscii` 有 `black = 0.22 * strength` 的偏移，
  近白像素算出的 `lev` 恒为 0，整格被 `if (tone <= 0.02) continue` 跳过 —— 背景必须压到中明度、
  并且要有明暗差异（否则 `normalized` 也太接近 0）才会落字符。
- 实测（`node shot-login-layout.mjs`，49 项断言全过）：画布四角非白占比
  `[1, 1, 0.6674, 0.6678]`，背景平均亮度 241 vs 蝴蝶主体 202（差 39）；整框 736×438，
  左半 384px、右半 352px、1px 分隔线；桌面 / 移动端 / 注册页 / 减弱动效四页 0 console 错误。

## 登录 / 注册页：给定蝴蝶图 + 框放大（2026.11.25 追加，同日再次放大）

左侧点阵画的蝴蝶改成用户给的那张图，外框同时放大，登录与注册共用同一个框尺寸。

- **素材预处理**：`D:/Blog/tmp-gif/make_source.py`（PIL + numpy）把用户给的图放大 2 倍、裁到不透明像素外框、亮度按 `[p2, p98]` 拉伸到 **0.10~0.52**（比点阵背景 0.58~0.82 暗，ASCII 才会把蝴蝶画成主体），保留 Alpha，存为 `public/media/butterfly-source.png`（358×268，48KB）。
- **用户给的「gif」不是 GIF**：PIL 实测 `format WEBP`、`size (214,166)`、`frames 1`、`is_animated False`，是张静态 WebP，没有多帧可播。
- **为什么画布只留亮度**：`buildSampler` 与 `drawCover` 都按亮度查调色板查找表，所以颜色统一交给 LUT；画布自己着色会被 LUT 二次映射，切换配色就失效了。因此 `lib/effects/butterfly.ts` 只画背景和贴图，`EffectStage` 的 `draw()` 对蝴蝶也传 `lutRef.current`。
- **原色兜底**：`paletteById("original").stops` 是 null，`lib/effects/palettes.ts` 新增 `ORIGINAL_RAMP_STOPS`（`#2f254f` / `#4a3581` / `#7b5fe2` / `#b39df0`）与 `ORIGINAL_RAMP_LUT`，否则灰阶画布会整页变灰。
- **构图**：`IMG_W=570`、整体上移 58px，蝴蝶横向跨度约占画面 40~50% 且上下居中；左右两翅各绕体侧旋转（画布 y 向下，所以左翅取正角、右翅取负角，两边翅尖才同时朝上），先画一条不旋转的中间条盖住接缝。
- **框体**：`.fx-auth` 60rem；`.fx-shell` `desktop:grid-cols-[30rem_28rem]`（960px）+ 桌面高固定 `42rem`；表单内边距 `p-9`(36px)；字段区 `flex-1`、提交按钮 `mt-auto` —— 登录（2 个字段）与注册（4 个字段）因此共用同一个框尺寸，只是文案不同。

### 自检

`node shot-login-layout.mjs [baseUrl] [outDir]`（脚本在 `~/.dsh/skills/copycat/scripts/`，必须 `channel: "msedge"`）—— 54 项断言，本地与公网均 `ALL_LOGIN_LAYOUT_OK`。除了既有项外新增：

| 断言 | 实测 |
| --- | --- |
| 蝴蝶素材图已加载 | 资源计时里能查到 butterfly-source.png |
| 主体横向跨度 >= 40% | 49~50%（取一个扇动周期 1.15s 内最宽的一帧） |
| 最暗 25% 列比背景暗 > 10 | 10.4 |
| 背景亮度 - 蝴蝶主体 > 25 | 39 |
| 整框尺寸 / 左右半 / 分隔线 | 960x674、480 / 448、1px；表单内边距 36px |
| 登录与注册按钮距所属表单底部偏移一致 | 均为 72px |
| 移动端 | 390x844 单列堆叠、无横向溢出 |

> 三个测量教训：① 翅膀在扇动，横向跨度随帧变化（33%~50%），必须采多帧取最宽一帧；② 主体亮度别用固定列区间（翅膀旋转会移出该区间），改用每帧最暗 25% 列与左右边缘 8 列比；③ `performance.getEntriesByName()` 不接受相对路径，要用完整 URL 或 `getEntriesByType("resource").filter(...)`。

## 登录 / 注册页：文字缩小 + 竖直方向居中（2026.11.25 追加）

用户原言：「把登录页文字缩小，然后登录/注册按钮和上方的文字居中，保证登录/注册按钮位置相同」，随后纠正：「不是横向的居中，横向依旧是靠左。是竖直方向上的居中」。

| 项 | 值 |
| --- | --- |
| 标题 | 40px → **24px**（`text-[1.5rem]`，本项目 Tailwind 刻度 `2xl`=32px、`3xl`=40px，24px 必须写任意值） |
| 副标题 / 字段标签 / 页脚 | 14px → **12px**（`text-xs`） |
| 输入框文字 | 16px → **14px**（`text-sm` + `py-2`） |
| 提交按钮 | md(14px) → **sm(13px)**（`btn--sm`） |
| 横向对齐 | 一律**靠左**（`text-align: start`），输入框仍通栏、文字不居中 |
| 竖直对齐 | `.fx-shell__form` 的 `desktop:justify-center` + `.fx-form__fields` 的 `desktop:min-h-[18rem] desktop:justify-center` |
| 登录 / 注册同位置 | 字段区等高（288 / 292px）+ 按钮 `mt-6` 紧跟其后，按钮相对外框偏移差 **2px** |

为什么用固定 `min-h` 的字段区：注册有 4 个字段、登录只有 2 个，不固定高度时按钮位置会差一整个字段的高度。按注册态量出约 292px，取 `18rem`=288px，字段在它内部竖直居中，两边就一样高了。代价是登录态 2 个字段上下各有约 77px 空隙——这是「大框 + 少字段 + 竖直居中」的必然结果。

验证：`node shot-login-layout.mjs`（70 项断言，本地与公网均 ALL_LOGIN_LAYOUT_OK）；四套 e2e 全绿。PRD F-57 / T-54，TECH_STACK 5.22。

## 页脚四栏按用户要求重排（2026.11.25 追加）

用户要求（原文）：「页脚的几栏也改一下：社区：首页 最新项目 / 开发组不变 / 开始：登录（如果没登录） 注册（如果没登录） 我的项目（如果登录） 上传项目（如果登录） 管理后台（如果是管理员）/ 说明：关于我们 版权信息」。

- **改动**：`components/SiteFooter.tsx` 的四个栏目改为「社区 / 开发组 / 开始 / 说明」；`SiteFooter` 新增 `user: PublicUser | null` 入参（`app/layout.tsx` 把已有的 `getCurrentUser()` 结果传下去，页脚仍是服务端组件，没有新增客户端 JS）。
- **按登录态渲染**：「开始」栏未登录给登录 + 注册，已登录给我我的项目 + 上传项目，仅 `user.role === "admin"` 追加管理后台；「说明」栏的「关于我们」指向独立页 `/about`，版权信息仍是占位纯文本。
- **顺带清掉的死链**：原「社区」栏的「认识社区 `/#top`」「三个开发组 `/#groups`」「注册账号」和「说明」栏的「关于本站」「开发组」都已删除（F-42 之后 `#top` / `#groups` 相关区块被并行会话改成整屏面板，锚点已不可靠）。
- **后续微调（2026.11.25，用户要求「页脚开发组那一栏把上传项目删掉」）**：「开发组」栏删掉「上传项目」，只剩三个开发组（项目组、研发组、设计组）；「上传项目」入口仍保留在顶部导航「项目」卡、首页 hero 按钮、上传页自身。
- **验证**：`npx tsc --noEmit` 干净、`npm run build` 成功；Playwright 实测未登录四栏 = 社区[首页, 最新项目] / 开发组[项目组, 研发组, 设计组] / 开始[登录, 注册] / 说明[关于我们, 版权信息]，管理员登录后「开始」= [我的项目, 上传项目, 管理后台]；390 视口 scrollWidth 390 无横向滚动；六套 e2e 全绿；本地与公网 `shot-cardnav` SHOT_CARDNAV_OK、`shot-mobile` ALL_MOBILE_OK（102 项、0 错误）；截图 `screens/footer-{anon,admin}-desktop.png`、`screens/footer-mobile-390.png`。


## 待确认
## 删除项目按钮改成按住确认（HoldButton，2026.11.24 追加）

项目详情页的「删除项目」原来是一个红色小按钮 + `window.confirm` 二次确认。现在换成 React Bits 的 **HoldButton**：按住不放，红色液体从左往右漫过按钮，**1.6 秒**填满即删除；中途松手立刻回弹，什么都没发生。

**为什么换**：`confirm()` 是浏览器原生弹窗，样式无法定制、移动端体验割裂，而且「点一下确认」和「点一下取消」的误触代价不对称——删除项目不可恢复。长按把确认动作变成了一个有物理直觉的操作：手指不松开就是在确认，松开就是取消，误触时人还在页面上。

实现：

- `components/HoldButton.tsx`：React Bits 源码的 TSX 移植，导出 `HoldButton` 与 `HoldButtonProps`。`--hb-p`（0→1）由 `requestAnimationFrame` 写进元素 style，CSS 用它驱动 `clip-path` 的填充边界、SVG mask 的波浪边缘与辉光充电；`drive()` 与 `complete()` 互相引用，因此必须写成**函数声明**而不是 `const` 箭头函数（后者会触发 TDZ 报错）。
- `components/hold-button.css`：源码 CSS + 末尾「本站适配」段（用 `--font-body`、字号 13px、图标 `1.1em` 跟随字色；窄屏与触屏下 `.hold-button--sm` 抬到 44px 触控高度）。
- `components/ProjectActions.tsx`：`size="sm" radius={8} holdTime={1600}`，`fillColor="#d5342a"`（与站内 danger 同色），白底红字、填满后翻成白字。`doneLabel` 默认「已删除」，长按完成后立刻切成「删除中…」；请求失败则显示「删除失败」，1.2 秒后重新挂载回到可再次长按的空闲态。

**无障碍**：组件自带 `aria-describedby` 指向一段 `.hold-button__sr` 屏读文本「按住 1.6 秒以确认」；键盘 `Space` / `Enter` 按住同样填充、松开触发，`Esc` 取消；指针移出按钮 10px 即视为放弃；窗口失焦或标签页切走自动取消。

回归自检 `scripts/e2e-holdbutton.mjs`（20 项断言 → `ALL_HOLDBUTTON_OK`，本地与公网均通过）：按钮唯一、文案与高度、短按不删且进度回弹、按住中 `data-phase=holding` 且 `--hb-p` 在 0.3~0.95、半途松手不删、按到底进入 done 并从列表消失、键盘长按删除、屏读提示与 `aria-describedby`、控制台无报错。

**踩坑**：① Playwright 的 `networkidle` 不代表 React 已 hydrate，提前按下会完全没有 `pointerdown` 处理器（表现为 `--hb-p` 为空、`phase` 永远 idle）——脚本必须先 `waitForFunction(() => el.style.getPropertyValue('--hb-w') !== '')` 再操作（`--hb-w/--hb-h` 是 `useLayoutEffect` 里量出来的，有值即已挂载）；② 截图脚本要 `route('**/api/projects/*')` 拦截 DELETE 并 abort，否则演示项目会被真删掉；③ 截图前必须 `addStyleTag('html{scroll-behavior:auto !important}')`，因为全站 `scroll-behavior: smooth` 会让 `boundingBox` 坐标漂移、鼠标按下打偏。


1. 项目名称"社区项目站"是否最终；机构 Logo / 封面 / 文案待提供。
2. 正式色值是否用机构品牌色替换主色紫 `#7b5fe2`（注意：2026.11.24 起全站按钮已按用户规格改用中性灰 slate，品牌色目前主要用在链接、选中态、焦点环与环形卡片上）。
3. 是否部署到公网服务器（地域 / 域名 / HTTPS / 预算）。部署产物与步骤已备好（`docs/DEPLOY.md`），你确认后随时执行；中国大陆地域需 ICP 备案。
4. 上传内容是否要"仅登录可见 / 仅自己可见"（当前全站公开）。
5. `docs/prd`、`docs/prototypes`、`docs/design` 空子目录是否清理。
6. 首页环形卡片的背面用的是项目封面图，本地只有 1 个项目时 22 张卡会是同一张图（Outside 视图看不出转动）。我为做自检临时建了 3 个带不同封面的演示项目（`环形卡片交互 Demo` / `视觉规范示例库` / `移动端适配样例`，均属研发组），不需要可以删掉。
7. 环形卡片与首页 ShapeWaves 背景均已发布到公网 47.93.131.117（2026.11.24）；ICP 备案前域名还不能对外正式开放，见上面第 3 条。
