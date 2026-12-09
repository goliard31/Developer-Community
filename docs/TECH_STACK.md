# 技术栈 · 社区项目站（本地服务器版）

> 状态：已确定并落地实现（2026.11.23）。本文与 `docs/PRD.md` 第 02 / 06 / 08 章、`docs/TASKS.md` 同步更新。
> 用户 2026.11.23 要求：开源中文字体、沿用紫色系、完整应用、登录注册、项目上传、GitHub 风格仓库浏览、Markdown 图文与视频播放、**本机即服务器（本地运行）**。

## 1. 已选技术栈

| 层 | 选型 | 版本 | 说明 |
| --- | --- | --- | --- |
| 框架 | Next.js（App Router） | 15.5 | 页面 + Route Handler 一体，SSG / SSR 混合 |
| UI | React | 19.3 | Server Components 为主，交互处用 `'use client'` |
| 语言 | TypeScript | 5.7（严格模式） | `npm run typecheck` 全量校验 |
| 样式 | Tailwind CSS | 3.4 | `tailwind.config.ts` 定义设计令牌；组件类写在 `app/globals.css` 的 `@layer components` |
| Markdown | marked | 15 | `.md` 渲染为 HTML |
| HTML 消毒 | sanitize-html | 2.18 | Markdown 渲染结果过白名单，防 XSS |
| 代码高亮 | highlight.js | 11.12 | 代码文件按语言高亮（含 TS / JS / JSON 等） |
| 数据层 | JSON 文件库 | — | `data/db.json`，`node:fs` 写入 tmp 文件后 rename（原子写） |
| 口令 | node:crypto `scrypt` + `timingSafeEqual` | Node 22+ 内置 | 不引入 bcrypt 等原生依赖 |
| 会话 | 自建 token + httpOnly Cookie | — | Cookie 名 `cp_session`，有效期 7 天，`sameSite=lax`；本地 http 下 `secure=false` |
| 字体 | Noto Sans SC（Google Fonts，SIL OFL 1.1） | 本地 woff2 分片 | 见第 5 节 |
| 首页环形卡片 | WebGL2（原生 GLSL，无三方库） | — | 两趟着色器渲染，见第 5.8 节 |
| ZIP 打包 | fflate | 0.8.2 | 批量下载流式 zip |
| 端到端自检 | Playwright | 1.63 | 截图 + 断言，装在 copycat 技能目录与本项目 devDependency |

Node 版本要求：**22+**（脚本使用内置 `node:sqlite` 无关特性，但 `FormData` / `crypto` API 需 22 以上；当前环境 Node v24.19.0）。

## 2. 目录结构

```
web-app/
├── app/                        # Next.js App Router
│   ├── layout.tsx              # 全站框架：头部 / 页脚 / 字体 / metadata
│   ├── globals.css             # 设计令牌 + @layer components 组件类
│   ├── page.tsx                # 首页
│   ├── groups/[group]/page.tsx # 三个组项目主页
│   ├── projects/[id]/page.tsx  # 项目仓库页（GitHub 风格）
│   ├── projects/[id]/blob/[...path]/page.tsx  # 文件浏览页
│   ├── login / register / upload / dashboard / admin/page.tsx
│   └── api/
│       ├── auth/{register,login,logout}/route.ts
│       ├── projects/route.ts                # 列表 + 上传
│       ├── projects/[id]/route.ts           # 追加文件 / 修改 / 删除
│       ├── files/[...path]/route.ts         # 文件读取（支持 HTTP Range）
│       └── admin/users/[id]/route.ts        # 角色 / 删除用户
├── components/                 # SiteHeader / SiteFooter / Icon / AuthForm / UploadForm /
│                               # ProjectActions / VideoPlayer / LogoutButton /
│                               # RingCards / CascadeMenu / FileBrowser / BatchDownload /
│                               # DocBehaviors / FontLink / Reveal / CountUp / BackToTop /
│                               # Toast / ProjectEditor / DeleteFileButton / GroupBookCard /
│                               # ShapeWaves（WebGPU 首屏背景，样式见 components/shape-waves.css）/
│                               # FooterSpacer（测量页脚高度写入 --footer-h）/
│                               # CardNav（顶部导航，汉堡 + 四张卡片）
├── lib/
│   ├── db.ts                   # 数据模型 + readDb / updateDb（原子写 + EPERM 退避重试）
│   ├── auth.ts                 # scrypt 口令、会话、requireUser / requireAdmin
│   ├── storage.ts              # 上传落盘、目录树、文件类型判断、防目录穿越
│   ├── groups.ts               # 三个组的纯数据定义
│   ├── format.ts               # 纯函数（formatSize / extname），客户端安全
│   ├── render.ts               # Markdown 渲染 + TOC + 代码块
│   ├── vgpu.ts                # 自写最小 WebGPU 封装（init/surface/target/uniforms/storage/
│       │                          #   sampler/effect/frame），供 ShapeWaves 用，零新增侟益
│       ├── cascade-geometry.ts / cascade-timing.ts   # 级联菜单纯函数与常量
│   └── ring/                   # 首页环形卡片（WebGL2 两趟渲染，见 5.8）
│       ├── shaders.ts          # GLSL ES 3.00 两趟着色器 + 六套调色板
│       └── engine.ts           # RingEngine：几何 / 投影 / 补间 / 拖拽 / 命中测试
├── public/fonts/              # noto-sans-sc.css + files/*.woff2（101 个分片），由 FontLink 异步加载
├── scripts/
│   ├── seed-admin.mjs          # 创建 / 重置管理员账号
│   ├── e2e-check.mjs           # 端到端自检（Node fetch）
│   ├── e2e-editing / e2e-detail / e2e-download / e2e-cascade.mjs   # 其余端到端自检
│   ├── shot-book.mjs           # 书本开合影截图 + 角度/阴影/位置断言
│   ├── shot-waves.mjs          # 首页 ShapeWaves 截图 + WebGPU/降级/移动端断言
│   └── fixtures/               # 上传测试素材
├── data/db.json                # 用户 / 项目 / 会话（不入库）
├── storage/projects/<id>/      # 上传文件本体（不入库）
├── docs/                       # PRD / TECH_STACK / TASKS / sitemap / design
├── screens/                    # Playwright 截图（app-*.png）
├── tailwind.config.ts / postcss.config.mjs / next.config.mjs / tsconfig.json
└── README.md
```

## 3. 数据模型（`lib/db.ts`）

- `User`：`id, username, displayName, email, passwordHash, salt, role('admin'|'user'), status('pending'|'approved'|'rejected'), reviewedAt?, createdAt`
  - `email`：2026.11.23 起注册必填（≤100 字，格式 `^[^\s@]+@[^\s@]+\.[^\s@]{2,}$`），用户名与邮箱都不可重复。
  - `status`：注册后为 `pending`（待审核），管理员同意后为 `approved`，拒绝后为 `rejected`；`readDb()` 对老数据做迁移（无 email 视为 `''`，非 pending/rejected 一律视为 `approved`），并顺手过滤掉已过期会话。
- `Session`：`token, userId, createdAt, expiresAt`（退出 / 过期即失效）
- `ProjectFile`：`path, name, size, mime, kind('code'|'markdown'|'image'|'video'|'text'|'other'), uploadedAt, note?`
- `Project`：`id, title, description, tags[], group('project'|'rd'|'design'), ownerId, ownerName, pinned, cover?, createdAt, updatedAt, files[]`
  - `cover`：项目内**相对路径**（指向一张图片），为空表示未设置封面，页面显示占位。

规则：**注册的第一个用户自动成为管理员且免审核**（`status='approved'`）；**其他注册用户一律进入待审核，不能登录**，直到管理员在后台点「同意」；`scripts/seed-admin.mjs` 可随时创建 / 重置 `admin`（`ADMIN_EMAIL` 环境变量，默认 `admin@example.com`）。

## 4.1 账号审核与用户管理（2026.11.23 新增）

| 接口 | 方法 | 说明 |
| --- | --- | --- |
| `/api/auth/register` | POST | 邮箱必填 + 格式校验 + 邮箱查重；普通用户返回 `{ ok, pending: true, message }`，**不再自动登录** |
| `/api/auth/login` | POST | 待审核 / 已拒绝账号返回 403（`status: 'pending' / 'rejected'`），提示文案直接展示在登录表单 |
| `/api/admin/users` | GET | 仅管理员；`q` 按用户名或邮箱模糊搜索（大小写不敏感）、`status` 过滤；返回 `pendingCount` + `users[]`（含 email / status / reviewedAt / projectCount） |
| `/api/admin/users/[id]/review` | POST | 仅管理员；`action: 'approve' | 'reject'`；approve 幂等；**reject 时同时清除该用户全部会话**（`db.sessions.filter(s => s.userId !== id)`） |

- 管理后台（`components/AdminActions.tsx`）顶部是独立的「待审核用户」面板（用户名 / 邮箱 / 注册时间 / 同意 / 拒绝），下面是带搜索框的「用户管理」表（用户名 / 邮箱 / 角色+状态徽章 / 项目数 / 注册时间 / 操作），搜索是客户端 `useMemo` 过滤。
- 会话 Cookie：`cp_session`，`HttpOnly` + `SameSite=lax` + 7 天；`Secure` 由 `lib/auth.ts` 的 `wantsSecure()` 决定——**只有真实 HTTPS（直连或 Nginx 转发的 `x-forwarded-proto: https`）才加**，`COOKIE_SECURE` 只是强制开关（`'true'` 强制加、`'false'` 强制不加、不设则自动）。这样即使配置误开，`http://` 下也不会因 `Secure` 被浏览器丢 cookie 而"登录不上"（2026.11.23 线上事故的硬化）。2026.11.24 服务器已上 HTTPS，`ecosystem.config.cjs` 里**不再写 `COOKIE_SECURE`**，实测 HTTPS 下 `Set-Cookie` 带 `Secure`、HTTP 下不带，两种访问都能正常登录。
- WebGPU 只在**安全上下文**（HTTPS 或 localhost）开放：`http://IP` 访问时 `navigator.gpu` 直接不存在，ShapeWaves 会走紫色渐变兜底。想用 IP 先看效果就照 `docs/DEPLOY.md` 给 IP 签短效证书（Let's Encrypt 的 `shortlived` profile）。
- 已知取舍：审核结果**不发邮件**（未接入邮件服务），只在登录时以 403 文案提示；邮箱仅用于管理员核验与联系。

## 4. 上传与文件安全

- 落盘路径：`storage/projects/<projectId>/<相对路径>`；相对路径统一 POSIX 分隔符。
- `safeRelativePath()` 拒绝 `..`、绝对路径、盘符、空段与非法字符；`resolveProjectFile()` 解析后再校验前缀，防目录穿越。
- 表单支持**选择文件夹**（`webkitdirectory`，保留相对路径）与**追加文件**（`/upload?project=<id>`）。
- 限制：单文件 ≤ 2GB、单次 ≤ 500 个文件、标题 2–60 字、标签 ≤ 8 个（`next.config.mjs` 中 `serverActions.bodySizeLimit: '2gb'`）。
- 上传失败会回滚：已落盘目录 `removeProjectDir()` 删除，不留半成品项目。
- 视频播放走 `app/api/files/[...path]`，支持 `Range` 请求（`206` + `Content-Range` + `Accept-Ranges`），可边下边播。
- 封面（元数据）目录：`storage/projects/<projectId>/.meta/cover/<随机8位><ext>`；`listProjectFiles()` 遍历时跳过 `.meta`，因此封面文件不会出现在项目文件表；`/api/files/...` 只放行 `.meta/cover/` 下的图片（inline + `Cache-Control: public, max-age=3600`）。

### 项目管理与 README 渲染（2026.11.23 新增）

| 接口 | 方法 | 说明 |
| --- | --- | --- |
| `/api/projects/[id]` | POST | 追加文件（**追加入口是这个 POST，不是 `/files`**）；请求体为 multipart，字段 `paths[]` + `files[]` |
| `/api/projects/[id]` | PATCH | 改标题 / 简介 / 标签（**字符串数组**）/ 置顶；`cover` 传图片相对路径设置、传 `null` 或 `''` 清除 |
| `/api/projects/[id]` | DELETE | 删除项目及其磁盘目录（所有者或管理员） |
| `/api/projects/[id]/files` | DELETE | **删除单个文件**：JSON `{ path }`；仅项目所有者或管理员；文件必须在 `project.files` 中；同步删磁盘（`fs.rmSync`）并从 `files` 移除；**被删文件正是当前封面（`cover === rel`）时把 `cover` 置 undefined 并返回 `coverCleared: true`**（`.meta/cover/` 下的封面文件不在 `project.files` 里，因此该分支只发生在"选用项目内图片作封面"的场景；此处不调 `removeCoverFile`，避免误删项目图片） |
| `/api/projects/[id]/cover` | POST / DELETE | 上传封面（≤10MB、仅图片）/ 清除封面 |

