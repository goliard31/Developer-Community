|#|demo|2026.12.09|站点品牌标识换成用户上传的狐狸水彩图：导航与页脚用头部特写 `public/media/logo-head.png`（30px / 36px 下才看得清轮廓），首屏品牌标记用整幅 `public/media/logo-mark.png`（96px 白底圆角方块，取代原来的四个「合作机构 Logo（占位）」文本），favicon 与 iOS 图标由 `scripts/make-logo-icons.py` 生成 `app/icon.png`(256) 与 `app/apple-icon.png`(180)；`.site-logo__mark` 补 `bg-white object-cover`，`card-nav.css` 的 logo 24→30px|用户要求（2026.12.09）「把需要logo的地方换成这个图片」|
|#|demo|2026.12.08|首页首屏移除全部操作按钮与滚动控件；第二屏保留说明文案，三个开发组卡片改为等尺寸的大幅图片+文字卡；项目说明、讲解视频、项目文件拆为 `/projects/[id]`、`/video`、`/files` 三个页面，说明文字区扩大，视频与文件页使用满屏内容区且不显示重复介绍性标题；文件页按当前目录直系条目显示，在当前层渲染 README.md，并为文件显示最近更新时间，目录结构与 GitHub 浏览体验一致|用户要求（2026.12.08）|
|#|demo|2026.11.25|页脚「开发组」栏删掉「上传项目」（用户要求「页脚开发组那一栏把上传项目删掉」）：`components/SiteFooter.tsx` 开发组栏只保留三个开发组；「上传项目」入口仍保留在顶部导航「项目」卡、首页 hero 按钮、上传页自身。验收：tsc/build 干净，本地与公网页脚四栏实测一致（开发组 = 项目组 / 研发组 / 设计组），六套 e2e 全绿，本地与公网 shot-cardnav / shot-mobile 全绿，已发布。|
|#|demo|2026.11.25|页脚四栏按用户要求重排（原文「页脚的几栏也改一下：社区：首页 最新项目；开发组不变；开始：登录（如果没登录）注册（如果没登录）我的项目（如果登录）上传项目（如果登录）管理后台（如果是管理员）；说明：关于我们 版权信息」）：`components/SiteFooter.tsx` 四栏改为 社区 / 开发组 / 开始 / 说明，新增 `user` 入参由 `app/layout.tsx` 传入 `getCurrentUser()` 结果；「开始」栏按登录态与角色渲染；「关于我们」指向独立页 `/about`；清掉 `/#top`、`/#groups` 等失效锚点。验收：tsc/build 干净，未登录与管理员两种态实测栏目与链接正确，390 无横向滚动，六套 e2e 全绿，本地与公网 shot-cardnav / shot-mobile 全绿，已发布。|
|#|demo|2026.11.25|顶部导航四张卡按用户要求重排（原文「把菜单改为：首页 开发组 项目 账号；首页：Home 关于我们；开发组不变；项目：上传项目 我的项目 管理后台（如果是管理员）；账号：登录前 登录 注册，登录后 退出登录；关于我们单独开一个新的网页，内容待定，大体是介绍开发组成员的」）：`components/SiteHeader.tsx` 的 items 重排为 Home（首页 `/` + 关于我们 `/about`）/ 开发组（三组不变）/ 项目（上传项目 `/upload` + 我的项目 `/dashboard` + 仅管理员 管理后台 `/admin`；未登录只给最新项目 `/#latest`）/ 账号（未登录 登录 + 注册，已登录 退出登录）；新建 `app/about/page.tsx`（page-hero + 「我们是谁」+ 三个开发组卡片（数据来自 `lib/groups.ts`）+ 「团队成员」占位节，成员介绍内容待补充）；新增 F-58 / T-53|用户确认（2026.11.25）|
|#|demo|2026.11.25|顶部导航已登录 CTA 从「上传项目」`/upload` 改成「我的项目」（用户要求「把登录后的右上角按钮从 上传文件 改成 我的项目」）：只改 `components/SiteHeader.tsx` 第 93 行 `cta` 一处——`{ label: "上传项目", href: "/upload" }` → `{ label: "我的项目", href: "/dashboard" }`（文案与目的地一致：按钮写「我的项目」就落到用户自己的项目列表；管理员另有「项目」卡里的「管理后台」`/admin` 入口，`home` / `homeLabel` 那套角色分流仍服务于卡片链接，未受影响），并把第 14 行注释同步。四张卡与「项目」卡里的「上传项目 `/upload`」入口保持不变，上传仍可从首页 hero、分组页、页脚、上传页自身进入。同步更新 `C:\Users\atom2\.dsh\skills\copycat\scripts\shot-cardnav.mjs` 第 153 行断言（`cta.includes("我的项目")`）。验证：`npx tsc --noEmit` 干净、`npm run build` 成功；本地 `shot-cardnav.mjs` → SHOT_CARDNAV_OK（13 项，其中「已登录 CTA = 我的项目」），另用 Playwright 实测管理员登录后 CTA 文本「我的项目」、`href=/dashboard`、点击落地 `/dashboard` 且 h1 为该用户自己的项目列表、`shot-mobile.mjs` → ALL_MOBILE_OK（102 项）、六套 e2e 全绿；已发布 47.93.131.117，公网同样三项全绿|用户要求（2026.11.25）|
|#|demo|2026.11.25|登录 / 注册页文字缩小一档（标题 40→24px、副标题与标签 14→12px、输入 16→14px、页脚 14→12px、按钮 `btn--sm`），并把标题 / 副标题 / 标签 / 页脚改为居中，保证登录与注册提交按钮位置相同|用户确认（2026.11.25）|
|demo|2026.11.25|登录 / 注册页文字缩小一档（标题 40→24px、副标题与标签 14→12px、输入 16→14px、页脚 14→12px、按钮 `btn--sm`），并把标题 / 副标题 / 标签 / 页脚改为居中，保证登录与注册提交按钮位置相同|用户确认（2026.11.25）|
|demo|2026.11.25|登录 / 注册页加 React Bits **ColorBends** 流体色带背景（用户要求「给登录界面加一个酷炫的背景」）：新增 `components/ColorBends.tsx`（源码完整 TS 移植，three.js WebGL 着色器：旋转 / 频率 / 曲流 / 指针视差 / 八色渐变 / 可选噪声）与 `components/color-bends.css`（源码 CSS + 本站适配段）；`components/AuthForm.tsx` 在 `.fx-page` 里挂 `<ColorBends className="fx-page__bends" …/>`，配色取站点紫 `[#c4b5fd, #8b5cf6, #4c1d95]`、`rotation=90` / `speed=0.2` / `intensity=1.5`；画布 `absolute inset-0 z-0 pointer-events:none` 叠在 `.fx-page` 的 `--fx-page-bg` 纯色兜底之上，WebGL 不可用时组件不挂画布、页面退化为浅紫纯色；新增 F-54 / T-51|用户确认（2026.11.25）|
|#|demo|2026.11.24|顶部导航圆角条透明度调到 72% 白（用户要求「导航页稍微透明一点」）：只改 `components/card-nav.css` 的 `.card-nav__panel` 四个令牌——`--cn-panel` `rgba(255,255,255,.9) → rgba(255,255,255,.72)`（能透出深色 hero 的紫调）、`--cn-highlight` `.9 → .5`（顶部高光太亮会显得不透明）、`--cn-edge` `.22 → .3`（更透明后描边要更明显才勾得出圆角轮廓）、`--cn-shadow` 加深到 `0 16px 34px -14px rgba(74,53,116,.34)`（保证浮起层次）；`--cn-blur` 仍是源码 `blur(20px) saturate(1.6)` 未动。`npx tsc --noEmit` 与 `npm run build` 通过；本地与公网 `shot-cardnav.mjs` 均 SHOT_CARDNAV_OK（13 项断言）、本地与公网 `scripts/shot-mobile.mjs` 均 ALL_MOBILE_OK（102 项、0 console 错误）、六套 e2e 全绿；已发布 47.93.131.117。**本轮一个自查教训**：`shot-mobile.mjs` / `shot-cardnav.mjs` 读的是环境变量 `BASE` 而不是 `BASE_URL`，写错会静默打到本地服务，把本地因 `publish.sh` 重建 `.next` 导致的旧 chunk 400 误报成「公网 34 条 console 错误」|
|#|demo|2026.11.24|全站顶部导航再次换成 React Bits 的 **CardNav**（用户要求「顶部导航页换成这个」并再次贴出源码；同一日内已歷经 原站点导航 → CardNav → GooeyNav → CardNav 三次更换）：重新新建 `components/CardNav.tsx`（源码的完整 TypeScript 移植，约 560 行）与 `components/card-nav.css`（源码 CSS 原样 + 「本站适配」段），**删除 `components/GooeyNav.tsx`（约 950 行）与 `components/gooey-nav.css`**；重写 `components/SiteHeader.tsx`（`.site-top` 退回纯 fixed 定位外壳 + `padding-top:12px`，内部只渲染 `<CardNav>`，`app/layout.tsx` 的引入与 user 传递方式不变）。**同日晚按用户要求「改成小的，按提示词的形状改」**：删掉 SiteHeader 里对 `--cn-bar`(72px) / `--cn-inset`(10px) / `--cn-radius`(0px) 的内联覆盖，让三个令牌回到源码默认值 60px / 8px / 18px，`cardHeight` 由 172 降到 150，`.site-top__inner` 高 72px → 60px，磨砂圆角条改由 CardNav 面板自己画（此前是站点提供全宽通栏、面板自身不画面，偏离源码形状）；视觉条 60px + 12px 上内边距 = 72px 合计不变，仍与 `.hero.hero--waves` 的 `calc(100vh - 72px)` 和各处 `rootMargin -72px` 对齐。四张卡：关于（三个开发组 /#groups、最新项目 /#latest、开始上传 /#start）、开发组（/groups/project、/groups/rd、/groups/design）、项目（最新项目；已登录加上传项目 /upload + 管理后台或我的项目）、账号（未登录 登录 /login + 注册 /register；已登录 退出登录）。CTA 未登录「登录」/login、已登录「上传项目」/upload，配色与 `.btn--primary` 同一组紫渐变。**换肤手法（不碰组件即可换配色）**：源码把 `--cn-panel` 等 16 个令牌内联写在根元素上靠继承传给面板，`card-nav.css` 在 `.card-nav__panel` 上直接写同名属性——「直接应用的声明胜过继承值」——即可覆盖；同类手法在级联菜单 `.repo-panel__cascade .cascade__anchor` 也用过。**与源码的 5 处差异**：import 改 `./card-nav.css`；props 补 TS 类型；新增 `linkComponent` prop；`useLayoutEffect` 换同构版本避免 SSR 警告；删除 SiteHeader 的内联令牌覆盖。**两个真 bug（都在 `scripts/e2e-reveal.mjs`，已修）**：① `waitForSelector(…, {state:"visible"})` 对 `position:absolute` + 祖先 `overflow:hidden` 的内容不可靠、偶发超时 → 改 `waitForFunction` 查 DOM 存在；② 点击汉堡无反应的根因是 **React 未 hydrate 就点击**，而 **React 19 已不在 DOM 上暴露 `__react*` 属性**（`window.next` 也 undefined），「等 `__react` 出现」的探测法会永久超时 → 改用「引擎 effect 已把面板高度写进行内样式」作为 hydrate 信号，并加「点击 → 查 `data-open` → 没开就再点」的重试；同时把 `revealStatsAfterScroll` 从固定 sleep 改成轮询，避免公网冷缓存下把「还没 hydrate」误报成「reveal 失效」。**测量教训**：`scripts/shot-mobile.mjs` 报登录 / 注册页「img 超出视口约 45~52px」——那是 `.fx-page__bg img` 故意 `transform: scale(1.25)` 再做 `blur(64px)` 的装饰底图（祖先 `.fx-page` 是 `overflow:hidden`，视觉上被裁掉），**不是缺陷**；修法是给溢出审计加「祖先链上有 `aria-hidden="true"` 即跳过」，改后回到 102 项全过。**踩坑**：① `.cjs` 补丁脚本里匹配 CSS 注释行的前导空格必须与文件完全一致，差一个空格就 PATCH FAIL；② 补丁脚本要做幂等判断，否则重跑误报；③ 同一文件多处替换要全部成功后再一次性 write。验证：`npx tsc --noEmit` 干净、`npm run build` 成功（22 条路由，`/` 21.9kB、`/projects/[id]` 16.1kB）；`shot-cardnav.mjs` → **SHOT_CARDNAV_OK（13 项断言全过）**，本地与公网各 9 张截图；六套 e2e 本地全绿，公网 `e2e-reveal` / `e2e-cascade` 亦全绿（**注意 e2e 脚本读的环境变量是 `BASE_URL`，不是 `BASE`**，写错会静默打到本地）；本地与公网 `scripts/shot-mobile.mjs` 均 **ALL_MOBILE_OK（102 项）**，`[nav @ 390] 顶栏高 60px、溢出 false`。已发布到 47.93.131.117：公网 `/` `/groups/project` `/login` `/register` `/projects/<id>` 全 200，无 gooey 残留，公网仅 1 个演示项目 p_mwth5hxkg95hwuw6（pinned=true）。新增第 05 章 F-52 与第 09 章 T-49，并把 F-48 / T-45 标注作废|用户要求（2026.11.24）|
#|demo|2026.11.24|主按钮颜色从近黑改成站点主色紫（用户要求「改一下按钮颜色，不要黑色，和整个网页主颜色适配」）：`.btn--primary` 原本用深灰近黑渐变 `#404859→#273042`、描边 `#12161f`，与站点紫色系脱节。只改 `app/globals.css` 的取值、不动 `.btn` 类体系与结构：`.btn` 基类默认材质与 `.btn--primary` 变体覆写同步换成 `--btn-face-top #8b6df8`（= `--color-primary-hover`）/ `--btn-face-bottom #503281`（= `--color-link`）/ 悬停 `#9b7dfb→#5b3a91` / 描边 `#4a3574`（= `--color-purple-700`）/ 文字投影与高光、暗边、按压内阴影、贴地与悬浮投影全部换成 `#33254f` 与 `#4a3574` 的透明度变体；文字仍为白色。未新增任何 React 组件、未动任何 class 名，五层材质、按压下沉、悬停提亮、u 缩放与禁用/焦点约定全部保持。验收：tsc 干净、build 成功；Playwright 读计算样式确认本地与公网静止态 `linear-gradient(rgb(139,109,248), rgb(80,50,129))` + 描边 `rgb(74,53,116)`、悬停 `linear-gradient(rgb(155,125,251), rgb(91,58,145))`；六套 e2e 全绿、本地与公网 shot-mobile.mjs 均 102 项全绿；已发布 47.93.131.117。新增第 05 章 F-49 与第 09 章 T-46|用户要求（2026.11.24）|
#|demo|2026.11.24|删除项目按钮改成 React Bits HoldButton 长按确认（用户要求「将删除项目按钮改成这种」并贴出组件源码）：新建 components/HoldButton.tsx（源码 TSX 移植，导出 HoldButton 与 HoldButtonProps）与 components/hold-button.css（源码 CSS + 「本站适配」段）；components/ProjectActions.tsx 删除原 `btn btn--danger btn--sm` + `window.confirm` 的删除按钮，改为 `<HoldButton size="sm" radius={8} holdTime={1600} fillColor="#d5342a" wave glow resetAfter={0} icon={trash} doneIcon={check} doneLabel={doneLabel}>按住删除</HoldButton>`。`--hb-p`（0→1）由 requestAnimationFrame 写进元素 style，CSS 用它驱动 clip-path 填充边界、SVG mask 波浪边缘与辉光充电；**drive() 与 complete() 互相引用，必须写成函数声明而非 const 箭头函数**（后者 TDZ 报错）。完成态文案三态：完成后「已删除」→ 请求中「删除中…」→ 失败「删除失败」并在 1.2 秒后重新挂载回空闲态可再次长按。无障碍：自带 aria-describedby + .hold-button__sr 屏读文本「按住 1.6 秒以确认」；键盘 Space/Enter 按住同样填充、松开触发、Esc 取消；指针移出 10px 判为放弃；窗口失焦或标签页切走自动取消；窄屏与触屏下按钮抬到 44px 触控高度。顺带修掉 components/EffectStage.tsx 的 TS 收窄报错（闭包内 `canvas` 不再被视为非空）并为登录/注册页效果面板补触控目标（.fx-swatch 22px→32px、.fx-panel__reset →32px），移动端 102 项断言重新全绿。回归自检 scripts/e2e-holdbutton.mjs（20 项断言 → ALL_HOLDBUTTON_OK，本地与公网均通过）；六套旧 e2e 无回归。新增第 05 章 F-47 与第 09 章 T-44|用户要求（2026.11.24）|
#|demo|2026.11.24|移动端适配（用户要求「做移动端适配」）：先建摸底脚本 `scripts/shot-mobile.mjs`（4 个手机视口 390×844 / 375×667 / 414×896 / 360×800 × 8 个页面 + 导航展开态 + 级联展开态，每页断言无横向滚动 / 无元素超出视口 / 触控目标 ≥ 32px），首跑 55 ok / 47 FAIL 把问题量化后逐项修。真问题四类：① 文件表与管理后台表格的「操作」列被 `.repo-panel` 的 `overflow-hidden` 整列裁掉（390 视口下表格 right=443，超出 390）→ 新增通用包裹类 `.table-scroll`（`overflow-x:auto` + `overscroll-behavior-x: contain`），四张表（详情页 FileBrowser、我的项目、管理后台两张、上传预览）各包一层；② 窄屏列太挤 → `.file-table th/td` 内边距 px-5 收窄到 px-3、隐藏「类型」列（文件图标已能表达类型）、隐藏与文件名重复的「查看」链接、操作列改 `flex-nowrap`，6 列的「我的项目 / 项目管理」表隐藏「更新时间」列；③ 触控目标过小 → 导航卡片链接从 25px 抬到 38px（`card-nav.css` 加 `.card-nav[data-narrow] .card-nav__link` 与 `@media (pointer: coarse)`），表格行内链接 / 面包屑 / 代码块复制钮 / 页脚返回顶部统一补 `min-height:32px`（`span` 形态补 `display:inline-flex`）；④ 输入框与按钮偏小 → 窄屏 `.input` 44px、`.btn` `min-height:44px`、`.card.p-7` 收紧内边距。**关键教训：Tailwind 3.4 未扩展 minHeight 刻度，`min-h-*` 不是合法工具类，`@apply min-h-8` 静默失效**（build 不报错但 CSS 里什么都没有，害第一版触控目标一项都没变），涉及 min-height 必须写原生 CSS；溢出审计要沿父链找 `overflow-x: auto/scroll` 祖先，否则合法横向滚动容器里的表格与代码块被大量误报。验收：本地与公网 `node scripts/shot-mobile.mjs` 均 **ALL_MOBILE_OK（102 项断言全过）**，六套旧 e2e 无回归，截图 `screens/mobile-*.png` 34 张 + `screens/public-mobile-*.png`。新增第 05 章 F-45 与第 09 章 T-42|用户要求（2026.11.24）|
#|demo|2026.11.24|全站顶部导航换成 React Bits 的 **CardNav**（用户要求「把所有页面的顶部导航去掉，换成这个」并贴出源码）：`npm i @hugeicons/react @hugeicons/core-free-icons`；新建 components/CardNav.tsx（660 行，源码的完整 TS 移植，行为 / 类名 / 弹簧动画曲线全部一致）与 components/card-nav.css（源码 CSS 原样 + 末尾「本站适配」段）；重写 components/SiteHeader.tsx（保留 site-top fixed 外壳，内部只渲染 CardNav，app/layout.tsx 不动）；app/globals.css 删除 .site-header / .site-nav / .nav-list / .nav-link / .nav-sub / .nav-toggle / .nav-open* 整段，只保留 .site-top 与 .site-logo__mark（后者被 components/SiteFooter.tsx 复用）。四张卡：关于（三个开发组 /#groups、最新项目 /#latest）、开发组（/groups/project、/groups/rd、/groups/design）、项目（最新项目；已登录加上传项目 /upload + 管理后台或我的项目）、账号（未登录 登录 /login + 注册 /register；已登录 退出登录）。CTA 未登录「登录」/login（按用户要求把原「注册」换成「登录」）、已登录「上传项目」/upload。路由链接用 linkComponent={Link} 走客户端导航；退出登录从 components/LogoutButton.tsx 抽出 useLogout() 钩子，CardNav 的无 href 链接走 onLinkClick 调它。**令牌覆盖手法（不碰组件就能换肤）**：源码把 --cn-panel 等 16 个令牌内联写在根元素上靠继承传给面板，card-nav.css 在 .card-nav__panel 上直接写同名属性——「直接应用的声明胜过继承值」——于是把面板 / 瓷砖 / 描边 / 阴影 / 悬停色换成本站浅色紫调；同类手法在级联菜单里用于压 .cascade__anchor。新增第 05 章 F-44 与第 09 章 T-41|用户要求（2026.11.24）|
#|demo|2026.11.24|首页改成 4 个整屏面板并用鼠标滚轮一次平滑切换一屏（用户要求「把首页做成几个大屏，大屏之间通过鼠标滚轮直接平滑切换」）：app/page.tsx 的 5 个 section 加 panel 类并包进 <div className="page-panels">（hero #top / about / #groups / ring-hero #latest / 深色 CTA 新增 id="start"），hero 内加 <a className="scroll-hint" href="#about">（鼠标图标 + 滚轮动画 + 「滚动切换下一屏」文案）；app/globals.css 在「环形卡片：整屏 hero 变体」段之前插入「首页整屏面板」段。**实现方式选型：纯 CSS scroll-snap，不写任何 JS 滚动逻辑**（先实测 4 个视口下各 section 高度都 ≤ 视口高，确认能安全做成整屏面板）。三条关键约束：① 必须用 html:has(.page-panels) 而不是全局 html 开 scroll-snap-type: y mandatory，否则项目详情页 / 分组页 / 登录页都会被拽住（内容比一屏长时滚不动）；② 必须给 .site-footer 单独设 scroll-snap-align: end，否则 mandatory 会把页面一直拽回最后一屏起点、页脚永远滚不到；③ .page-panels > .panel.ring-hero { display: block }——环形卡片那屏的子元素全是绝对定位，不能被面板默认的 flex 布局影响。只在 @media (min-width: 48em) and (min-height: 50em)（桌面且视口够高）下开启，窄屏 / 矮视口自动退化成普通滚动；prefers-reduced-motion: reduce 时 scroll-snap-type: none + scroll-snap-stop: normal + 关滚轮动画。踩坑 4 条：① 全局 scroll-padding-top: 96px（为固定头部留位）会让每次吸附后视口顶部露出上一屏 96px 边条 → 面板页内 scroll-padding-top: 0；② .ring-hero 原有 scroll-margin-top: -96px（为 #latest 锚点抵消 scroll-padding）在面板页会让它吸附到 3000 + 96 → 面板页内 html:has(.page-panels) .ring-hero { scroll-margin-top: 0 }；③ 并发方新文件 components/CardNav.tsx 的 useRef<HTMLElement[]> 在 div ref 回调里收到 null 而 build 报 TS2322: Type 'HTMLDivElement | null' is not assignable to type 'HTMLElement' → 改 useRef<(HTMLElement | null)[]> + filter((c): c is HTMLElement => Boolean(c))；④ 「返回顶部」按钮（fixed bottom-6 right-6 z-40）会盖住环形卡片工具条右端的「参数」按钮（工具条只有 z-10），Playwright 报 <button class="back-top"> intercepts pointer events → components/RingCards.tsx 新增第三个 IntersectionObserver，进出视口时 document.body.classList.toggle('ring-hero-visible')，globals.css 用 body.ring-hero-visible .back-top { @apply bottom-[6.5rem] } 把按钮抬到工具条上方。脚本踩坑 1 条（重要，曾连续误报三轮）：scripts/e2e-reveal.mjs 把「滚到第一个 reveal 元素」和「读 is-visible」放在同一个 page.evaluate 里，而 IntersectionObserver 回调是异步的，读到的元素还没加 is-visible → 必须拆成两个 task：先 scrollTo、waitForTimeout(600) 让 IO 回调跑完，再单独 evaluate 测量；另外首页改面板后第一屏 hero 本身没有 data-reveal 元素，脚本要先滚到它所在面板再统计（否则 inView=0 恒 FAIL）。实测 1440×1000：4 个面板（top / groups / latest / start），滚轮序列 1000 → 2000 → 3000 → 3000，每滚一次正好切一屏、顺序不跳屏，末屏深色 CTA 619px + 页脚 381px 同屏显示且页脚可达；1280×800 仍开启 snap；1440×620 矮视口自动关 snap 且仍能滚动（scrollY=1891）；手机 390×844 不开 snap；REDUCED=1 全关。复验：五套 e2e 全绿（ALL_E2E_OK / ALL_EDITING_OK / ALL_DETAIL_OK / ALL_DOWNLOAD_OK / ALL_REVEAL_OK，4 个演示项目与封面仍在）、shot-panels.mjs → panels done, errors: 0, bad: 0、shot-hero.mjs 全绿。截图 screens/panels-*.png。新增第 05 章 F-41 与第 09 章 T-39|用户要求（2026.11.24）|
|T-39|首页整屏面板与滚轮切屏（F-41）|本地服务可访问，桌面浏览器|以 1440×1000 打开首页 → 逐次滚动滚轮并记录每次滚动后的 scrollY 与当前面板 → 继续滚到底部 → 以 1280×800 / 1440×620 / 390×844 分别打开 → 开启系统「减弱动态效果」后再打开|4 个面板各占满视口且首尾相接；每滚一次滚轮 scrollY 正好增加一屏（1000 → 2000 → 3000）且面板顺序为 groups → latest → start 不跳屏；滚到底部能看到完整页脚；1280×800 仍开启 snap、1440×620 与 390×844 自动关闭 snap 且内容仍可滚动；减弱动态效果下吸附与动画全部关闭|已执行（2026.11.24，scripts/shot-panels.mjs → panels done, errors: 0, bad: 0，截图 screens/panels-*.png）|
|T-39|首页区块删减与锚点完整（F-42）|本地服务可访问|打开首页 → 检查 DOM 中不存在 `#about` → 打开页头导航卡与页脚，逐个点击站内锚点（认识社区 / 关于本站 / 三个开发组 / 最新项目 / 返回顶部）→ 滚到首页最底部|首页由 hero / 三个开发组 / 最近上传的项目 / 深色 CTA 四屏组成，无「关于本站」区块；所有站内锚点都跳到真实存在的区块，无死链；其余区块内容与顺序不变|已执行（2026.11.24，grep 确认代码中无 `#about` 引用；Playwright 打开首页确认 `#about` 不存在、`#groups` / `#latest` / `#start` / `#top` 均在；截图 screens/app-home-panels-{desktop,mobile}.png）|
|T-40|深色 CTA 与页脚同屏（F-43）|本地服务可访问，桌面浏览器|分别在 1920×1080 / 1440×900 / 1280×800 / 1024×768 / 820×1180 / 390×844 打开首页 → 滚到页面最底部 → 量 `#start` 与 `.site-footer` 的 boundingBox 与 `--footer-h`|五个桌面 / 平板档位下 CTA 与页脚本屏且上下相接恰好填满视口；CTA 标题 / 副标题 / 按钮完整可见；手机档位页脚按普通滚动可达；无 console / page 错误|已执行（2026.11.24，scripts/probe-start.mjs → 六档全部同屏、`--footer-h` 实测 381px / 685px、errors=0；截图 screens/app-start-footer-{desktop,wide}.png）|
|T-41|顶部导航 CardNav（F-44）|本地 / 公网服务可访问|分别以未登录与 admin 已登录打开首页 → 点汉堡展开菜单 → 目视四张卡 → 点卡片内链接 → 按 Escape → 点菜单外 → 以 390×844 触摸打开 → 检查 DOM|汉堡可展开且卡片渲染；卡片 4 张；未登录 CTA 为「登录」且指向 /login；已登录 CTA 为「上传项目」且含「管理后台 / 我的项目」与「退出登录」；点卡片链接可客户端导航到目标页；Escape 与点击外部都能关闭（data-open 立即失效、aria-expanded=false、焦点还给汉堡）；390×844 下 data-narrow 置位、卡片 flex-direction=column；全站无 site-header / nav-toggle / nav-sub 残留；0 console / page 错误|已执行（2026.11.24，shot-cardnav.mjs 13 项断言 → SHOT_CARDNAV_OK，本地与公网各 9 张截图 screens/cardnav-*.png 与 screens/public-cardnav-*.png；该版本已被 F-48 / T-45 取代，作废）|
|T-42|移动端适配（F-45）|本地 / 公网服务可访问，手机视口|分别在 390×844 / 375×667 / 414×896 / 360×800 下打开首页、分组页、项目详情页、登录、注册、上传、我的项目、管理后台 → 检查横向滚动与元素溢出 → 逐个点文件表的下载与删除、级联目录、导航卡片链接、面包屑、代码块复制钮、页脚返回顶部|四类视口下均无横向滚动条、无元素超出视口、触控目标全部 ≥ 32px；文件表「操作」列可达；导航卡片链接 ≥ 38px；无 console / page 错误|已执行（2026.11.24，本地与公网 `node scripts/shot-mobile.mjs` 均 → ALL_MOBILE_OK，102 项断言全过；截图 screens/mobile-*.png 34 张与 screens/public-mobile-*.png）|
|T-43|按钮实体材质五变体（F-46）|本地 / 公网服务可访问，桌面浏览器|打开任意页面 → 逐个查看 primary / secondary / tertiary / ghost / text 五种按钮的静止态 → 鼠标悬停 → 按下不放 → 用 Tab 键聚焦 → 查看禁用按钮 → 对比 md 与 lg 尺寸|五种变体各呈现规定的五层材质且数值与规格一致；悬停面提亮、投影长到 0 8px 16px -5px；按下下沉 1px、渐变翻转、外影塌缩、顶部高光翻成内阴影，浅色面保留白线；ghost 三态与 text 箭头右移正确；inset 层数在各状态间守恒（阴影过渡不跳变）；lg 尺寸按 u=16/14 等比放大；禁用与键盘焦点沿用站内约定；无 console / page 错误|已执行（2026.11.24，shot-tactile-buttons.mjs 33 项断言 → ALL_TACTILE_OK；截图 screens/btn-tactile-*.png 16 张；四套 e2e 回归 ALL_E2E_OK / ALL_EDITING_OK / ALL_DETAIL_OK / ALL_DOWNLOAD_OK）|
| |T-44|删除项目长按确认（F-47）|本地 / 公网服务可访问，桌面与手机视口|以项目所有者或管理员打开任一项目详情页 → 短按删除按钮 → 按住到一半松手 → 按住不放直到填满 → 观测完成态文案与项目是否消失 → 用 Tab 聚焦后按住 Enter → 用 Esc 中途取消 → 按住时切走标签页 → 用屏读检查提示文本|短按与半途松手都不删除项目且进度回弹到 0；按住期间 `data-phase=holding`、`--hb-p` 持续增长；按住 1.6 秒填满后进入 done 态、文案变为「已删除」后立即显示「删除中…」，请求成功后提示 toast 并跳回首页、项目从列表消失；键盘 Enter 长按同样能删除；Esc 与切走标签页会取消长按；按钮带有指向「按住 1.6 秒以确认」的 aria-describedby；窄屏下按钮高度不低于 44px；无 console / page 错误|已执行（2026.11.24，scripts/e2e-holdbutton.mjs 20 项断言 → ALL_HOLDBUTTON_OK，本地与公网各跑一次；脚本用 waitForFunction 等 `--hb-w` 有值确保 React 已 hydrate；截图 screens/holdbutton-*.png 与 2x 组图，像素扫描确认 p45 时填充边界恰在中线）|
|T-45|顶部导航 GooeyNav（F-48）|本地 / 公网服务可访问，桌面与手机视口，需 Edge 或支持 WebGL2 的浏览器|分别以未登录与 admin 已登录、在 1440×900 / 1920×1080 / 390×844 / 登录页打开首页 → 检查顶栏高度与是否溢出 → 数导航项 → 读当前项 overlay 的 clip-path 与像素颜色 → 鼠标悬停第三项看文字色 → 点击「研发组」→ 落到 /dashboard 看当前项 → 点「退出登录」→ 以 390×844 检查项数与字号 → 全程收集 console / page 错误|顶栏高 72px 且内容不溢出视口；未登录 4 项（首页 / 项目组 / 研发组 / 设计组），每项触控高度 ≥34px（窄屏 ≥36px 且字号 13px）；当前项有 SVG path 形状的药丸衬底且真实绘制成站点主色 #7b5fe2、文字为白色；非当前项文字为 62% 灰、悬停提到实色；点击导航项走客户端导航（无整页刷新）且药丸搬到新位置；管理员登录后 6 项且 /dashboard 上「管理后台」是当前项；点「退出登录」回到游客 4 项；窄屏隐藏站名；0 console / page 错误|已执行（2026.11.24，shot-gooey.mjs 28 项断言 → ALL_GOOEY_OK，截图 screens/gooey-*.png；该版本已被 F-52 / T-49 取代，作废）|已执行（2026.11.24，shot-gooey.mjs 28 项断言 → ALL_GOOEY_OK，截图 screens/gooey-{rest,hover,moved,login,narrow,loginpage}-*.png）|
|T-46|主按钮配色与站点主色一致（F-49）|本地 / 公网服务可访问，桌面浏览器|打开首页、登录页、分组页 → 查看 hero 主按钮、表单提交钮、上传入口钮的颜色 → 与站点主色 #7b5fe2 对比 → 鼠标悬停看是否提亮 → 按下看是否仍下沉 1px 且渐变翻转 → 检查页面里不存在近黑或深灰的按钮面 → 全程收集 console / page 错误|主按钮面为 `#8b6df8→#503281` 紫色渐变、描边 `#4a3574`、白字；悬停提亮为 `#9b7dfb→#5b3a91`；按压下沉与渐变翻转等实体材质行为不回退；页面无近黑 / 深灰按钮面；0 console / page 错误|已执行（2026.11.24，Playwright 读计算样式本地 + 公网各一遍，六套 e2e 全绿，本地与公网 shot-mobile.mjs 各 102 项断言全过）|
|F-41 首页整屏面板与滚轮切屏|首页|用浏览器打开首页（桌面且视口宽高足够）|首页由 4 个整屏面板组成：第 1 屏 hero（ShapeWaves 背景 + 主标题 + 按钮 + 合作机构 Logo 占位）、第 2 屏三个开发组入口卡片、第 3 屏环形卡片两视图、第 4 屏深色 CTA 与页脚（同屏显示）；每屏内容垂直居中并占满视口高度；桌面端滚动鼠标滚轮一次正好平滑切换到下一屏，不跳屏、不卡屏；第 1 屏有「滚动切换下一屏」的滚轮提示；滚到页面最底部能看到完整页脚；视口过矮（<50em 高）或过窄（<48em 宽）时自动退化为普通滚动且所有内容仍可滚动查看；`prefers-reduced-motion: reduce` 时关闭吸附与滚轮动画|本地实测（scripts/shot-panels.mjs，1440×1000）：4 个面板且顺序为 top / groups / latest / start，除末屏外每屏都占满 1000px、面板首尾相接无缝隙；滚轮序列 1000 → 2000 → 3000 → 3000，每滚一次正好切一屏、顺序经过 groups → latest → start；滚到最底部能看到完整页脚（末屏 CTA 619px + 页脚 381px 同屏）；1280×800 仍开启 snap；1440×620 自动关闭 snap 且 scrollY 可达 1891；手机 390×844 不开 snap；REDUCED=1 全关；0 console / page 错误|P1|
|T-47|登录 / 注册页 ASCII / Dither 效果（F-50）|本地服务可访问，桌面浏览器|打开 /login → 确认画布显示 ASCII 字符网格 → 点「Dither」页签等翻完 → 确认显示有序抖动块且「采样倾向」行消失 → 逐个点 6 个色板 → 确认画面颜色随之变化 → 拖「尺寸」到 80 → 确认字符变大 → 点「恢复推荐值」→ 确认回到 37 与 90 → 打开 /register 重复前四步 → 全程收集 console / page 错误|两种滤镜都能渲染；六个配色逐一产生不同画面；滑块立即生效；重置恢复推荐值；注册页与登录页表现一致；0 console / page 错误；2026.11.24 晚起需先点卡片右上「调整效果」展开面板才能操作这些控件（见 F-51 / T-48）|已执行（2026.11.24，本地 + 公网 shot-fx2.mjs 8 场景 errors: 0 + diag-fx25.mjs 六配色定量核对 + 目视截图）|
|T-48|登录 / 注册页「左图右表」版式（F-51）|本地服务可访问，桌面与手机视口|以 1440×900 打开 /login → 数左右两栏并读卡片与表单的宽高位置 → 读卡片圆角 → 确认卡片底部文案与字体 → 确认参数面板默认不存在 → 点「调整效果」看面板展开位置与宽度 → 再点一次收起 → 拖「尺寸」到 10 后点卡片「重置」确认回到 37 → 在密码框输入后点眼睛图标确认明文 / 掩码切换与 aria-label → 以 390×844 重新打开确认单列堆叠且无横向溢出 → 打开 /register 确认同版式、标题「注册账号」、4 个字段 → 全程收集 console / page 错误|桌面为左右两栏且表单在卡片右侧；卡片圆角 16px；卡片文案为「一个社区，任何可能。」且用衬线体；参数面板默认收起、展开后与卡片同宽并对齐；「重置」把尺寸送回 37；密码显隐切换与 aria-label 正确；移动端单列堆叠、无横向溢出；注册页同版式且 4 个字段；0 console / page 错误|已执行（2026.11.24 晚，shot-login-layout.mjs 30 项断言 → ALL_LOGIN_LAYOUT_OK）|
|T-49|顶部导航 CardNav 换回并按源码形状改小（F-52）|本地 / 公网服务可访问，桌面与手机视口|分别以未登录与 admin 已登录、在 1440×900 / 390×844 打开首页 → 量 .site-top__inner 高度与是否溢出视口 → 点汉堡展开菜单 → 数卡片（4 张）→ 读 --cn-bar / --cn-inset / --cn-radius 三个令牌是否为源码默认 60px / 8px / 18px → 点卡片内链接 → 按 Escape → 点菜单外 → 检查 DOM 无 gooey 残留 → 跑六套 e2e 与 shot-mobile|菜单可展开且 4 张卡渲染；未登录 CTA 为「登录」且指向 /login；已登录 CTA 为「我的项目」且含「管理后台 / 我的项目」与「退出登录」；点卡片链接可客户端导航；Escape 与点击外部都能关闭（data-open 立即失效、焦点还给汉堡）；窄屏 data-narrow 置位且卡片 flex-direction=column；.site-top__inner 高 60px 且不溢出；--cn-* 三令牌为源码默认值；全站无 gooey-nav 类名残留；0 console / page 错误|已执行（2026.11.24，shot-cardnav.mjs 13 项断言 → SHOT_CARDNAV_OK，本地与公网各 9 张截图 screens/cardnav-*.png 与 screens/public-cardnav-*.png；六套 e2e 本地全绿、公网 e2e-reveal 与 e2e-cascade 全绿；本地与公网 scripts/shot-mobile.mjs 均 ALL_MOBILE_OK 102 项，[nav @ 390] 顶栏高 60px、溢出 false）|
|T-50|登录 / 注册页左卡点阵蝴蝶（F-53）|打开 /login|1. 量左卡与右表单的间距 ≥ 48px、卡片有 1px 边界；2. 确认左卡内无素材图片元素、点阵图铺满卡片；3. 读画布列明暗剖面，左右镜像相关 > 0.8、翅面比边缘暗；4. 隔 260ms 取两帧画布，确认不同（在动）；5. 用 `prefers-reduced-motion: reduce` 再开一页，确认两帧相同；6. 确认页面 `background-image: 为 none`、`background-color` 为纯色；7. 展开面板切换配色、拖尺寸，确认即时生效；点卡片「重置」回到 37|间距 ≥ 48px、有 1px 边界、无素材元素、镜像相关 > 0.8、翅面更暗、两帧不同、减弱动效下两帧相同、纯色底、面板可调、重置回 37|已执行（2026.11.25，`shot-login-layout.mjs` 47 项断言，本地与公网均 ALL_LOGIN_LAYOUT_OK）|
|T-52|登录 / 注册页点阵背景也出字符且比蝴蝶浅；左图右表合并为一个框|已进入 /login|观察画布四角是否有字符（应可见浅色小点）、字符平均亮度是否明显低于蝴蝶主体；再看法与画布是否同属一个外框（中间一条 1px 分隔线）|四角非白占比 100%/100%/67%/68%，背景平均亮度 241 vs 蝴蝶主体 202（差 39）；整框 736×438、左半 384px、右半 352px、1px 分隔线|已执行（2026.11.25）|
|T-53 登录 / 注册页给定蝴蝶图、框放大、登录注册同尺寸（F-56）|本地 / 公网服务可访问，桌面 1440×900 与手机 390×844|1. 打开 /login，读画布：蝴蝶素材图已加载、主体横向跨度 ≥ 40%、最暗 25% 列比背景暗 > 10、背景亮度 − 蝴蝶主体 > 25、四角非白占比 > 3%；2. 隔 260ms 取两帧确认不同（在动），再用 prefers-reduced-motion 开一页确认两帧相同；3. 量外框尺寸 960×674、左右半 480/448、中间 1px 分隔线，表单内边距 36px；4. 打开 /register 对比：外框高、字段区高、按钮距所属表单底部偏移三项完全一致，仅文案不同；5. 展开参数面板切换配色确认即时生效；6. 手机视口单列堆叠且无横向溢出；7. 检查 console / page 无错误|素材图已加载；跨度 49~50%；明暗差 10.4 与 39；两帧不同 / 减弱动效两帧相同；整框 960×674、左 480 右 448、1px 分隔线；登录与注册按钮距表单底部偏移均为 76px；标题 / 副标题 / 标签 / 页脚均居中，四者与提交按钮落在同一中轴线；0 console / page 错误|已执行（2026.11.25，`shot-login-layout.mjs` 68 项断言，本地与公网均 ALL_LOGIN_LAYOUT_OK）|
|T-54|页脚四栏按登录态重排（F-59）|`components/SiteFooter.tsx` + `app/layout.tsx`|`SiteFooter` 增加 `user: PublicUser | null` 入参，页脚仍是服务端组件；「开始」栏用 `!user` / `user` / `user.role === "admin"` 三个条件渲染；「关于我们」指向 `/about`；删除 `/#top`、`/#groups` 死链；「开发组」栏删掉「上传项目」链接（用户要求）。验收：三种登录态实测栏目与链接正确；`npx tsc --noEmit` 与 `npm run build` 干净；390 视口 scrollWidth 390；六套 e2e 全绿；已发布|
|T-54 登录 / 注册页文字缩小 + 竖直接中 + 按钮同位置（F-57）|本地 / 公网服务可访问，桌面 1440×900|1. 打开 /login：标题「欢迎回来」字号 24px、副标题 12px、字段标签 12px、输入框文字 14px、页脚 12px、按钮 13px；2. 以上各块 text-align 均为 start（靠左），输入框仍通栏；3. .fx-shell__form 与 .fx-form__fields 的 justify-content 均为 center，标题上方与页脚下方的留白相等（各 61px）；4. 记下登录按钮顶边位置，打开 /register：外框尺寸相同、字段区等高（288 vs 292px）、按钮顶边偏移差 ≤3px|已执行：scripts/e2e 之外由 shot-login-layout.mjs 断言（本地与公网均 ALL_LOGIN_LAYOUT_OK）|"2026.11.25 已通过（本地 + 公网）"|
|T-51|登录 / 注册页 ColorBends 背景（F-54）|本地 / 公网服务可访问，桌面与手机视口|分别以未登录打开 /login 与 /register → 确认 `.fx-page__bends canvas` 存在且铺满视口、`pointer-events:none`、内容层 z-index 10 → 对同一块纯背景区域连拍两次确认像素不同 → 聚焦用户名输入框确认可输入 → 检查 console / page 无错误 → 关掉 WebGL（或删掉 `<ColorBends>`）确认页面退化为浅紫纯色|`node scripts/shot-bends.mjs`（`BASE=http://127.0.0.1:3000` 本地 / `BASE=http://47.93.131.117` 公网），11 项断言，本地与公网均 `ALL_BENDS_OK`|已执行（2026.11.25）|
|T-53|顶部导航四张卡重排 + 关于我们页（F-58）|本地 / 公网服务可访问，桌面与手机视口|分别以未登录与 admin 已登录打开首页 → 点汉堡展开菜单 → 核对四张卡顺序与每张卡的链接文案 / href → 点「关于我们」进入 `/about` → 核对页面结构（面包屑、介绍段、三张开发组卡、团队成员节）→ 已登录再核对「项目」卡三项（上传项目 / 我的项目 / 管理后台）→ 手机视口下确认 `/about` 无横向滚动|`node scripts/e2e-about.mjs`（`BASE=` 本地 / `BASE=http://47.93.131.117` 公网），逐条断言卡顺序、链接 href、`/about` 结构与手机无横向滚动|已执行（2026.11.25）|
|F-42 首页区块删减（关于本站移除）|首页 /|用浏览器打开首页|首页不再包含独立的「关于本站 / 认识社区」区块（原 eyebrow + 标题「把项目放上来，让社区直接看到」+ 副标题 + 四张统计卡整块移除）；首页由 hero、三个开发组入口卡片、最近上传的项目（环形卡片两视图）、深色 CTA 四屏组成；原「关于本站」「认识社区」入口（页头导航卡与页脚两处链接）改为指向 hero（`/#top`）或移除，不得留下失效锚点|首页不存在 `#about` 节点；页头 / 页脚所有站内锚点均可解析到真实区块；其余区块内容与顺序不变|P1|
|F-43 深色 CTA 与页脚同屏|首页 / 的深色 CTA 区块（`#start`）与页脚|滚动到首页最底部|深色 CTA「现在开始 / 上传你的第一个项目」与页脚本屏可见：CTA 高度 = 视口高度 - 页脚实际高度，二者上下拼接恰好填满一个视口；CTA 内的标题 / 副标题 / 两个按钮完整可见不被截断；视口过矮或过窄时至少保证页脚可达且内容不被裁切；JS 不可用时退回固定估值（24rem）仍基本同屏|实测（scripts/probe-start.mjs，滚到最底部后量 boundingBox）：1920×1080 → CTA[0,699]+页脚[699,1080]；1440×900 → CTA[0,519]+页脚[519,900]；1280×800 → CTA[0,419]+页脚[419,800]；1024×768 → CTA[77,387]+页脚[387,768]；820×1180 → CTA[0,495]+页脚[495,1180]；390×844 手机页脚自身高于视口按普通滚动处理；全程 0 console / 0 page 错误|P1|
|F-44 顶部导航 CardNav|全站所有页面顶部|用浏览器打开任意页面|顶部导航为 React Bits CardNav：一个毛玻璃横条（左：汉堡按钮；中：站点 logo 与名称；右：CTA 按钮），点汉堡后向下展开若干卡片，每张卡片内放分组链接；未登录 4 张卡为「关于 / 开发组 / 项目 / 账号」，已登录「项目」卡多出上传项目与管理后台（或我的项目）、「账号」卡换成退出登录；未登录 CTA 为「登录」、已登录 CTA 为「上传项目」；卡片内点击走客户端导航；Escape 或点击菜单外部关闭并把焦点还给汉堡；窄屏（<560px）卡片竖排、CTA 挪到菜单底部；明暗配色用令牌而非两套组件|展开后卡片渲染且链接可达；卡片数量与登录态一致；CTA 文案与跳转正确；键盘与关闭行为符合上述；无 console / page 错误|P1（已被 F-48 取代，F-48 上线后 F-44 作废）|
|F-45 移动端适配|全站所有页面（重点：项目详情页文件表、我的项目、管理后台、上传预览）|以手机视口（360 / 375 / 390 / 414 宽）打开各页面，触屏操作|各页面不出现横向滚动条；没有任何元素超出视口右缘（合法横向滚动容器内的表格与代码块除外）；所有可见按钮与链接的高度不小于 32px（正文行内链接除外）；文件表与管理后台表格的「操作」列在任何视口下都可达（放不下时该表格自身可横向滚动）；窄屏下文件表隐藏「类型」列与重复的「查看」入口，保留复选框 / 名称 / 大小 / 下载 / 删除；导航卡片内链接高度不小于 38px|实测（scripts/shot-mobile.mjs，4 视口 × 8 页面 + 导航展开 + 级联展开）：102 项断言全部通过，其中「无横向滚动」「无元素超出视口」「触控目标 ≥ 32px」三类在 34 个页面/视口组合上全过；文件表在 390 视口下复选框 / 名称 / 大小 / 下载 四列完整可见、路径按目录分隔符断行；0 console / 0 page 错误|P1|
|F-46 按钮实体材质五变体|全站所有按钮（.btn 类体系：primary / secondary / tertiary / ghost / text + danger，尺寸 md / lg / sm / xs）|用浏览器打开任意页面，把鼠标移到按钮上、按下、用 Tab 键聚焦|所有按钮呈现「有手感的实体材质」而非扁平描边：五个变体共用同一套五层材质令牌——① 面 180° 线性渐变、上边比下边亮 6~8%；② 边 1px 实线比面底暗一档；③ 顶部高光 inset 0 1px 0 白；④ 底部暗边 inset 0 -1px 0 黑；⑤ 双层落影 0 1px 2px + 0 4px 10px -3px。所有 inset 层写在按钮自己的 box-shadow 里且位于落影之前，静止与按下保持相同层数 inset（不足补 inset 0 0 0 transparent），使阴影是过渡而非跳变。悬停=面提亮一档 + 投影长到 0 8px 16px -5px；按下=translateY(1px) + 渐变翻转 + 外影塌缩到 0 1px 1px + 顶部高光翻成 inset 0 1px 2px 黑，浅色面额外保留 0 1px 0 rgba(255,255,255,.9) 白线；ghost 静止无面、悬停一层浅灰、按下为凹井；text 为灰字 + 细下划线 + 悬停右移箭头。所有长度以 u = 标签字号 / 14 的倍数表达（高度、内边距、圆角、边框、图标、1px 按压位移与每个阴影的偏移 / 模糊 / 扩散），md（14px）高 40px / 圆角 10px，lg（16px）高 45.7px / 圆角 11.4px。禁用与键盘焦点沿用站内既有约定|实测（C:\Users\atom2\.dsh\skills\copycat\scripts\shot-tactile-buttons.mjs，在 /login 注入 10 个按钮测试台，逐个读 getComputedStyle）：33 项断言全部通过——五层材质各值精确匹配（primary #404859→#273042 / 边 #12161f / 高光 18% 白 / 暗边 22% 黑 / 落影 18%+28%；secondary #FFFFFF→#F4F5F7 / 边 rgba(15,23,42,.14) / 高光 100% / 落影约三分之一；tertiary #F3F4F6→#E7E9EC / 边 rgba(15,23,42,.1)）、ghost 三态、text 下划线与箭头右移、悬停提亮与投影增长、按下下沉 1px（matrix(1,0,0,1,0,1)）与渐变翻转、悬停与按下 inset 层数与静止一致、lg 悬浮投影 0 4.57px 11.43px -3.43px、sm 37.14px / xs 34.28px 等比缩放、禁用 opacity .6 + cursor-not-allowed 且不响应悬停、键盘焦点仍为站内 ring-2 ring-primary；输出 ALL_TACTILE_OK，16 张 screens/btn-tactile-*.png；四套 e2e 回归无变化|P1|
| |F-47 删除项目长按确认|项目详情页的「删除项目」按钮|用鼠标或手指按住删除按钮|删除项目不再使用浏览器原生 confirm 弹窗，改为长按确认：按住按钮不放时，danger 色液体从左往右漫过按钮并带波浪边缘与辉光，**1.6 秒**填满即执行删除；中途松手立即回弹且不执行任何操作；删除完成后按钮进入完成态（文案「已删除」→ 请求中显示「删除中…」），失败时显示「删除失败」并在 1.2 秒后回到可再次长按的状态。键盘可访问：Tab 聚焦后按住 Space / Enter 等效于按住鼠标，Esc 取消；指针移出按钮 10px 视为放弃；窗口失焦或标签页切走自动取消。按钮通过 aria-describedby 关联一段屏读提示「按住 1.6 秒以确认」；`prefers-reduced-motion` 下取消位移与波浪，改用透明度表现进度|实测（scripts/e2e-holdbutton.mjs，本地与公网各一次）：20 项断言全部通过 → ALL_HOLDBUTTON_OK。短按后 `--hb-p=0.0000` 且项目仍在；按住中 `data-phase=holding`、`--hb-p` 实测 0.57（区间断言 0.3~0.95）；半途松手回到 idle 且项目仍在；按到底进入 done、文案「删除中…」、随后离开详情页且项目从列表消失；键盘 Enter 长按同样删除成功；`.hold-button__sr` 文案与 aria-describedby 正确；0 console / page 错误。截图 screens/holdbutton-{idle,holding,done,page}.png 与 2x 组图，像素扫描确认 p45 时红白填充边界恰在按钮中线（x=142/284）|P1|
|F-48 顶部导航 GooeyNav|全站所有页面顶部|用浏览器打开任意页面|顶部导航为 React Bits GooeyNav：一条毛玻璃横条（左：站点 logo 与名称；中：GooeyNav；右：CTA 按钮），导航项是若干文字链接，当前项背后有一枚 WebGL2 绘制的药丸形衬底，鼠标移动时会有小液滴从当前项分离并落向目标项；未登录 4 项（首页 / 项目组 / 研发组 / 设计组），管理员已登录 6 项（多出「管理后台」「退出登录」）；CTA 未登录为「登录」、已登录为「上传项目」；顶栏高 72px 与 hero 的 calc(100vh - 72px) 对齐；导航链接走客户端导航；「管理后台」项同时匹配 /admin 与 /dashboard 两个路径；窄屏（<48em）隐藏站名、改用 sm 尺寸（字号 13px）并保持 4 项；不引入 CardNav，删除 components/CardNav.tsx 与 components/card-nav.css|实测（shot-gooey.mjs，Edge）：28 项断言全部通过 → ALL_GOOEY_OK。顶栏 1148×72（scrollWidth 1148 / 视口 1440）不溢出；未登录 4 项、每项触控高 35px；当前项 overlay clip-path 为 path("M 17.3984 0 H 42.6016 A …")，截图回灌页面读像素实测中心与左缘都是 123,95,226,255（= #7b5fe2），证明 WebGL2 真的画出了药丸；当前项文字 rgb(255,255,255)；悬停后第三项文字 rgb(39,39,42)；点「研发组」客户端导航到 /groups/rd 且药丸搬到第 2 项；管理员登录后 6 项、/dashboard 上当前项为「管理后台」；点「退出登录」回到 4 项；390×844 下 4 项、每项 38px、字号 13px、站名 display=absent；登录页顶栏同样 72px；0 console / page 错误|P1（已被 F-52 取代，F-52 上线后 F-48 作废）|
|F-49 主按钮配色与站点主色一致|全站所有 `.btn--primary` 主按钮（首页 hero、分组页上传入口、登录/注册/上传页提交钮、我的项目页、管理后台审核操作、项目编辑器、文件表打包下载、视频播放器、顶部导航 CTA 等 17 处）|用浏览器打开任意页面，查看主按钮颜色，并与站点主色 `#7b5fe2` 及 hero / page-hero 的紫色渐变对比|所有主按钮为站点主色紫渐变（上边 `#8b6df8`、下边 `#503281`）、描边 `#4a3574`、白字，**不允许出现近黑 / 深灰按钮面**；悬停时整体提亮一档（`#9b7dfb → #5b3a91`）；按下、禁用、键盘焦点与 md/lg/sm/xs 尺寸行为与本轮之前的「按钮实体材质五变体」规格完全一致，不因改色回退|实测（Playwright 读 getComputedStyle，本地与公网各一遍）：静止态 `background-image: linear-gradient(rgb(139,109,248), rgb(80,50,129))`、`border-top-color: rgb(74,53,116)`、`color: rgb(255,255,255)`；悬停态 `linear-gradient(rgb(155,125,251), rgb(91,58,145))`；首页 hero / 登录页 / 分组页三类页面共 3 个主按钮全部命中，0 console / 0 page 错误；`npx tsc --noEmit` 干净、`npm run build` 成功；六套 e2e（check / editing / detail / download / reveal / cascade）全部全绿；本地与公网 `scripts/shot-mobile.mjs` 均 ALL_MOBILE_OK（102 项断言）|P1|
|F-52 顶部导航 CardNav（换回）|全站所有页面顶部|用浏览器打开任意页面|顶部导航为 React Bits CardNav，且形状与源码一致：一条 60px 高的毛玻璃圆角横条（圆角 18px、左右内边距 8px）浮在视口顶部 12px 处，左为汉堡按钮、中为站点 logo 与名称、右为 CTA；点汉堡后向下展开卡片，未登录 4 张卡为「关于 / 开发组 / 项目 / 账号」，已登录「项目」卡多出上传项目与管理后台（或我的项目）、「账号」卡换成退出登录；CTA 未登录为「登录」、已登录为「我的项目」（管理员为「管理后台」指向 /admin、其他用户指向 /dashboard），配色与站内主按钮一致（紫渐变 #8b6df8 → #503281、描边 #4a3574、白字）；卡片内点击走客户端导航；Escape 或点击菜单外部关闭并把焦点还给汉堡；窄屏（<560px）卡片竖排、CTA 挪到菜单底部；顶栏合计占位 72px（60px 视觉条 + 12px 上内边距）与 hero 的 calc(100vh - 72px) 对齐|展开后卡片渲染且链接可达；卡片数量与登录态一致；CTA 文案与跳转正确；顶栏高 60px 且内容不溢出视口；键盘与关闭行为符合上述；无 console / page 错误|P1|
|F-53 登录 / 注册页左卡点阵蝴蝶（纯色底）|登录 / 注册页|进入登录或注册页|左卡内是一只会扇动翅膀的蝴蝶点阵图（Canvas 每帧现画 600×700 后喂给既有 ASCII / ordered-dither 管线）；整页底色为纯色 `--fx-page-bg`；左卡与右表单之间间距 ≥ 48px 且卡片带 1px 边界，视觉上不再连成一片|1. 左右两栏间距 ≥ 48px，卡片有 1px 边界、圆角 16px；2. 左卡内无 `<img>` 素材元素，点阵图铺满卡片内容区；3. 画面左右镜像相关 > 0.8（蝴蝶左右对称）、翅面比边缘暗（确有翅膀）；4. 两帧画面不同（在动），`prefers-reduced-motion` 下静止；5. 页面 `background-image: none` 且 `background-color` 为纯色；6. 参数面板仍可展开，切换配色 / 尺寸 / 间距即时生效，卡片「重置」回到推荐值|蝴蝶是矢量绘制，不是位图素材；以后要换成真实图片，只需把 `.fx-page` 的纯色底改回背景图、并把 `AuthForm` 的 `kind="butterfly"` 换回 `src`+`kind="image"`|用户确认（2026.11.25）|
|F-55|登录 / 注册页点阵画背景也出字符（颜色比蝴蝶浅），且左图右表合并为一个框|登录页、注册页|进入登录页或注册页|左侧点阵画的背景区域同样铺满 ASCII 字符，颜色比蝴蝶主体浅；点阵画与右侧表单在同一个外框内，中间仅一条 1px 分隔线|背景改用中明度紫渐变（#9b83de→#bda6ea→#d6c8f5，亮度约 0.58~0.82）+ 26 块亮暗斑打散，使每个采样格都有明暗差异；蝴蝶整体压暗到 0.04~0.52 保证对比；外框 .fx-shell 用 grid desktop:grid-cols-[24rem_22rem] + overflow-hidden，右半加 desktop:border-l 分隔线，参数面板展开时与整框同宽（46rem）|若把背景改回近白（亮度 > 0.9），ASCII 的 black 偏移会把背景整格跳过，背景又会变成空白——需要背景出字符时必须保持中明度|
|F-56 登录 / 注册页用给定蝴蝶图 + 框放大 + 登录注册同尺寸|登录页与注册页（/login、/register）左侧点阵画的素材来源与整体框体尺寸|用浏览器打开 /login 与 /register 对比查看；把左侧蝴蝶与背景的明暗、登录与注册两个框的尺寸逐一比对|左侧点阵画的蝴蝶来自用户给定的图片（预处理成「灰阶 + 压暗」的 PNG，画布上只剩亮度信息，颜色统一由调色板查找表负责，因此切换配色能真的换蝴蝶颜色）；蝴蝶够大（横向跨度约占画面 40~50%）且上下居中国家，背景铺满比蝴蝶浅的字符；外框从 46rem 放大到 60rem 宽（左 30rem + 右 28rem = 960px），桌面高固定 42rem；登录（2 个字段）与注册（4 个字段）共用同一个框尺寸，只是文案不同——表单内边距 p-9（36px）让文字与边框留出呰吸空间；文字整体缩小一档（标题 40→24px、副标题与标签 14→12px、输入 16→14px、页脚 14→12px、提交按钮改用 `btn--sm` 13px），且标题 / 副标题 / 标签 / 页脚均居中（输入框仍通牅、文字不居中）；字段区 flex-1 吸收剩余高度、提交按钮 mt-auto 贴底|1. 蝴蝶素材图 butterfly-source.png 已加载；2. 主体横向跨度 ≥ 40%（取一个扇动周期内最宽一帧）、最暗 25% 列比背景暗 > 10；3. 背景亮度 − 蝴蝶主体 > 25；4. 两帧不同（在动）、减弱动效下静止；5. 整框 960×674、左右半 480/448、1px 分隔线；6. 登录与注册的外框高、字段区高、按钮距所属表单底部的偏移完全一致；7. 切换配色即时生效；8. 移动端单列堆叠、无横向溢出；9. 0 console / page 错误|素材预处理脚本 D:/Blog/tmp-gif/make_source.py（PIL + numpy：放大 2 倍 → 裁到不透明外框 → 亮度按 p2/p98 拉伸到 0.10~0.52 → 保留 Alpha），产物 public/media/butterfly-source.png（358×268）；用户给的「gif」实际是静态 WebP（214×166、单帧、无动画）|用户确认（2026.11.25）|
|F-58 顶部导航四张卡重排 + 独立「关于我们」页|全站|展开页头导航菜单 / 进入 /about|菜单固定为四张卡：Home（首页 `/`、关于我们 `/about`）、开发组（项目组 / 研发组 / 设计组）、项目（已登录：上传项目 / 我的项目 / 管理员另见管理后台；未登录：最新项目）、账号（未登录：登录 / 注册；已登录：退出登录）；「关于我们」是独立页面，含社区介绍、三个开发组卡片与团队成员一节（成员内容待补充）|1. 展开菜单只有这四张卡且顺序为 首页 / 开发组 / 项目 / 账号；2. 「首页」卡两个链接分别是 Home（落 `/`）与关于我们（落 `/about`）；3. 「开发组」卡三个链接不变；4. 已登录时「项目」卡含上传项目 / 我的项目 / 管理后台，未登录时只有最新项目；5. 「账号」卡未登录是登录 + 注册、已登录只剩退出登录；6. `/about` 返回 200，有面包屑、社区介绍段、三张开发组卡（可点进各组页）与团队成员节；7. 手机视口下 `/about` 无横向滚动|卡片顺序与文案按用户给定清单逐条实现；「关于我们」页只做骨架，成员名单留空待用户提供素材|用户确认（2026.11.25）|
|F-59 页脚四栏按登录态重排|全站页脚|滚动到页脚查看四栏 / 分别以未登录、普通登录、管理员登录查看「开始」栏|页脚固定四栏：社区（首页、最新项目）/ 开发组（项目组、研发组、设计组）/ 开始（未登录：登录、注册；已登录：我的项目、上传项目；仅管理员：管理后台）/ 说明（关于我们 `/about`、版权信息占位）；「开始」栏按登录态与角色渲染；不含失效锚点链接|
|F-57 登录 / 注册页文字缩小 + 竖直方向居中（横向一律靠左）|登录页与注册页（/login、/register）右侧表单的全部文字与排版：标题、副标题、字段标签、输入框文字、页脚、提交按钮，以及整组内容在外框里的竖直对齐方式|用浏览器打开 /login 或 /register|右侧表单文字整体缩小一档（标题 40px→24px、副标题 / 字段标签 / 页脚 14px→12px、输入框 16px→14px、按钮 md 14px→sm 13px）；标题、副标题、字段标签、页脚一律左对齐（不做横向居中，输入框文字也不居中）；整组内容在 42rem 高的外框里竖直居中（.fx-shell__form 用 desktop:justify-center）；字段区固定 min-h 18rem 并内部竖直居中（.fx-form__fields），使登录（2 字段）与注册（4 字段）字段区等高 → 提交按钮落在同一高度（mt-6 紧跟字段区，不再 mt-auto 贴框底）|外框仍为 60rem×42rem、960×674；字段区 min-h 按注册 4 字段（约 292px）量出，若字段数量再增加需同步调大 min-h；减弱动效与移动端单列堆叠不受影响|"用户要求（2026.11.25）「把登录页文字缩小，然后登录/注册按钮和上方的文字居中，保证登录/注册按钮位置相同」；用户同日纠正「不是横向的居中，横向依旧是靠左。是竖直方向上的居中」"|
|F-54 登录 / 注册页酷炫背景（ColorBends 流体色带）|登录 / 注册页|进入 /login 或 /register|首屏是一层流动的紫色色带（React Bits ColorBends，three.js WebGL 着色器），色带取站点紫色系、随指针轻微视差牵引；色带层在内容之下且不吃指针事件，表单与左卡交互不受影响|1. 首屏存在 `.fx-page__bends canvas` 且铺满视口；2. 背景层 `z-index:0` 且 `pointer-events:none`，内容层 `z-index:10`；3. 对同一块纯背景区域连拍两次截图，像素不同（画面在动）；4. 登录表单可正常聚焦输入；5. 桌面与手机视口下均无 console / page 错误；6. 页面 `background-color` 仍是纯色（WebGL 不可用时的兜底）|色带是矢量着色器不是图片素材；换配色只需改 `colors` 数组；关掉背景只需删掉 `AuthForm` 里的 `<ColorBends>`，页面自动回到浅紫纯色|用户确认（2026.11.25）|
|F-50 登录 / 注册页 ASCII / Dither 实时效果|登录页与注册页（/login、/register）左侧的效果画布及其参数面板|用浏览器打开 /login 与 /register，查看左侧画布与下方「效果参数」面板；依次切换 ASCII / Dither 页签、点 6 个圆形色板、拖动 蒙版强度 / 采样强度 / 尺寸 / 间距 滑块、切换 暗部 / 亮部、点「恢复推荐值」|画布覆盖在素材上且同尺寸同圆角；ASCII 模式按字号与网格步长逐格画字符（由空到满 17 个），Dither 模式按 Bayer 4×4 有序抖动量化；每帧取约 12,000 个均匀采样点求亮度的 8 / 92 百分位；调色板先用 256 项 LUT 按亮度重着色；蒙版为纵向渐变（色标 顶部 / 42% / 底部），亮页白底三档 54 / 20 / 38%；换 filter 或 palette 时交叉淡入 150ms；面板行序 = 蒙版强度 / 滤镜页签 / 配色 / 采样倾向（仅 ASCII）/ 采样强度 / 尺寸 / 间距，另有「恢复推荐值」；每个 filter 各存一套参数，切 filter 时带回它自己那套；推荐值 ASCII = 90 / original / shadows / 100 / 37 / 0，Dither = 88 / original / 100 / 15 / 0；2026.11.24 晚版式改为「左图右表」后，参数面板默认收起、入口改为卡片右上角「调整效果」药丸（见 F-51），面板内容与行序不变|实测（2026.11.24，Playwright + 截图目视）：六套配色逐一核对全部正确（原色 top 180,137,255、草甸 190,219,143、湖蓝 132,172,238、琥珀 231,164,124、薰衣草 178,163,233、单色 219,219,219）；两种滤镜均正确渲染（ASCII 字符网格 / Dither 3px 抖动块）；「采样倾向」行仅在 ASCII 显示；重置后回到 90 与 37；画布 352x493 全覆盖；8 场景截图 errors: 0；五套 e2e 无回归；已发布公网（/login、/register、/media/cover-1.png 均 200，公网 shot-fx2.mjs errors: 0）|P2|
|F-51 登录 / 注册页改版为「左图右表」|登录页与注册页（/login、/register）的整体版式：左侧大圆角卡片（点阵图铺满 + 左上「重置」+ 右上「调整效果」+ 底部衬线文案），右侧表单卡片|用浏览器打开 /login 与 /register，分别在 1440×900 与 390×844 下查看；点卡片右上「调整效果」展开 / 收起参数面板；点左上「重置」；点密码框右侧眼睛图标切换明文 / 掩码|整页为左右两栏（桌面卡片 384×448、表单 352 宽，居中、间距 40px）；左侧卡片里点阵图画铺满整卡（画布位图与卡片同尺寸、不透明像素 100%），卡片圆角用设计令牌 lg（16px）；卡片左上角「重置」把两个滤镜一起送回推荐值，右上角「调整效果」展开 / 收起参数面板（默认收起，首屏只有图 + 一句文案 + 表单）；卡片底部为衬线体文案「一个社区，」+ 斜体「任何可能。」，压一层自下而上的渐变压底保证可读；整页背景是同一张素材放大模糊后的暖色底（纯装饰）；右侧表单标题「欢迎回来 / 注册账号」用衬线体，下方一句副标题、用户名 / 邮箱 / 昵称 / 密码字段、通栏主按钮、底部「还没有账号？去注册」；密码框右侧有显隐切换（aria-label 在「显示密码 / 隐藏密码」间切换）；参数面板展开时位于卡片正下方、与卡片同宽；移动端单列堆叠（卡片在上、表单在下）、无横向溢出；0 console / page 错误|已执行（2026.11.24 晚，shot-login-layout.mjs 30 项断言 → ALL_LOGIN_LAYOUT_OK；截图 screens/fx-login-new-{desktop,panel,mobile}.png 与 screens/fx-register-new-1440x900.png；四套 e2e 无回归）|
 网页应用PRD模板