- `lib/render.ts` 的 `renderMarkdown(md, ctx?)`：`ctx = { projectId, baseDir? }`，把相对图片改写为 `/api/files/<projectId>/<inner>`、相对链接改写为 `/projects/<projectId>/blob/<inner>`；`resolveInside()` 拦截越界 `..`（越界路径保持原样）；外部 / 绝对 / 锚点链接不处理。
- 详情页自动查找 README：`/(^|\/)readme\.(md|markdown)$/i` 多个匹配时取**路径最短**者（根目录优先），> 512KB 不渲染、只给文件链接。
- **marked 15 的坑**：`marked.parse(md, { renderer: { image(){} } })` 传局部 renderer 会报 `this.renderer.paragraph is not a function`（整体替换而非合并），必须 `new Marked({ gfm: true, breaks: false })` + `instance.use({ renderer: { image(token), link(token) } })`；renderer 的 `token` 是**对象**（`token.href` / `token.text` / `token.title`）。
- 渲染后用 `sanitize-html` 白名单过滤（`allowedTags` 含 `table` / `thead` / `tbody` / `tr` / `th` / `td` / `input` 等；`a` 强制 `rel="noopener noreferrer"`；`allowedSchemes: http/https/mailto`）。
- `renderMarkdownWithToc(md, ctx?)`：在 `renderMarkdown` 之后用正则给 h1~h6 注入 `id="sec-N"`（N 从 1 递增，纯 ASCII 避免中文 id 兼容问题）与 `<a class="md-anchor" href="#sec-N" aria-label="跳转到本节">#</a>` 悬浮锚点，并返回 `{ html, toc: TocItem[] }`（`TocItem = { level, text, id }`）。**注意 `SANITIZE_OPTIONS.allowedAttributes` 必须放行 `h1~h6: ['id']`，否则 sanitize-html 会把锚点 id 剥掉；`a` / `span` / `figure` / `figcaption` 也要放行 `class`（以及 `a` 的 `aria-label`、`span` 的 `role`/`tabindex`），否则 md-anchor 与代码块标题栏同样会被剥掉**。
- `renderCodeBlock(token: { text?: string; lang?: string })`：marked 的 code renderer，输出 `<figure class="code-block"><figcaption class="code-block__head"><span class="code-block__lang">{lang|text}</span><span class="code-block__copy" role="button" tabindex="0">复制</span></figcaption><pre><code class="hljs language-{lang}">…</code></pre></figure>`；`hljs.getLanguage(lang)` 命中才高亮，否则 `escapeHtml`；`renderMarkdown` 的 `instance.use` 现在**始终**注册 code/image/link 三个 renderer（image/link 仅在 `ctx.projectId` 存在时改写相对路径）。
- 详情页讲解视频 `findIntroVideo(files)`：视频文件按 `path` 排序，优先取文件名匹配「讲解 / 介绍 / 演示 / demo」者，否则取第一个；无视频时 `<section id="video">` 与侧边栏入口都不渲染。
- 详情页删除文件：`components/DeleteFileButton.tsx`（`'use client'`，`useState` 做 busy 态 + `router.refresh()`）；删除按钮只在 `canManage`（所有者或管理员）时渲染。**服务器组件页面里不能内联需要 hooks 的组件**，否则 build 报 `You're importing a component that needs useState. This React Hook only works in a Client Component`，必须拆到独立的 `'use client'` 文件。
- React 流式渲染会在文本节点间插入 `<!-- -->`，e2e 断言 HTML 前需先 strip 掉这些注释。
- 详情页布局（2026.11.24 起为文档站版式，参考 sanbu-blog roadmap 页）：`tailwind.config.ts` 的 `screens.wide = "80em"`；`app/projects/[id]/page.tsx` = `section.section.pt-8`（文档页头：`nav.breadcrumb--doc` + `div.doc-head`（`h1.doc-title` + `p.doc-meta` + `div.tags`）+ `blockquote.doc-callout` + `<ProjectActions/>`）+ `div.shell-inner.project-layout`（有 README 时追加 `project-layout--rail`）：`aside.toc`（`toc__title` 本页导航 + `nav.toc__nav`[项目说明 / `div.toc__sub` 窄屏标题分级 / 讲解视频 / 项目文件] + `div.toc__meta` 项目信息 + `div.toc__links` 快捷链接）+ `div.project-main`（`#readme` 卡片 / `#video` 卡片 / `<ProjectEditor/>` / `div#files.scroll-mt-24` 仓库树+文件表）+ `aside.toc-rail`（`toc-rail__title` 本篇内容 + `nav.toc-rail__nav` 只放 README 分级，`paddingLeft: 6 + level*12`）。CSS：`.project-layout` 桌面 `grid-cols-[230px_1fr]`，`.project-layout--rail` 在 `wide` 下 `grid-cols-[230px_1fr_210px]`；`.toc` 桌面透明底 + 右边框 + `sticky top-24`；`.toc-rail` 在 `wide` 下 `sticky top-24` + `max-h` + `overflow-y-auto`；`.doc-callout` 对应参考站的 blockquote 导语；`.md-anchor` 默认 `opacity-0`，hover/focus 时显示；标题统一加 `scroll-margin-top`。**踩坑：JSX 多一个 `</div>` 会让 `aside.toc-rail` 掉到 `.project-layout` 外，`getBoundingClientRect()` 量到 x:0 / w=视口宽、grid 只有两列**——排查用 Playwright 量 `.toc` / `.project-main` / `.toc-rail` 的 x/w 与 `getComputedStyle(layout).gridTemplateColumns`。`.file-name--danger` 用任意色值 `text-[#d5342a]`（`tailwind.config.ts` 的 accent 色板没有 red）。

## 4.2 批量下载与文件接口补充（2026.11.24）

| 接口 | 方法 | 说明 |
| --- | --- | --- |
| `/api/projects/[id]/download` | POST | 请求体 `{files: string[]}`，空数组 = 整包。用 `fflate` 的 `Zip` + `AsyncZipDeflate` 流式打包，`fs.createReadStream` 分块 `push`；`Content-Disposition` 的 `filename` 必须是 ASCII（中文项目名放 `filename*=UTF-8''…`，否则 `Headers` 抛 `TypeError: Cannot convert argument to a ByteString`）；响应 `application/zip`、`Cache-Control: no-store`。**整包下载（未传 files）会过滤掉 `kind === 'video'` 的文件**（2026.11.24 用户要求：讲解视频不打包），过滤后为空则 400 提示在文件表中单独勾选；响应头 `X-Excluded-Videos` / `X-Excluded-Bytes` 告诉前端排除了几个视频、多少字节，显式勾选视频时不过滤 |

注意：`AsyncZipDeflate.push()` 不能直接喂 Node `Buffer`（fflate 的 worker 只收普通 `Uint8Array`，否则 `DataCloneError: Cannot transfer object of unsupported type`），需 `new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength)`。

## 5.7 级联菜单（CascadeMenu）的实现约束（2026.11.24）

可复用组件 `components/CascadeMenu.tsx` + `components/cascade-menu.css`，纯函数 `lib/cascade-geometry.ts`，常量 `lib/cascade-timing.ts`。

| 约束 | 做法与原因 |
| --- | --- |
| 子菜单永不被裁切 / 压在页头下 | 每一级都是 `popover="manual"`，用 `showPopover()` / `hidePopover()` 进浏览器顶层；组件自己掌管开合（不用 `popovertarget`），关闭时先把级「冻结」成 `position: fixed; top/left = 当前 rect` 再 `hidePopover()`，避免锚点失效导致退场跳位 |
| 清 UA popover 默认样式 | `[popover]` 默认是 `position: fixed; inset: 0; margin: auto`，会和 anchor() 定位打架（实测 inset:0 + margin:auto 把元素从期望 [40,77] 推到 [553,372]）。必须用 **longhand** `margin: 0; right: auto; bottom: auto`，且该规则要写在 `top/left: anchor(...)` **之前**——`inset: auto` 是简写，会把后面的 top/left 一起清掉（实测 rect 变 [0,0]） |
| 定位 | 根级 `top: anchor(bottom); left: anchor(left)`；子级 `left: calc(anchor(right) - 8px); top: calc(anchor(top) - 6px - 17px)`（6px 是级内边距、17px 是级标题高度，这样首行与父行对齐，无需运行时测量）；`position-try-fallbacks: flip-inline` 自动翻到左侧。锚点可以是另一个 popover 里的行（嵌套锚定可用）。**`position-area` 对齐是错的（left 落到 0），不要用** |
| 翻边后的安全区 | 打开后读子菜单 rect，用 `submenuSide()` 按中心点判断落在哪一侧，安全区按该侧的近边缘构建 |
| 进出场 | `@starting-style` 提供进入值 + `transition-behavior: allow-discrete` 加在 `display` 与 `overlay` 上，关闭动画播完才离开顶层（实测 360ms 时 display 才变 none）。根级 `translateY(-6px) scale(0.96,.86)` 左上原点；子级 `translateX(-8px) scale(0.88,.98)`；opacity 170ms / transform 360ms / `cubic-bezier(0.2,1.45,0.35,1)`（保留轻微过冲） |
| 行高亮 | 完全由 React 状态（`data-state="hovered|active|skipped"`）驱动，**样式表里不写任何 `:hover`**，否则安全区内被穿过的行仍会亮 |
| 指针历史 | document 级 `pointermove`（capture）里统一 `pushPointer`，只留最近 2 个；安全区 apex 取**较旧**的那个（`apexFromHistory`），否则三角形会塌缩到当前点 |
| 状态同步 | `setZone` 用 `useCallback` 同步写 ref 再 setState，**不在 render 里给 ref 赋值**——render 赋值会导致 pointermove 重建三角形后、紧接着的 pointerover 仍读到旧 zone（曾使斜穿保护完全失效） |
| 「进入子菜单即结束保护」 | 判断条件是「指针所在的打开级索引 >= 安全区所属层级」，不是「命中任一打开级」——后者会让指针在**父级**里穿行时也清掉安全区 |
| 焦点管理 | 键盘打开（`e.detail === 0`）或 `ArrowRight` 展开时，用 `focusKeyRef` 记录目标行 key，层级同步 effect 在该层级渲染后把焦点移过去；`ArrowLeft` 回上一级要 focus `chain[level - 1]`（**不是** `levels[level-1].prefix`，level=1 时它是 `[]`，`keyOf([])` 是空串，`rowEls.get 空 key` 是 undefined，焦点从未移动） |
| 降级 | `@supports not (anchor-name: --a)` 时清掉 anchor 属性，改用 JS 按 `getBoundingClientRect()` 放置；`prefers-reduced-motion` 直接显示 |
| 主题 | `.cascade` 上定义明暗 token，深色经 `@media (prefers-color-scheme: dark) .cascade:not([data-theme="light"])` 与 `.cascade[data-theme="dark"]` 双路覆盖；切换对 background-color / border-color / color / box-shadow / fill / stroke 做 500ms 交叉淡变 |
| 版式（2026.11.24 调整） | 级联菜单放在 `div.repo-panel__head` 内新建的 `.repo-panel__bar`（与 `h2` 标题、`ml-auto` 的 BatchDownload 同行），面包屑与计数移到 `.repo-panel__sub` 第二行；左栏静态目录树（`aside.repo-tree`）已删除，回退上级只走面包屑。`.repo-layout` 从 `desktop:grid-cols-[220px_1fr]` 改为 `block`，`.repo-tree/.tree-list/.tree-row` 规则全部移除 |
| 覆盖 cascade-menu.css 的选择器 | 站点样式表要压过 `components/cascade-menu.css` 里的 `.cascade__anchor` 等规则时，用**后代选择器**提特异性（如 `.repo-panel__cascade .cascade__anchor`），不要靠引入顺序——cascade-menu.css 由 `CascadeMenu.tsx` 直接 import，打包顺序不保证 |

### 踩坑记录

1. **Playwright `locator.hover()` 会让指针漂移**：hover() 之后约 100ms 又触发一次 `pointerleave 目标行` + `pointerenter 下一行`，220ms 打开延迟被取消、子菜单永不打开。改用 `page.mouse.move(行中心)`，且 hover 前先 `page.mouse.move(5,5)`。
2. **`html { scroll-behavior: smooth }`（globals.css）与自动化测试冲突**：Playwright 的 `click()` 内部 `scrollIntoViewIfNeeded` 触发平滑滚动，滚动期间指针还停在触发器上、触发器被滚走 → `pointerleave` → 360ms 后菜单自己关了；滚动没停就取 `boundingBox()` 还会拿到过期坐标。测试里要先等 `window.scrollY` 连续两次相同。
3. **几何断言必须在动画收敛后测**：`boundingBox()` 返回含 transform 的视觉盒子，进出场 `scale(0.88)` 没播完时量出来重叠是 16px 而非 8px。先轮询 `getComputedStyle(el).transform` 为 `none`。
4. **「离开即取消」类测试要预先取好盒子**：从指针进入到移出该行的总耗时必须 < 220ms，hover 之后再取两个 `boundingBox()` 很容易超时。
5. `levelRefs.current.indexOf(levelEl)` 报 TS2345（`HTMLElement` vs `HTMLDivElement`），需要 `as HTMLDivElement`。
6. React CSSProperties 支持 `anchorName` / `positionAnchor`（csstype 3.2.2），可以直接 inline 设置锚名。
7. Node 24 的 type stripping 不解析省略扩展名的 `.ts` 裸说明符，lib 内 import 必须显式写 `./cascade-timing.ts`，并给 tsconfig 加 `allowImportingTsExtensions`。
8. **`mx-auto` 用在 grid item 上会触发 fit-content 尺寸而不是 stretch**：`.project-layout--rail .project-main` 原本只有 `wide:mx-auto wide:max-w-[60rem]`，在 904px 的网格轨道里只占到 573.5px（左右各 165px auto 边距居中），文件面板因此只有 574px 宽。补 `wide:w-full` 后 used width = 轨道宽 904，`max-w-[60rem]` 只在超宽屏生效，`mx-auto` 退化为超宽屏居中。**教训：想让 grid item 铺满轨道就不要只写 margin auto。**
9. **公网慢网络下点击后要做「滚动停稳 + 指针归位 + 必要时重开」**：`picker.click()` 内部 `scrollIntoViewIfNeeded` 触发平滑滚动，滚动没播完时指针留在原处、触发器被滚走 → `pointerleave` → 360ms 后菜单自己关；随后 `boundingBox()` 返回 `null`（本地快所以不复发）。e2e 里在点击后补 `waitScrollSettled()` + 把鼠标移回触发器 + 断言菜单仍开着，否则重开一次。
10. **Playwright 截图用的 fullPage 与 `position: fixed` 调试浮层**：调试浮层是 `createPortal(..., document.body)` 且 `position: fixed`，fullPage 截图里它会停在页面顶部（固定元素按初始视口位置捕获），三角形顶点报的是视口坐标、与全页图里的菜单位置不同——核对浮层数值时不要直接按全页图坐标比对。

## 5.12 顶部导航 CardNav（React Bits 移植）的实现约束（2026.11.24）

用户要求「顶部导航页换成这个」并贴出 React Bits CardNav（JavaScript + CSS 变体）源码；随后又要求「改成小的，
按提示词的形状改」。导航形态在同一日内经历 原站点导航 → CardNav → GooeyNav → CardNav，本节为现行版本。

| 文件 | 职责与要点 |
| --- | --- |
| `components/CardNav.tsx` | React Bits CardNav 的 TypeScript 移植，约 560 行，客户端组件。**行为 / 类名 / 弹簧动画曲线全部与源码一致**：弹簧积分 tick + render、ResizeObserver 量 content 高度、narrow<560 竖排、pointerdown / keydown Escape 关闭、hover 模式 160ms 延迟、intro 的 clipPath 展开动画、cardRefs / settingsRef / engineRef。导出 `CardNavLink` / `CardNavItem` / `CardNavCta` / `CardNavProps` 与 `THEMES: Record<"dark" | "light", CardNavTheme>`（16 个 `--cn-*` 令牌）。与源码的 5 处差异：import 改 `./card-nav.css`；props 补 TS 类型；**新增 `linkComponent` prop**（传 Next `Link` 保持客户端导航）；`useLayoutEffect` 换同构版本（`typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect`）避免 SSR 警告；**删除 SiteHeader 的内联令牌覆盖** |
| `components/card-nav.css` | 源码 CSS 原样 + 末尾「本站适配」段。适配要点：① `--cn-*` 令牌由组件内联写在根元素上、靠继承传给面板，在 `.card-nav__panel` / `.card-nav__card` 上直接写同名属性即可靠「直接应用的声明胜过继承值」覆盖；② 面板自己画磨砂圆角条（`--cn-panel: rgba(255,255,255,.72)` + `--cn-shadow` + `--cn-edge` 底部紫细边）。**透明度按用户要求从 90% 调到 72%**，同时把 `--cn-highlight` 从 `.9` 压到 `.5`（顶部高光太亮会显得不透明）、`--cn-edge` 从 `.22` 提到 `.3`（更透明后需要更明显的紫描边勾出圆角轮廓）、`--cn-shadow` 加深一档到 `0 16px 34px -14px rgba(74,53,116,.34)` 保证浮起层次；③ 卡片改浅色紫调（`linear-gradient(180deg,#fff,#f6f3fd)` + 紫调 inset 边与落影 + `color:#263140`）；④ `.card-nav__logo { height:auto; font-family:var(--font-display) }` + `.site-logo__mark { height:24px; width:24px }`（源码 `--cn-logo:24px` 会把站名裁掉）；⑤ **CTA 与 `.btn--primary` 同一组紫**；⑥ 触控目标 `.card-nav[data-narrow] .card-nav__link { min-height:38px; padding:7px 8px; margin:0 -8px }` 与 `@media (pointer: coarse)` 同类规则双路覆盖；⑦ **不要再给 `.card-nav__menu` / `.card-nav__cta` / `.card-nav__card` 补圆角**——源码公式 `calc(18px - 8px)` 现在直接算出 10px |
| `components/SiteHeader.tsx` | `<div className="site-top">` 纯 fixed 定位外壳（`padding-top:12px; background:transparent`）→ `<div className="site-top__inner shell-inner">`（`height:60px`）→ `<CardNav logo={<SiteLogo/>} logoHref="/" items={items} cta={cta} theme="light" surface="glass" accentColor="#7b5fe2" maxWidth={1148} ariaLabel="主导航" linkComponent={Link} onLinkClick={…} />`。四张卡：关于（三个开发组 `/#groups`、最新项目 `/#latest`、开始上传 `/#start`）、开发组（`/groups/project`、`/groups/rd`、`/groups/design`，组 key 来自 `lib/groups.ts`）、项目（最新项目；已登录加上传项目 `/upload` + 管理后台｜我的项目）、账号（未登录 登录 `/login` + 注册 `/register`；已登录 退出登录）。CTA 未登录「登录」/login、已登录「我的项目」（`home` 角色分流：管理员 /admin、其他用户 /dashboard）。退出登录走 `onLinkClick` 里 `link.label === LOGOUT_LABEL` → `useLogout().logout`（钩子从 `components/LogoutButton.tsx` 抽出并导出）。导出常量 `TOP_BAR_HEIGHT = 60` |
| `app/globals.css` 顶部导航段 | 只保留 `.site-top`（fixed 定位 + 12px 上内边距 + 透明背景）、`.site-top__inner`（flex + `height:60px`）、`.site-top__name`（`font-size:.9375rem; font-weight:700`）、`.site-logo__mark`（`components/SiteFooter.tsx` 复用，删了会连带破坏页脚 logo）。注释里记录了三次换导航的历史 |