# 01｜项目概述

|填写项|项目内容|
|---|---|
|项目名称|社区项目站|
|产品类型|社区项目展示站（本地服务器版 Web 应用）|
|项目文档版本|demo|
|更新日期|2026\.11\.23|
|当前状态|开发中：本地完整应用已实现（Next.js App Router）并部署到阿里云 ECS 47.93.131.117，公网可用地址 https://47.93.131.117（HTTPS + IP 证书，2026.11.24；域名 kskblzdjd.homes 已解析但备案前被接入商拦截，暂以 IP 访问）；早期静态 Demo 已于 2026.11.23 删除，备份在 D:\Blog\backups\web-app-demo-20261123.zip|
|需求依据|2026.11.23 用户要求"做出一个完整的应用来"（含登录注册、项目上传、GitHub 风格仓库浏览、Markdown 图文与视频播放、本地存储）；此前无独立《网页需求发现与确认单》，需求以本 PRD 与第 10 章确认记录为准|

# 02｜问题、目标与范围

## 项目背景与问题

|填写项|项目内容|
|---|---|
|当前情况|无|
|关键问题及依据|无|
|本期机会|无|

## 产品目标与成功条件

用用户能够完成的行为描述目标。没有基线或测量依据时，保留待确认项，不编造增长率或使用量。

|产品目标|可观察的成功条件|验证方式与适用场景|依据 / 确认状态|
|---|---|---|---|
|访客|能够看到别人的项目成果/学习/完成复刻|打开首页与组主页即可看到项目卡片，点进项目可查看代码、图文与视频|无需登录；已确认（2026.11.23 本地版实现）|
|社区成员|能够上传自己的项目文件/图文教程/视频教程，并在网页中查看代码、图文与视频|每个项目里都可以完成这三类内容的上传，且上传后可在站内直接查看|已确认（2026.11.23 用户要求，本地版已实现）|

## 本期 MVP 范围

从需求单的初步 P0 / P1 / P2 需求池中选择本期真正实现的内容；P0 为本期核心，P1 / P2 按已确认计划处理。

|需求或页面 / 功能|优先级|本期处理|原因 / 依赖 / 限制|
|---|---|---|---|
|主页|P0|做|搭架子|
|项目组的项目主页|P1|做|搭架子|
|设计组的项目主页|P1|做|搭架子|
|研发组的项目主页|P1|做|搭架子|
|上传项目文件/图文教程/视频教程的功能|P2|做|2026.11.23 用户要求：登录用户可上传，文件落在本机 storage/projects/|
|社区成员登录系统|P2|做|2026.11.23 用户要求：可登录、可注册；会话 cookie 7 天；2026.11.23 追加要求：注册邮箱必填、注册后需管理员审核（同意 / 拒绝）、用户列表支持按用户名或邮箱搜索|
|社区成员管理系统|P2|做|2026.11.23 用户要求：管理员后台管理用户与项目|
|项目仓库浏览（GitHub 风格）|P2|做|2026.11.23 用户要求：按上传文件渲染目录树与文件表，可查看代码|
|图文教程（Markdown 渲染）|P2|做|2026.11.23 用户要求：上传 .md 后在网页打开并看到渲染结果|
|视频教程播放|P2|做|2026.11.23 用户要求：上传视频后可直接在网页播放（HTTP Range）|
|项目展示页|P2|做|本地版并入项目仓库页 /projects/[id]（见第 04 章）|
|项目详情页|P3|做|本地版并入文件浏览页 /projects/[id]/blob/[...path]（见第 04 章）|

# 03｜目标用户与使用场景

## 目标用户

|用户角色|使用场景与进入方式|主要目标任务|设备 / 特殊要求|
|---|---|---|---|
|社区成员|展示与查看自己的项目成果|注册 / 登录、上传项目、上传后查看与追加文件|登录 / 上传|
|管理员|维护站点内容与账号|置顶项目、删除项目、管理用户角色与账号|管理后台|
|访客|学习、查看他人项目|浏览首页、组主页、项目仓库与文件|无账号要求|

# 04｜信息架构与页面设计

## 网站地图与页面清单

本地完整应用（Next.js App Router，2026.11.23 起）实际路由如下：

| 路由 | 页面 | 权限 | 说明 |
|---|---|---|---|
| / | 首页 | 公开 | 社区介绍、CTA、三个开发组入口、最近上传的项目（整屏环形卡片两视图，见 F-38）、深色 CTA。桌面端整站首页由 4 个整屏面板组成（hero / 三个开发组入口 / 环形卡片 / 深色 CTA + 页脚），滚轮一次平滑切换一屏，见 F-41 |
| /groups/project、/groups/rd、/groups/design | 组项目主页 | 公开 | 置顶项目区 + 项目卡片列表 + 空状态 |
| /projects/[id] | 项目仓库页（原"项目展示页 + 项目详情页"合并） | 公开 | 侧边栏快速跳转（项目说明 / 分级标题 / 讲解视频 / 项目文件）+ 主体（README 渲染 → 讲解视频 → 项目文件）；左侧目录树 + 右侧文件表（名称 / 类型 / 大小 / 查看 / 下载 / 删除）；所有者与管理员可置顶、追加文件、删除单个文件、删除项目 |
| /projects/[id]/blob/[...path] | 文件浏览页 | 公开 | 按类型分流：代码 / 文本高亮、Markdown 渲染、图片、视频播放、其他类型给下载 |
| /login、/register | 登录 / 注册 | 公开（已登录跳转 /dashboard） | 注册即普通用户，首个注册用户为管理员 |
| /upload | 上传项目 | 需登录 | 新建项目或向已有项目追加文件；支持选择文件与选择文件夹 |
| /dashboard | 我的项目 | 需登录 | 本人项目列表、上传入口、退出登录、管理员入口 |
| /admin | 管理后台 | 仅管理员 | 用户与项目统计、用户角色管理、项目置顶与删除 |
| /api/auth/register、/api/auth/login、/api/auth/logout | 认证接口 | — | 登录态写入 httpOnly cookie（cp_session，7 天） |
| /api/projects、/api/projects/[id] | 项目接口 | — | 列表 / 新建（multipart）/ 追加文件 / 更新 / 删除 |
| /api/files/[...path] | 文件接口 | — | 按相对路径取文件，支持 HTTP Range（视频边下边播） |
| /api/admin/users/[id] | 用户管理接口 | 仅管理员 | 修改角色、删除用户（连带删除其项目与会话） |

项目展示页与项目详情页在本地版中合并为"项目仓库页 + 文件浏览页"：原两页 Demo 中的封面 / 简介 / 成果卡片由项目标题与简介取代，项目文件 / 图文教程 / 视频教程三类内容直接以真实上传文件呈现。

## 页面说明卡