**源码默认值（形状的唯一依据）**：`--cn-bar: 60px`、`--cn-inset: 8px`、`--cn-gap: 8px`、`--cn-radius: 18px`、`--cn-logo: 24px`、`cardHeight` 176、`maxWidth` 800、`stagger` 0.12、`bounce` 0.2。**面板透明度按用户要求「稍微透明一点」调到 72% 白（源码 light 主题原本不透明），`--cn-blur` 仍是源码 `surface="glass"` 的 `blur(20px) saturate(1.6)`**。几何：`.card-nav` 高 `var(--cn-bar)` 且 `margin:0 auto`；`.card-nav__panel` 是 `position:absolute; top:0; right:0; left:0` 的圆角磨砂条；`.card-nav__menu` / `.card-nav__cta` 高 `calc(var(--cn-bar) - var(--cn-inset)*2)` = 44px、圆角 `calc(var(--cn-radius) - var(--cn-inset))` = 10px；`.card-nav__content` 从 `top:var(--cn-bar)` 开始向下展开。本站把 `cardHeight` 降到 150、卡片内边距与字号整体收一号，让导航更小巧。

**踩坑（7 条）**：

1. **`data-shown` 与 `data-open` 不同步移除**：关闭时 `data-open` / `aria-expanded` 立即失效、焦点还给汉堡，但 `data-shown` 要等弹簧高度动画播完（约 900ms）才移除。自动化断言要查 `data-open`，或对 `data-shown` 用 `waitForFunction` 轮询（曾因此在 500ms 时误报「关闭失败」，逐帧采样 100ms 161px → 500ms 61.6px → 900ms 60px 证明功能正常）。
2. **React 19 已不在 DOM 上暴露 `__react*` 属性**（`window.next` 也是 undefined），「等 `__react` 出现再点」的 hydrate 探测法会永久超时。可靠信号是引擎 effect 一挂载就把面板高度写进行内样式：`page.waitForFunction(() => { const p = document.querySelector(".card-nav__panel"); return Boolean(p && p.style.height); })`。
3. **`waitForSelector(…, { state: "visible" })` 对 `position:absolute` + 祖先 `overflow:hidden` 的内容不可靠**，偶发超时；改 `waitForFunction` 查 DOM 存在即可。
4. **`--cn-radius` 传 `0px` 时 `calc(var(--cn-radius) - var(--cn-inset))` 会变负值**，菜单按钮与卡片的圆角全部失效——这是本轮之前把导航做成「通栏方角磨砂条」的直接原因。要让形状回到源码，就必须删掉 SiteHeader 里对 `--cn-bar` / `--cn-inset` / `--cn-radius` 的内联覆盖，而不是在 CSS 里补圆角。
5. **动态 Tag 会触发 union 类型的 TS2322 / TS2367**：`const Tag = href ? Link : button` 不行，拆成 `renderAnchor(target, extra, children)` 两条独立 JSX 分支（与级联菜单 `components/CascadeMenu.tsx` 同一教训）。
6. **`vars` 要 `Record<string,string>` 再 `as React.CSSProperties`**：内联 CSS 自定义属性没有对应的 csstype 字段，直接写对象字面量会报类型错。
7. **e2e 脚本读的环境变量是 `BASE_URL` 而不是 `BASE`**（`scripts/e2e-*.mjs` 第 12 行 `process.argv[2] ?? process.env.BASE_URL ?? "http://127.0.0.1:3000"`），写错会静默打到本地服务，表现为「公网自检」其实在跑本地。

**自检**：`C:\Users\atom2\.dsh\skills\copycat\scripts\shot-cardnav.mjs`（13 项断言，支持 `BASE` / `OUT` / `PREFIX` / `PASSWORD`）→ **SHOT_CARDNAV_OK**，本地与公网各 9 张截图。断言覆盖：菜单可展开且卡片渲染、卡片 4 张、未登录 CTA 为「登录」、Escape 与点击外部可关闭（查 `data-open`）、logo 指向 `/`、已登录含上传项目 / 管理后台 / 退出登录、已登录 CTA 为我的项目、窄屏 `data-narrow` 置位且卡片 `flex-direction=column`、点卡片链接可客户端导航到分组页、0 console / page 错误。
## 5.13 移动端适配的实现约束（2026.11.24）

用户要求「做移动端适配」。做法是先用脚本把问题量化，再逐项修，最后用同一个脚本验收。

| 文件 | 职责 |
| --- | --- |
| `scripts/shot-mobile.mjs` | 摸底与验收脚本：4 个手机视口 × 8 个页面 + 导航展开态 + 级联展开态；每页断言无横向滚动 / 无元素超出视口 / 触控目标 ≥ 32px；fullPage 截图。支持 `BASE` / `OUT` / `PREFIX` / `PASSWORD` / `MOBILE_PAGES` 环境变量 |
| `app/globals.css` 末尾「移动端适配（2026.11.24）」段 | `.table-scroll` 通用横向滚动包裹类；窄屏 `<48em` 下 `.file-table` 内边距与列显隐、`.admin-table` 内边距与列显隐、`.breadcrumb a` 触控高度、`.input` / `.btn` / `.card.p-7` 尺寸；以及 `.file-name` / `.repo-crumbs__item` / `.code-block__copy` / `.site-footer__bottom a` 的 `min-height` |
| `components/card-nav.css` 末尾 | CardNav 链接的触控目标：`.card-nav[data-narrow] .card-nav__link { min-height:38px; padding:7px 8px; margin:0 -8px }` 与 `@media (pointer: coarse)` 同类规则双路覆盖（组件自己打 `data-narrow` <560px，或指针是粗指针） |
| `components/FileBrowser.tsx`、`app/dashboard/page.tsx`、`app/admin/page.tsx`、`components/AdminActions.tsx`、`components/UploadForm.tsx` | 各自的表格外层包 `<div className="table-scroll">`；文件表加 `file-row__actions` / `file-row__view` 钩子类；6 列表加 `file-table--compact` |

**为什么必须包 `.table-scroll`**：`.repo-panel` 与 `.card` 都带 `overflow-hidden`（为了圆角裁切），表格 min-content 超宽时会把最右侧的「操作」列整列裁掉——不是「需要横向滚动」，而是「永远点不到」。在外层卡片内部再包一层 `overflow-x:auto` 即可两全。

**踩坑（4 条）**：

1. **Tailwind 3.4 未扩展 `minHeight` 刻度，`min-h-*` 不是合法工具类**——`@apply min-h-8` 会静默失效（build 不报错，生成的 CSS 里什么都没有）。本项目 `tailwind.config.ts` 的 `theme.extend` 只加了 `colors` / `fontFamily` / `boxShadow` 等，没有 `minHeight`。涉及 `min-height` 的规则一律写原生 CSS。
2. 溢出审计要沿父链找 `overflow-x: auto/scroll` 的祖先：代码块（`<code style="overflow-x:auto">`）与包了 `.table-scroll` 的表格，子元素的 `getBoundingClientRect()` 照样超出视口，但那是合法横向滚动，不是 bug。第一版只看元素自身 `overflowX`，误报了十几个。
3. `display: inline-flex` 的元素作为 flex item 会被 blockification，`getComputedStyle` 读回 `flex`——这是规范行为，不是规则没生效；判断是否生效要看 `min-height` / `padding` 的实际值。
4. 行高不等于 20px：`.site-footer__bottom` 设了 `font-size:.75rem; line-height:1rem`，其中的链接文字只有 16px 高，加 `padding: 6px 2px` 后总高 28px 仍不够 32px——补 `min-height` 才是可靠的。


## 5.8 首页环形卡片（WebGL2 两趟渲染）的实现约束（2026.11.24）

首页「最近上传的项目」区块由 `components/RingCards.tsx` + `lib/ring/engine.ts` + `lib/ring/shaders.ts` 实现。规格与决策点见 PRD F-38 / T-36 与版本记录。

| 约束 | 做法与原因 |
| --- | --- |
| 与 React 解耦 | `RingEngine` 是普通类（不继承 React），由组件 `useEffect` 创建 / `ResizeObserver` 调 `resize` / `IntersectionObserver` 进出视口时 `setVisible`；参数与视图通过 `setSettings` / `setView` 下发。这样调试可以直接 `new RingEngine(canvas)` |
| 几何 | 22 张 180×300 卡、弧向步长 198、R=N·step/(2π)≈693.1；每卡切成 **98 列竖条**（96 列 + 两侧各 1 列余量），每列 6 个顶点、3 个 attribute（aCard 卡序号 / aCol 列号 / aCorner 角点），stride 16 |
| 投影 | `a = s·bend/R`，`x = sin(a)/c`、`z = (1-cos(a))/c`；屏幕坐标 `x·P/(P-z)`（以画面中心为原点，y 向下）；P = mix(pIn, pOut, (1-bend)/2) |
| 裁剪空间 | `clip = vec2(2·screen.x/W, -2·screen.y/H)`。**screen 是以中心为原点、y 向下的，不能直接当左上角原点用**（这是第一版画面全错的原因之一） |
| 剔除 | 整卡包络（中心列 + 首列 + 末列投影取并集）算出 left/right/halfH；`tooClose = (P - zMax) < 140`、`offFrame = right < -W/2 || left > W/2 || halfH < -H/2 || -halfH > H/2`，命中就把 4 个顶点全移到 `vec4(2,2,0,1)` 整卡移出裁剪面。**不剔除时环远侧卡 z>P 会让 scale 变负、镜像放大数倍，把整张画布铺满** |
| 两趟合成 | 第一趟按 z 升序逐卡 `drawArrays` 画进 FBO（`blendFuncSeparate(ONE, ONE_MINUS_SRC_ALPHA)`，即预乘 alpha），第二趟画全屏四边形，`texture(uCards, p/uResolution)` 取回后做玻璃带折射 / 色散 / 高光，最后 `linearToSrgb` |
| 图片 | `TEXTURE_2D_ARRAY` + `texImage3D` / `texSubImage3D` + `generateMipmap`；按 `mod(cardId, uPicCount)` 循环复用封面；成功加载几张就占满 `[0, picCount)` 层，保证索引不越界。**层序必须与 `props.pictures` 数组序严格一致**（标题用 `items[front % items.length]`），因此要等全部图片 settle 后按下标排序再占层，不能按加载完成顺序 |
| 动效补间 | 自实现 `cubicBezier()` 求解器；视图切换 1100ms、翻牌 1800ms、点按带到正面 760ms、吸附 clamp(\|d\|·1.6, 420, 1100)ms、开场 16 卡 2800ms；新动作打断旧动作 |
| 流场 | `phi` **逐帧累加**（不是用时间乘），这样拖 Flow 滑块不会让渐变跳变 |
| 命中测试 | CPU 版 `project()` 复刻顶点着色器的投影，`cardAt(clientX, clientY)` 取包含该点且 z 最大的卡 |
| 整屏 hero 缩放 | 新增 `uniform float uScale`，**只乘在屏幕坐标上**（screen / left / right / halfW / halfH）——玻璃带宽度与景深半径仍是屏幕像素，剔除条件 `tooClose=(P-zMax)<140` 仍按世界单位；`worldScale = clamp(画布高 / 760, 0.7, 1.5)`，`cardAt()` 命中测试同步乘。1440×1000 下 1.316（卡片 237×395，仍恰好 5 张可见），手机 390×844 下约 1.0 |
| 玻璃带封顶 | 合成趟 `const rim = Math.min(s.rim, this.width * 0.2)`（`this.width` 是设备像素、与 `uResolution` 一致）——手机竖屏时 160px 玻璃带会吃掉大半个画面，桌面 ≥1100px 仍是规格默认 160px |
| 降级 | `new RingEngine` 抛错或 `getContext('webgl2')` 为 null 时渲染静态渐变卡片网格（用同一套 `PALETTES`）；`prefers-reduced-motion` 下关流场、切换瞬切、滑动 ≤200ms |

### 踩坑记录（这一节全是实测教训）