|填写项|项目内容|
|---|---|
|首页||
|页面目标|访客看到首页首先能被引入页吸引，并且知道这个网站是干什么，同时放下翻能够轻松知道怎么进项目组/研发组/设计组的项目主页|
|进入方式|外部链接|
|主要内容|社区介绍|
|内容区块|社区介绍区/三个开发组跳转卡片/页脚|
|关键操作|社区介绍区按钮平滑滚动至三组跳转卡片；点击组卡片进入对应组主页；组主页项目卡片进入项目仓库页|
|页面去向|项目组 / 研发组 / 设计组其中一个的项目主页 → 项目仓库页|
|特殊状态||
|设备与设计约束|电脑优先|

|填写项|项目内容|
|---|---|
|项目组/研发组/设计组 项目主页||
|页面目标|社区成员上传自己的项目（项目文件 / 图文教程 / 视频教程，可缺项，上传多少取决于上传者），访客可浏览并点进项目仓库查看内容|
|进入方式|从首页跳转|
|主要内容|项目总览，能看到当前开发组所有的已上传项目|
|内容区块|一个项目对应一个卡片，第一个区块为置顶项目区，第二个区块就是正常的项目，置顶卡片与普通项目卡片同样式，置顶项目可多个|
|关键操作|点击项目卡片进入该项目的项目仓库页，再点开具体文件查看|
|页面去向|项目仓库页 /projects/[id] → 文件浏览页 /projects/[id]/blob/[...path]|
|特殊状态||
|设备与设计约束|电脑优先|

|填写项|项目内容|
|---|---|
|项目仓库页 /projects/[id]（原项目展示页 + 项目详情页合并）||
|页面目标|访客无需登录即可查看任意项目的完整内容；所有者与管理员可维护该项目|
|进入方式|组项目主页点击项目卡片；我的项目 / 管理后台点击"查看"|
|主要内容|项目标题、简介、标签、上传者、文件数与总大小、左侧快速跳转侧边栏、README 项目说明、讲解视频、目录树与文件表|
|内容区块|文档页头（面包屑 + 大标题 + 元信息行 + 标签 + 简介导语卡 + 项目操作按钮）+ 三栏：左栏「本页导航」（项目说明 / 讲解视频 / 项目文件入口 + 项目信息 + 快捷链接，桌面端吸附）、主体（README 渲染卡片 = 项目说明 → 讲解视频播放器 → 管理面板 → 目录树与文件表）、右栏「本篇内容」（README 标题分级，仅 ≥ 80em 宽屏显示）；封面图只在首页与组主页项目卡片显示，详情页不显示大封面|
|关键操作|点"查看"进入文件浏览页；点"下载"直接取文件；侧边栏条目跳转到对应区块；管理员可置顶，所有者可追加文件、删除单个文件、删除项目|
|页面去向|文件浏览页 /projects/[id]/blob/[...path]|
|特殊状态|项目不存在显示 404；无文件时文件表为空；无 README 时项目说明区块与侧边栏对应入口隐藏；无视频文件时讲解视频区块与入口隐藏|
|设备与设计约束|电脑优先，移动端单列|

|填写项|项目内容|
|---|---|
|文件浏览页 /projects/[id]/blob/[...path]||
|页面目标|按文件类型在网页中直接查看代码、Markdown 图文、图片与视频|
|进入方式|项目仓库页点"查看"|
|主要内容|单个文件的内容|
|内容区块|面包屑 + 标题与大小 + 返回列表 / 下载按钮 + 内容区（代码高亮 / Markdown 渲染 / 图片 / 视频播放器 / 其他类型下载提示）|
|关键操作|播放 / 暂停 / 停止视频；阅读 Markdown；查看图片；下载文件|
|页面去向|返回项目文件列表|
|特殊状态|文件不存在显示 404；文本超过 2MB 或类型不支持预览时给下载提示；视频走 HTTP Range 边下边播|
|设备与设计约束|电脑优先|

|填写项|项目内容|
|---|---|
|登录页 /login 与注册页 /register||
|页面目标|注册新账号或登录已有账号|
|进入方式|导航栏入口；未登录访问 /upload 时跳转登录|
|主要内容|登录表单（用户名 + 密码）/ 注册表单（用户名 + 昵称 + 密码 + 确认密码）|
|内容区块|表单 + 错误提示 + 登录 / 注册互链|
|关键操作|提交后写入登录态并跳转 /dashboard|
|特殊状态|已登录访问自动跳转 /dashboard；用户名重复返回 409；用户名或密码不正确返回 401|
|设备与设计约束|电脑优先|

|填写项|项目内容|
|---|---|
|上传页 /upload||
|页面目标|登录用户创建项目，或向已有项目追加文件|
|进入方式|导航栏"上传项目"；我的项目 / 管理后台点"追加文件"|
|主要内容|项目标题、所属开发组、简介、标签、项目文件（多选）|
|内容区块|表单 + 选择文件 / 选择文件夹两个入口 + 已选文件表格（可移除）+ 提交|
|关键操作|提交后文件落盘 storage/projects/[项目 id]/，成功后跳转项目仓库页|
|特殊状态|未登录跳转登录页；标题 2–60 字、标签最多 8 个、单次最多 500 个文件、单文件最大 2GB；非法路径（含 .. 等）与重复路径会被跳过并提示|
|设备与设计约束|电脑优先|

|填写项|项目内容|
|---|---|
|我的项目 /dashboard||
|页面目标|登录用户查看与管理自己的项目|
|进入方式|导航栏登录态入口|
|主要内容|账号信息、项目表格、上传 / 管理入口、退出登录|
|内容区块|账号摘要 + 操作按钮 + 项目表（项目 / 开发组 / 文件数 / 大小 / 更新时间 / 操作）|
|特殊状态|无项目时给空状态；管理员额外显示"管理后台"入口|
|设备与设计约束|电脑优先|

|填写项|项目内容|
|---|---|
|管理后台 /admin||
|页面目标|管理员维护用户与项目|
|进入方式|导航栏"管理后台"（仅管理员可见）|
|主要内容|统计卡（用户 / 项目 / 有效会话 / 文件总大小）、用户表、项目表|
|内容区块|统计卡 + 用户管理表（角色修改 / 删除）+ 项目管理表（查看 / 追加文件 / 置顶 / 删除）|
|特殊状态|非管理员访问返回 403；不能删除自己；至少保留一个管理员|
|设备与设计约束|电脑优先|

## 页面线框图与原型

参考位置：\.\\web\-app\\assets\\references

# 05｜功能需求与交互规则

## 功能清单

|功能编号与名称|用户入口|触发操作|预期结果|异常 / 边界|优先级|
|---|---|---|---|---|---|
|F-01 首页社区介绍与锚点跳转|首页（/）|点击首屏 CTA 按钮|页面平滑滚动至三组跳转卡片区|按钮在首屏常驻可见；不支持平滑滚动时降级为瞬时定位|P0|
|F-02 三组项目主页入口卡片|首页（/）|点击项目组 / 研发组 / 设计组卡片|进入对应组的项目主页|卡片链接可达；目标异常时给出提示|P0|
|F-03 组项目主页-置顶项目区|组项目主页|页面加载|展示该组置顶项目（与普通项目卡片同样式，可多个）|无置顶项目时区块隐藏或显示空状态|P1|
|F-04 组项目主页-项目卡片列表|组项目主页|页面加载|展示该组全部项目，一项目一卡片|无项目时显示空状态文案|P1|
|F-05 项目卡片点击|组项目主页|点击项目卡片|进入对应项目的项目仓库页 /projects/[id]|本地完整应用已落地（2026.11.23）：三组卡片均可点击，进入项目仓库页；项目不存在时显示 404|P2|
|F-06 注册账号|注册页 /register|填写用户名、邮箱、昵称、密码并提交|创建账号并进入**待审核**状态（不自动登录），提示等待管理员审核|用户名 3–20 位字母数字下划线连字符、邮箱必填且格式合法（≤100 字）、密码至少 6 位、昵称最多 30 字；用户名或邮箱重复返回 409；首个注册用户自动成为管理员且免审核|P2|
|F-07 登录 / 退出|登录页 /login、导航栏「退出登录」（桌面按钮 + 移动端菜单内全宽按钮）|提交用户名密码 / 点击退出登录|登录成功写 httpOnly 会话 cookie（7 天）并跳转 /dashboard；退出后清除会话并返回首页|用户名或密码不正确统一返回 401（不提示账号是否存在）；待审核（403）/ 已拒绝（403）账号不能登录；会话过期需重新登录|P2|
|F-08 上传项目|上传页 /upload|填写项目信息并选择文件或文件夹后提交|文件落盘 storage/projects/[项目 id]/，项目元数据写入 data/db.json，跳转项目仓库页|标题 2–60 字、标签最多 8 个、单次最多 500 个文件、单文件最大 2GB；非法相对路径（含 .. 等）与重复路径被跳过并在结果中列出；保存失败时清理已写文件|P2|
|F-09 追加文件到已有项目|上传页（?project=[id]）|选择文件后提交|新文件追加到该项目目录并更新元数据|仅项目所有者或管理员可追加；已存在的路径会被跳过|P2|
|F-10 项目仓库浏览|项目仓库页 /projects/[id]|页面加载|页面为文档站式阅读版式：顶部文档页头（面包屑 + 标题 + 元信息 + 标签 + 简介导语卡 + 操作按钮）；主体分三栏——左侧「本页导航」（项目说明 / 讲解视频 / 项目文件 + 项目信息）、中间主体（项目说明 README 渲染 → 讲解视频 → 项目文件）、右侧「本篇内容」（README 标题分级 On this page，仅宽屏显示）|项目不存在显示 404；文件按类型打标（代码 / 图文 / 图片 / 视频 / 文本 / 其他）；封面等元数据文件不出现在文件表；详情页不再显示大封面图，封面仅在首页与组主页的项目卡片显示；无 README 时项目说明区块与侧边栏对应入口隐藏，无视频文件时讲解视频区块与入口隐藏；无 README 时不显示右侧本篇内容栏（两栏布局）|P2|
|F-11 查看代码与文本|文件浏览页|点击文件"查看"|按扩展名高亮渲染（highlight.js），等宽字体 + 行展示|文本超过 2MB 不内联，改给下载提示；未知类型按文本尝试|P2|
|F-12 阅读 Markdown 图文|文件浏览页、项目详情页的 README 卡片|打开 .md 文件|渲染标题、列表、表格、代码块、引用与图片（marked + sanitize-html 过滤）|相对图片 / 链接按该 md 文件所在目录改写为项目内地址，越界路径保持原样；图片缺失时显示替代文本；HTML 脚本被过滤；在项目详情页渲染时标题会被注入锚点 id（sec-N）与悬浮 # 链接，供侧边栏与右侧本篇内容跳转；代码块渲染为带语言标题栏与复制按钮的 figure|P2|
|F-13 查看图片 / 播放视频|文件浏览页|打开图片或视频文件|图片直接展示；视频用 <video> 播放（播放 / 暂停 / 停止 + 进度条）|视频经 /api/files/[...path] 支持 HTTP Range，可边下边播；加载失败给出提示|P2|
|F-14 项目维护与管理后台|项目仓库页、/dashboard、/admin|点击置顶 / 追加文件 / 删除 / 改角色|管理员可置顶与删除任意项目、修改用户角色、删除用户；所有者可维护自己的项目|删除用户会连带删除其项目与文件、会话；不能删除自己；至少保留一个管理员；非管理员访问 /admin 返回 403|P2|
|F-15 注册邮箱必填|注册页 /register|填写邮箱并提交|邮箱为必填项，格式不正确或缺席被拒绝（400），邮箱与用户名均不可重复|邮箱 ≤ 100 字；重复邮箱返回 409「该邮箱已被注册」|P2|
|F-16 新用户审核（同意 / 拒绝）|管理后台 /admin|在「待审核用户」面板点同意或拒绝|待审核用户单独成表（用户名 / 邮箱 / 注册时间 / 操作）；同意后该用户即可登录，拒绝后清除其全部会话并阻止登录；拒绝自己以外的账号均可操作|仅管理员可审核；已审核账号重复同意为幂等操作；拒绝同时写 reviewedAt|P2|
|F-17 用户列表搜索|管理后台 /admin|在「用户管理」搜索框输入关键字|按用户名或邮箱模糊匹配（大小写不敏感）实时筛选，标题显示"共 N 个账号，筛选出 M 个"|仅管理员可访问；关键字为空时显示全部|P2|
|F-18 修改项目封面|项目详情页「管理此项目」面板|上传图片作为封面 / 选用项目内已有图片 / 清除封面|封面立即生效：首页与组主页项目卡片同步显示；未设置时显示占位|仅项目所有者或管理员可修改；封面 ≤ 10MB、仅限图片类型；封面文件存放在项目目录 .meta/cover/ 下，不出现在项目文件表；详情页不再显示大封面图（2026.11.23 改版）|P2|
|F-19 修改标签（增加 / 删除）|项目详情页「管理此项目」面板|输入标签回车或点"添加" / 点击标签上的 ×|标签立即保存并在详情页、首页、组主页卡片上展示|仅项目所有者或管理员可修改；单个标签 ≤ 20 字、最多 8 个、自动去重；空标签被忽略|P2|
|F-20 追加文件到已有项目（详情页面板）|项目详情页「管理此项目」面板|选择文件或整个文件夹后点"追加文件"|新文件追加到该项目目录并更新文件表；重复路径被跳过并提示|仅项目所有者或管理员可追加；受单文件 ≤ 2GB、单次 ≤ 500 个文件限制；非法相对路径被跳过|P2|
|F-21 README 渲染到项目详情页|项目详情页 /projects/[id]|页面加载|自动查找项目内 README.md（多个时取路径最短者，如根目录优先）并渲染为卡片（可折叠），其中相对图片可直接显示、相对链接可跳转到项目内文件|README 超过 512KB 时不渲染，改为提供文件链接；无 README 时该卡片隐藏|P2|
|F-22 删除单个文件|项目详情页文件表「删除」、管理面板「项目文件（删除）」|点击某行的删除按钮并确认|文件从项目元数据与磁盘上一并移除，页面与文件表立即刷新；若被删文件正是当前封面，封面一并置空|仅项目所有者或管理员可删除；删除前有确认提示，删除后不可恢复；删除封面图片不删除 .meta/cover/ 下的封面文件|P2|
|F-23 详情页侧边栏快速跳转|项目详情页 /projects/[id]|页面加载 / 点击侧边栏条目|左侧侧边栏固定列出「项目说明 / 讲解视频 / 项目文件」三个入口；项目说明之下按 README 标题层级（h1~h6）列出每个标题，按层级缩进；点击后平滑滚动到对应区块|侧边栏在桌面端吸附（sticky）在视口内、内容过长可滚动；无 README / 无视频时对应入口不显示；移动端侧边栏堆叠在主体上方|P2|
|F-24 讲解视频渲染|项目详情页 /projects/[id]|页面加载|在项目说明下方渲染项目内第一个视频文件（文件名含"讲解 / 介绍 / 演示 / demo"者优先，否则取第一个），使用站内视频播放器|无视频文件时讲解视频区块与侧边栏入口隐藏；视频经 /api/files/[...path] 支持 HTTP Range，可边下边播|P2|
|F-25 界面动效与操作反馈|全站|用户操作或滚动浏览|登录/上传/编辑/审核等操作有 Toast 提示与按钮 Loading；上传显示进度条；区块与卡片滚动进入视口时淡入；首页统计数字滚动；详情页目录高亮；回到顶部按钮；全部支持 `prefers-reduced-motion` 降级|已实现（2026.11.23）|
|F-26 上传进度提示|上传页 / 项目编辑面板|上传或追加文件|显示真实上传百分比与"服务器处理中"状态|进度基于 XMLHttpRequest.upload.onprogress；取消上传后续版本|P2|
|F-27 批量下载文件|项目详情页文件表|勾选一个或多个文件前面的复选框，点操作条上的「打包下载 ZIP」；不勾选时可「下载整个项目」|服务端把选中文件流式打包为 zip 下载，操作条显示已选数量与合计大小；「下载整个项目」默认**不含视频文件**（讲解视频体积大、打包与下载都慢），按钮旁显示“不含 N 个视频文件”，下载完成后提示排除了几个视频、多少字节（响应头 X-Excluded-Videos / X-Excluded-Bytes）|路径不属于该项目、文件已丢失的会被跳过或拒绝；单次 ≤ 500 个文件、合计 ≤ 2GB；访客也可下载（与单个文件下载权限一致）；显式勾选视频时仍会打包该视频|P2|
|F-28 邮箱查重（大小写不敏感）|注册接口|提交注册|邮箱统一转小写入库，大小写不敏感查重，重复邮箱返回 409 并在邮箱字段下提示|已有账号的邮箱不能重复注册；管理员后台不提供改邮箱入口|P2|
|F-29 详情页文档页头|项目详情页 /projects/[id]|页面加载|页面头部为文档页头：面包屑（组 → 项目）、大标题、元信息行（项目组 / 上传者 / 文件数与总大小 / 更新时间）、标签、简介导语卡（含"项目简介"标题）与项目操作按钮|无简介时不显示导语卡；面包屑可返回项目组|P2|
|F-30 详情页三栏布局|项目详情页 /projects/[id]|页面加载 / 调整窗口宽度|三栏：左侧「本页导航」（三个区块入口 + 项目信息 + 快捷链接，桌面端吸附），中间主体，右侧「本篇内容」（README 标题分级，仅 ≥ 80em 宽屏显示）|窄屏（< 80em）隐藏右栏，此时若仍有 README 标题分级则并入左栏显示；移动端三栏堆叠为单列|P2|
|F-31 代码块语言标题与复制|项目详情页、文件浏览页的 Markdown 渲染|页面加载 / 点击「复制」|每个代码块渲染为带标题栏的 figure：标题栏左侧显示语言名（无语言时显示 text），右侧为「复制」按钮，点击复制代码内容并短暂提示「已复制」|代码仍做语法高亮；复制按钮支持键盘 Enter / Space 触发；.meta 等元数据目录不出现在任何列表|P2|
|F-32 标题悬浮锚点|项目详情页、文件浏览页的 Markdown 渲染|页面加载 / 鼠标悬停标题|每个标题（h1~h6）右侧显示一个 # 链接，点击复制/跳转到该标题的页面内地址|锚点为详情页注入的 sec-N id；hover 或键盘聚焦时才显示，避免干扰阅读|P2|
|F-33 首屏加载性能|全站|打开任意页面|渲染阻塞 CSS 仅保留必要部分（约 10KB gzip）；中文字体样式表异步加载不阻塞首屏；`/fonts/` 静态资源长缓存|文字在字体加载完成前用系统字体显示，加载后无缝替换|P2|
|F-34 客户端导航内容可见性|全站|在站内点链接跳转|跳转后新页面的滚动入场元素正常显现；JS 不可用时内容默认可见|不存在"要手动刷新一下内容才出现"的页面|P1|
|F-35 详情页宽屏三栏铺满|项目详情页 /projects/[id]|调整窗口宽度 / 使用宽屏显示器|≥ 80em 的宽屏下，页头与三栏容器铺满视口宽度（左右两栏贴到屏幕两侧、与页头左边缘对齐），中间主体在剩余空间中居中并限制阅读行宽（60rem）；< 80em 时保持原有 1148px 容器与两栏|右栏「本篇内容」仅在 ≥ 80em 显示；窄屏不受影响（shell-inner + 两栏）|P2|
|F-36 整包下载排除视频|项目详情页文件表|点「下载整个项目」（未勾选任何文件）|服务端过滤掉 kind 为 video 的文件后再打包，响应头带 X-Excluded-Videos 与 X-Excluded-Bytes，前端按钮旁显示“不含 N 个视频文件”、完成后 toast 说明排除情况|整包里不含视频；若项目只有视频文件则返回 400 并提示在文件表中单独勾选；显式勾选文件（含视频）时不过滤|P2|
|F-37 级联文件目录菜单|项目详情页 /projects/[id] 「项目文件」面板标题行|点「当前目录」触发器逐级选择目录|级联菜单：悬停 220ms 后展开子菜单（拖拽 420ms）；斜向移动时用「指针上一位置 + 子菜单近边」构成的三角形安全区保护（宽度 min(90px, max(56px, 43% × 父级宽))），安全区内每 80ms 复检、最多 1200ms 后生效；指针离开菜单 360ms 后才整体关闭，期间返回则取消；各级用 popover 顶层 + CSS anchor 定位（空间不足自动翻边）；键盘方向键/Right/Enter/Left/Escape 完整可用；选中目录后右栏文件表、面包屑、计数同步只显示该目录内容；左栏静态目录树已移除，文件面板占满中间栏整宽|子菜单不会被斜穿路径上的行抢走；手滑移出不会立刻关闭；子菜单不被父级滚动裁切；键盘可完成全流程|P1|
|F-38 首页环形卡片两视图（整屏 hero）|首页 / 的「最近上传的项目」区块，占满 100vw × 100vh（100dvh）首屏，网站头部与页面其余区块依次叠在它上面 / 后面|拖动卡片 / 点按卡片 / 用 ← → 方向键 / 切换 Inside-Outside / 调整参数|22 张 180×300 卡片排成环（弧向步长 198、半径 ≈693.1）。**Inside**（默认）环朝观众弯：画面中央 3 张完整卡片，左右各 1 张从两侧 160px 玻璃边缘滑过（含折射、七采样色散、高光）；**Outside** 环反向弯：卡片由远及近依次翻面露出背面图片（翻牌 1800ms，前排先翻），中间锐利、两侧与远侧按景深逐渐模糊并朝白渐隐。整屏 hero 下按画布高度做世界缩放（clamp(画布高/760, 0.7, 1.5)，只放大屏幕坐标，玻璃带宽度与景深半径仍是屏幕像素、剔除仍按世界单位），1440×1000 下为 1.316（卡片 237×395、仍恰好 5 张可见）；玻璃带宽度按画布宽封顶 min(rim, 宽×0.2)，避免手机竖屏时吃掉大半个画面。拖动一行对一像素，松手按释放速度滑行后吸附最近卡（420~1100ms）；点按卡片 760ms 带到正面，在前置卡上再次点按进入项目详情页；← → 等价于拖动一格；首次进入视口播放一次 16 张卡扫入动效；右下角「参数」面板可调透视 / 玻璃边 / 色散 / 景深模糊 / 远侧渐隐 / 流速 / 圆角，拖动立即生效并停止演示动画，可一键重置|Inside 恰好 5 张卡可见且前排 lag=0；Outside 翻面全部完成（卡片背面图片正读）；参数面板两视图各显示对应 5 行、滑块立即生效、重置恢复；无 WebGL2 时降级为静态渐变卡片网格；`prefers-reduced-motion` 下无流场、切换瞬切、滑动 ≤200ms|P2|
|F-39 首页开发组卡片书本开合影效果|首页 / 的「三个开发组」区块|鼠标悬停任一开发组卡片（或用键盘 Tab 聚焦、触摸设备按下）|卡片像一本小书绕左侧装订边翻开：共 6 层（封面 n=0 + 4 个书页 n=1..4 + 背板 n=5），封面旋转满角 A=42deg，第 n 页角度 A×0.7^n（42°→29.4°→20.58°→14.41°→10.08°），背板永不旋转；Z 抬高 (N+1-n)×0.6px；展开错峰 28ms×n、收起反向错峰 28ms×(N-n)；页阴影透明度 = clamp(相邻层角度差/6,0,1)×max(0,1-角度差/30)，阴影来自上方；静止态与普通项目卡片完全一致（同一 .group-card 外观，只有 hover 才看出是书）；封面沿用卡片现有 UI 与内容；圆角用设计令牌；动效手感 default；`prefers-reduced-motion: reduce` 时不做旋转，只做 2px 小上浮|静止态与改动前逐像素一致（对比截图确认）；hover 后实测 5 个旋转层角度与 42×0.7^n 完全吻合、背板 transform 为单位矩阵；三张卡位置与间距不被推动；键盘 focus 与鼠标 hover 表现一致；触摸设备按下时书本展开，抬手后正常进入该开发组页（卡片本身是链接，跳转符合预期）；减弱动效下无旋转|P1|
|F-40 首页第一屏 ShapeWaves 背景|首页 / 的第一屏（hero）|用浏览器打开首页|第一屏以 WebGPU 渲染的 ShapeWaves 波浪点阵为背景层（本站配色：点 #8b6df8、悬停高亮 #ffffff、底色 #33254f），原有标题 / 副标题 / 两个按钮 / 合作机构 Logo 占位全部保留在原位置且不被遮挡；hero 高约一屏；点阵按噪声分带分布形状（暗带三角形、中带圆形、亮带方形）；鼠标移动 / 点击产生涟漪；首次加载有约 1.6s 的入场动画；`prefers-reduced-motion: reduce` 时不播放入场动画|本地实测（Edge + swiftshader 软件适配器）：画布 1440×828 铺满 hero、`data-ready=true`、opacity=1、hero 高 828px（视口 900）、标题与按钮正常、0 console / page 错误；无 WebGPU 的浏览器实测 `data-ready=false`、opacity=0、原紫色渐变 hero 作为兜底照常显示且文案位置不变、0 错误；移动端 390×844 实测画布 390×712、标题两行、按钮与 Logo 正常|P1|

## 功能说明卡（每个核心功能复制一份）

|填写项|项目内容|
|---|---|
|功能编号与名称|F-01 首页社区介绍与锚点跳转|
|使用角色与前提|所有访客；无需登录或注册|
|入口与触发|首页（/）首屏，点击 CTA 按钮|
|输入信息|无输入|
|处理规则|点击后页面平滑滚动至三组跳转卡片区；浏览器不支持平滑滚动时降级为瞬时定位|
|结果与反馈|页面滚动至三组跳转卡片区，三个开发组的入口卡片完整可见|
|异常情况|不涉及用户输入；本地完整应用由 Next.js 提供服务端渲染，接口异常时页面给出错误提示|
|依赖与数据位置（按需）|无外部服务依赖；社区介绍文案与统计数据来自本地 data/db.json（站点自身源码，不含外部请求）|
|优先级与验收关联|P0；关联 T-01|

|填写项|项目内容|
|---|---|
|功能编号与名称|F-04 组项目主页-项目卡片列表|
|使用角色与前提|所有访客；无需登录或注册|
|入口与触发|组项目主页页面加载时展示|
|输入信息|无输入|
|处理规则|展示该组全部项目，一项目一卡片；卡片信息来自 data/db.json 的 projects 字段，由上传功能写入|
|结果与反馈|页面加载后显示项目卡片列表；无项目时显示空状态文案|
|异常情况|无数据时显示空状态文案；数据文件读取失败时页面给出错误提示|
|依赖与数据位置（按需）|data/db.json（本地 JSON 文件库）；上传的文件在 storage/projects/[项目 id]/|
|优先级与验收关联|P1；关联 T-03、T-04|

## 交互状态

以下状态按功能实际情况填写；不适用时注明理由。

|状态|页面表现与用户可执行操作|
|---|---|
|默认|首次打开首页：显示社区介绍区、CTA 按钮与三组跳转卡片；打开组项目主页：显示置顶项目区与项目卡片列表；未登录时导航栏显示登录 / 注册|
|加载中|本地完整应用为服务端渲染，页面数据与文件同步读取，无专门加载态；大视频播放时浏览器自身有缓冲态|
|成功|页面内容完整展示：CTA 可点击、三张入口卡片可达、项目列表与置顶区按数据渲染完成；上传成功后跳转项目仓库页并看到新文件|
|空状态|组无项目时，项目列表区显示空状态文案；无置顶项目时置顶区隐藏或显示空状态；我的项目无项目时显示空状态|
|输入错误|注册 / 登录 / 上传表单在前端与 API 双侧校验，错误信息显示在表单上方（用户名重复、密码不符、标题长度、文件类型与大小超限等）|
|请求失败|接口返回 4xx / 5xx 时页面或表单给出对应错误文案；文件不存在返回 404 页面|
|禁用 / 权限不足|未登录访问 /upload 跳转登录页；非所有者 / 非管理员不能修改或删除项目；非管理员访问 /admin 返回 403 提示|

# 06｜数据、业务规则与权限

## 数据处理模式

|填写项|项目内容|
|---|---|
|本项目采用的模式|本地服务器版 Web 应用（2026.11.23 起）：Next.js App Router 服务端渲染 + JSON 文件库；数据与文件保存在服务器 data/ 与 storage/ 目录（当前已部署到阿里云 ECS 47.93.131.117，域名 / HTTPS / ICP 备案待确认）|
|信息来源与更新责任|项目数据由登录用户上传写入 data/db.json；项目文件写入 storage/projects/[项目 id]/；社区介绍文案与组介绍文案仍待机构提供，当前为占位|
|操作后去向与管理责任|上传 / 追加文件 / 置顶 / 删除项目 / 改角色等写操作立即写入 data/db.json 与磁盘（先写临时文件再重命名，避免写一半）；删除项目同时删除磁盘目录|
|技术选择待评估项|JSON 文件库为零依赖的本地演示方案，生产环境建议迁移到 SQLite / Postgres（见 TECH_STACK.md）；是否部署到服务器与域名待确认|

## 字段设计（涉及表单或业务记录时填写）

不默认收集姓名、联系方式或其他个人资料；仅列完成已确认业务所必需的字段。

|字段|类型 / 格式|必填？|业务用途与说明|保存位置 / 处理方式|
|---|---|---|---|---|
|users.id|字符串（u_ + 随机）|自动|用户主键|data/db.json|
|users.username|3–20 位字母 / 数字 / _ / -|必填|登录名，全站唯一|data/db.json|
|users.displayName|最多 30 字|必填|页面显示昵称|data/db.json|
|users.role|admin / user|自动|角色：首个注册用户为 admin，其余为 user|data/db.json|
|users.passwordHash、users.salt|scrypt 派生|自动|口令散列与盐，只存散列不存明文|data/db.json|
|users.createdAt|ISO 时间|自动|注册时间|data/db.json|
|sessions.token、sessions.userId、sessions.expiresAt|字符串 / 7 天|自动|登录会话，cookie 名 cp_session|data/db.json|
|projects.id|字符串（p_ + 随机）|自动|项目主键，同时作为 storage 子目录名|data/db.json|
|projects.title|2–60 字|必填|项目标题|data/db.json|
|projects.description|文本，可空|选填|项目简介|data/db.json|
|projects.group|project / rd / design|必填|所属开发组|data/db.json|
|projects.tags|字符串数组，最多 8 个|选填|项目标签|data/db.json|
|projects.ownerId、projects.ownerName|字符串|自动|上传者|data/db.json|
|projects.pinned|布尔|自动|是否置顶（仅管理员可改）|data/db.json|
|projects.files[]|{ path, size, kind }|自动|文件相对路径、大小、类型|data/db.json；文件本体在 storage/projects/[id]/|
|projects.createdAt、projects.updatedAt|ISO 时间|自动|创建与更新时间|data/db.json|

## 业务规则与真实结果

|填写项|项目内容|
|---|---|
|提交条件|上传需登录；标题 2–60 字、开发组必选、至少 1 个文件；注册需用户名未被占用且密码至少 6 位|
|重复操作|重复用户名返回 409；追加文件时已存在的相对路径会被跳过并在结果中列出；重复登录会签发新会话，旧会话在过期前仍然有效|
|限制条件|标签最多 8 个、单次最多 500 个文件、单文件最大 2GB（next.config.mjs serverActions bodySizeLimit 2gb）；文件相对路径禁止 .. 与非法字符，防止目录穿越；非管理员不能置顶|
|成功判定|以页面实际渲染结果核对：上传后仓库页出现新文件、代码高亮可见、Markdown 渲染为排版后的图文、图片可见、视频可播放；接口层由 scripts/e2e-check.mjs 自动校验|
|修改与删除|所有者与管理员可修改项目信息、追加文件、删除项目（连带删除磁盘目录）；管理员可置顶任意项目、修改用户角色、删除用户（连带删除其项目与会话）|
|失败后的状态|上传过程中任一文件写失败会回滚已写文件并删除空项目目录；接口错误以 JSON error 字段返回，页面在表单上方展示；文件不存在返回 404 页面|

## 角色权限与适用的数据约束

|角色|可查看内容|可执行操作|范围限制 / 验证方式|
|---|---|---|---|
|访客|首页、三个组项目主页、项目仓库页、文件浏览页（代码 / Markdown / 图片 / 视频）|浏览、查看、下载文件|无需验证：全部公开只读；上传、维护与管理入口不可见|
|管理员|全部页面，含 /admin 管理后台|置顶 / 删除任意项目、追加文件到任意项目、修改用户角色、删除用户（连带删除其项目与会话）、审核新注册用户（同意 / 拒绝）|需登录且 role=admin；不能删除自己；至少保留一个管理员；/admin 对非管理员返回 403|
|社区成员（注册用户）|与访客相同|上传项目、向自己的项目追加文件、修改 / 删除自己的项目、查看我的项目|需登录（cp_session cookie）且 status=approved（待审核 / 已拒绝不能登录）；只能操作 ownerId 为自己的项目|

机构需确认的数据用途、访问范围与保存责任：本地版收集用户名、昵称、邮箱（2026.11.23 起注册必填，用于管理员核验与联系）与口令散列用于登录，不上传任何数据到外部服务；新注册账号须经管理员审核（同意 / 拒绝）后才能登录；项目文件保存在本机 storage/projects/，默认对全站访客可见（是否需要「仅登录可见」或「仅自己可见」待确认）。涉及敏感资料时的开发演示方式与机构许可依据：上传文件即视为可在站内公开浏览，演示素材应使用测试数据。正文仅记录配置名称与管理责任，不填写密码、密钥或私密令牌；管理员初始口令 admin/abc123 仅用于本地演示，上线前必须修改。

# 07｜视觉设计与内容素材

## 视觉设计规范

把已收集的视觉偏好转为具体规则；没有确认的色值、字体或布局要求保留待确认，不把课程示例作为项目要求。

|项目|已确认的设计规则|来源 / 待确认项|
|---|---|---|
|品牌与 Logo|待确认：Logo 来源、使用方式与限制未定；Demo 用紫蓝渐变圆角对话气泡占位 Logo|待确认|
|颜色|2026.11.23 起采用 discourse.org 设计令牌：页面底 #f9f8fc、正文 #333638、次要 #6b7280、主色紫 #7b5fe2（hover #8b6df8）、链接紫 #503281、深紫 #4a3574 / #33254f、深色区块 #000000、页脚渐变 #f9f8fc→#e0d5ff（页脚文字 #80719f）、点缀蓝 #28abe2 / 绿 #4ba458 / 橙 #f15c22 / 黄 #fff470；按钮与交互状态按上述令牌定义|discourse.org 采集数据（2026.11.23 用户确认采用）；正式色值（含机构品牌色是否替换主色）待机构确认|
|字体与层级|2026.11.23 起采用开源字体：中文与正文 Noto Sans SC（SIL OFL 1.1，本地 woff2 分片，覆盖拉丁与中日常用字形，标题用 700/900），数字与英文同样走 Noto Sans SC；字号刻度 xs .75rem / sm .875rem / md 1rem / lg 1.125rem / xl 1.375rem / 2xl 2rem / 3xl 2.5rem / 4xl 3rem / 5xl 3.75rem；字重 400/500/700/900；静态 Demo 中的展示字体 Kaio Black 为商业字体、仅 Demo 试用，正式应用已按 2026.11.23 用户要求「换成开源中文字体，沿用紫色系」替换为 Noto Sans SC|Noto Sans SC（Google Fonts，OFL，可商用）；是否需要更具展示感的字体待确认|
|布局与间距|2026.11.23 起按 discourse.org 布局：内容容器最大 1290px、内容宽 1148px；间距刻度 2/4/8/16/24/32/48/64/80/96px；圆角 sm 4 / md 8 / lg 16 / 胶囊 100em；阴影卡片 0 1px 4px rgba(25,33,61,.05)、导航 0 4px 10px rgba(100,0,255,.06)；断点 62em / 48em / 25rem；电脑优先，Demo 已含移动端响应式（正式手机端适配时间待确认）。**全面舍弃线框式设计**：浅色底 + 深色描边圆角方块 + 中文标签的极简线框风格、公告条、marquee 分隔带自 2026.11.23 起废止|discourse.org 采集数据（2026.11.23 用户确认）；具体数值以 app/globals.css 与 tailwind.config.ts 的令牌为准，机构可在此基础上调整|
|组件|依据 discourse.org 首页 + assets/references/项目文件页参考.png + 图文教程页参考.png：固定导航栏（滚动变白底 + 阴影、深色 hero 上用白色文字、关于下拉、移动端汉堡）；深紫渐变 hero（模糊色斑 + 浮动彩色图标 + Kaio 大标题 + 一句主张 + 胶囊按钮组 + 合作机构 Logo 带）；eyebrow + 标题 + 副标题的区块头；白底 16px 圆角阴影卡片（三组跳转卡、项目卡、成果卡、统计卡）；置顶徽标；深色区块 + 白色统计卡；面包屑；文件 / 文件夹行 + 下载按钮；黑色 16:9 视频播放器占位（中央播放钮 + 播放 / 暂停 / 停止圆钮 + 进度条）；浅紫渐变 5 列页脚 + 社交圆图标；三个组项目主页采用同一布局；本地完整应用新增：登录 / 注册表单卡片、上传表单（标题 / 开发组下拉 / 简介 / 标签 / 文件选择）、仓库页目录树与文件表、代码高亮块（highlight.js）、Markdown 正文排版、视频播放器（播放 / 暂停 / 停止 + 进度条）、管理后台统计卡与数据表格；项目管理新增：项目封面（仅首页 / 组主页项目卡片显示）、README 渲染卡片（可折叠）、「管理此项目」折叠面板（封面上传 / 清除 / 选用项目内图片、标签 chip 增删、标题简介表单、追加文件、逐文件删除）；详情页文档站版式（学习 https://sanbu-blog.vercel.app/ai/Agent/Vibe-Coding/algorithm-to-architect/00-roadmap 的阅读体验，2026.11.24）：文档页头（面包屑 + h1 + 元信息行 + 标签 + blockquote 式简介导语卡）；三栏布局（左栏本页导航 + 主体 + 右栏本篇内容 On this page，宽屏 ≥ 80em 才显示右栏，桌面端左右两栏吸附）；README 标题分级目录与 scroll-spy 当前节高亮；标题悬浮 # 锚点；代码块改为带语言标题栏与「复制」按钮的 figure；Markdown 正文排版重排（行高 1.75、标题间距、链接下划线、表格表头浅紫底、引用浅紫底圆角）|discourse.org；项目文件页参考.png、图文教程页参考.png；组件细节规范待机构确认|
|图片|项目封面图与 Logo 的来源、授权待确认；Demo 用浅紫渐变块 + 文字占位|待确认|
|动效|CTA 按钮点击后平滑滚动至三组跳转卡片区；导航滚动状态切换、hero 浮动图标循环动画、按钮与卡片 hover 过渡（0.15–0.2s ease-in-out）；系统偏好减少动效时降级（prefers-reduced-motion）；不做更多动效要求|discourse.org；是否需要更多动效待确认|
|无障碍|Demo 已做：语义化标签与 aria 标注（aria-label / aria-expanded / aria-hidden）、键盘可操作的按钮与链接、占位按钮带 title 说明、prefers-reduced-motion 降级、移动端点击区域不小于 44px；对比度与正式无障碍验收标准待确认|discourse.org；正式验收标准待确认|

## 内容与素材清单

|页面 / 区块|所需内容|来源与责任人|当前状态|开发时处理方式|
|---|---|---|---|---|
|首页-社区介绍区|社区介绍文案（含 slogan）|待确认|待提供|明确占位（本地版首页已用演示文案，需机构提供终稿）|
|首页-三组跳转卡片|三个开发组的名称与简介|待确认|待提供|明确占位|
|首页-导航栏与页脚|Logo、导航项（logo / 认识 / 按钮）、页脚信息|待确认|待提供|明确占位|
|组项目主页-置顶项目区|置顶项目（可多个）的封面图、标题与简介|待确认|待提供|明确占位|
|组项目主页-项目卡片列表|各项目封面图、标题与简介|待确认|待提供|明确占位|
|项目仓库页-项目卡片封面|项目封面图（在首页与组主页卡片显示）、项目名称与简介|由上传者上传|随上传提供|未上传时卡片显示占位封面|
|项目文件 / 图文教程 / 视频教程|项目文件、教程图文与视频|由登录用户上传|已可实现上传与查看（2026.11.23）|按上传内容渲染，可缺项|
|上线图片素材|Logo 与封面图终稿|待确认；仅从 web-app/assets/approved/ 目录取用|待授权 / 待审核|等待提供|

## 设计与原型定稿

首页视觉方向与核心页面原型位置：2026.11.23 起采用 discourse.org（https://www.discourse.org/）的设计语言，全面舍弃线框式设计；该站采集数据（截图 / CSS / 字体 / 图标，含 12 个 fold 与 12 个 section 截图）保存在 D:\Blog\copycat\www.discourse.org，作为视觉实现的比对依据；此前的线框参考图（首页参考页.png、首页-布局方案-线框图.png、组项目主页-线框图.png）与设计经验文档（docs/design/参考网站设计经验.md）自同日起在视觉上被取代，仅保留作为历史记录；项目文件页参考.png 与图文教程页参考.png 仍作为项目详情页文件行与播放器组件的参考；网站地图见 web-app/docs/sitemap/sitemap.md 与 sitemap.png。

机构具体反馈及调整：待确认；确认结论统一记入第 10 章。

向其他页面应用的共同规则：全站统一导航栏与页脚；三个组项目主页采用同一布局，仅项目数据不同；卡片采用 discourse.org 的白底 16px 圆角 + 浅阴影样式（2026.11.23 起，取代首页参考页的深色描边圆角方块画法）；置顶项目卡片与普通项目卡片同样式、可多个（2026.11.21 用户确认，取代组项目主页-线框图.png 中的宽卡画法）；区块头统一为 eyebrow + 标题 + 副标题，页脚统一为浅紫渐变 5 列（品牌 + 社区 / 开发组 / 资源 / 法律 + 社交与版权行）；公告条与 marquee 分隔带已废止（2026.11.23）。

# 08｜非范围、约束与版本

## 本期明确不做的内容

|不做的事项|原因与后续安排|
|---|---|
|上传功能（项目文件 / 图文教程 / 视频教程）|本期已做（2026.11.23 本地版）：登录用户可上传，文件在本机 storage/projects/|
|登录与账号|本期已做（2026.11.23 本地版）：注册 / 登录 / 退出，会话 cookie 7 天|
|成员管理|本期已做（2026.11.23 本地版）：管理后台可改角色、删除用户|
|项目展示页 / 项目详情页|本期已做（2026.11.23 本地版）：合并为项目仓库页 /projects/[id] 与文件浏览页|
|手机端适配|本期电脑优先；本地版首页已做响应式，完整手机端适配时间待确认|
|云端部署与域名|本期按用户要求把本机当作服务器（本地运行）；公网部署（地域 / 域名 / HTTPS / 备案）待确认，部署产物与手册已备好（docs/DEPLOY.md）|
|邮箱验证与找回密码|本期不做；账号体系为本地演示级，后续版本再评估|
|生产数据库迁移|本期用 JSON 文件库；迁到 SQLite / Postgres 需在部署前完成（见 TECH_STACK.md）|
|评论 / 消息 / 通知等社区互动|不在本期范围|
|单元测试与 CI|本期以 scripts/e2e-check.mjs 端到端自检 + 人工验收为主；自动化测试体系后续版本|

## 约束与依赖

|约束|项目要求或限制|负责人 / 待确认时点|
|---|---|---|
|时间|演示与验收时间待确认|待确认|
|机构素材|社区介绍文案、组数据、Logo 与封面图由谁提供和审核、何时可用，均待确认|待确认|
|账号与服务|本期无第三方服务依赖（本地运行，本机即服务器）；托管平台与域名由谁管理待确认|待确认|
|预算|托管、域名的实际预算要求待确认|待确认|
|数据与隐私|本地版收集用户名 / 昵称 / 口令散列用于登录，数据不出本机；上传内容默认全站公开；不能公开的内容不得上传|待确认：是否需要「仅登录可见」或「仅自己可见」|
|维护|交付后谁更新项目内容、处理故障，待确认；本地版的数据与文件都在 D:\Blog\web-app\data 与 storage，需定期备份|待确认|

## 版本记录