1. **`int(mod(vCard, 6.0))` 在 GPU 上会取错调色板**。GPU 的透视校正插值按 `v/w` 插值再除回去，引入约 1e-7 误差：卡 21 的 `vCard` 实际是 `20.9999998`，`mod(20.9999998, 6.0) = 2.9999998`，`int()` 向下截断成 **2**（Peony）而不是 3（Citrus）→ 该像素用错调色板 → 卡面上冒出几条邻卡配色的青/蓝细竖线。一开始误判为"相邻卡从半透明处渗出"，排查了 alpha / 几何 / 噪声 / 颗粒全都正常才定性。**修法：`float cardId = floor(vCard + 0.5);`，所有按卡序号查表、求种子、取图片层的地方都用 cardId。** 凡是从 varying 里取"整数序号"再做 `int()` / `mod()` 比较的，都要先四舍五入取整。
2. **FBO 里存的是线性预乘 alpha**，用 `readPixels` 或 2D canvas 拷出来存 PNG 后，字节值 = `lin × alpha`；分析脚本要算 `lin = png_rgb / alpha`，**绝不能再做一次 sRGB 解码**（第一版分析脚本因此把所有卡都判成异常）。
3. **rAF 之外读默认帧缓冲恒为 0**（已经 swap 掉了），曾据此误判"片元全被 discard"。要么在 rAF 回调里同步读，要么包一层 `bindFramebuffer` 读 FBO（注意读完解绑），要么用 `drawImage(canvas)` + `getImageData`。
4. **`shadow-soft` 在 `tailwind.config.ts` 里不存在**（只有 `card` / `strong` / `header`），build 报 `The shadow-soft class does not exist`。
5. **客户端组件不能间接引 `node:fs`**：`components/FileBrowser.tsx` 原本从 `lib/storage.ts` 引 `formatSize`，而 `lib/storage.ts` 引 `node:fs` / `node:path`——增量构建命中缓存所以没暴露，`rm -rf .next` 后才报 `UnhandledSchemeError: Reading from "node:fs" is not handled by plugins`。纯函数放 `lib/format.ts`。
6. **GLSL ES 3.00 保留字**：`half` 是保留字（`float half = ...` → `SHADER_COMPILE_FAILED: 'half' : Illegal use of reserved word`），改名 `halfRow`。sampler 也要显式 `precision mediump sampler2DArray;`。
7. **`next start` 的 job 报 completed 后，Next 进程仍作为孤儿占着 3000**，后续新 job 全部 `EADDRINUSE`、旧构建继续服务，导致"改了代码没效果"的错觉。重启前必须先杀监听进程：`powershell -NoProfile -Command 'Get-NetTCPConnection -LocalPort 3000 -State Listen -EA SilentlyContinue | Select -Expand OwningProcess -Unique | % { Stop-Process -Id $_ -Force }'`（**必须用单引号**，双引号会被 MSYS bash 把 `$_` 展开成路径，报 `Cannot bind parameter 'Id'`）。
8. **`npm run build` 会被用户上传的源码文件干扰**：`storage/projects/<id>/src/*.ts` 被 tsconfig 收进来后报 `Cannot find name 'i'`。`tsconfig.json` 的 exclude 要包含 `storage`、`data`、`screens`。
9. **`writeDb()` 的 `renameSync` 抛 EPERM 会把 Node 进程带崩**（`EPERM: operation not permitted, rename ... .tmp -> db.json`，errno -4048），表现为"服务器莫名退出、之后请求全失败"。已改为：失败按 EPERM/EBUSY/EACCES 退避重试 5 次（20/40/60/80/100ms，`Atomics.wait` 同步睡），仍失败只 `console.error` 不抛出，并清理残留 tmp；顺带在写库时过滤过期会话（sessions 曾堆到 348 条）。
10. **截图脚本里 `page.goto(BASE + '/#latest')` 只在 hash 变化时不会重新加载文档**，上一题的状态会残留。要用 `${BASE}/?shot=${name}#latest` 强制整页加载。
11. **改布局要同时改组件的 className**：只改 `app/page.tsx` 与 `app/globals.css` 而忘了 `components/RingCards.tsx` 的 `className="ring"`，`.ring--hero` 选择器全部不命中——实测画布仍只有 470px 高、参数面板全宽 1440px。新增变体类时要在三处（容器 / 样式 / 组件 className）一起改，并用截图量一下实际宽高。
12. **全局 `scroll-padding-top: 96px` 会把 100vh 的 section 顶下去 96px**，锚点截图时底部工具条被切掉。给 `.ring-hero` 加 `scroll-margin-top: -96px` 抵消。
13. **Playwright 的 `click` 会触发 `scroll-behavior: smooth` 滚动**，面板展开后再测量时页面已滚走 771px。截图前记录 `heroDocTop` 并 `window.scrollTo({ top, behavior: 'instant' })` 回去。


14. **手机截图左右黑边是 headless 的滚动条渲染**，不是产品缺陷（读画布像素可确认卡片外全透明）。加 `::-webkit-scrollbar { display: none }` 后消失。
15. **验证「标题与图片是否对应」必须切到 Outside 并等翻牌结束**，且要在 rAF 回调里 `drawImage` + `getImageData`（否则拿到全透明）；远侧卡按规格会朝白渐隐（Far fade 50%），整张冲淡到接近纯白，判据要用「最近封面分类是否正确」而不是距离阈值。权威脚本：`verify-ring-map.mjs`（先用 `?ringdebug=1` 读每像素真实卡号，再关调试读颜色，最后按 `→` 逐项把每个项目带到正面核对中心卡封面）。
11. **`.mjs` 脚本不能用 `require`**，要 `import { chromium } from 'playwright'`；Playwright 装在 `C:\Users\atom2\.dsh\skills\copycat\scripts\node_modules`，脚本必须放该目录运行。
12. **纹理层必须按 `pictures` 数组下标分配，不能按图片加载完成顺序**。`lib/ring/engine.ts` 的 `loadPictures()` 早期在 `img.onload` 里用递增 `slot` 占层，等于"谁先从网络回来谁占第 0 层"；而 shader 的 `mod(cardId, uPicCount)` 与 `items[front % items.length]` 都假定「层序 == 数组序」，返回顺序一乱就出现「标题是 A、图是 B」。现改为等全部 settle 后，把成功加载者按下标排序再密集占层。
13. **验证「卡片背面图片与标题是否对应」有两个陷阱**：① 必须在 **Outside 视图且翻牌结束后**采样——Inside 视图卡片显示的是正面流体渐变（六套调色板），采样到的是调色板颜色，看起来像"别的项目的封面"，本轮因此误报过一次错位，其实映射完全正确；② 着色器调试输出（`lin = vec3(cardId/32, showBack?1:0, lag)`）写进帧缓冲前会经过 linear→sRGB 编码，读回来要先做 sRGB→线性解码再乘 32 才是卡号，否则会读出 25/26/27 这种不可能的值。可靠的判定方式：`?ringdebug=1` 读出每个像素的真实卡号，再用该卡号算 `mod(cardId, 图片数)` 与颜色比对（`C:\Users\atom2\.dsh\skills\copycat\scripts\verify-ring-map.mjs` 实测 13 个采样点全对）。


`components/Reveal.tsx` 挂在全局 layout 上，客户端导航时**不会重新挂载**，所以：

| 项 | 做法 |
| --- | --- |
| 重新扫描 | `usePathname()` 变化后重新 `querySelectorAll('[data-reveal], .stagger')` 并 `io.observe()` |
| 兜底新节点 | `MutationObserver(document.body, { childList: true, subtree: true })` + `requestAnimationFrame` 防抖，覆盖 `router.refresh()` 插入的节点 |
| 去重 | `WeakSet` 记录已观察元素，避免重复 observe |
| JS 兜底 | `app/layout.tsx` 内联脚本给 `<html>` 加 `reveal-on`；CSS 隐藏规则写作 `html.reveal-on [data-reveal]`，JS 失效时内容保持可见 |
| 回归自检 | `scripts/e2e-reveal.mjs`（Playwright，点链接导航后断言视口内元素都有 `is-visible`） |

教训：任何"挂在 layout 里、靠 useEffect 一次性初始化"的客户端逻辑，都要考虑客户端导航场景；以及默认隐藏元素的 CSS 必须有 JS 兜底，否则脚本失败 = 内容永久消失。

## 5.9 首页开发组卡片书本开合影的实现约束（2026.11.24）

| 约束 | 做法 / 原因 |
| --- | --- |
| 不用 JS 驱动 | `components/GroupBookCard.tsx` 是服务端组件（无 `'use client'`），hover/focus/press 全靠 CSS 选择器；项目里没有弹簧 / 补间库，按规格允许的降级方案用 `transition: transform 420ms cubic-bezier(0.3,1.2,0.5,1)`，无 rAF 循环 |
| 层级数学 | 角度 `angle(n) = A×0.7^n`（A=42°、n=1..4）、Z 抬高 `(N+1-n)×0.6px`、展开延迟 `28ms×n`、收起延迟 `28ms×(N-n)`、页阴影 `clamp(gap/6,0,1)×max(0,1-gap/30)`（gap=前层角度−本层角度）；全部由模块级纯函数算成 CSS 变量 `--z/--ao/--do/--dc/--shade`，改参数只改一处 |
| `transform-origin` 第三值只能是 `<length>` | 写成 `left 0 50%` 会**整条声明被浏览器丢弃**，旋转中心落到卡片中心（实测 origin `150.328px 161px`、封面宽 300.656 而非 350.656）。正确写法 `left center` |
| 外壳必须清零 | `.group-card.book-card` 仍会继承基类的 `p-6 / border / bg-white / shadow-card`，直接叠层会出现「白卡套白卡」且封面被内缩 50px（卡片高 372→322）。外壳规则里显式 `padding:0; border:0; background:transparent; box-shadow:none;`，并在 hover/focus/active 上加 `transform:none` 覆盖基类的 `hover:-translate-y-1` |
| 阴影来自上方 | 两层实心形状（contact + ambient）各自 `filter: blur()` 一次，靠透明度交叉淡入，不做实时阴影计算；静止态 `box-shadow` 必须为 `none`（`shot-book.mjs` 有断言） |
| 减弱动效 | `@media (prefers-reduced-motion: reduce)` 内降级为 `translateY(-2px)`，**旋转部分必须仍是单位矩阵**（自检断言解析 matrix3d 的 3×3 子矩阵，不能只判断"含 matrix3d"） |
| 与环形卡片并存 | 首页「三个开发组」用 GroupBookCard、「最近上传的项目」用 RingCards，两者互不影响；`app/page.tsx` 分别引用 |

## 5.10 首页第一屏 ShapeWaves（WebGPU）的实现约束（2026.11.24）

| 约束 | 做法 / 原因 |
| --- | --- |
| **不装官方 `vgpu` 包** | 实测 `npm i vgpu@0.6.0` 在干净目录装入 **99MB node_modules**：`webgpu` 原生绑定 68M、`@modelcontextprotocol/server` 7.6M、`zod` 8.1M，另有 pixelmatch、wgpu-matrix、`@vgpu/adapter-node`；其中 `webgpu` 与 `@vgpu/adapter-node` 带 postinstall 编译脚本。这些绝大多数只有 Node CLI 用得上（`vgpu` 主入口 dist/index.js 只 import ./init.js，three 仅被 dist/three/tsl-exports.js 引用、MCP/node: 仅被 cli/ 引用），对一个纯前端背景动画是纯浪费，还拖慢 ECS 上每次发布的 `npm install --omit=dev` |
| 自写最小封装 | `lib/vgpu.ts`（约 595 行，零新增侟益）只实现组件用到的 8 个函数：`init` / `surface` / `target` / `uniforms` / `storage` / `sampler` / `effect` / `frame`。逐条对着 vgpu 的 dist 源码核对语义 |
| `effect()` 顶点阶段 | 源码里没有 `@vertex` 时自动拼上全屏三角形顶点阶段（顶点源照抄 vgpu 的 `FULLSCREEN_VERTEX_SOURCE`，覆盖 (-1,-1)(3,-1)(-1,3)） |
| uniform 布局 | 用正则 `/(\w+)\s*:\s*(vec[234][fiu]|f32|i32|u32)/g` 从 WGSL `struct Params{...}` 推导：vec2 align 8、vec3/vec4 align 16，size 向上取 16 的倍数；effect 构造时就把 shared uniforms 的缓冲区建好 |
| 绑定组按名字匹配 | 按 `@binding(N) var<...> name: type` 解析后，用**名字**匹配传进去的 set 对象；`refreshBindGroup()` 用 WeakMap 资源 id 做 key，资源没变就不重建——组件每帧都要 `params.set`，不能每帧建绑定组 |
| `frame()` | 用一个 command encoder 收集多个 pass 后一次 submit；surface 的 view 走 `context.getCurrentTexture().createView()` |
| WebGPU 常量自持 | TS 5.9 的 `lib.dom` 不含 WebGPU 类型，也没引入 `@webgpu/types`；`BUFFER_USAGE` / `TEXTURE_USAGE` / `SHADER_STAGE` 等常量在 `lib/vgpu.ts` 文件内自持，`GPUDeviceLike` 等辅助类型也在文件顶部自持 |
| `getContext('webgpu')` 的类型断言 | TS 会把它推断成 `CanvasRenderingContext2D`，`context.configure(...)` 直接报错；用 `as unknown as { configure: ... } | null` |
| `targetFormat()` 形参 | 只收 `VgpuTarget | {colors}` 时，`frame()` 传 `VgpuSurface | VgpuTarget` 会报 TS2345；形参要加上 `VgpuSurface` |
| 缓冲区 / 纹理的类型 | `chargeBuffer` / `maskTexture` 用字面量类型时 `.write` 等方法不存在；要用 `VgpuStorage` / `VgpuTexture`（`import { …, type VgpuStorage, type VgpuTexture } from '@/lib/vgpu'`） |
| **服务端组件不能传事件处理器** | 一开始给 `app/page.tsx` 的 `<ShapeWaves onError={…}>` 传箭头函数，首页直接 500：`Error: Event handlers cannot be passed to Client Component props`（Next 15 限制，和 5.5 字体 `onLoad` 是同一类坑）。改成组件内部 `data-error` 属性暴露降级原因（`data-error="WebGPU 适配器获取失败（requestAdapter 返回 null）"`） |
| 降级路径 | 浏览器没有 `navigator.gpu` 或 `requestAdapter()` 返回 null 时 `init()` throw，组件 catch 后 `data-ready=false`、canvas `opacity:0`；`.hero` 原有紫色渐变保留为兑底背景，标题 / 副标题 / 按钮 / Logo 占位的位置与文字完全不变 |
| 本机怎么测 WebGPU | Playwright 自带 Chromium 与 `channel:'chromium'` 的 `requestAdapter()` 都返回 null；只有 **Edge（`channel:'msedge'`）+ `--enable-unsafe-webgpu --use-webgpu-adapter=swiftshader --enable-features=Vulkan,WebGPU`** 能拿到软件适配器。另外 `about:blank` 上 `isSecureContext=false`、`navigator.gpu` 根本不暴露，必须先跳到 `http://127.0.0.1:3000/`（localhost 是 potentially trustworthy origin） |
| 动画参数 | `SIMULATION_STEP 1/60`、`WAVE_SPEED 0.42`、`WAVE_FRICTION 0.94`、`WAVE_DECAY 0.972`、`SETTLED_THRESHOLD 0.01`、`INTRO_BAND 0.2` / `INTRO_WARP 0.3` / `INTRO_JITTER 0.16` / `INTRO_END 1.66`、`MAX_DPR 2`、`MAX_MASK_SIZE 1024`、`NOISE_CELLS 32`、`TIME_RATE 0.1`、`SHAPE_MODES={mixed:0,squares:1,circles:2,triangles:3}` |
| 视觉参数（本站配色） | `shapes="mixed"`、`cellSize=10`、`dotSize=0.75`、`color="#8b6df8"`、`hoverColor="#ffffff"`、`backgroundColor="#33254f"`、`scale=1.15`、`contrast=1`、`brightness=0.4`、`fade=0.3`、`splashRadius=40`、`splashStrength=0.4`、`glow=0.4`、`intro` + `introDuration=1.6` |
| 布局 | `app/globals.css` 新增 `.hero--waves`（`min-height: calc(100vh - 72px)` + flex 居中，`@supports (height:100svh)` 用 svh，移动端 `min-height:auto`）、`.hero-waves`（`absolute inset-0 z-0`）、标题 `text-shadow: 0 2px 20px rgba(0,0,0,.45)`；`app/page.tsx` 删除整块 `.hero__icons`（3 个 blob + 6 个漂动图标）换成 `<div className="hero-waves">` |

## 5.11 首页整屏面板与滚轮切屏的实现约束（2026.11.24）

| 约束 | 做法 / 原因 |
| --- | --- |
| **只用 CSS scroll-snap，不写 JS 滚动逻辑** | 需求是「滚轮一次平滑切换一屏」。浏览器原生的 `scroll-snap-type` + `scroll-snap-align` + `scroll-snap-stop: always` 就能做到，且天然支持触控板 / 触屏 / 键盘 PageDown，自己写 JS 反而要处理所有这些输入源 |
| **必须用 `html:has(.page-panels)` 而不是全局 `html`** | 全局开 `scroll-snap-type: y mandatory` 会把项目详情页、分组页、登录页全部拽住——那些页面内容比一屏长时会滚不动。用 `:has()` 只在首页（有 `.page-panels` 容器时）生效 |
| **必须给 `.site-footer` 单独设 `scroll-snap-align: end`** | 否则 mandatory 会把页面一直拽回最后一个面板的起点，**页脚永远滚不到**。设成 `end` 后页脚作为最后一个吸附点正常停靠 |
| **`.page-panels > .panel.ring-hero { display: block }`** | 面板默认 `display:flex; flex-direction:column; justify-content:center`，而环形卡片那屏的子元素（`ring-hero__head` / `ring__stage` / `ring__bar`）全是绝对定位，被 flex 一绕位置全变 |
| **面板页内 `scroll-padding-top: 0`** | 全局 `scroll-padding-top: 96px`（为固定头部留位）会让每次吸附后视口顶部露出上一屏 96px 边条 |
| **面板页内 `html:has(.page-panels) .ring-hero { scroll-margin-top: 0 }`** | `.ring-hero` 原有 `scroll-margin-top: -96px` 是为 `#latest` 锚点抵消 scroll-padding 用的；在面板页会让它吸附到 `3000 + 96` |
| **只在桌面且视口够高时开启** | `@media (min-width: 48em) and (min-height: 50em)`。窄屏 / 矮视口自动退化成普通滚动（实测 1440×620 与 390×844 都不开 snap 且内容仍可滚动到 scrollY=1891） |
| **reduced-motion 全关** | `prefers-reduced-motion: reduce` 下 `scroll-snap-type: none` + `scroll-snap-stop: normal` + 关掉滚轮图标的 `scroll-hint-wheel` 动画 |
| **`components/CardNav.tsx` 的链接渲染** | 动态 Tag（`const Tag = href ? Link : button`）会触发 union 类型的 TS2322 / TS2367；改成 `renderAnchor(target, extra, children)` 分 `<button type="button">` 与 `<LinkComponent>` 两条独立 JSX 分支，共用的 props 先抽成 `shared` 常量对象再展开（与 `components/CascadeMenu.tsx` 同一教训） |
| **环形卡片工具条与「返回顶部」按钮避让** | 工具条 `.ring__bar` 只有 `z-10`，会被 `fixed bottom-6 right-6 z-40` 的返回顶部按钮盖住（Playwright 报 `<button class="back-top"> intercepts pointer events`）。`components/RingCards.tsx` 加第三个 IntersectionObserver，进出视口时 `document.body.classList.toggle('ring-hero-visible')`，`globals.css` 用 `body.ring-hero-visible .back-top { @apply bottom-[6.5rem] }` 把按钮抬到工具条上方 |
| **Playwright 测面板要先关掉 smooth 滚动** | 全局 `scroll-behavior: smooth` 会让 `click` 触发平滑滚动，面板测量时页面已滚走（实测 771px）。脚本里先记录 `heroDocTop`，截图前 `window.scrollTo({ top, behavior: 'instant' })` 回去 |
| **`scripts/e2e-reveal.mjs` 的测量必须拆成两个 task** | IntersectionObserver 的回调是异步的。把「滚到第一个 reveal 元素」和「读 `is-visible`」放在同一个 `page.evaluate` 里会读到还没加类的状态，连续三轮误报「内容未显现」。正确写法：先 `page.evaluate(scrollTo)` → `page.waitForTimeout(600)` → 再单独 `page.evaluate(measure)` |
| 首页面板数量 | 当前 4 个：`#top`（hero）/ `#groups`（三个开发组入口）/ `#latest`（环形卡片）/ `#start`（深色 CTA + 页脚同屏）。自检脚本按 DOM 实际面板数断言，不写死数量 |
| **删除区块时必须全仓 grep 锚点** | 2026.11.24 删「关于本站」区块时连带出 4 处失效锚点：`SiteHeader` 导航卡「认识社区」项、`SiteFooter.tsx` 两处 `/#about`、首页 scroll-hint 的 `href="#about"`。漏一处就是一个点了没反应的死链 |

### 5.11.1 末屏 CTA 与页脚本屏的实现约束（2026.11.24）

| 约束 | 做法 / 原因 |
| --- | --- |
| **页脚高度必须实测，不能写死像素** | 页脚是响应式的：实测桌面 1920 / 1440 / 1280 / 1024 均 381px、平板竖屏 820×1180 为 685px、手机 390×844 为 1009px，差一倍多。写 `calc(100vh - 24rem)` 这类固定值在平板竖屏会把页脚挤出屏外 |
| **`components/FooterSpacer.tsx` 量页脚** | `'use client'` 组件，`useEffect` 里 `document.querySelector('.site-footer')` + `ResizeObserver` + `window resize`，把 `Math.round(getBoundingClientRect().height)` 写进 `document.documentElement.style.setProperty('--footer-h', ...)`，返回 `null`（不渲染任何 DOM）。挂在 `app/layout.tsx` 的 `<SiteFooter/>` 之后 |
| **CTA 高度公式** | `app/globals.css`：`.page-panels > .panel#start { min-height: max(12rem, calc(100vh - var(--footer-h, 24rem))); }`。`max()` 保证页脚异常时 CTA 自身仍有最小高度；`var()` 兜底 24rem 覆盖 JS 未执行的场景 |
| **矮视口要额外收 CTA 内边距** | `@media (max-width: 48em), (max-height: 50em) { .page-panels > .panel#start { @apply py-10; } }`。实测 1024×768 首轮 CTA 顶部 -3px（内容 390px + 页脚 381px = 771 > 768） |
| **CTA 与页脚不在同一个父容器里** | 页脚在 `app/layout.tsx` 的 `<main>` 外面，`page.tsx` 里包不住它，所以只能用「高度互补」而不是包同一个容器 |
| **手机端页脚本身比视口高** | 390×844 下页脚自身 1009px，无法同屏，此时整屏 snap 在 `< 48em` 本就关闭，按普通滚动处理即可 |
| **测量布局前先确认服务稳定** | 本轮两次量到 `.site-footer` 高 9229px / 12109px、文档高 27687px 的假异常，都是撞上另一个会话正在重启服务（页面在重载中）。量布局前先 curl 一次确认返回 200 再测 |

## 5.14 全站按钮实体材质五变体的实现约束（2026.11.24）

**结论：没有新增任何 React 组件。** 站点按钮本来就是 `app/globals.css` 里的 `.btn` 类体系（被 `<a>` / `<button>` / `<Link>` 直接用，无 Button 组件），因此按用户规格「若已有组件库或设计系统，不要新增组件，而是通过它自己的 variant 与 token 体系改造，并保持其 API、props 与可访问性不变」执行——**只改 CSS，一个 class 名都没动**。

| 约束 | 做法 / 原因 |
| --- | --- |
| **五层材质抽成令牌，变体只覆写取值** | `.btn` 基类定义 14 个自定义属性：`--btn-face-top/bottom`、`--btn-face-top-hover/bottom-hover`、`--btn-edge`、`--btn-edge-hover`、`--btn-ink`、`--btn-ink-hover`、`--btn-ink-shadow`、`--btn-hi`（顶部高光）、`--btn-shade`（底部暗边）、`--btn-hi-press`、`--btn-contact`（贴地影）、`--btn-lift`（悬浮影）、`--btn-keyline`（浅色面白线）。基类里的默认值就是 primary 的取值，`.btn--secondary` 等变体只写 `--btn-face-top: …` 几行 |
| **u = 标签字号 / 14** | `.btn` 里 `--btn-label:14px; --btn-u:calc(var(--btn-label)/14)`；高度 `calc(40*var(--btn-u))`、内边距 `0 calc(18*var(--btn-u))`、圆角 `calc(10*var(--btn-u))`、边框 `calc(1*var(--btn-u)) solid`、1px 按压位移 `calc(1*var(--btn-u))`、每个阴影的偏移/模糊/扩散都是 u 的倍数。`.btn--lg{--btn-label:16px}` 就整体放大 16/14 倍 |
| **inset 层必须写在按钮自己的 box-shadow 里、位于落影之前** | 规格硬约束。inset 按「外圆角减边框」的内圆角绘制，与按钮自身圆角天然对齐；伪元素是独立矩形，圆角会对不上。顺序固定为：高光 inset → 暗边 inset → 贴地落影 → 悬浮落影 |
| **静止与按下保持相同层数的 inset** | 不足用 `inset 0 0 0 transparent` 补齐，这样 `transition: box-shadow 140ms` 是插值过渡而不是跳变。ghost 变体同理给 4 条透明阴影占位 |
| **三条 transition 分开计时** | `transform 120ms` / `box-shadow 140ms` / `background-image, border-color, color 160ms`，曲线 `cubic-bezier(0.2,0.8,0.3,1)`。写成一个 `transition: all` 会让位移和阴影互相拖慢 |
| **按规格换掉品牌紫** | primary 从品牌紫 #7b5fe2 改为近黑 slate `#404859 → #273042`、字色 #fff、文字投影 `0 -1px 0 rgba(0,0,0,.28)`；`.btn--light`（深色 hero 上在用）保留类名、材质改成白键，与 secondary 同值（lightningcss 会合并成 `.btn--light,.btn--secondary`） |
| **`.btn--danger` 保留红色语义** | 规格说「只用中性灰」，但删项目这类破坏性操作去掉颜色语义会提高误操作风险，且 danger 是项目既有 API 变体、不在用户列出的 5 种之内。只统一材质（白底红字红边），悬停面翻红 `#d5342a → #b4261d` |
| **既有 `.active:scale-[0.97]` 会覆盖按压下沉** | `app/globals.css` 原第 767 行有一条 `.btn:not([disabled]):active { @apply scale-[0.97]; }`，与 `.btn:active:not([disabled])` 特异性相同但在源码中更靠后，把 `transform: translateY(...)` 覆盖成 `matrix(0.97,0,0,0.97,0,0)`（实测按下是缩放而不是下沉）。已删除该行并注释说明按压下沉由按钮段负责 |
| **tailwind v3 的 purge 会连 `@layer components` 里的自定义规则一起删** | **这是本轮最坑的一条**：`.btn--tertiary` / `.btn--text` / `.btn--lg` / `.btn__icon` 四条规则在 `npm run build` 后从产物 CSS 里整条消失（`tsc` 与 build 都通过，无任何报错），页面退回 `.btn` 基类默认值。最小复现：`@tailwind components;` + `@layer components { .btn--tertiary { color:red } }` 输出为空，同样块放 `@layer utilities` 则完整保留。真因是 tailwind 的 tree-shaking 会扫 `@layer components` 里的自定义规则，`content` glob 里没出现过的类名直接删。**修复：`tailwind.config.ts` 加 `safelist: ['btn--tertiary','btn--text','btn--lg','btn__icon']`。教训：本项目新增任何未在页面中出现过的 class，都必须同时登记进 safelist** |
| **自检脚本断言要考虑 Chrome 序列化差异** | `shot-tactile-buttons.mjs` 6 处误报均源于此：`linear-gradient(180deg, …)` 被序列化成不带 `180deg`；`rgba(255,255,255,1)` 序列化成 `rgb(255,255,255)`；ghost 悬停要读 `backgroundColor` 而非 `backgroundImage`；`:focus-visible` 无法用 `el.focus()` 程序化触发（只能键盘导航），改为递归遍历样式表找全局规则（规则在 `@layer` 内，必须 `if (r.cssRules && r.type === 4) walk(r.cssRules)` 递归，直接遍历顶层 `cssRules` 找不到）；lg 圆角返回完整精度 `11.4286px` 不能写死 `11.4px`；按下态内阴影序列化成「颜色在前」`rgba(0,0,0,0.4) 0px 1px 2px 0px inset` |



## 5.16 主按钮配色的实现约束（2026.11.24）

用户要求「改一下按钮颜色，不要黑色，和整个网页主颜色适配」。**结论：只改 `app/globals.css` 里的取值，没有新增组件、没有动任何 class 名**——`.btn` 的五层材质令牌体系（见 5.14）本来就是为「换肤只改变量」设计的。

| 文件 | 职责与要点 |
| --- | --- |
| `app/globals.css` `.btn` 基类 | 14 个 `--btn-*` 材质令牌的**默认值**原本就是 primary 的 slate 取值，现改为 primary 的紫取值；结构、尺寸、状态逻辑一行未动 |
| `app/globals.css` `.btn--primary` | 变体覆写与基类默认值保持同一组紫值（两处必须同步改，否则裸 `.btn` 与 `.btn--primary` 会不一致） |

**取值全部取自站点既有设计令牌**，不引入新颜色：

- 面：`#8b6df8`（= `--color-primary-hover`）→ `#503281`（= `--color-link`）；悬停 `#9b7dfb` → `#5b3a91`
- 描边：`#4a3574`（= `--color-purple-700`）
- 文字投影、顶部高光翻成的按压内阴影、底部暗边、贴地接触阴影、悬浮投影：`#33254f`（= `--color-purple-800`）与 `#4a3574` 的透明度变体
- 文字：保持 `#ffffff`（紫面 `#503281` 的对比度约 7.4:1，白字仍远超 AA）

**踩坑与教训**：

1. `.btn` 基类默认值与 `.btn--primary` 覆写是**同一组值的两份拷贝**（原设计注释就写着「下面默认值是 primary 的面」），改色必须同时改两处，只改变体的话裸 `className="btn"` 仍是近黑。
2. 按钮的「黑」来自 `--btn-face-*` 渐变与 `--btn-edge` 描边，`--btn-ink: #273042` 那几处是白键按钮的**文字色**，不属于要改的范围（改了会让 secondary / tertiary / ghost / text 变成紫字，反而是 bug）。
3. 改的是令牌值而非结构，因此五层材质的层数守恒、按压 `translateY(1px)`、悬停投影增长到 `0 8px 16px -5px`、`u = 标签字号/14` 的等比缩放、`tailwind.config.ts` 的 safelist 全部不受影响，无需重新回归样式逻辑，只需回归「颜色 + 既有 e2e」。
4. 阴影若继续用纯黑透明度（`rgba(0,0,0,.22)`），紫按钮下会显脏；统一换成同色系深紫透明度后，按钮与页面阴影（`--shadow-header` 等）才协调。

## 5.15 长按确认按钮 HoldButton 的实现约束（2026.11.24）

用于不可恢复操作（目前仅「删除项目」）的确认控件，React Bits HoldButton 的 TSX 移植。