|版本|日期|变化|机构确认状态 / 依据|
|demo|2026.11.25|登录 / 注册页文字缩小一档 + 竖直方向居中：标题 40→24px、副标题 / 标签 / 页脚 14→12px、输入 16→14px、按钮 md→sm；撤销第一版的横向 text-align:center（用户纠正为「横向依旧是靠左，是竖直方向上的居中」）；.fx-shell__form 加 desktop:justify-center、新增 .fx-form__fields（flex + gap-5 + desktop:min-h-[18rem] + desktop:justify-center）使登录 / 注册字段区等高、按钮 mt-6 紧跟其后（原 mt-auto 贴框底），按钮位置差 2px；PRD F-57 / T-54|用户要求（2026.11.25）|
|demo|2026.11.25|登录 / 注册页框体再放大 + 表单内边距加大（用户原言「框可以再大一点，然后内容登录框的文字与边框距离稍微大一点」）：.fx-auth 从 54rem 放到 60rem；.fx-shell 从 desktop:grid-cols-[28rem_26rem]（864px）放到 [30rem_28rem]（960px），桌面高从 38rem 放到 42rem；.fx-shell__form 内边距从 p-7(28px) 放到 p-9(36px)，.fx-form__body 从 mt-7/gap-4 放到 mt-8/gap-5；.fx-panel 宽度跟着放到 60rem。实测整框 960×674、左半 480px、右半 448px、登录按钮 375px 与字段区同宽、登录与注册的按钮距表单底部偏移均为 36px（即 p-9）；shot-login-layout.mjs 新增「表单内边距 36px」断言，56 项断言本地与公网均 ALL_LOGIN_LAYOUT_OK，四套 e2e 无回归（e2e-check 的首页断言同步修正：「最近上传」区块已换成环形卡片 hero，卡片由 WebGL 客户端绘制，初始 HTML 里不再有项目标题，改为断言外壳）|用户确认（2026.11.25）|
|demo|2026.11.25|登录 / 注册页框体再放大 + 表单内边距加大（用户原言「框可以再大一点，然后内容登录框的文字与边框距离稍微大一点」）：.fx-auth 从 54rem 放到 60rem；.fx-shell 从 desktop:grid-cols-[28rem_26rem]（864px）放到 [30rem_28rem]（960px），桌面高从 38rem 放到 42rem；.fx-shell__form 内边距从 p-7(28px) 放到 p-9(36px)，.fx-form__body 从 mt-7/gap-4 放到 mt-8/gap-5；.fx-panel 宽度跟着放到 60rem。实测整框 960×674、左半 480px、右半 448px、登录按钮 375px 与字段区同宽、登录与注册的按钮距表单底部偏移均为 36px（即 p-9）；shot-login-layout.mjs 新增「表单内边距 36px」断言，56 项断言本地与公网均 ALL_LOGIN_LAYOUT_OK，四套 e2e 无回归（e2e-check 的首页断言同步修正：「最近上传」区块已换成环形卡片 hero，卡片由 WebGL 客户端绘制，初始 HTML 里不再有项目标题，改为断言外壳）|用户确认（2026.11.25）|
|demo|2026.11.25|登录 / 注册页框体再放大 + 表单内边距加大（用户原言「框可以再大一点，然后内容登录框的文字与边框距离稍微大一点」）：.fx-auth 从 54rem 放到 60rem；.fx-shell 从 desktop:grid-cols-[28rem_26rem]（864px）放到 [30rem_28rem]（960px），桌面高从 38rem 放到 42rem；.fx-shell__form 内边距从 p-7(28px) 放到 p-9(36px)，.fx-form__body 从 mt-7/gap-4 放到 mt-8/gap-5；.fx-panel 宽度跟着放到 60rem。实测整框 960×674、左半 480px、右半 448px、登录按钮 375px 与字段区同宽、登录与注册的按钮距表单底部偏移均为 36px（即 p-9）；shot-login-layout.mjs 新增「表单内边距 36px」断言，56 项断言本地与公网均 ALL_LOGIN_LAYOUT_OK，四套 e2e 无回归（e2e-check 的首页断言同步修正：「最近上传」区块已换成环形卡片 hero，卡片由 WebGL 客户端绘制，初始 HTML 里不再有项目标题，改为断言外壳）|用户确认（2026.11.25）|
|demo|2026.11.25|登录 / 注册页点阵画换成用户给定的蝴蝶图 + 框放大：预处理脚本 make_source.py 把用户给的图（文件名 .gif 实为静态 WebP）放大 2 倍、裁到不透明外框、亮度按 p2/p98 拉伸到 0.10~0.52（比点阵背景 0.58~0.82 暗）后存为 public/media/butterfly-source.png（358×268）；lib/effects/butterfly.ts 重写为「只画背景 + 画素材图」——删掉全部 Path2D 翅膀 / 身体 / 触角绘制与 Ink/inkFor/ORIGINAL_RAMP，保留 paintBackdrop（中明度紫渐变 #9b83de→#bda6ea→#d6c8f5 + 柔光 + 26 块亮暗斑）与 drawMotes，新签名 paintButterfly(canvas, t, img, reduced)，左右两翅各绕体侧旋转（画布 y 向下故左正右负，翅尖同时朝上）、先画不旋转的中间条盖住接缝、clip 时 y 方向各外扩 0.35h/1.7h 防旋转后被裁、IMG_W 570 且整体上移 58px 使构图够大且居中、收拢时按 0.12*(1-f) 压暗；lib/effects/palettes.ts 新增 ORIGINAL_RAMP_STOPS（#2f254f/#4a3581/#7b5fe2/#b39df0）与 ORIGINAL_RAMP_LUT（原因：paletteById("original").stops 为 null，原色必须显式给站点紫色阶，否则灰阶画布整页变灰）；components/EffectStage.tsx 新增 bflyRef/bflyReady 加载图、draw() 的 lut 实参从「蝴蝶传 null」改为 lutRef.current（颜色统一走调色板 LUT）、调色板 effect 对蝴蝶用 ORIGINAL_RAMP_LUT、rAF 循环依赖加 bflyReady；app/globals.css 把 .fx-auth 从 46rem 放到 54rem、.fx-shell 从 [24rem_22rem] 放到 [28rem_26rem]（864px）、.fx-shell__form 桌面固定 h-[38rem]、.fx-form 与 .fx-form__body 改 flex-1、提交按钮 mt-auto，使登录（2 字段）与注册（4 字段）共用同一个框尺寸只换文案。新增 F-56 / T-53|用户确认（2026.11.25，原文「登录框做的大一点，登录换成注册只改变文字，不改变框的大小。ascii码图有我给你的gif转化。」）|
|demo|2026.11.25|登录 / 注册页：左图右表合并为一个框（.fx-shell，中间 1px 分隔线，参数面板与整框同宽）；点阵画背景改为中明度紫 + 26 块亮暗斑，背景也长字符且比蝴蝶浅，新增 F-55 / T-52，蝴蝶整体压暗保证对比|用户确认（2026.11.25，原话「登录页两个框要连在一起，放到一个框里，然后ascii画的背景也是字符，只不过颜色比蝴蝶的要浅」）|
|demo|2026.11.25|登录 / 注册页左卡改为会动的点阵蝴蝶：新增 `lib/effects/butterfly.ts`（每帧现画 600×700 画布当素材喂给既有 ASCII / ordered-dither 管线；两对翅在体侧留间距、上前翅高耸近三角 + 翅尖浅斑 + 外缘深色边带与边饰点、下后翅三圈眼斑 + 翅脉、分节腹部 + 复眼 + 触角 + 14 粒微粒；扇动周期 1.15s 且下后翅相位 −0.55，另带漂浮 / 摇摆 / 呼吸缩放，`prefers-reduced-motion` 只画一帧静态）；`components/EffectStage.tsx` 新增 `kind="butterfly"`（蝴蝶模式 `lut` 传 null、采样器每帧重建、rAF 循环、标签页隐藏停笔）；`lib/effects/sampling.ts` 的 `Source` 与 `lib/effects/render.ts` 的 `drawCover` / `renderEffect` 形参加 `HTMLCanvasElement`；`components/AuthForm.tsx` 删掉模糊照片背景改纯色底、左右间距加大、卡片加 1px 边界；新增 F-53 / T-50|用户确认（2026.11.25，原文「ascii码画是一个蝴蝶，并且可以动，整个页面先设置成纯色」）|
|demo|2026.11.24|登录 / 注册页改版为「左图右表」（用户贴出 Lumno 登录页参考图并要求「这是我要的登录页效果，而不是现在这种」）：版式从「图在上、表单在下、面板在最下」的纵向堆叠改为左右两栏——左侧一张大圆角卡片，点阵图铺满整卡，左上角「↺ 重置」、右上角「调整效果」，底部压一句衬线文案；右侧是表单。整页背景用同一张素材放大模糊成暖色底（纯装饰）。实现：`components/AuthForm.tsx` 重写（新增 `showPwd` 密码显隐与 `panelOpen` 面板展开两个 state，`resetEffect()` 让两个滤镜一起回推荐值，密码框右侧加眼睛按钮）；`components/EffectStage.tsx` 不变、由新增的 `.fx-card .fx-stage`（absolute inset-0 + aspect-ratio:auto）让舞台铺满整卡，卡片自己的 overflow + 圆角负责裁剪；`app/globals.css` 把原「登录 / 注册页：ASCII / Dither 效果」段改写为 `.fx-page`（isolate 造堆叠上下文，保证 -z-10 的背景图不会被 body 背景盖住）/.fx-page__bg（blur 64px + scale 1.25 + opacity .5）/.fx-auth（desktop:grid-cols-[minmax(0,24rem)_minmax(0,22rem)] + justify-center）/.fx-card（aspect-ratio 6/7 + 两层落影）/.fx-card__reset/.fx-card__tune（毛玻璃小药丸，pointer:coarse 下抬高）/.fx-card__quote（衬线体 + 自下而上渐变压底）/.fx-form 系列/.fx-passwrap/.fx-passwrap__eye；新增 `--font-serif` 令牌与 tailwind `fontFamily.serif`（Georgia → Songti SC → SimSun，不额外加载字体文件）。三个决策：① 参数面板**默认收起**（参考图里没有面板，但面板是 ASCII/Dither 的控制面，所以做成卡片右上一颗「调整效果」药丸按需展开，首屏保持干净）；② 卡片圆角用设计令牌 lg（16px）而不是参考图的 24px，与右侧表单卡片一致；③ 文案用站点自己的「一个社区，任何可能。」（衬线 + 第二行斜体，对应参考图 "Your browser," roman + "at command." italic），不照抄参考站文案。两个自检脚本自身的误报已修（登录按钮通栏应跟表单内容区比而不是卡片外宽；注册页字段数要用直接子代选择器，否则会把 fx-passwrap 里的 label 重复计数）。验证：tsc 干净、build 成功；`shot-login-layout.mjs` 30 项断言 → ALL_LOGIN_LAYOUT_OK；`shot-fx-login.mjs` 34 项断言在新区件下仍 ALL_FX_OK（已改为先点「调整效果」再测面板）；四套 e2e 无回归（ALL_E2E_OK / ALL_EDITING_OK / ALL_DETAIL_OK / ALL_DOWNLOAD_OK）；截图 screens/fx-login-new-{desktop,panel,mobile}.png、screens/fx-register-new-1440x900.png。新增第 05 章 F-51 与第 09 章 T-48|用户要求（2026.11.24）|
|2026.11.24|2026.11.24|全站顶部导航换成 React Bits 的 **GooeyNav**（用户要求「把顶部的导航页换成这个」并贴出源码）：新建 `components/GooeyNav.tsx`（源码的 TypeScript 移植，约 950 行）与 `components/gooey-nav.css`（源码 CSS 原样 + 「本站适配」段）；**删除 `components/CardNav.tsx`（660 行）与 `components/card-nav.css`（451 行）**；重写 `components/SiteHeader.tsx`：`.site-top` 玻璃条自己提供（fixed 全宽 + rgba(255,255,255,.92) + blur(20px) saturate(1.6) + 紫调 inset 边与三层落影），GooeyNav 用 `frame={false}` 避免「药丸套药丸」，`theme="light"` + `color="#7b5fe2"`（contrastInk 自动算白字）+ `colors={["#8b6df8","#503281","#7b5fe2"]}` 做液滴渐变；当前项受控（`usePathname()` 算 activeIndex）；`useIsNarrow()`（matchMedia `(max-width: 47.99em)`）出窄屏项；宽屏 6 项（首页 / 项目组 / 研发组 / 设计组 / 管理后台|我的项目 / 退出登录）、窄屏 4 项 + `size="sm"` + 不渲染站名；CTA = 登录（游客）/ 上传项目（已登录），复用 `.btn .btn--primary .btn--sm`。与原版的差异只有 4 处：import 改 ./gooey-nav.css、props 补 TS 类型、**新增 `linkComponent` prop**（传 Next `Link` 保持客户端导航，用 `React.createElement(linkComponent, {...})` 避免动态 Tag 的 TS2322 / TS2367）、**新增 `aria-label` prop**（默认「主导航」）、`GooeyNavItem` 新增 `match?: string[]`（一个导航项可对应多个路径）。`app/globals.css` 顶部导航段重写（`.site-top` 玻璃材质 + `.site-top__inner` height 72px / `.site-top__logo` / `.site-top__name` / `.site-top__nav` mx-auto / `.site-top__cta`）。**三个真 bug**：① `.site-top__name { @apply hidden; }` 写在非媒体查询里 → 桌面端站名也被隐藏，改成宽屏显示、窄屏才隐藏；② `/dashboard` 上当前项高亮错——管理员后台项 href 是 `/admin`，`activeIndexFor` 只匹配 href，落在 /dashboard 时无任何项命中而退回第 0 项「首页」→ 给 `GooeyNavItem` 加 `match`，后台项传 `match: ["/admin","/dashboard"]`；③ 自检脚本 favicon 过滤写错（404 的 URL 在 `m.location().url` 里而不在 `m.text()` 里；站点本来就没有 favicon，历史遗留 404，与本次改动无关）。**测量教训**：想验证 WebGL 真的画出了药丸，不能 `drawImage(webglCanvas)` 再读像素——组件没开 `preserveDrawingBuffer`，合成后缓冲即被清空，读出来永远是全透明（实测 ratio=0 的假阴性）；正确做法是 `page.screenshot({clip})` 拿到 PNG 再回灌进页面画到 2D canvas 读像素。部署教训：`cmd /c "start /b npm start …"` 起的进程会随外层 bash job 结束而被清理导致下一次访问 500，改用 `run_in_background` 直接跑 `npm start -- -p 3000`；另外 `rm -rf .next && npm run build` 后立刻启动服务，首帧会报 ENOENT: .next\required-server-files.json（build 退出码 0 但文件落盘略慢），等几秒即恢复。新建自检脚本 C:\Users\atom2\.dsh\skills\copycat\scripts\shot-gooey.mjs（**必须 channel:"msedge"**，Chromium 下 WebGL2 也拿不到适配器）→ 本地 **ALL_GOOEY_OK（28 项断言全过）**；四套 e2e 无回归（ALL_E2E_OK / ALL_EDITING_OK / ALL_DETAIL_OK / ALL_DOWNLOAD_OK）。新增第 05 章 F-48 与第 09 章 T-45|用户要求（2026.11.24）|（**该版本已作废**：同日深夜又换回 CardNav，见本节最后一条）
|demo|2026.11.24|全站按钮改为有手感的实体材质五变体（用户要求“把所有按钮做成这种有手感的”+ 完整规格）：项目既有按钮是 `app/globals.css` 的 `.btn` 类体系而非 React 组件，按规格要求「不新增组件、通过既有 variant 与 token 体系改造」，只改 CSS。`app/globals.css` 原第 62-70 行按钮段重写为第 62-313 行的令牌化体系：`.btn` 基类定义 `--btn-label:14px` 与 `--btn-u:calc(var(--btn-label)/14)` 及 14 个材质令牌（面渐变上下、悬停面、边、悬停边、字色、悬停字色、文字投影、顶部高光、底部暗边、按下高光、贴地影、悬浮影、浅色面白线），基类默认值即 primary；所有长度（高 40u、内边距 18u、圆角 10u、边框 1u、1px 按压位移、每个阴影偏移/模糊/扩散）均为 u 的倍数；box-shadow 固定四条（2 inset + 2 落影）且 inset 在前，静止/悬停/按下层数守恒；transition 拆 120ms 位移 / 140ms 阴影 / 160ms 颜色。变体只覆写令牌：primary 近黑 slate #404859→#273042、secondary 与 light 白键、tertiary 柔灰、ghost 透明+凹井、text 灰字细下划线+箭头；danger 保留红色语义（破坏性操作需颜色区分，且不在用户列出的 5 种内）。新增 `.btn--lg`(16px) 与 `.btn__icon`。三个真问题：① `app/globals.css:767` 既有的 `.btn:not([disabled]):active{scale-97}` 特异性相同但更靠后，把按压的 translateY 覆盖成缩放 → 已删除并注明按压下沉由按钮段负责；② **tailwind v3 的 purge 会连 `@layer components` 里的自定义规则一起删**，`.btn--tertiary`/`.btn--text`/`.btn--lg`/`.btn__icon` 因页面中尚无使用处而在构建产物中整条消失 → `tailwind.config.ts` 加 `safelist`（教训：本项目新增任何未在页面出现的 class 必须同时登记）；③ 删除 scale 规则后自检脚本 6 处断言因 Chrome 序列化差异误报（180deg 省略、rgba 全不透明度序列化为 rgb、ghost 悬停读错属性、focus-visible 无法程序化触发需递归遍历 @layer、lg 圆角返回 11.4286px 完整精度、按下内阴影颜色在前）→ 已全部修正。实测 33 项断言 ALL_TACTILE_OK、16 张截图、四套 e2e 无回归。|用户要求（2026.11.24）|
|2026.11.24|2026.11.24|公网上线 HTTPS（IP 证书）使首页第一屏 ShapeWaves 生效：公网 http://IP 下 WebGPU 不开放（navigator.gpu 不存在、isSecureContext=false）导致背景走紫色渐变兜底，并非部署漏文件；为服务器 IP 申请 Let's Encrypt 短效证书并重写 Nginx 为 80 + 双 443 后，https://47.93.131.117 下 data-ready=true、opacity=1、画布铺满 hero，末屏 CTA 与页脚仍同屏，0 console / page 错误；同时从 ecosystem.config.cjs 删除 COOKIE_SECURE 固定值，改由 Nginx 转发的 x-forwarded-proto 自动判断（HTTPS 下 cookie 带 Secure、HTTP 下不带，两种访问均能正常登录）。域名 kskblzdjd.homes 已解析但备案前 80/443 均被阿里云拦截，暂以 IP + HTTPS 访问。详见 docs/DEPLOY.md。|用户确认（2026.11.24，选择「加 HTTPS，马上就能看到」）|
|2026.11.24|2026.11.24|首页删减与同屏调整：① 按用户要求整块删除「关于本站 / 认识社区」区块（含四张统计卡），首页由 hero / 三个开发组 / 最近上传的项目 / 深色 CTA 四屏组成，并清理 4 处失效 `#about` 锚点（页头导航卡、页脚两处、首屏滚轮提示）；② 深色 CTA 与页脚本屏显示——新建 `components/FooterSpacer.tsx` 用 ResizeObserver 把页脚实际高度写入 CSS 变量 `--footer-h`，`app/globals.css` 以 `min-height: max(12rem, calc(100vh - var(--footer-h, 24rem)))` 计算 CTA 高度（页脚响应式高度 381/685/1009px，写死像素会错），短视口收紧内边距|用户要求（2026.11.24）|
|demo|2026.11.24|侧边栏贴边与整包下载排除视频（用户要求“侧边栏往两边移动，给中间部分留下足够的空。下载整个项目时，不要把讲解视频下上。”）：app/globals.css 新增 .doc-page（wide:max-w-none）与 .project-layout--rail .project-main（wide:mx-auto max-w-[60rem]）；app/projects/[id]/page.tsx 的页头 section、其内层 shell-inner 与三栏容器在三栏态追加 doc-page；app/api/projects/[id]/download/route.ts 增加 wholeProject 分支，整包时过滤 kind='video'，空结果返回 400 提示单独勾选，响应头新增 X-Excluded-Videos / X-Excluded-Bytes；components/BatchDownload.tsx 的 BatchFile 增加 kind、新增 videoCount()，按钮加 title 与“不含 N 个视频文件”提示、完成后 toast 报告排除情况；scripts/e2e-download.mjs 补 ZIP 无视频 / 排除数量断言（修掉 walk() 返回对象数组导致的正则误判），ALL_DOWNLOAD_OK；新增 scripts/probe-cols.mjs（四档视口量三栏位置）；重截 8 张截图（新增 app-detail-wide.png、app-detail-wide-scrolled.png）；修订 F-27、新增 F-35/F-36 与 T-33/T-34|用户要求（2026.11.24）|
|demo|2026.11.24|首页第一屏换成 ShapeWaves WebGPU 波浪点阵背景（用户要求"将这个做为首页的第一屏，把原本图片中的替换掉。"，指 React Bits 的 ShapeWaves 组件）：**没有引入官方 vgpu 包**——实测 npm i vgpu@0.6.0 会装入 99MB node_modules（webgpu 原生绑定 68M、@modelcontextprotocol/server 7.6M、zod 8.1M 等，且带 postinstall 编译脚本，绝大部分只有 Node CLI 用得上，还会拖慢 ECS 的 npm install --omit=dev）；改为按同一调用约定自写最小封装 lib/vgpu.ts（约 595 行，零新增依赖，只实现组件用到的 init / surface / target / uniforms / storage / sampler / effect / frame 八个函数，顶点阶段自动拼全屏三角形，uniform 布局按 WGSL struct 正则推导，绑定组按名字匹配并用 WeakMap 资源 id 做 key 缓存，WebGPU 常量在文件内自持以绕过 TS 5.9 缺失的 WebGPU 类型）。新建 components/ShapeWaves.tsx（约 800 行，React Bits 源码的 TS 移植，WGSL 噪声 / 场景 / 模糊 / 合成四个着色器与全部动画涟漪逻辑原样保留，新增 data-error 属性便于排查降级原因）与 components/shape-waves.css（官方 CSS 原样）；app/page.tsx 的 hero 改 hero--waves，删除整块 .hero__icons（3 个 blob + 6 个浮动图标），换成 <div className="hero-waves"><ShapeWaves shapes="mixed" cellSize={10} dotSize={0.75} color="#8b6df8" hoverColor="#ffffff" backgroundColor="#33254f" speed={1} scale={1.15} contrast={1} brightness={0.4} fade={0.3} interactive splashRadius={40} splashStrength={0.4} glow={0.4} intro introDuration={1.6} /></div>，标题 / 副标题 / 两个按钮 / 4 个合作机构 Logo 占位全部保留；app/globals.css 新增 .hero--waves（min-height calc(100vh - 72px) + flex 居中）、.hero-waves（absolute inset-0 z-0）、标题 text-shadow、@supports 100svh 与移动端降级，原紫色渐变保留为无 WebGPU 时的兜底背景。修掉 7 个真问题：① lib/vgpu.ts 首版残留无用 textureWrapper 并依赖全局 GPUBufferUsage（TS 找不到）→ 整文件重写为常量自持版；② getContext("webgpu") 被 TS 推断成 CanvasRenderingContext2D 导致 context.configure 报错 → as unknown as 断言；③ targetFormat() 形参类型缺 VgpuSurface 导致 frame() 报 TS2345；④ chargeBuffer / maskTexture 字面量类型导致 .write 不存在 → 改用 VgpuStorage / VgpuTexture，settings.text.trim() → String(settings.text).trim()；⑤ 给 Server Component 的 page.tsx 传 onError 事件处理器导致首页 500（Error: Event handlers cannot be passed to Client Component props，Next 15 限制），改用组件内部 data-error；⑥ 本机 Playwright 自带 Chromium 与 channel:"chromium" 的 requestAdapter() 都返回 null，只有 Edge（channel:"msedge"）+ --enable-unsafe-webgpu --use-webgpu-adapter=swiftshader --enable-features=Vulkan,WebGPU 能拿到软件适配器；⑦ about:blank 上 isSecureContext=false、navigator.gpu 不暴露，必须跳到 http://127.0.0.1:3000/ 才能测。新增截图脚本 scripts/shot-waves.mjs（WebGPU / 降级 / 390×844 移动端三场景，断言画布铺满 hero、hero 高 ≥800、data-ready 与 opacity、首屏文案、0 console / page 错误）→ ALL_WAVES_OK；四套 e2e 无回归（ALL_E2E_OK / ALL_EDITING_OK / ALL_DETAIL_OK / ALL_DOWNLOAD_OK）；重截 3 张截图 app-hero-waves-{webgpu,fallback,mobile}.png 与 8 张 app-*.png；新增第 05 章 F-40 与第 09 章 T-38|用户要求（2026.11.24）|
|---|---|---|---|
|demo|2026.11.24|登录 / 注册页 ASCII / Dither 实时效果（用户给出一份完整效果规格：给某一个图片或视频加 ASCII / ordered-dither 效果并配实时控制面板，只作用于该素材、就地生效、保持其尺寸位置圆角覆盖层；若项目已有画布效果管线或滑块 / 分段 / 面板组件就在其上建，否则建可复用的 EffectLayer 与 EffectPanel）。按规格「ask me if I have not named them」先确认两点：素材 = 用演示封面图 cover-1.png（复制到 `public/media/cover-1.png`），布局 = 左右分栏（左画布右表单，面板放画布下方 420px）。新建 `lib/effects/palettes.ts`（六套调色板 + `buildLut()` 256 项查找表，色标位置固定 0/0.4/0.74/1 分段 lerp）、`lib/effects/sampling.ts`（cover-fit 映射 + 480px 长边采样画布 + 白底合成 + LUT 重着色 + 约 12,000 个均匀采样点求 8/92 百分位）、`lib/effects/render.ts`（ASCII 字符渲染 + Bayer 4x4 有序抖动 + 蒙版渐变 + 分层合成）、`components/EffectStage.tsx`（画布覆盖层、防抖 72ms、150ms 交叉淡入、dpr 上限 1.6 与 2048 总量上限、视频帧回调）、`components/EffectPanel.tsx`（7 行控件）、`components/AuthForm.tsx` 改左右分栏（每个 filter 各存一套值，切 filter 时带回它自己那套）；`app/globals.css` 新增「登录 / 注册页：ASCII / Dither 效果」段。**三个真 bug**：① `maskOpacity()` 单位 bug——MASK_BASE 存小数 [0.54,0.2,0.38] 而公式写 `base + (100 - base) * …`，`100-base`=99.46，mask=88 算出 74.49，`rgba(255,255,255,74.49)` 被浏览器钳成完全不透明白，把整张 dither 盖成全白（探针实测 mask 前 bigNonWhite=129595、mask 后 0、maskAlphas=[74.488,74.401,74.447]），修法 `100 - base` → `1 - base`；② 交叉淡入把旧帧永久盖在最上层——原实现在 rAF 里 `globalAlpha = 1-t` 把 `prev` 叠回画布，实测六个配色的画布像素完全相同而探针显示渲染输入每个配色都不同，把 `changed` 强制置 false 后六配色全部正确输出（反证淡入是唯一根因），修法改成「每帧从零重绘两层」（先把新帧 copyCanvas 存成 next，rAF 里 clearRect → 画 prev alpha=1 → 画 next alpha=t）；③ 自检脚本两个坑：`.mjs` 里不能写 TS 的 `as HTMLInputElement`（SyntaxError）；改 React 受控 range 必须用 `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el, v)` + input/change 事件，`el.value='30'+dispatchEvent` 无效。**明确判定为非缺陷**：Dither 在推荐 strength=100 时每通道只保留 2 级（1 bit），调色板先按亮度重着色采样层、再被 1-bit 量化成 0/255，所以配色只改抖动图样（经亮度）不改输出颜色，是规格公式的必然结果。新增第 05 章 F-50 与第 09 章 T-47|用户要求（2026.11.24）|
|demo|2026.11.24|首页开发组卡片书本开合影效果（用户规格全部取默认档：样式 Default——静止态与普通产品卡完全一致、强度 book A=42deg、页数 4、装订边在左、触发 hover、封面沿用卡片现有 UI、阴影来自上方、圆角用设计令牌、动效手感 default、减弱动效只做 2px 小上浮、触摸设备用 press）：新建 components/GroupBookCard.tsx（190 行，服务端组件无 use client，纯 CSS 驱动；6 层=封面+4 页+背板，CSS 变量 --z/--ao/--do/--dc/--shade 由模块级 layerZ/layerAngle/openDelay/closeDelay/shadeOpacity 计算）；app/page.tsx 三个组卡片改用 <GroupBookCard>；app/globals.css 新增 .book-card* 43 条规则（外壳清零 padding/border/background 并设 perspective:1100px + perspective-origin:30% 50%、层静止 rotateY(0)→展开 rotateY(var(--ao))、书页块 inset 8px 8px 8px 4px 圆角 8px + 订口侧浅阴影、两层实心阴影 contact+ambient 交叉淡入、prefers-reduced-motion 降级 translateY(-2px)）。修掉两个真问题：① transform-origin: left 0 50% 整条声明被浏览器丢弃（第三值只能是 length 不能是百分比）导致旋转中心落在卡片中心，改 left center；② 外壳仍继承 .group-card 的 p-6/border/bg-white 出现白卡套白卡且封面被内缩 50px，外壳显式清零并覆盖 hover transform。项目无弹簧库，按规格允许的降级方案改用 CSS 过渡 420ms cubic-bezier(0.3,1.2,0.5,1)。新增截图脚本 scripts/shot-book.mjs（6 个 job + 角度/阴影/位置/焦点/减弱动效断言）→ ALL_BOOK_OK；实测角度 42.00/29.40/20.58/14.41/10.08 度；与首页环形卡片（F-38）、级联菜单（F-37）并存无冲突；新增第 05 章 F-39 与第 09 章 T-37|用户规格确认（2026.11.24）|
|demo|2026.11.24|项目详情页改为文档站阅读版式（用户要求"学习 https://sanbu-blog.vercel.app/ai/Agent/Vibe-Coding/algorithm-to-architect/00-roadmap 的设计方式，把这种设计应用于项目详情页"）：tailwind.config.ts screens 新增 wide 80em 三栏断点；lib/render.ts 新增 renderCodeBlock()（figure.code-block + 语言标题栏 + 复制 span，hljs.getLanguage 命中才高亮）并始终注册 code/image/link 渲染器，sanitize 白名单放行 a/span/figure/figcaption 的 class 等属性；renderMarkdownWithToc 在标题后追加 a.md-anchor 悬浮锚点；新增 components/DocBehaviors.tsx（IntersectionObserver scroll-spy 当前节高亮 + 代码块复制事件委托，支持 Enter/Space，替代 TocSpy）；重写 app/projects/[id]/page.tsx 为文档页头（面包屑 + h1 + 元信息行 + 标签 + 简介导语卡）+ 三栏（左栏本页导航含项目信息与快捷链接 / 主体 README → 讲解视频 → 管理面板 → 目录树文件表 / 右栏本篇内容 On this page，仅 ≥ 80em 显示，无 README 时降为两栏）；app/globals.css 新增 .doc-head/.doc-title/.doc-meta/.doc-callout/.toc-rail/.toc__meta/.toc__sub/.code-block/.md-anchor 与 .project-layout--rail（wide:grid-cols-[230px_1fr_210px]），markdown-body 全面重排版；修复 toc-rail 原先多一个 </div> 导致不在 grid 内（TS17008 修好后三栏才生效）；scripts/e2e-detail.mjs 断言扩充后 ALL_DETAIL_OK，e2e-check / e2e-editing 无回归；重截 6 张截图 app-detail-{desktop,head,rail,video,editor,mobile}.png；同步第 04 章仓库页说明卡、第 05 章 F-10/F-12 修订与新增 F-29~F-32、第 07 章组件行、第 09 章 T-24~T-26|用户要求（2026.11.24）|
|demo|2026.11.23|项目详情页改版（用户要求"项目详情页：在项目说明下面应该渲染讲解视频，制作侧边栏，可以快速跳转于项目说明（以及项目说明中的每一个标题，分级）、讲解视频、项目文件。不需要放项目封面，项目封面只在项目区的那个卡片里出现。除了追加文件，应该要支持删除文件。"）：lib/render.ts 的 sanitize 白名单放行 h1~h6 的 id 属性，新增 renderMarkdownWithToc() 与 TocItem（标题注入 id="sec-N" 并按层级收集目录）；新增 DELETE /api/projects/[id]/files（删元数据 + 删磁盘，被删文件为当前封面时封面置空并返回 coverCleared）；新增 components/DeleteFileButton.tsx（确认后删除、权限仅所有者 / 管理员）；components/ProjectEditor.tsx 新增「项目文件（删除）」区块与 files 属性；重写 app/projects/[id]/page.tsx 为「侧边栏 + 主体」两栏（README → 讲解视频 → 项目文件），详情页去掉大封面图，新增 findIntroVideo()（视频优先取文件名含讲解 / 介绍 / 演示 / demo 者）；app/globals.css 新增 .project-layout / .project-main / .toc / .toc__nav / .toc__link / .file-name--danger 与标题 scroll-margin；新增 scripts/e2e-detail.mjs（ALL_DETAIL_OK，9 步）；截图 app-detail-desktop / -video / -editor / -mobile 4 张；同步第 05 章 F-10 / F-12 修订与 F-22~F-24、第 09 章 T-22~T-23|用户要求（2026.11.23）|
|demo|2026.11.23|新增注册审核与用户管理（用户要求"在注册的时候加入 邮箱（必填），用户想要登录注册完后必须获得管理员的同意，管理员在管理用户列表时，应该单独列出一个需要管理员核验的列表，列表里有 同意 拒绝。用户列表要支持搜索，可以搜索用户名，也可以搜索邮箱。"）：User 数据模型新增 email / status（pending / approved / rejected）/ reviewedAt，readDb 兼容老账号并顺手清理过期会话；register 路由邮箱必填 + 格式校验 + 邮箱查重，注册后 status=pending 且不再自动登录；login 路由对待审核 / 已拒绝账号返回 403；新增 GET /api/admin/users（q 按用户名或邮箱模糊搜索、status 过滤、pendingCount）与 POST /api/admin/users/[id]/review（同意 / 拒绝，拒绝时清除该用户全部会话）；重写 components/AdminActions.tsx（顶部「待审核用户」面板含同意 / 拒绝按钮、用户管理搜索框、角色 + 状态徽章）与 components/AuthForm.tsx（注册邮箱必填框与审核提示）；管理后台统计卡扩为 5 张；扩展 scripts/e2e-check.mjs 与 scripts/e2e-editing.mjs（待审核登录 403 → 同意 → 登录成功 → 拒绝 → 再次 403；搜索命中）均全绿；新增截图 public-register-email-desktop.png、public-admin-review-desktop.png；同步第 05 章 F-06/F-07 修订与新增 F-15~F-17、第 09 章新增 T-19~T-21、第 10 章确认记录与待确认项|用户要求（2026.11.23）|
|demo|2026.11.23|清理过期文案（用户要求）：删除首页关于本站的本机存储说明、页脚本地演示与应用说明、上传页本机存储说明；README / PRD / sitemap 的部署状态改为阿里云 ECS 47.93.131.117|用户要求（2026.11.23）|
|demo|2026.11.23|优化完善应用并增加动效（用户要求"优化和完善应用，适当增加一些动效"）：新增 components/Toast.tsx（操作反馈）、Reveal.tsx（滚动揭示 + stagger）、CountUp.tsx（统计数字滚动）、BackToTop.tsx（回到顶部）、TocSpy.tsx（详情页目录高亮）；UploadForm / ProjectEditor 改 XHR 带上传进度条；AuthForm / UploadForm / ProjectEditor / AdminActions / ProjectActions / DeleteFileButton / LogoutButton 接 toast 与按钮 Loading；app/layout.tsx 接入 ToastProvider + Reveal + BackToTop；首页 hero 分段淡入、各区块 data-reveal、统计卡 stagger + CountUp、组页与详情页 stagger；globals.css 增 toast/progress/back-top/spinner/focus-visible 与 @keyframes toast-in，删死代码 .demo-banner；tailwind.config.ts 增 fade-in-slow；全部支持 prefers-reduced-motion 降级。顺带修复追加文件 URL 误用 /api/projects/[id]/files（404）改为 /api/projects/[id]。新增 F-25/F-26；本地三套 e2e 与公网截图复验通过|用户要求（2026.11.23）|
|demo|2026.11.24|新增批量下载（勾选文件 / 下载整个项目，服务端 fflate 流式打包 zip）、邮箱唯一约束（小写归一 + 大小写不敏感查重 + 字段级错误提示）、首屏加载优化（字体样式表移入 public/ 并异步加载、修正未定义的字体变量、正文改系统字体栈、nginx /fonts/ 长缓存）；渲染阻塞 CSS 450KB→10KB；新增 F-27~F-29 与 T-24~T-26|用户要求（2026.11.24）|
|demo|2026.11.24|修复「内容不刷新一下不出现」：Reveal 组件改为按 pathname 重新扫描 + MutationObserver 兜底，并把动效隐藏规则收敛到 `html.reveal-on`（JS 不可用时内容可见）；新增回归自检 scripts/e2e-reveal.mjs；新增 F-34 / T-32|用户反馈（2026.11.24）|
|demo|2026.11.24|级联文件目录菜单（用户要求“定义一个保持子菜单稳定的级联菜单……安全区 + 三个延迟……将这个级联菜单用于项目详情页的文件目录，然后通过在级联目录里选择，更改具体项目文件里显示的文件。”）：新建 `lib/cascade-timing.ts`（OPEN_DELAY 220 / DRAG_OPEN_DELAY 420 / SAFE_RECHECK 80 / SAFE_WINDOW 1200 / CLOSE_DELAY 360 / SAFE_ZONE_MIN 56 / SAFE_ZONE_MAX 90 / SAFE_ZONE_RATIO 0.43 / OVERLAP 8 / ANIM_* ）、`lib/cascade-geometry.ts`（纯函数：pointInTriangle 三边叉积、safeZoneExtent、buildSafeTriangle、safeZoneBand、nearEdge、submenuSide、apexFromHistory）、`components/CascadeMenu.tsx`（popover="manual" 每级 + showPopover/hidePopover、CSS anchor 定位 + flip-inline 翻边、@starting-style + allow-discrete 进出场、行状态 hovered/active/skipped 驱动高亮、键盘与 ARIA、debug 浮层）、`components/cascade-menu.css`（明暗 token、几何、动效、图标 morph）、`components/FileBrowser.tsx`（详情页文件面板：级联选择 + 面包屑 + 右栏过滤 + BatchDownload 对过滤结果生效）；`components/Icon.tsx` 增 folderOpen / chevronRight / chevronLeft；`app/projects/[id]/page.tsx` 用 FileBrowser 替换原 repo-layout 并删除死代码（buildTree/TreeNode/TreeRow/prettyPath）；`app/globals.css` 增 repo 区块样式；`tsconfig.json` 加 allowImportingTsExtensions；新增 `scripts/test-cascade-geometry.mjs`（18 项断言）与 `scripts/e2e-cascade.mjs`（75 项断言，本地与公网 ALL_CASCADE_OK）；新增 F-37 / T-35。同日追加版式调整（用户要求"把文件目录那个小栏去掉，把级联目录放到项目文件那个大栏，然后项目文件那个大栏占的空间变宽"）：FileBrowser 删除左栏 aside.repo-tree 与「..」返回上级按钮，级联菜单移入 div.repo-panel__head 内新建的 .repo-panel__bar（与标题、BatchDownload 同行），面包屑与计数移到 .repo-panel__sub 第二行，回退上级改为只走面包屑；app/globals.css 把 .repo-layout 从 desktop:grid-cols-[220px_1fr] 改为 block、删除 .repo-tree/.tree-list/.tree-row 全部规则、新增 .repo-panel__bar/.repo-panel__sub，触发器规则改名 .repo-panel__cascade（用后代选择器提高特异性压过 cascade-menu.css）；Icon.tsx 删除 chevronLeft；附带修掉一处既有坑——.project-layout--rail .project-main 的 mx-auto 用在 grid item 上会触发 fit-content 尺寸而非 stretch，文件面板在 904px 轨道里只占到 574px，补 wide:w-full 后占满 904px；e2e 与截图脚本同步改名，并新增「左栏目录树已移除 + 面板占满整行」断言|用户要求（2026.11.24）|
|demo|2026.11.24|首页环形卡片两视图（用户要求"将 最近上传的项目 换成这种形式的卡片"，并给出完整规格：22 张 180×300 卡、弧向步长 198、R=N*step/(2π)≈693.1、bend=1 为 Inside / -1 为 Outside、切换 1100ms、透视 P=mix(860,1500,(1-bend)/2)、屏幕坐标 x*P/(P-z)、距眼 <140 或完全出画则丢弃、圆角 superellipse 指数 4 / 32px、fBm 3 octave 流体渐变（每卡 seed=i*3.7+0.43，六套调色板）、Inside 玻璃边 rim=160px（k=(1-d/rim)^2.4、横向偏移 0.4*rim*k、七采样色散 spread=0.25*k、高光 k^3*0.12）、Outside 景深 blur=14px（横向 smoothstep(110,半宽,|x|)^1.4 + 纵深 smoothstep(0.25,0.8,back)^1.2）+ 远侧 fade=50%、翻牌 1800ms（lag=min(|s|/(6*step),1)、turn=PI*smoothstep(0,1,flip*1.55-lag*0.55)）、拖拽释放滑行 + 吸附 clamp(|d|*1.6,420,1100)ms、点按 760ms 带到正面、开场 16 卡 2800ms、设置面板 Inside 五项 / Outside 四项、reduced-motion 降级、无 GPU 则 CSS 3D 降级；用户对 4 个决策点的选择：替换首页该区块 / 正面渐变 + 背面项目封面图 / 默认 Inside + 两段式切换 / 参数面板藏开关后）。交付：新建 lib/ring/shaders.ts（GLSL ES 3.00 两趟着色器 + 六套调色板 Tangerine/Lagoon/Peony/Citrus/Iris/Aurora）、lib/ring/engine.ts（渲染引擎：98 列竖条几何、CPU 投影命中测试、cubic-bezier 补间、拖拽滑行 + 吸附、翻牌、开场扫入、FBO 两趟合成）、components/RingCards.tsx（React 外壳 + 参数面板 + 无 WebGL2 降级为静态渐变网格）；app/page.tsx 用 <RingCards> 替换原「最近上传的项目」project-grid（ringItems / ringPictures）；app/globals.css 新增「环形卡片」样式段。踩坑：shadow-soft 不存在；FileBrowser 经 lib/storage.ts 间接引 node:fs 被 clean build 抓出；GLSL 保留字 half；sampler 需显式精度；**`int(mod(vCard,6.0))` 在 GPU 上因透视校正插值误差（20.9999998）取错调色板导致卡面出现邻卡配色细竖线**，改为 `floor(vCard+0.5)` 取 cardId；FBO 分析必须用 lin=png_rgb/alpha 不能再做 sRGB 解码；rAF 外读默认帧缓冲恒为 0；next start 孤儿进程占端口致修复不生效；build 被 storage/projects/<id>/src/*.ts 干扰；writeDb 的 renameSync EPERM 会带崩进程。验证：tsc + build 通过；五套 e2e 全绿；截图 ring4-*.png 5 张（0 console/page 错误）；新增 F-38 / T-36；补 3 个带不同封面的演示项目（TASKS 6.31.1）。**尚未发布到公网**|用户要求（2026.11.24）|
|demo|2026.11.24|首页环形卡片改为整屏 hero（用户贴出首页截图——环形卡片被限制在中部一个方块——并要求「这个应该占据整个屏幕，类似这样。」我在三个选项中给出推荐，用户选整屏 hero）：环形卡片区做成 100vw × 100vh（100dvh）全屏区块，网站头部悬浮在画布上方，标题组、Inside/Outside 切换、拖动提示、当前卡片、参数按钮都叠加在画布上，页面其余区块跟在后面。交付：app/page.tsx 把该 section 换成 .ring-hero（空项目时保留原 section__head + empty-note）；app/globals.css 新增「环形卡片：整屏 hero 变体」段；components/RingCards.tsx 两处 className 补 ring--hero；lib/ring/engine.ts + lib/ring/shaders.ts 新增 uniform float uScale（只乘屏幕坐标，玻璃带宽度与景深半径仍是屏幕像素、剔除仍按世界单位），worldScale = clamp(画布高/760, 0.7, 1.5)，cardAt() 命中测试同步乘；合成趟玻璃带按宽封顶 min(rim, 宽×0.2)。踩坑：① 只改 page.tsx/globals.css 忘改 RingCards.tsx 的 className 导致 .ring--hero 选择器全部不命中（实测画布仍 470px 高、参数面板全宽 1440px）；② 全局 scroll-padding-top: 96px 把 100vh 的 section 顶下去 96px、底部工具条被切掉 → 给 .ring-hero 加 scroll-margin-top: -96px；③ Playwright click 触发 smooth 滚动使面板测量时页面已滚走 771px → 截图前 window.scrollTo({behavior:'instant'})；④ 手机截图左右黑边是 headless 滚动条渲染（读画布像素确认卡片外全透明），加 ::-webkit-scrollbar{display:none} 后消失，非产品缺陷。验证：1440×1000 下 scale=1.316（卡片 237×395、恰好 5 张可见）；手机 390×844 同样铺满、卡片 200×333 居中；五套 e2e 全绿；screens/hero-{inside,outside,outside-drag,panel}-desktop.png 与 hero-mobile-*.png 0 console/page 错误；verify-ring-map.mjs 重写后 ALL_MAP_OK（逐项核对 3 个项目中心卡封面与前置标签一致）。更新 F-38 / T-36。**尚未发布到公网**|用户要求（2026.11.24）|
|demo|2026.11.23|为每个项目补齐编辑能力（用户要求"每个项目都加入如下功能：修改项目封面 追加文件 修改标签（增加标签或删除标签） 将README.md渲染到项目详情页，并且支持在README.md里访问图片"）：Project 数据模型新增 cover 字段；新增 POST/DELETE /api/projects/[id]/cover（≤10MB 图片，存 .meta/cover/，换封面删旧文件）；/api/files/[...path] 放行 .meta/cover/ 图片且 .meta 不进项目文件表；lib/render.ts 的 renderMarkdown 支持 { projectId, baseDir } 上下文，把相对图片改写为 /api/files/…、相对链接改写为 /projects/<id>/blob/…，越界路径保持原样；新增 components/ProjectEditor.tsx（封面上传/清除/选用项目内图片、标签 chip 增删、标题简介保存、追加文件）；重写 app/projects/[id]/page.tsx（封面 + README 卡片 + 管理面板 + 目录树/文件表）与 blob 页 MarkdownBody 的 relative 参数；首页与组主页项目卡片显示真实封面；新增 scripts/e2e-editing.mjs（ALL_EDITING_OK，10 步）与 scripts/seed-demo-editing.mjs；截图 18 张；同步第 05 章 F-10/F-12 修订与 F-15~F-18、第 09 章 T-15~T-18、README 项目管理章节|用户要求（2026.11.23）|
|demo（模板初始化）|2026.11.21|创建 PRD 模板并填写 01–04 章|待确认|
|demo|2026.11.21|补全 05–10 章：功能清单与交互状态、数据与权限、视觉与素材、非范围与约束、验收标准、机构确认记录|待确认|
|demo|2026.11.21|修正置顶项目卡片样式：由宽卡改为与普通项目卡片同样式、可多个；同步更新第 04 章说明卡、F-03、第 07 章素材清单、共同规则与 T-03|用户确认（2026.11.21）|
|demo|2026.11.21|新增项目展示页与项目详情页 Demo 各 1 个（项目组 · 示例项目 A）：项目组主页项目卡片链接至项目展示页，展示页可进入项目详情页；同步更新第 02 章范围表相关行、第 04 章两张说明卡、F-05、T-05、第 06 章限制条件与访客权限、第 07 章组件依据与素材清单、第 08 章不做事项、第 10 章确认记录与待确认项|用户确认（2026.11.21）|
|demo|2026.11.21|应用 wokine.com 与 danielspatzek.com 设计经验（用户要求）：新增 web-app/docs/design/参考网站设计经验.md；demo/ 全站加公告条、锚点导航、区块解剖学、卡片标签行、marquee 分隔带、多列页脚，Hero 放大字号；新增 assets/references/首页-布局方案-线框图.png 并重画组项目主页-线框图.png（置顶区改为同式样多卡片）；同步第 07 章布局 / 组件 / 动效行、设计与原型定稿段、交付分工|用户要求（2026.11.21）；视觉细节待机构确认|
|demo|2026.11.23|升级为本地完整应用（用户要求"做出一个完整的应用来，把现在的备份好"）：备份静态 Demo 至 D:\Blog\backups\web-app-demo-20261123.zip；初始化 Next.js 15 + React 19 + TypeScript + Tailwind 3.4 工程；字体由 Kaio（商业）换成开源 Noto Sans SC（OFL）、沿用紫色系；实现注册 / 登录 / 退出（scrypt + httpOnly 会话 cookie）、项目上传（multipart 落盘 storage/projects/，防目录穿越，支持选择文件夹与追加文件）、GitHub 风格项目仓库页与文件浏览页（代码高亮 / Markdown 渲染 / 图片 / 视频 HTTP Range 播放）、我的项目、管理后台（置顶 / 删除项目、用户角色管理）；新增 scripts/seed-admin.mjs（admin/abc123，仅本地演示）、scripts/fixtures/ 测试素材、scripts/e2e-check.mjs 端到端自检（全绿）与 Playwright 截图 14 张；同步第 02 章范围表、第 04 章路由清单与页面说明卡、第 05 章 F-06~F-14、第 06 章数据 / 规则 / 权限、第 07 章字体与组件、第 08 章不做事项|用户要求（2026.11.23）；技术栈细节见 docs/TECH_STACK.md，任务拆分见 docs/TASKS.md|
|demo|2026.11.23|视觉全面改为 discourse.org 设计语言（用户要求"采用这个 https://www.discourse.org/ 网站的设计，全面舍弃线框式设计"）：用 copycat skill 采集该站至 D:\Blog\copycat\www.discourse.org（截图 / CSS / 字体 / 图标）；重写 demo/style.css（设计令牌 + 全部组件，约 940 行）与 main.js（导航滚动 / 汉堡 / 下拉 / 视频按钮）；重写 6 个 Demo 页面（首页 / 三个组主页 / 项目展示页 / 项目详情页）；废止线框样式、公告条与 marquee；补 Playwright 截图（桌面 + 移动 12 张，无 console 错误）；同步第 07 章视觉规范全表、设计与原型定稿段、共同规则、第 10 章确认记录与待确认项|用户要求（2026.11.23）；视觉细节与字体授权待机构确认|
|demo|2026.11.23|部署准备并在本机以生产模式自用（用户要求"你开始准备吧，我先不买，先部署好自己用一用"）：数据目录、上传目录、会话 Cookie secure 改为环境变量可控（DATA_DIR / STORAGE_DIR / COOKIE_SECURE），seed-admin.mjs 与 e2e-check.mjs 同步支持；新增部署产物 ecosystem.config.cjs（PM2 守护、单实例、512M 重启阈值）、deploy/nginx.conf（反代模板，client_max_body_size 2g、300s 超时、proxy_request_buffering off）、scripts/deploy-init.sh（Node 22 + 2G swap + PM2 + ufw）、scripts/publish.sh（本地构建 → rsync 排除 data/storage → 服务器装依赖 → PM2 重载）、scripts/backup.sh（打包 data+storage，保留 14 份）；新增 docs/DEPLOY.md（服务器要求 / 初始化 / 首次发布 / 环境变量 / Nginx+HTTPS / 备份恢复 / 升级 / 安全清单 / 排障，含中国大陆 ICP 备案说明）；本机执行 npm run build && npm start 以生产模式运行自用；随后部署到阿里云 ECS 47.93.131.117 并放行安全组，公网复测全部 200；修复 COOKIE_SECURE 误开导致的线上登录失败|用户要求（2026.11.23）|

新增要求如影响范围、数据权限或维护成本，先更新相关章节与验收标准，再交给 Agent 执行。

# 09｜验收标准与测试

## 验收环境与条件

|填写项|项目内容|
|---|---|
|适用设备与浏览器|桌面浏览器（电脑优先）；具体浏览器与版本待确认|
|测试数据与前提|本地运行 npm run dev；管理员账号 admin / abc123（scripts/seed-admin.mjs 创建）；测试素材在 scripts/fixtures/（README.md、src/index.ts、docs/guide.md、images/diagram.png、media/demo.mp4、data/sample.json）；研发组与设计组默认无项目（用于空状态）|
|适用质量要求|CTA 平滑滚动、三张入口卡片可达、置顶区与项目列表按数据展示、空状态文案可见；上传后文件可在网页查看（代码高亮 / Markdown 渲染 / 图片 / 视频播放）；量化阈值未确定，待确认，不编造|

## 验收用例

按“给定条件 → 执行操作 → 可观察的预期结果”填写，并关联页面或功能编号；实测结果留待开发后实际执行时记录。

|编号|功能 / 页面|测试前提|操作步骤|预期结果|实测结果（开发后填写）|
|---|---|---|---|---|---|
|T-01|首页锚点跳转（F-01）|首页已部署，含 CTA 按钮与三组跳转卡片区|打开首页，点击 CTA 按钮|页面平滑滚动至三组跳转卡片区；不支持平滑滚动时降级为瞬时定位|未执行|
|T-02|三组入口卡片（F-02）|三个组项目主页均已部署|分别点击项目组 / 研发组 / 设计组卡片|进入对应组的项目主页，页面标题正确|未执行|
|T-03|置顶区与列表（F-03 / F-04）|某组已有置顶项目与多个项目数据|打开该组项目主页|置顶项目以普通卡片样式展示（可多个）；全部项目一项目一卡片|未执行|
|T-04|空状态（F-03 / F-04）|某组无置顶项目；另有一组无任何项目|分别打开两个组项目主页|无置顶项目时置顶区隐藏或显示空状态；无项目时列表区显示空状态文案|未执行|
|T-05|项目卡片本期行为（F-05）|项目列表已渲染|点击任一项目卡片|进入对应项目的项目仓库页；三组卡片均可点击（2026.11.23 已确认）|已执行（2026.11.23，scripts/e2e-check.mjs + 截图）|
|T-06|注册与登录（F-06 / F-07）|服务已启动|注册新用户 → 退出 → 用 admin/abc123 登录 → 用错误密码登录|注册成功并跳转 /dashboard；admin 登录成功进入管理入口；错误密码返回 401 且不区分账号是否存在|已执行（2026.11.23，scripts/e2e-check.mjs）|
|T-07|上传项目（F-08）|已登录|在上传页选择 scripts/fixtures/ 整个文件夹并提交|6 个文件按原相对路径落盘，仓库页出现目录树与文件表，文件数与总大小正确|已执行（2026.11.23，scripts/e2e-check.mjs）|
|T-08|查看代码（F-11）|项目已上传|打开 src/index.ts|按 TypeScript 语法高亮显示，可下载|已执行（2026.11.23，截图 app-blob-code-desktop.png）|
|T-09|阅读 Markdown（F-12）|项目已上传|打开 README.md|标题 / 列表 / 表格 / 代码块 / 引用渲染为排版后的图文，HTML 脚本被过滤|已执行（2026.11.23，截图 app-blob-markdown-desktop.png）|
|T-10|查看图片（F-13）|项目已上传|打开 images/diagram.png|图片在页面中直接显示，可下载|已执行（2026.11.23，截图 app-blob-image-desktop.png）|
|T-11|播放视频（F-13）|项目已上传|打开 media/demo.mp4 并点击播放|视频正常播放，可暂停 / 停止，进度条走动；接口返回 206 与 Content-Range|已执行（2026.11.23，截图 app-blob-video-desktop.png + e2e Range 校验）|
|T-12|追加文件（F-09）|已登录且为项目所有者|在 /upload?project=[id] 追加一个文件|新文件出现在仓库页，重复路径被跳过并提示|部分执行（接口已在 e2e 中覆盖，页面流程待人工复核）|
|T-13|置顶与删除（F-14）|以管理员登录|置顶某项目 → 打开组主页 → 删除另一个项目|置顶项目排在置顶区最前；删除后项目与磁盘目录一并消失|已执行（2026.11.23，scripts/e2e-check.mjs）|
|T-14|管理后台（F-14）|以管理员登录|打开 /admin，修改某用户角色，删除该用户|统计卡数值正确；角色修改生效；删除用户后其项目与会话一并清除|已执行（2026.11.23，scripts/e2e-check.mjs）|
|T-15|修改项目封面（F-18）|已登录且为项目所有者|打开项目详情页 → 上传一张图片作封面 → 清除封面 → 再选用项目内已有图片|封面在详情页、首页与组主页卡片同步显示；.meta/cover/ 不出现在文件表；非所有者上传返回 403|已执行（2026.11.23，scripts/e2e-editing.mjs + 截图 app-project-detail-editor-desktop.png）|
|T-16|增删标签（F-19）|已登录且为项目所有者|在管理面板添加一个标签、删除一个标签|标签立即保存并在详情页与首页卡片显示；超过 8 个被拒绝|已执行（2026.11.23，scripts/e2e-editing.mjs）|
|T-17|详情页面板追加文件（F-20）|已登录且为项目所有者|在管理面板选择文件后点"追加文件"|文件出现在文件表；重复路径被跳过并提示|已执行（2026.11.23，scripts/e2e-editing.mjs）|
|T-18|README 渲染到详情页（F-21）|项目含 README.md 与图片|打开项目详情页，点击 README 中的图片，点击相对链接|README 渲染为卡片；相对图片直接显示（地址已改写为 /api/files/…）；相对链接跳到对应文件浏览页|已执行（2026.11.23，scripts/e2e-editing.mjs + 截图 app-project-detail-desktop.png）|
|T-19|注册邮箱必填（F-15）|服务已启动|不带邮箱注册、用非法邮箱注册、用已存在的邮箱注册|分别返回 400 / 400 / 409「该邮箱已被注册」；正确填写后账号进入待审核|已执行（2026.11.23，scripts/e2e-check.mjs）|
|T-20|新用户审核（F-16）|管理员登录|待审核用户登录（403）→ 管理员在「待审核用户」点同意 → 该用户可登录 → 管理员点拒绝 → 该用户再次登录被 403 且会话被清除|待审核用户单独列出；同意/拒绝按钮生效；拒绝同时清除会话|已执行（2026.11.23，scripts/e2e-check.mjs + scripts/e2e-editing.mjs + 截图 public-admin-review-desktop.png）|
|T-21|用户列表搜索（F-17）|管理员登录|在搜索框输入用户名关键字、再输入邮箱关键字|列表按用户名或邮箱实时筛选，标题显示筛选计数|已执行（2026.11.23，scripts/e2e-check.mjs）|
|T-22|删除单个文件（F-22）|已登录且为项目所有者|在详情页文件表删除一个文件 → 刷新页面 → 直接访问该文件地址 → 再删一次|页面与文件表不再显示该文件；直接访问返回 404；磁盘文件已删除；重复删除返回 404；删除被引用为封面的图片时封面置空|已执行（2026.11.23，scripts/e2e-detail.mjs）|
|T-23|详情页侧边栏与讲解视频（F-23 / F-24）|项目含 README（带多级标题）、一个视频文件|打开详情页，依次点击侧边栏的「项目说明 / 各级标题 / 讲解视频 / 项目文件」|页面平滑滚动到对应区块；README 各级标题都出现在侧边栏且按层级缩进；讲解视频在项目说明下方渲染为播放器；无视频时该入口消失|已执行（2026.11.23，scripts/e2e-detail.mjs + 截图 app-detail-desktop.png、app-detail-mobile.png）|
|T-24|详情页文档页头（F-29）|已登录管理员|打开详情页|显示面包屑、大标题、元信息行（项目组 / 上传者 / 文件数大小 / 更新时间）、标签与简介导语卡；面包屑可返回项目组|已执行（2026.11.24，scripts/e2e-detail.mjs）|
|T-25|详情页三栏与右侧本篇内容（F-30）|项目含 README（多级标题）|在 ≥ 80em 窗口打开详情页，再把窗口收窄到 < 80em|宽屏显示三栏，右栏列出 README 各级标题且当前节高亮；窄屏右栏隐藏、标题分级并入左栏；移动端单列堆叠|已执行（2026.11.24，scripts/e2e-detail.mjs + 截图 app-detail-head.png、app-detail-rail.png、app-detail-mobile.png）|
|T-26|代码块语言标题与复制、标题悬浮锚点（F-31 / F-32）|项目 README 含 bash 代码块|打开详情页并悬停标题、点击代码块「复制」|代码块带语言标题栏与复制按钮，点击后提示已复制且剪贴板内容正确；标题 hover 显示 # 锚点|已执行（2026.11.24，scripts/e2e-detail.mjs + 截图 app-detail-editor.png）|
|T-29|批量下载与整包排除视频（F-27 / F-36）|项目含多个文件（含 1 个视频）|勾选 2 个文件 → 点「打包下载 ZIP」→ 另一次不勾选直接「下载整个项目」|两次都下载到 zip，文件名带项目 ID 与文件数，条目数正确；整包下载的 zip 里没有视频、响应头 X-Excluded-Videos=1、按钮旁显示“不含 1 个视频文件”；非法路径（../、不存在文件）被拒绝|已执行（2026.11.24，scripts/e2e-download.mjs，ALL_DOWNLOAD_OK）|
|T-30|邮箱唯一（F-28）|已存在邮箱 admin@example.com|用 `ADMIN@Example.com` 再注册一个|返回 409 且提示该邮箱已被注册；换一个没注册过的邮箱可以注册成功|已执行（2026.11.24，scripts/e2e-download.mjs）|
|T-31|首屏加载性能（F-33）|公网可访问|用 Playwright 打开首页，统计渲染阻塞 CSS 大小与 load 时间，检查 `document.fonts.check('16px "Noto Sans SC"')`|渲染阻塞 CSS ≤ 20KB（gzip）；字体可用（check 为 true）；无 console / page 错误|已执行（2026.11.24，scripts/e2e-download.mjs + 公网截图 public-fx-*.png）|
|T-32|客户端导航内容可见性（F-34）|公网可访问|用 Playwright 点链接从首页跳到分组页再返回，统计视口内 `[data-reveal]`/`.stagger` 元素是否都有 `is-visible`，并检查 `html.reveal-on` 类|视口内元素全部显现；无 console / page 错误|已执行（2026.11.24，scripts/e2e-reveal.mjs，本地与公网均 ALL_REVEAL_OK）|
|T-33|详情页宽屏三栏铺满（F-35）|项目含 README（多级标题）|在 ≥ 80em（如 1600 / 1680 宽）与 1200 宽下分别打开详情页，测量 .toc / .project-main / .toc-rail 的位置与 grid 列宽|宽屏三栏铺满视口（.toc 贴左、.toc-rail 贴右、主体居中且 ≤ 60rem），页头与左右栏左边缘对齐；1200 宽时右栏隐藏、容器回到 1148px 两栏|已执行（2026.11.24，scripts/probe-cols.mjs + 截图 app-detail-wide.png、app-detail-wide-scrolled.png）|
|T-34|整包下载排除视频（F-36）|项目含 1 个视频|点「下载整个项目」|zip 内无视频，条目数 = 文件数 - 1；仅含视频的项目返回 400|已执行（2026.11.24，scripts/e2e-download.mjs，ALL_DOWNLOAD_OK）|
|T-35|级联菜单与文件目录联动（F-37）|含多级目录的项目（docs/api、src/components 等）|点触发器 → 悬停展开两级 → 斜向穿过若干行 → 停留 → 选中目录|斜穿过程中被穿过的行不高亮、原子菜单不被抢走；停留 1200ms 后安全窗口到期按当前行生效；离开 360ms 后菜单关闭、返回则取消；选中目录后文件表只显示该目录文件、面包屑与计数同步；键盘 Enter/ArrowDown/ArrowRight/ArrowLeft/Escape 全流程可用且 Escape 后焦点还给触发器；子菜单与父行重叠 8px、首行对齐；禁用 JS 时文件表与级联触发器仍渲染|已执行（2026.11.24，scripts/e2e-cascade.mjs 75 项断言，本地与公网 ALL_CASCADE_OK）|
|T-36|首页环形卡片两视图（F-38）|至少 2 个项目带封面（背面图片）|打开首页滚到「最近上传的项目」→ 目视 Inside → 切 Outside 等 2600ms → 目视 → 拖动一行 → 目视 → 打开参数面板拖 Glass rim 到 240、拖 Depth blur 到 30 → 点重置 → 按 ← →|Inside 恰好 5 张卡（3 完整 + 2 进玻璃带）、渐变无色带、外侧卡在玻璃里平滑展开；Outside 卡片全部翻到背面且图片正读、中间 3 张锐利、两侧与远侧模糊平滑增长并朝白渐隐；拖动后卡片整体移动一格且「当前卡片」文案改变；面板两视图各 5 行、每个滑块立即生效、重置后数值回到默认值；全程 0 console / 0 page 错误|已执行（2026.11.24，Playwright 截图 screens/ring4-{inside,outside,outside-drag,inside-drag,panel}-desktop.png 与 screens/hero-{inside,outside,outside-drag,panel}-desktop.png + hero-mobile-*.png；着色器调试输出实测 Inside 可见卡号 21/20/0/1/2 且前排 lag=0、Outside 十余张且 back 全为 1；verify-ring-map.mjs 实测 ALL_MAP_OK——7 个采样点卡号与封面一一对应，并按 → 依次把 3 个项目带到正面逐一核对中心卡封面与前置标签一致）|
|T-37|首页开发组卡片书本开合影（F-39）|首页「三个开发组」区块|分别静止截图 → hover 第一张卡 → hover 第三张卡 → Tab 键盘聚焦 → 390px 视口触摸 → 开启减弱动效|静止态与改动前基线一致；hover 卡片出现 6 层结构且 5 个旋转层角度为 42.00/29.40/20.58/14.41/10.08 度；阴影从无到有；三卡 x=170/545/919 间距 375px 不被推动；键盘聚焦时封面角度 42.00 度；移动端按下时卡片展开，抬手后进入对应开发组页；减弱动效下封面 transform 为纯平移（matrix3d 旋转部分为单位矩阵）、无旋转|已执行（2026.11.24，scripts/shot-book.mjs → ALL_BOOK_OK，截图 screens/book-{rest,hover-first,hover-third,focus,mobile,reduced-motion}.png 与改动前基线 book-BEFORE-rest.png）|
|T-38|首页第一屏 ShapeWaves 背景（F-40）|本地服务可访问，使用支持 WebGPU 的浏览器（Edge + swiftshader）|打开首页（1440×900）→ 等入场动画结束 → 量画布与 hero 高度 → 悬停标题区域看涟漪 → 再以不带 WebGPU flags 的浏览器打开首页 → 以 390×844 打开首页|WebGPU 场景画布铺满 hero（高与 hero 一致）、hero 高 ≥800px、首屏文案含"一个社区，任何可能"、`data-ready=true`、canvas opacity=1、0 console / page 错误；降级场景 `data-ready=false`、canvas opacity=0、文案与高度不变、0 错误；移动端 hero 正常整屏|已执行（2026.11.24，scripts/shot-waves.mjs → ALL_WAVES_OK，截图 screens/app-hero-waves-{webgpu,fallback,mobile}.png）|

按项目适用情况覆盖正常路径、空数据、输入错误、网络失败、无权限及保存失败。本地版存在真实数据功能，验收需核对实际记录：上传后 data/db.json 与 storage/projects/ 内容、删除后磁盘目录是否一并清除、会话 cookie 是否失效。

未通过项与处理：T-02~T-14 已由 scripts/e2e-check.mjs 于 2026.11.23 自动执行并全部通过（T-12 的页面流程待人工复核），T-15~T-18 已由 scripts/e2e-editing.mjs 自动执行并全部通过，T-22~T-23（删除单个文件、侧边栏快速跳转与讲解视频）已由 scripts/e2e-detail.mjs 自动执行并全部通过，T-24~T-26（详情页文档页头、三栏与右侧本篇内容、代码块标题与复制、标题锚点）同样由 scripts/e2e-detail.mjs 于 2026.11.24 自动执行并全部通过；T-19~T-21（邮箱必填、审核同意 / 拒绝、用户搜索）也由上述脚本于 2026.11.23 自动执行并全部通过；T-01（平滑滚动）为 CSS scroll-behavior 实现、未做专项自动验证；人工验收请按 D:\Blog\web-app\screens\app-*.png 与本地页面逐项核对。；T-38（首页第一屏 ShapeWaves 背景）已由 scripts/shot-waves.mjs 于 2026.11.24 自动执行并通过（ALL_WAVES_OK）；T-39（首页整屏面板与滚轮切屏）已由 scripts/shot-panels.mjs 于 2026.11.24 自动执行并通过（panels done, errors: 0, bad: 0）；T-40~T-42 已由 scripts/probe-start.mjs、shot-cardnav.mjs、scripts/shot-mobile.mjs 于 2026.11.24 自动执行并全部通过；T-43（按钮实体材质五变体）已由 C:\\Users\\atom2\\.dsh\\skills\\copycat\\scripts\\shot-tactile-buttons.mjs 于 2026.11.24 自动执行并通过（ALL_TACTILE_OK，33 项断言全过，16 张 screens/btn-tactile-*.png）；T-44（删除项目长按确认）已由 scripts/e2e-holdbutton.mjs 于 2026.11.24 自动执行并通过（ALL_HOLDBUTTON_OK，20 项断言）；T-45（顶部导航 GooeyNav）与 T-41（上一轮 CardNav）均已作废；现行顶部导航规格为 T-49（CardNav 换回 + 按源码形状改小），已由 C:\Users\atom2\.dsh\skills\copycat\scripts\shot-cardnav.mjs 于 2026.11.24 自动执行并通过（SHOT_CARDNAV_OK，13 项断言，截图 screens/cardnav-*.png 与 screens/public-cardnav-*.png）

生产模式复检（2026.11.23，`npm run build && npm start`）：首页 / 三个组页 / 登录 / 注册 / 上传 / 我的项目 / 管理后台均返回 200（未登录访问上传、我的项目、管理后台按预期 307 跳登录）；e2e 脚本对生产服务重跑一次同样全部通过；仓库页、代码、Markdown、图片、视频页在生产模式下均正常渲染并重新截图。

公网复检（2026.11.23 晚，47.93.131.117）：发布含注册审核的新构建后，两个 e2e 脚本在服务器上重跑均全绿；公网截图 screens/public-register-email-desktop.png、public-admin-review-desktop.png、public-home-final-desktop.png、public-group-final-desktop.png，全部 200、无 console / page 错误；演示项目「社区项目站源码」已重新上传（6 文件 + 封面 + 置顶）。

公网部署已完成首轮（2026.11.23）：阿里云 ECS 47.93.131.117（Ubuntu 24.04，2 核 2G / 40G）已按 docs/DEPLOY.md 初始化（Node 22 + 2G swap + PM2 + Nginx + ufw + 每日 3 点备份 cron），`scripts/publish.sh` 发布后 PM2 单实例守护、开机自启；安全组放行后公网页面全部 200，公网 API 登录 / 上传 / 下载 / Markdown 渲染 / 视频 Range 全通过，e2e-editing.mjs 在服务器上复跑同样通过。2026.11.23 晚该问题第二次出现（发布新构建时 ecosystem.config.cjs 里的 COOKIE_SECURE 又被带回 true），已从改配置升级为代码层硬化：lib/auth.ts 新增 wantsSecure()，只有真实 HTTPS（x-forwarded-proto）才给会话 cookie 加 Secure，http 下即使环境变量误开也不会加，同时把本地模板改成 false 并加醒目注释。曾出现线上登录失败：`COOKIE_SECURE` 误设为 true，而 HTTP 站点下带 `Secure` 的 cookie 被浏览器丢弃，已改回 false（注意 `pm2 restart --update-env` 不刷新环境变量，须 `pm2 delete` + `pm2 start`）；域名 / HTTPS / ICP 备案待用户决定，HTTPS 上线后须把 `COOKIE_SECURE` 改回 true 并更换管理员口令。

# 10｜机构确认与交付安排

## 机构方案确认记录

确认对象包括网站地图、首页与核心页面原型、视觉规范、关键功能及数据方案、MVP 范围、素材与运营责任；记录真实意见，不默认已同意。

|事项|方案版本|机构意见|最终决定 / 确认依据|负责人|
|---|---|---|---|---|
|网站地图（首页 + 三个组项目主页）|demo（2026.11.21；web-app/docs/sitemap/sitemap.md、sitemap.png）|待机构反馈|待确认；确认后记录日期与纪要或书面依据|待确认|
|首页与组项目主页原型|demo（2026.11.21；web-app/assets/references/ 下首页参考页.png、组项目主页-线框图.png）|待机构反馈|待确认；确认后记录日期与纪要或书面依据|待确认|
|MVP 范围（P0 首页 + P1 组项目主页；P2/P3 项目展示页 / 详情页改为项目仓库页与文件浏览页）|本地完整应用（2026.11.23；见第 02、04、08 章）|待机构反馈|用户已确认范围变更（2026.11.23）；上传 / 登录 / 成员管理 / 仓库浏览已实现，部署方式待确认|用户确认，机构待确认|
|本地服务器部署方式（本机即服务器，本地运行）|本地完整应用（2026.11.23）|待机构反馈|用户已确认按本地运行实现（2026.11.23）；本机生产模式与阿里云 ECS 47.93.131.117 公网部署均已完成（docs/DEPLOY.md），域名与备案待确认|用户确认，机构待确认|
|登录 / 注册页点阵画素材与框体尺寸|PRD F-56 / T-53|—|用用户给定的蝴蝶图（预处理为灰阶压暗 PNG，颜色走调色板 LUT）；框放大到 960×674，登录与注册同尺寸且提交按钮位置相同；文字缩小一档并全部居中|Agent|
|按钮实体材质与配色（primary 近黑 slate 替代品牌紫、保留 danger 红色语义）|本地完整应用（2026.11.24）|用户提供完整规格：五变体 primary/secondary/tertiary/ghost/text、五层材质、三条硬约束（inset 写在自己 box-shadow 且位于落影前、静止与按下 inset 层数守恒、长度全部用 u=字号/14 的倍数）、悬停/按下/focus/disabled 状态与 120/140/160ms 计时|按规格改造既有 `.btn` 类体系（未新增组件）；danger 保留红色以降低误操作风险|Agent|
|首页区块构成与末屏同屏（删除「关于本站」；深色 CTA 与页脚本屏）|本地完整应用（2026.11.24）|待机构反馈|用户要求并确认（2026.11.24）：删除「关于本站」区块；CTA 与页脚落在同一个屏幕内（FooterSpacer + --footer-h，六档视口实测同屏）|用户确认，机构待确认|
|顶部导航形态（原站点导航 → CardNav → GooeyNav → CardNav；现行为第 05 章 F-52 / T-49，F-44 / T-41 与 F-48 / T-45 均已被取代）|本地完整应用（2026.11.24）|待机构反馈|用户要求并确认（2026.11.24）：先按用户贴出的 React Bits GooeyNav 源码替换整站顶部导航；同日深夜用户确认「保持 CardNav」，导航换回 CardNav 并按源码默认形状改小（`--cn-bar:60px` / `--cn-inset:8px` / `--cn-radius:18px` / `cardHeight=150`）|
|视觉规范（discourse.org 设计语言；第 07 章规范表）|demo（2026.11.23；用户要求采用 https://www.discourse.org/ 设计并全面舍弃线框式设计）|待机构反馈|用户已确认采用（2026.11.23）；正式色值 / 中文字体 / 商业字体授权待机构确认|用户确认，机构待确认|
|每个项目的编辑能力：封面 / 标签 / 追加文件 / 逐文件删除 / README 渲染（第 05 章 F-15~F-18、F-20~F-22）|本地完整应用（2026.11.23）|待机构反馈|用户已确认实现（2026.11.23），已通过 scripts/e2e-editing.mjs、scripts/e2e-detail.mjs 与 screens/app-project-detail*.png、app-detail*.png 验证|用户确认，机构待确认|
|项目详情页新版式：侧边栏快速跳转（项目说明 + 分级标题 + 讲解视频 + 项目文件）、讲解视频渲染、封面只在卡片显示（第 05 章 F-10 / F-23 / F-24）|本地完整应用（2026.11.23）|待机构反馈|用户已确认实现（2026.11.23），已通过 scripts/e2e-detail.mjs（ALL_DETAIL_OK）与截图 app-detail-desktop / -video / -editor / -mobile 验证|用户确认，机构待确认|
|注册邮箱必填、新用户审核（同意 / 拒绝）与用户搜索（第 05 章 F-15~F-17 新编号部分，即 F-06 / F-07 修订与新增 F-15~F-17）|本地完整应用（2026.11.23）|待机构反馈|用户已确认实现（2026.11.23），已通过 scripts/e2e-check.mjs、scripts/e2e-editing.mjs 与 screens/public-admin-review-desktop.png、public-register-email-desktop.png 验证；是否需要邮件通知待审核用户待确认|用户确认，机构待确认|

## 待确认项

|问题|影响的页面 / 功能 / 交付|确认人 / 时间|当前状态|
|---|---|---|---|
|项目名称"社区项目站"是否为最终名称|全站文案与文档标题|待确认|待确认|
|项目卡片点击行为：进入项目展示页，再由展示页进入项目详情页（2026.11.21）；2026.11.23 起改为进入项目仓库页，三组卡片均可点击|组项目主页 F-05、T-05|用户确认（2026.11.21 / 2026.11.23）|已确认|
|项目数据来源与更新方式|组项目主页内容与后续维护|已确认（2026.11.23）|已确认：由登录用户在网页上传，管理员在后台维护；是否允许访客浏览全部内容待确认|
|组项目主页页面卡中“上传”描述与 MVP 的关系（上传本期已实现）|组项目主页文案|已确认（2026.11.23）|已确认：上传已实现，组页面卡保留上传入口|
|Logo / 品牌色 / 字体等视觉规范|全站视觉|已确认（2026.11.23）|已确认：沿用紫色系（主色 #7b5fe2），展示字体由 Kaio（商业）换成开源 Noto Sans SC（OFL），Kaio 授权问题随之消解；正式色值是否替换为机构品牌色、机构 Logo 仍待确认|
|托管、域名与预算|交付与上线|用户确认本地运行（2026.11.23）|本地运行已确认；本机生产模式与阿里云 ECS 47.93.131.117 公网部署均已完成（2026.11.23）；域名、HTTPS、ICP 备案待确认|
|演示 / 验收时间与维护责任人|验收与交付分工|待确认|待确认；本地版数据在 D:\\Blog\\web-app\\data 与 storage，需定期备份|
|建议路由 /groups/project、/groups/rd、/groups/design 是否采用|全站路由与入口链接|用户确认（2026.11.23）|已确认：本地应用按该路由实现，另加 /projects/[id] 仓库页与文件浏览页|
|管理员初始口令 admin / abc123 是否沿用|登录与管理后台|用户确认（2026.11.23 创建该账号）|本地演示沿用；对外使用前必须修改，并评估是否加登录限流|
|上传内容是否“仅登录可见”或“仅自己可见”|上传、仓库浏览、数据权限|待确认|当前为全站公开（访客可看）；如需限制待确认后实现|
|注册邮箱是否发送验证邮件 / 审核结果是否邮件通知|注册与管理后台|待确认|当前不发邮件，审核结果仅在登录时以提示文案返回；如需邮件通知需接入邮件服务|
|项目详情页文档站阅读版式：文档页头 + 三栏（本页导航 / 主体 / 本篇内容）+ 标题分级目录与 scroll-spy + 代码块语言标题与复制 + 标题悬浮锚点（第 05 章 F-29~F-32）|项目详情页 /projects/[id]|待机构反馈|用户已确认实现（2026.11.24），学习参考 https://sanbu-blog.vercel.app/ai/Agent/Vibe-Coding/algorithm-to-architect/00-roadmap，已通过 scripts/e2e-detail.mjs（ALL_DETAIL_OK）与截图 app-detail-head.png、app-detail-rail.png、app-detail-editor.png 验证|用户确认，机构待确认|
|首页「最近上传的项目」区块换成环形卡片两视图（WebGL2 渲染，含参数面板）；卡片背面用什么图|首页 / 的该区块|待机构反馈|用户已确认实现（2026.11.24），规格见版本记录；背面用项目封面图（按 mod(cardId, 封面数) 循环复用），本地只有 1 个封面时 Outside 视图看不出转动，Agent 为自检临时建了 3 个带不同封面的演示项目（不需要可删）。已发布到公网 47.93.131.117（2026.11.24）|用户确认，机构待确认|
|首页第一屏背景换成 ShapeWaves WebGPU 波浪点阵（React Bits 组件移植），是否接受"自写最小 lib/vgpu.ts 而不装官方 vgpu 包"|首页 / 的第一屏|待机构反馈|用户已确认实现（2026.11.24）。官方 vgpu 包实测会带入 99MB node_modules 与 postinstall 编译，故按同一调用约定自写 lib/vgpu.ts（零新增依赖）；无 WebGPU 的浏览器降级为原紫色渐变 hero；已通过 scripts/shot-waves.mjs（ALL_WAVES_OK，WebGPU / 降级 / 移动端三场景）与截图 app-hero-waves-{webgpu,fallback,mobile}.png 验证|用户确认，机构待确认|

## 交付与维护分工

|交付项 / 工作|交付方 / 负责人|接收方 / 确认人|位置与约定时间|
|---|---|---|---|
|PRD（本文档）|Agent|用户 / 机构|web-app/docs/PRD.md；2026.11.21|
|网站地图|Agent|用户 / 机构|web-app/docs/sitemap/sitemap.md、sitemap.png|
|参考线框图（首页参考页.png、首页-布局方案-线框图.png、组项目主页-线框图.png）|Agent|用户 / 机构|web-app/assets/references/；2026.11.23 起视觉上被 discourse.org 设计取代，仅作历史记录|
|设计经验文档（wokine.com / danielspatzek.com）|Agent|用户 / 机构|web-app/docs/design/参考网站设计经验.md；2026.11.21；2026.11.23 起视觉上被 discourse.org 设计取代，仅作历史记录|
|discourse.org 采集数据（截图 / CSS / 字体 / 图标）|Agent|用户 / 机构|D:\Blog\copycat\www.discourse.org；2026.11.23|
|静态 Demo（6 页 + 样式 + 脚本 + 截图）|Agent|用户 / 机构|已于 2026.11.23 删除；仅存于 D:\\Blog\\backups\\web-app-demo-20261123.zip|
|本地完整应用源码（Next.js 15 + React 19 + TypeScript + Tailwind）|Agent|用户 / 机构|web-app/（app/、components/、lib/、scripts/）；2026.11.23|
|运行说明与账号|Agent|用户 / 机构|web-app/README.md（npm run dev；管理员 admin / abc123）；2026.11.23|
|端到端自检脚本与测试素材|Agent|用户 / 机构|web-app/scripts/e2e-check.mjs、web-app/scripts/fixtures/；2026.11.23|
|界面截图（桌面 + 移动 14 张）|Agent|用户 / 机构|web-app/screens/app-*.png；2026.11.23|
|首页环形卡片（WebGL2 两趟着色器：lib/ring/shaders.ts、lib/ring/engine.ts、components/RingCards.tsx）与自检截图 5 张|Agent|用户 / 机构|web-app/ 相应路径与 web-app/screens/ring4-*.png；2026.11.24；已发布到公网 47.93.131.117|
|首页第一屏 ShapeWaves 背景（lib/vgpu.ts 自写 WebGPU 封装、components/ShapeWaves.tsx、components/shape-waves.css）与自检截图 3 张|Agent|用户 / 机构|web-app/ 相应路径与 web-app/screens/app-hero-waves-*.png；2026.11.24；已发布到公网 47.93.131.117|
|后续内容更新与维护|待确认|待确认|待确认|