| 文件 | 职责 |
| --- | --- |
| `components/HoldButton.tsx` | 手势状态机 + rAF 进度驱动；导出 `HoldButton` 与 `HoldButtonProps` |
| `components/hold-button.css` | 源码 CSS + 末尾「本站适配」段（字体、字号、图标尺寸、触屏高度） |
| `components/ProjectActions.tsx` | 唯一使用方；`onHold` 里发 DELETE，管理完成态文案 |
| `scripts/e2e-holdbutton.mjs` | 20 项断言的回归自检 → `ALL_HOLDBUTTON_OK` |

**进度驱动方式**：不靠 CSS transition，而是 `requestAnimationFrame` 每帧把 0→1 的进度写进 `button.style.setProperty('--hb-p', p.toFixed(4))`。CSS 用 `--hb-p` 同时驱动三样东西：`.hold-button__fill` 的 `clip-path` 填充边界、`.hold-button__crest` 的 SVG mask 位置（波浪边缘）、以及辉光 `box-shadow` 的充电过渡。这样「按住多久」与「填了多少」严格同步，中途松手也能从当前位置平滑回弹。

**必须写成函数声明**：`drive()` 完成时回调 `complete()`，而 `complete()` 里又要调 `drive()` 回弹 —— 两者互相引用。写成 `const drive = () => {...}` 会因 TDZ 在首次运行时抛错，必须用 `function drive() {}` / `function complete() {}` 的函数声明形式（函数声明会提升）。

**完成态与失败态**：组件只在填充完成的那一帧调用一次 `onHold`，之后不再管业务。失败重试由使用方负责——`ProjectActions.tsx` 用 `holdKey` 递增并挂在 `key` 上强制重新挂载组件，把按钮从 done 态拉回 idle 态（否则 `resetAfter={0}` 下按钮会永远停在「已删除」）。

**无障碍**：组件自带 `.hold-button__sr` 屏读文本与 `aria-describedby`；键盘 `Space` / `Enter` 按住等效于指针按住，`Esc` 取消；`prefers-reduced-motion` 下取消 `transform` 与波浪 crest，进度改用透明度表现。

踩坑 3 条：

1. **Playwright 的 `networkidle` 不代表 React 已 hydrate**。`HoldButton` 在 `useLayoutEffect` 里用 ResizeObserver 量出 `--hb-w` / `--hb-h`，有值才说明已挂载。测试若在 `networkidle` 后立刻按下，会完全没有 `pointerdown` 处理器——表现为 `--hb-p` 为空、`data-phase` 永远停在 idle，看起来像组件坏了。正确做法是先 `waitForFunction(() => document.querySelector('.hold-button').style.getPropertyValue('--hb-w') !== '')`。
2. **截图脚本必须拦截 DELETE**：`page.route('**/api/projects/*')` + `route.abort()`，否则按住截图会把演示项目真删掉。
3. **截图前先关掉平滑滚动**：全站 `html { scroll-behavior: smooth }` 会在 `boundingBox()` 取值与 `mouse.down()` 之间让页面继续滑动，坐标漂移导致按偏。截图脚本先 `addStyleTag({ content: 'html{scroll-behavior:auto !important}' })`。

## 5.5 字体与首屏加载（2026.11.24）

| 项 | 说明 |
| --- | --- |
| 字体文件位置 | `public/fonts/noto-sans-sc.css` + `public/fonts/files/*.woff2`（101 个 unicode-range 子集，可变字体共用文件） |
| 加载方式 | `components/FontLink.tsx`：`<link media="print" data-font-css>`，`useEffect` 里 `el.sheet ? el.media = 'all' : el.addEventListener('load', …)`。**不能**在服务端 `app/layout.tsx` 的 `<link>` 上直接写 `onLoad`（Next 会报 `Error: Event handlers cannot be passed to Client Component props`） |
| 字体分工 | 标题 `--font-display: 'Noto Sans SC', system-ui, sans-serif`；正文 `--font-body` 用系统字体栈（`system-ui` / `PingFang SC` / `Microsoft YaHei` 等） |
| 缓存 | `deploy/nginx.conf` 的 `location /fonts/ { expires 1y; add_header Cache-Control "public, immutable"; }`（public 目录文件无内容哈希名，必须显式长缓存） |
| 效果 | 渲染阻塞 CSS 450KB → 10KB（gzip）；字体 8 个子集约 484KB 异步下载，不阻塞首屏 |

## 5. 动效与交互反馈（2026.11.23 追加）

| 能力 | 文件 | 技术要点 |
| --- | --- | --- |
| Toast | `components/Toast.tsx` | React Context + `aria-live="polite"`，右上角 `fixed` 容器，4 秒自动消失，上限 4 条；三种类型 success/error/info |
| 按钮 Loading | `app/globals.css` `.btn__spinner` | `border-2 border-current border-t-transparent animate-spin`，primary/light 按钮用白色 |
| 上传进度 | `components/UploadForm.tsx`、`components/ProjectEditor.tsx` | `XMLHttpRequest.upload.onprogress` → `setProgress`；`onload` 里用 `new Response(body,{status,headers})` 包装，保留原有 `res.ok` 判断逻辑 |
| 滚动揭示 | `components/Reveal.tsx` | `IntersectionObserver`（rootMargin `0px 0px -8% 0px`、threshold .08）给 `[data-reveal]` 与 `.stagger` 加 `is-visible`；reduced-motion 或不支持 IO 时直接全部可见 |
| 数字滚动 | `components/CountUp.tsx` | `requestAnimationFrame` + easeOutCubic 900ms |
| 目录高亮 / 代码块复制 | `components/DocBehaviors.tsx`（替代 TocSpy） | ① 对 `.toc__link[href^="#"]` 的锚点目标做 IO（rootMargin `-72px 0px -55% 0px`）切换 `toc__link--active`，左右两栏导航都覆盖；② document 级 click 事件委托处理 `.code-block__copy`：`closest(".code-block")?.querySelector("pre code")?.textContent` → `navigator.clipboard.writeText` → 文案改「已复制」+ `is-copied` 类 1.6s 还原；keydown 支持 Enter/Space |
| 回到顶部 | `components/BackToTop.tsx` | `scrollY > 600` 显示，`scrollIntoView({behavior})` 按 reduced-motion 切换 |
| 书本开合影 | `components/GroupBookCard.tsx` + `.book-card*` | 纯 CSS 驱动（服务端组件、无 `use client`）：6 层=封面+4 页+背板，角度/层级/延迟/阴影由模块级纯函数算成 CSS 变量；`perspective:1100px` + `perspective-origin:30% 50%`；静止 `rotateY(0)` → hover `rotateY(var(--ao))`；420ms `cubic-bezier(0.3,1.2,0.5,1)` |

所有动效在 `app/globals.css` 的 `@media (prefers-reduced-motion: reduce)` 内统一降级。

## 5. 字体与授权

- 中文 / 英文 / 数字统一 **Noto Sans SC**（SIL OFL 1.1，可商用、可再分发），本地 woff2 分片共 101 个（约 4.3MB），`public/fonts/noto-sans-sc.css` 404 条 `@font-face`（注意：字体在 **public/** 下，不在 app/ 下；`components/FontLink.tsx` 引的是 `/fonts/noto-sans-sc.css`，由 public 目录提供）。
- 2026.11.23 用户要求"换成开源中文字体，沿用紫色系"：此前的展示字体 Kaio Black 为**商业字体**，仅静态 Demo 试用，正式应用已替换；授权问题随之消解。
- 主色沿用 discourse.org 紫色系：`primary #7b5fe2`、`hover #8b6df8`、`link #503281`、`purple-700 #4a3574`、`purple-800 #33254f`。

## 6. 设计令牌（`tailwind.config.ts` + `app/globals.css`）

| 类别 | 值 |
| --- | --- |
| 颜色 | 背景 `#f9f8fc`、正文 `#333638`、muted `#6b7280`、主色 `#7b5fe2`、hover `#8b6df8`、链接 `#503281`、深色区块 `#000000`、强调 blue `#28abe2` / red `#d5342a` / green `#4ba458` / orange `#f15c22` |
| 字号 | xs .75 / sm .875 / md 1 / lg 1.125 / xl 1.375 / 2xl 2 / 3xl 2.5 / 4xl 3 / 5xl 3.75（rem） |
| 间距刻度 | 2 / 4 / 8 / 16 / 24 / 32 / 48 / 64 / 80 / 96（px） |
| 圆角 | sm 4 / md 8 / lg 16 / 胶囊 100em |
| 阴影 | card `0 1px 4px rgba(25,33,61,.05)`、header `0 4px 10px rgba(100,0,255,.06)` |
| 容器 | shell 1290px / inner 1148px |
| 断点 | tablet 48em / desktop 62em（移动优先）；`wide` 80em（详情页三栏） |
| 按钮材质令牌 | 见 `app/globals.css` 的 `.btn` 段（第 62-313 行）：`--btn-label` / `--btn-u` + 14 个材质令牌。primary 近黑 slate `#404859→#273042`、secondary/light 白键 `#FFFFFF→#F4F5F7`、tertiary 柔灰 `#F3F4F6→#E7E9EC`、ghost 透明、text 灰字 `#4b5563`。详见 5.14 节 |

## 7. 已知取舍与后续建议

| 取舍 | 原因 | 后续建议 |
| --- | --- | --- |
| JSON 文件库而非 SQLite / Postgres | 零原生依赖、本地演示够用、可读可改 | 上服务器前迁移到 SQLite / Postgres，`lib/db.ts` 是唯一数据出口 |
| 自建会话而非 NextAuth | 依赖少、流程可控 | 如需 OAuth / 多设备管理再评估 NextAuth |
| 会话 Cookie 固定 `secure=false` | 原先写死；现改为 `COOKIE_SECURE` 环境变量做强制开关，不设则按 `x-forwarded-proto` 自动判断 | 服务器上 HTTPS 后已删掉该变量，HTTPS 自动 Secure、HTTP 不 Secure，两种访问都不甩客 |
| 管理员初始口令 `abc123` | 用户指定，仅本地演示 | 对外使用前必须修改，并加登录限流 |
| 上传内容全站公开 | 本期无权限细分需求 | 如需"仅登录可见 / 仅自己可见"，在 `app/projects/[id]` 与文件接口加判断 |
| 无单元测试 / CI | 以 `scripts/e2e-check.mjs` 端到端自检 + 人工验收为主 | 后续版本补 Vitest / Playwright 测试与 CI |

## 8. 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm install` | 安装依赖（首次） |
| `npm run seed:admin` | 创建 / 重置管理员（默认 `admin` / `abc123`，可用 `ADMIN_USERNAME` / `ADMIN_PASSWORD` 覆盖） |
| `npm run dev` | 启动开发服务器（默认 http://localhost:3000） |
| `npm run typecheck` | TypeScript 全量校验 |
| `npm run build && npm start` | 生产构建与启动 |
| `node scripts/e2e-check.mjs` | 端到端自检（需 dev server 已启动；会自动注册测试用户并清理） |
| `bash scripts/deploy-init.sh` | 服务器一次性初始化（Node 22 + 2G swap + PM2 + ufw） |
| `SERVER=root@IP bash scripts/publish.sh` | 自己电脑上：本地 `next build` → rsync 同步（排除 data/storage）→ 服务器装依赖 → PM2 重载 |
| `bash scripts/backup.sh` | 打包 `data/` + `storage/` 到 `backups/`（建议服务器 crontab 每天执行） |

### 环境变量

| 变量 | 默认 | 生效位置 |
| --- | --- | --- |
| `DATA_DIR` | `<项目>/data` | `lib/db.ts`（db.json 位置）、`scripts/seed-admin.mjs`、`scripts/e2e-check.mjs` |
| `STORAGE_DIR` | `<项目>/storage` | `lib/storage.ts`（上传文件根目录） |
| `COOKIE_SECURE` | 不设（自动） | `lib/auth.ts`（会话 Cookie 是否只在 HTTPS 下发送）；`'true'` 强制加、`'false'` 强制不加 |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | `admin` / `abc123` | `scripts/seed-admin.mjs` |
| `PORT` | 3000 | `npm start -- -p <端口>` |

部署形态：Nginx（80/443）→ 反代 127.0.0.1:3000 → PM2 守护 `npm start`（fork 单实例，`max_memory_restart: 512M`）。
完整步骤与备案注意事项见 [DEPLOY.md](DEPLOY.md)。

> 截图脚本 `shot-app.mjs` / `shot-repo.mjs` 放在 `C:\Users\atom2\.dsh\skills\copycat\scripts\` 下运行（playwright 装在该目录），输出到 `web-app/screens/`。

## 5.17 登录 / 注册页 ASCII / Dither 效果的实现约束（2026.11.24）

2D canvas 实时滤镜层，覆盖在素材上、同尺寸同圆角，参数面板独立。**不复用 `lib/ring/` 的 WebGL 管线**（那是 GLSL 环形容器，这里是 2D 逐字符/逐块渲染）。

| 文件 | 职责 |
| --- | --- |
| `lib/effects/palettes.ts` | 六套调色板（original 无 stops + meadow/blue/amber/lavender/mono 各 4 色）+ `buildLut()` 生成 256×4 查找表（色标位置固定 0/0.4/0.74/1 分段 lerp） |
| `lib/effects/sampling.ts` | 采样层：`sourceSize()` 分边取图片/视频尺寸、`buildSampler()` 画进 480px 长边画布、白底合成、LUT 重着色、cover-fit 反算、约 12,000 个均匀采样点求 8/92 百分位 |
| `lib/effects/render.ts` | `renderEffect()` 主入口（ASCII = 画图→蒙版→字符；Dither = 画抖动图→蒙版）、`drawAscii` / `drawDither` / `drawMask` / `drawCover` / `lightenInk` / `maskOpacity`、`RECOMMENDED` 两套推荐值 |
| `components/EffectStage.tsx` | 画布覆盖层：dpr≤1.6 与 2048 总量上限、`setTransform(k,…)`、防抖 72ms 重绘、150ms 交叉淡入、ResizeObserver、视频帧回调 |
| `components/EffectPanel.tsx` | 7 行控件（蒙版强度 / 滤镜页签 / 配色圆板 / 采样倾向 / 采样强度 / 尺寸 / 间距）+ 恢复推荐值 |
| `components/AuthForm.tsx` | 左右分栏；持有 `filter` + `values: Record<EffectFilter, EffectValues>`，**每个 filter 各存一套值** |
| `app/globals.css` | 「登录 / 注册页：ASCII / Dither 效果」段（`.fx-auth` / `.fx-stage` / `.fx-panel` / `.fx-slider` / `.fx-seg` / `.fx-swatch`） |

**踩坑记录（2026.11.24，3 条）**：

1. **`maskOpacity()` 的单位 bug 会让整幅输出变纯白**。`MASK_BASE` 存的是小数 `[0.54, 0.2, 0.38]`，但公式写成 `base + (100 - base) * Math.pow((v-50)/50, 1.08)`——`100 - base` 等于 99.46，`mask=88` 会算出 **74.49**，`rgba(255,255,255,74.49)` 被浏览器钳成完全不透明白，把下层内容整幅盖掉。**凡是 base 类量存小数，公式里就不能再乘 100**；这类"百分比 vs 小数"混用是本项目第二次踩到（上一次是环形卡片的 `alpha <= 0.002` 阈值）。定位手段：在 mask 前后各读一次画布像素，mask 前 129595 个非白像素、mask 后 0 个，再打印三个色标的 alpha 值即可一击定性。
2. **交叉淡入不能「把旧帧叠回去」**。原实现是 `renderEffect()` 画完新帧后，在 rAF 里 `globalAlpha = 1 - t; drawImage(prev)` 把旧帧盖回去淡出；实测六个配色的画布像素完全相同，而探针显示 `drawAscii` 采到的颜色每个配色都不同 → 旧帧被永久留在最上层。**正确做法是每帧从零重绘两层**：`renderEffect()` 后立刻 `copyCanvas(canvas)` 把新帧存成 `next`，rAF 里 `clearRect` → 画 `prev`（alpha=1）→ 画 `next`（alpha=t），`t=1` 时收尾。这样不依赖画布上残留的内容，任何一帧都是完整合成结果。**定位这类"输入对、输出不变"的 bug，最快的办法是加一个开关把可疑逻辑整个关掉做反证**（本次把 `changed` 强制置 false 后六配色全部正确，直接锁定淡入）。
3. **自检脚本改 React 受控 range 必须用原生 value setter**。`el.value = '30' + dispatchEvent(new Event('input'))` 对 React 受控输入完全无效（React 用自己的 value tracker 比对，直接赋值会被判定为无变化），必须 `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v)` 再派发 `input` / `change`；另外 `.mjs` 文件里不能出现 TS 的 `as HTMLInputElement` 断言（SyntaxError）。

**已知取舍**：Dither 在推荐 `采样强度 = 100` 时 `levels = max(2, round(range(100, 8, 2))) = 2`，即每通道只保留 1 bit；调色板先按亮度重着色采样层、再被 1-bit 量化成 0/255，所以**配色只改变抖动图样（经亮度）而不改变输出颜色**——这是规格公式的必然结果，不是缺陷。想看清配色效果可以把 `采样强度` 调低（级数变多）或把 `蒙版强度` 调低。


## 5.18 登录 / 注册页「左图右表」版式的实现约束（2026.11.24 晚）

整页左右两栏：左侧一张大圆角卡片，点阵图画铺满整卡；右侧是表单卡片。`lib/effects/*` 与 `EffectStage` / `EffectPanel` **一行未改**（F-50 的全部能力都在），改的只是容器与摆放。

| 文件 | 改动 |
| --- | --- |
| `components/AuthForm.tsx` | 整文件重写。新增 `showPwd`（密码显隐）与 `panelOpen`（参数面板展开，**默认 `false`**）两个 state、`resetEffect()`（两个滤镜一起回推荐值 + toast）。JSX = `.fx-page` → `.fx-page__bg` → `.fx-auth` → 左 `.fx-auth__media` > `.fx-card`（`EffectStage` + `.fx-card__reset`「↺ 重置」+ `.fx-card__tune`「调整效果 / 收起参数」+ `.fx-card__quote`）+ 条件渲染 `<EffectPanel>`；右 `.fx-form.card.p-7` |
| `components/Icon.tsx` | 新增 `reset` / `sliders` / `eye` / `eyeOff` 四个图标路径 |
| `app/globals.css` | 原「登录 / 注册页：ASCII / Dither 效果」段改写为新版式段：`.fx-page{relative isolate overflow-hidden}`、`.fx-page__bg{absolute inset-0 -z-10}`（`img` 上 `scale(1.25) blur(64px) saturate(1.3) opacity:.5`）、`.fx-auth{grid items-center gap-10 desktop:grid-cols-[minmax(0,24rem)_minmax(0,22rem)] desktop:justify-center}`、`.fx-card{aspect-ratio:6/7 + 两层落影}`、`.fx-card .fx-stage{absolute inset-0 h-full w-full max-w-none rounded-none; aspect-ratio:auto}`、`.fx-card__reset/.fx-card__tune{absolute top-4 z-10 毛玻璃药丸}`、`.fx-card__quote{absolute inset-x-0 bottom-0 p-6 + 自下而上渐变压底}`、`.fx-form` / `.fx-passwrap` / `.fx-passwrap__eye`、`@media (pointer:coarse)` 抬高触控目标 |
| `tailwind.config.ts` | `fontFamily` 新增 `serif`；`:root` 新增 `--font-serif: Georgia, 'Times New Roman', 'Songti SC', 'Noto Serif SC', SimSun, serif`（**不额外加载字体文件**） |

**四个关键约束**：

1. **`.fx-page` 必须 `isolate`**。背景图用 `-z-10`，若 `.fx-page` 不造堆叠上下文，负 z-index 会跑到 body 背景后面被整块盖住（实测页面只剩一片粉底、图完全消失）。
2. **舞台铺满卡片靠覆盖而不是改组件**。`.fx-card .fx-stage` 用 `absolute inset-0 + aspect-ratio:auto` 把 `EffectStage` 的外框撑成跟卡片一样大，圆角由 `.fx-card` 的 `overflow:hidden + rounded-lg` 裁出来——`EffectStage.tsx` 与 `globals.css` 里原有的 `.fx-stage` 规则都不用动，这正是「面板默认收起时首屏也有一张满卡图」的原因。
3. **参数面板默认收起、入口是卡片右上角一颗药丸**。参考图里没有面板，但面板是 ASCII / Dither 的控制面，所以保留为「调整效果」按需展开；展开时面板排在卡片正下方、与卡片同宽（实测同为 384px）。
4. **文案用站点自己的「一个社区，任何可能。」**（衬线体 + 第二行 `<em>` 斜体，对应参考图 "Your browser," roman + "at command." italic 的结构），不照抄参考站文案；卡片圆角用设计令牌 `lg`（16px）而不是参考图的 24px，与右侧表单卡片一致。

**踩坑记录（2026.11.24 晚，3 条）**：

1. **卡片文案会折出孤字**。「一个社区，任何可能。」在 `text-3xl` + 384px 卡片里被断成「一个社区，任何可 / 能。」，加 `<br/>` 强制两行解决。
2. **眼睛按钮不能放进 `<label>` 里**。密码输入框外要用 `.fx-passwrap` 包住，眼睛按钮放在 wrapper 外（label 内嵌 button 会让点按钮同时触发聚焦输入框，行为很怪）。
3. **自检脚本两处误报**：登录按钮「通栏」应跟 `.fx-form__body` 的内容区比（294px）而不是卡片外宽（352px）；注册页字段数必须用直接子代选择器 `.fx-form__body > .field, .fx-form__body > .fx-passwrap`，否则 `.fx-passwrap` 里的 label 会被重复计数成 5 个字段。

**验证**：`npx tsc --noEmit` 干净、`npm run build` ✓（22 条路由）；`C:\Users\atom2\.dsh\skills\copycat\scripts\shot-login-layout.mjs` 30 项断言 → **ALL_LOGIN_LAYOUT_OK**（卡片 384×448、画布位图同尺寸、点阵 opaque 16800/16800、面板默认收起 / 展开后与卡片同宽、重置回 37、密码显隐与 aria-label、移动端单列堆叠无横向溢出、注册页同版式 4 字段、0 console / page 错误）；`shot-fx-login.mjs` 34 项断言在新区件下仍 **ALL_FX_OK**（已改为先点「调整效果」再测面板）；四套 e2e 无回归。


## 5.19 登录 / 注册页左卡点阵蝴蝶的实现约束（2026.11.25）

| 项 | 约束 |
| --- | --- |
| 蝴蝶不是图片文件 | `lib/effects/butterfly.ts` 每帧用 Path2D 现画一张 600×700 画布（`BUTTERFLY_W` / `BUTTERFLY_H`），再当普通「素材」喂给既有的 `buildSampler` + `renderEffect`，所以参数面板对蝴蝶和照片行为完全一致 |
| 颜色由画布自己负责 | 形状只带亮度，颜色统一走 `ink(luma)`；有调色板时查 256 项 LUT，「原色」时用站点紫色阶 `[[47,37,79],[74,53,129],[123,95,226],[179,157,240]]`。因此 `renderEffect` 的 `lut` 参数在蝴蝶模式下必须传 **null**（否则二次映射），采样器也用 `lut=null` 建 |
| 每帧重建采样器 | 蝴蝶模式不走 `ensureSampler()`（开头直接 return），由动画循环每帧 `buildSampler(off, box.w, box.h, null)`，约 4-5ms，可接受 |
| 造型约束 | 两对翅在体侧留出间距（`FORE_AT=[0,-74]` / `HIND_AT=[0,46]`）避免糊成一团；上前翅高耸近三角、下后翅圆润带三圈眼斑；翅缘先深色勾边再一道亮描边，轮廓才立得住；整体 `ZOOM=1.16` 放大，但前翅外缘最远点 × ZOOM 必须 < 画布半宽（否则满展时被裁掉） |
| 动画约束 | `period=1.15`，下后翅相位 −0.55；`flapX=0.55+0.45f` / `flapY=1-0.1(1-f)` / `tilt=-0.1(1-f)*side`；代码顺序必须 `translate → rotate(tilt) → scale(side*flapX, flapY)`（矩阵 T·R·S）；`prefers-reduced-motion` 只画一帧静态（f=0.62、无漂移） |
| 接口改动面 | `lib/effects/sampling.ts` 的 `Source` 加 `HTMLCanvasElement` + `sourceSize()` 读 `canvas.width/height`；`lib/effects/render.ts` 的 `drawCover` / `renderEffect` 形参类型换 `Source` |
| 整页纯色底 | `.fx-page` 用 `--fx-page-bg:#f3eefc` + `background-color`，**不写 `background-image`**；以后要换图片只改这一处 + 把 `AuthForm` 的 `kind="butterfly"` 换回 `src`+`kind="image"` |
| 自检 | `C:\Users\atom2\.dsh\skills\copycat\scripts\shot-login-layout.mjs`（`node shot-login-layout.mjs [baseUrl] [outDir]`，必须 `channel:"msedge"`）：47 项断言，含左右镜像相关 > 0.8、翅面比边缘暗 > 8、两帧 260ms 后不同、减弱动效两帧相同、页面 `background-image` 为 none |

> 两条测量教训：① `page.emulateMedia({ reducedMotion: "reduce" })` 才让 `matchMedia` 生效，`chromium.launch({ reducedMotion })` **不生效**（实测 `matches` 仍为 false，会把「动画正常」误报成「减弱动效失效」）；② 卡片有 1px 边框，舞台 / 画布铺满的是**内容区**（`clientWidth/clientHeight`），拿 `getBoundingClientRect()` 和边框盒比会永远差 2px。


## 5.20 登录 / 注册页 ColorBends 背景的实现约束（2026.11.25）

| 文件 | 职责与要点 |
| --- | --- |
| `components/ColorBends.tsx` | React Bits ColorBends 源码的完整 TypeScript 移植（`use client`）。fragment shader 管全部视觉：`uRot` 旋转、`uScale` / `uFrequency` 控制色带密度、`uWarpStrength` 曲流、`uPointer` + `uParallax` 指针视差、`uColors`（最多 8 色）渐变、`uNoise` 可选噪声、`uIterations` / `uIntensity` / `uBandWidth` 影响对比与带宽；`uTransparent` 让画布透明。渲染用 three.js 的 `WebGLRenderer` + 全屏三角面，`rAF` 循环，`ResizeObserver` 跟随容器，`document.visibilitychange` 停笔。 |
| `components/color-bends.css` | 源码 CSS 原样 + 末尾「本站适配」段。适配只做三件事：`.fx-page__bends { position:absolute; inset:0; z-index:0; pointer-events:none }`、`.fx-page__bends canvas { display:block; width:100%; height:100% }`。 |
| `components/AuthForm.tsx` | 在 `<section className="section fx-page">` 里、`.shell-inner` 之前挂 `<ColorBends className="fx-page__bends" colors={[#c4b5fd, #8b5cf6, #4c1d95]} rotation={90} speed={0.2} scale={1} frequency={1} warpStrength={1} mouseInfluence={1} noise={0.15} parallax={0.5} iterations={1} intensity={1.5} />`，并留注释说明降级路径。 |

关键取舍：

1. **画布透明 + 纯色兜底，而不是把色带当唯一底色**。`.fx-page` 自己保留 `--fx-page-bg:#f3eefc` 纯色底（`background-color`，不写 `background-image`），ColorBends 画布叠在上面。WebGL 不可用、着色器编译失败或渲染抛错时组件不挂画布，页面退化成干净的浅紫纯色，绝不会黑屏或花屏。这与 5.11「首页整屏面板」的做法一致：**任何 WebGL 效果都必须有不依赖 WebGL 的兜底底色**。
2. **背景层必须 `pointer-events:none`**，否则会挡住登录表单与左卡的点击；内容层 `.shell-inner` 用 `z-index:10` 压在背景之上，背景层 `z-index:0`。
3. **配色只取站点紫**（`#c4b5fd` → `#8b5cf6` → `#4c1d95`），与 hero、主按钮、页头描边同色系，不引入第五种色相。
4. **`rotation={90}`**：色带竖向流动，和首页整屏面板的竖向滚动手势同向，观感不冲突。

踩坑：

- **不能用 `gl.readPixels` / `canvas.toDataURL` 验证「画面在动」**：three.js 默认不开 `preserveDrawingBuffer`，合成之后绘制缓冲区就清了，读回来永远是空白，两帧必然相同 → 假失败。正确做法是 `page.screenshot({ clip })` 对同一块纯背景区域连拍两次比 base64。
- **给截图加 `m.location().url`**：定位「资源 400」时，只记 console 文本不够，必须同时记当前页面 URL，否则分不清是在打本地还是公网。
- **`BASE` 与 `BASE_URL` 是两个环境变量**：`scripts/shot-*.mjs` 读 `BASE`，`scripts/e2e-*.mjs` 读 `BASE_URL`。写错会让整轮悄悄打在本地服务上（曾因 publish 后没重启本地服务，报出 34 条假 400）。


## 5.23 顶部导航四张卡与「关于我们」页的实现约束（2026.11.25）

| 文件 | 职责与要点 |
| --- | --- |
| `components/SiteHeader.tsx` | 四张卡的唯一来源：`items: CardNavItem[]` 顺序固定为 首页 / 开发组 / 项目 / 账号。「项目」卡按登录态分支（已登录 = 上传项目 + 我的项目 + `user.role === "admin"` 时的管理后台；未登录 = 最新项目），用 `...(cond ? [{...}] : [])` 展开而不是先 push。「账号」卡未登录两个链接、已登录只剩退出登录（无 href 的 button，靠 `onLinkClick` 里 `link.label === LOGOUT_LABEL` 触发 `useLogout().logout()`）。 |
| `app/about/page.tsx` | 新增独立页：`page-hero`（面包屑 + 标题 + 描述 + 按登录态的主按钮）→「我们是谁」→ 三个开发组卡片（数据直接取 `lib/groups.ts` 的 `GROUPS`，每张卡带 `g.color` 的图标底 + `g.desc` + 查看项目链接）→「团队成员」占位节。`export const dynamic = "force-dynamic"`（hero 按钮要读 `getCurrentUser()`）。 |
| `app/globals.css` | 无需新增规则：全部复用 `.page-hero` / `.section` / `.section__head` / `.eyebrow` / `.card` / `.project-grid` / `.empty-note` / `.hero__buttons` / `.btn--*`。 |

关键取舍：

1. **「关于我们」做成独立页而不是首页锚点**。F-42 曾把首页「关于本站 / 认识社区」区块整块删除，所以 `/#about` 早已不存在；用户要求「单独开一个新的网页」，就直接新建 `app/about/page.tsx`，页头「首页」卡第二个链接指向它。
2. **成员内容留空但不留空页**。用户明确「内容待定」，所以「团队成员」节用 `.empty-note` 写清楚待补充什么（姓名、组别、方向、代表作），而不是放假人名——假数据比空节更难清理。
3. **管理员的三项入口按身份收拢**。「管理后台 `/admin`」只对 `user.role === "admin"` 出现，普通登录用户看不到；CTA 仍是「我的项目」`/dashboard`，文案与目的地一致。
4. **组介绍文案继续用 `lib/groups.ts` 的占位 desc**（`组介绍文案待提供：…`），不在 `/about` 里另写一份，避免两处文案打架。

踩坑：

- **`export const metadata: Metadata` 必须 `import type { Metadata } from "next"`**，漏了会报 `TS2304: Cannot find name "Metadata"`。
- 组卡图标底色直接内联 `style={{ background: g.color }}`（`GROUPS` 每条都带 `color`），比再建三套 class 省事，也保证和分组页卡片同色。

## 5.25 首页图片区与项目文件分栏实现约束（2026.12.08）

| 模块 | 约束 |
| --- | --- |
| `app/page.tsx` / `GroupBookCard.tsx` | 首屏不输出操作按钮或滚动控件；第二屏不输出额外标题区，三张开发组卡直接等尺寸占据整屏并使用大幅图片+图内文字，窄屏单列，图片使用项目封面或明确回退素材 |
| `app/projects/[id]/*` | `/` 仅项目说明并保留文档侧栏，正文使用主要宽度；`/video` 仅讲解视频，`/files` 仅文件浏览；视频与文件页使用满屏内容区并省略重复介绍标题，共享 `ProjectPageHeader` 与 `ProjectNav` 保持三个页面导航一致 |
| `FileBrowser.tsx` | `buildTree()` 后只渲染 `current.children`，BatchDownload 仅作用于当前层文件；`readmes[dir]` 在当前目录列表旁渲染 README，文件行显示 `uploadedAt` 最近更新时间，避免递归平铺 |

- 目录跳转使用 `?dir=` 保留可分享 URL；面包屑、级联菜单和目录行统一调用 `selectDir()` 同步浏览器历史。
- README 预览沿用既有 Markdown renderer，原始文件仍通过 blob 路由访问；目录无 README 时不显示空的预览栏。

## 5.24 页脚四栏按登录态渲染的实现约束（2026.11.25）

| 文件 | 职责与要点 |
| --- | --- |
| `components/SiteFooter.tsx` | 四栏 = 社区 / 开发组 / 开始 / 说明；新增 `user: PublicUser | null` 入参（类型来自 `lib/db.ts`，**不是 `lib/auth.ts`**，`lib/auth.ts` 只 re-export 类型）；「开发组」栏只有三个开发组（上传项目入口已按用户要求删掉） |
| `app/layout.tsx` | 已有一份 `await getCurrentUser()`，同时传给 `<SiteHeader user={user} />` 与 `<SiteFooter user={user} />`，不再多查一次库 |
| `app/globals.css` | 页脚四栏样式不变（`.site-footer__top` 仍是 flex-wrap 栅格），无需新增 CSS |

1. **「开发组」栏只有三个开发组**。「上传项目」在页脚删掉后，入口仍有三处：顶部导航「项目」卡、首页 hero「上传项目」按钮、上传页自身。
2. **页脚保持服务端组件**。只加一个 prop，不引入 `use client`；登录态由 layout 的服务端查询提供，SSR 直接输出对应链接，禁 JS 时也是对的。
2. **「开始」栏的三个条件**：`!user` → 登录 + 注册；`user` → 我的项目 + 上传项目；`user.role === "admin"` → 追加管理后台。管理员看不到「登录 / 注册」，未登录看不到「我的项目 / 上传项目 / 管理后台」。
3. **「关于我们」指向独立页 `/about`**，不再用 `/#about` 这类首页锚点（首页锚点已被并行会话的整屏面板改动打乱，`#top` / `#groups` 都不可靠）。
4. **踩坑**：`lib/auth.ts` 没有导出 `PublicUser`（只有 `toPublicUser` / `getCurrentUser`），类型要从 `lib/db` import，否则 TS2724。

## 5.20 登录 / 注册页：一个框 + 点阵背景也出字符（2026.11.25）

| 约束 | 说明 |
| --- | --- |
| 外框结构 | `components/AuthForm.tsx` 的左图右表合并成单个 `.fx-shell`（`app/globals.css`）：`grid w-full overflow-hidden rounded-lg bg-white desktop:grid-cols-[24rem_22rem]` + 1px 边 + 两层落影；右半 `.fx-shell__form` 用 `border-t desktop:border-l desktop:border-t-0` 画 1px 分隔线 |
| 左半画布 | `.fx-shell__media` 窄屏 `aspect-[6/7]`、宽屏 `desktop:aspect-auto`（跟右半表单同高）；`.fx-shell__media .fx-stage` 用 `absolute inset-0` 铺满，圆角由外框 `overflow-hidden` 裁剪 |
| 参数面板宽度 | 展开时与整框同宽：`.fx-panel { @apply card w-full max-w-none desktop:max-w-[46rem] p-4 }` |
| 背景出字符 | `lib/effects/butterfly.ts` 的背景必须保持**中明度**（当前 `#9b83de → #bda6ea → #d6c8f5`，亮度约 0.58~0.82），并加 26 块确定性亮 / 暗斑（`blob()` + `i * 2.399` 黄金角）打散平坦渐变 |
| 蝴蝶对比 | 蝴蝶整体压暗到 0.04~0.52（前翅 0.44/0.1/0.24/0.52、后翅 0.4/0.07/0.46、身体 0.05/0.15/0.07），保证与背景至少差 25 级亮度 |
| **不要把背景改回近白** | `lib/effects/render.ts` 的 `drawAscii` 有 `black = 0.22 * strength` 偏移 + `if (tone <= 0.02) continue`；近白像素算出的 `lev` 恒为 0，整格被跳过，背景会重新变成空白 |
| 页面底色 | `.fx-page` 仍写 `background-color: var(--fx-page-bg)`（默认 `#f3eefc`）作为 WebGL 背景不可用时的兜底；首屏流体色带是另一需求（`components/ColorBends.tsx`，类 `.fx-page__bends`） |
| 自检 | `node shot-login-layout.mjs [baseUrl] [outDir]`（**68 项断言**）：整框 960×674 / 左半 480px / 右半 448px / 1px 分隔线、表单内边距 36px、画布四角非白占比 > 3%、背景平均亮度 − 蝴蝶主体 > 25（实测 39）、主体横向跨度 ≥ 40%、翅面最明显一帧比背景暗 > 10（实测 14.8~15.0）、两帧不同（在动）、减弱动效两帧相同、各档字号（24/12/12/14/12/13）、四处 `text-align:center`、标题+副标题+标签+按钮四者水平中心偏移 ≤ 2px、登录与注册按钮距表单底部偏移相同（76px） |
| 实测值 | 四角非白占比 `[1, 1, 0.6674, 0.6678]`，背景平均亮度 241 vs 蝴蝶主体 202（差 39），主体跨度 48~50%，翅面最明显帧 gap 14.8（公网）/ 15.0（本机） |

## 5.21 登录 / 注册页：给定蝴蝶素材图与框放大（2026.11.25）

| 项 | 约定 |
| --- | --- |
| 素材预处理 | `D:/Blog/tmp-gif/make_source.py`（PIL + numpy）：放大 2 倍 LANCZOS → 裁到不透明像素外框（留 3% 边距）→ 亮度按 `[p2, p98]` 拉伸到 **0.10~0.52**（比点阵背景 0.58~0.82 暗）→ 保留 Alpha（alpha≤8 置 0）→ 存 `public/media/butterfly-source.png`（358×268，48KB） |
| 为什么画布只留亮度 | `buildSampler` 与 `drawCover` 都按亮度查调色板 LUT，所以颜色统一由 LUT 负责；画布自己着色会被 LUT 二次映射，切换配色就失效了 |
| 原色兜底 | `paletteById("original").stops` 为 null，蝴蝶模式必须在 `lib/effects/palettes.ts` 显式用 `ORIGINAL_RAMP_LUT`（站点紫色阶 #2f254f→#4a3581→#7b5fe2→#b39df0），否则灰阶画布整页变灰 |
| 蝴蝶构图 | `lib/effects/butterfly.ts` 的 `paintButterfly(canvas, t, img, reduced)`：只画背景 + 画素材图；左右两翅各绕体侧（画布水平中心）旋转，画布 y 向下故左翅取正角、右翅取负角，两边翅尖才同时朝上；先画不旋转的中间条（`x∈[-0.1w,0.1w]`）盖住接缝；两翅 clip 时 `y` 方向各外扩 0.35h / 1.7h 防旋转后被裁；`IMG_W=570`、`translate(W/2+ox, H/2-58+oy)`；收拢按 `0.12*(1-f)` 压暗 |
| 框体尺寸 | `.fx-auth` 60rem；`.fx-shell` `desktop:grid-cols-[30rem_28rem]`（960px）+ `desktop:h-[42rem]`；`.fx-shell__form` 内边距 `p-9`(36px)；`.fx-form` / `.fx-form__body` 用 flex-1，提交按钮 `mt-auto` → 登录（2 字段）与注册（4 字段）共用同一框尺寸，只换文案 |
| 文字缩小与竖直接中 | 标题 `.fx-form__title` `text-[1.5rem]`(24px)、副标题 `.fx-form__sub` `text-xs`(12px)、标签 `.fx-form__body .field__label` `text-xs`(12px)、输入 `.fx-form__body .input` `text-sm`(14px) + `py-2`、页脚 `.fx-form__foot` `text-xs`(12px)、提交按钮加 `btn--sm`(13px)；**横向一律靠左**（第一版曾把这几块设成 `text-align:center`，用户 m08999 纠正为「不是横向的居中，横向依旧是靠左。是竖直方向上的居中」后已全部撤销，输入框文字也不居中）；竖直居中由 `.fx-shell__form` 的 `desktop:justify-center` + `.fx-form__fields` 的 `desktop:min-h-[18rem] desktop:justify-center` 共同完成；按钮 `mt-auto` → `mt-6`（紧跟字段区，不再抢剩余空间贴框底） |
| 素材图加载 | `EffectStage` 的 `bflyRef` + `bflyReady`（`new Image()`，onload 后 setState）；`draw()` 的 lut 实参统一传 `lutRef.current`（不再是蝴蝶传 null） |
| 用户给的「gif」 | 实际是**静态 WebP**（PIL：`format WEBP`、`size (214,166)`、`frames 1`、`is_animated False`），没有多帧可播 |

**测量教训**：① 翅膀在扇动，横向跨度随帧变化（33%~50%），自检要采一个扇动周期（1.15s）内的多帧取最宽一帧；② 主体亮度别用固定列区间（翅膀旋转会移出该区间），用每帧最暗 25% 列与左右边缘 8 列比；③ `performance.getEntriesByName()` 要用完整 URL，查不到相对路径，改用 `getEntriesByType("resource").filter(r => r.name.includes(...))`。


## 5.22 登录 / 注册页：文字缩小 + 竖直方向居中（2026.11.25）

| 项 | 约定 |
| --- | --- |
| 用户原言 | 「把登录页文字缩小，然后登录/注册按钮和上方的文字居中，保证登录/注册按钮位置相同」；随后纠正「不是横向的居中，横向依旧是靠左。是竖直方向上的居中」 |
| 横向 | 一律靠左：标题 / 副标题 / 字段标签 / 页脚 `text-align` 回到 `start`，输入框仍通栏且文字不居中（中文与密码居中输入会难打字） |
| 竖直 | `.fx-shell__form` 加 `desktop:justify-center`（整组内容在 42rem 高的框里居中，实测标题上方与页脚下方各留 61px）；`<form>`（`.fx-form__body`）只负责竖排（`mt-8 flex flex-col`，去掉 flex-1 与 gap-5） |
| 登录 / 注册等高 | 新增 `.fx-form__fields`（`flex flex-col gap-5 desktop:min-h-[18rem] desktop:justify-center`）：按注册 4 个字段量出约 292px，取 min-h 18rem=288px；字段在它内部竖直居中，于是登录（2 字段）与注册（4 字段）字段区等高（288 / 292px）→ 按钮 `mt-6` 紧跟其后，落点差 2px |
| 为什么不用 19rem | 19rem 会让登录态 2 字段的空隙从 77px 涨到 85px，视觉更散，而 2px 的按钮差不可感知；自检断言用 ≤3px 容差 |
| 测量教训 | 跨页比较按钮位置必须用「相对外框 `.fx-shell` 的偏移」（`btnRect.top - shellRect.top`），不能用文档坐标——前面点面板滑杆时 Playwright 会自动滚动页面，`window.scrollY` 会把两侧测量值污染成 35px 假差异 |
| 验证 | `shot-login-layout.mjs`（channel:'msedge'）新增 12 项断言共 70 项，本地与公网均 ALL_LOGIN_LAYOUT_OK；四套 e2e 全绿 |

## 5.17 品牌 logo 资源的实现约束（2026.12.09）

| 事项 | 结论 |
| --- | --- |
| 原始素材 | 用户上传 `Huli.png`（783×767，水彩狐狸 + 蓝色电路线，白底**不透明**）→ 存为 `public/media/logo-huli.png` |
| 导航 / 页脚用整幅缩放图 | 用户 2026.12.09 定稿：导航与页脚一律用**整幅** `public/media/logo-mark.png` 缩放，不用头部特写。因此尺寸抬到 34px（`.card-nav__logo .site-logo__mark`）/ 36px（页脚），低于 30px 整幅会糊成灰雾 |
| 头部特写仅留作备用 | `public/media/logo-head.png` 由脚本裁出（原图 x 25.5%~62.5%、y 2.5%~40%，补方 256px），目前只用于 `app/icon.png` / `app/apple-icon.png` 这类 16~32px 场景 |
| 首屏不放 logo | 用户 2026.12.09 明确「首屏不要放logo」：`app/page.tsx` 已删掉整个 `.hero__logos` 区块（含原四个「合作机构 Logo（占位）」文本），`.hero__logo-badge` 相关 CSS 一并移除，首屏只剩 `hero__title` 与 `hero__desc`（没有任何按钮与 logo） |
| favicon | App Router 文件约定：`app/icon.png`(256) 自动产出 `/icon.png`，`app/apple-icon.png`(180) 产出 `/apple-icon.png`；**不要**再写 `metadata.icons` 覆盖它 |
| 生成脚本 | `scripts/make-logo-icons.py`（Pillow，读 `logo-huli.png` 出 `logo-head.png` / `icon.png` / `apple-icon.png`），换裁切框后重跑即可 |
| CSS 约束 | `.site-logo__mark` 必须带 `bg-white object-cover`（素材白底，去掉底色会在深色页头上露馅）；`.card-nav__logo .site-logo__mark` 从 24px 抬到 30px，否则 60px 顶栏里狐狸辨识不出 |
| 为什么不用 next/image | 512px 静态 PNG 不需要优化管线；`card-nav.css` 直接给 `.site-logo__mark` 写死宽高，`next/image` 的 fill/尺寸约束反而打架 |
