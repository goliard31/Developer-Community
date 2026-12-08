# 部署手册（社区项目站 · 本地完整应用）

适用对象：把这台电脑上的 Next.js 应用发布到一台云服务器，让其他人通过域名/网址访问。

方案选型：**一台常开云服务器 + Nginx 反代 + PM2 守护进程**。改动最小、上传的文件直接落在服务器磁盘上，
和本地运行的逻辑完全一致。Railway / Vercel 这类平台要么需要持久卷，要么需要把存储换成 Blob 服务，
改动更大，等以后真要上云再迁。

> 备案提醒（重要）：阿里云/腾讯云等**中国内地地域**的服务器，即使只用 IP 对外提供网站服务也需要 ICP 备案，
> 未备案成功前不允许开通网站访问（阿里云官方说明）。所以要么先买域名并走备案（约 7–20 个工作日），
> 要么直接选**香港/海外地域**免备案。买服务器时确认清楚地域。

---

## 1. 服务器要求

| 项目 | 最低 | 说明 |
| --- | --- | --- |
| CPU / 内存 | 2 核 2G | 跑 `next start` 够用；**不要在服务器上构建**，构建放本地 |
| 系统盘 | 40G | 系统 + Node 约 3G，`node_modules` + `.next` 约 6–8G，其余给数据 |
| 带宽 | 3M（约 375KB/s） | 文字、图片、代码够；视频是瓶颈（50MB 约 2 分钟下完） |
| 系统 | Ubuntu 22.04 / Debian 12 | 其他系统请自行对应替换命令 |
| 端口 | 22 / 80 / 443 | 安全组和防火墙都只放这三个 |

数据会持续增长（上传的视频最大 2GB/个）。视频多了之后建议把 `storage` 迁到阿里云 OSS + CDN，
数据库从 `data/db.json` 迁到 SQLite/Postgres（代码里数据目录已用环境变量隔开，迁移时只换 `lib/db.ts` 和 `lib/storage.ts` 两处实现）。

---

## 2. 服务器一次性初始化

把仓库里的 `scripts/deploy-init.sh` 传到服务器执行（会安装 Node 22、加 2G swap、装 PM2、配防火墙）：

```bash
# 在服务器上
apt-get update && apt-get install -y rsync
scp -r scripts root@你的服务器IP:/root/scripts
APP_DIR=/var/www/community-projects bash /root/scripts/deploy-init.sh
```

脚本做了 5 件事：

1. 安装基础工具（curl、rsync、nginx）
2. 安装 Node.js 22（`next` 需要 20+，推荐 22 LTS）
3. 创建 2G swap——2G 内存的机器没有 swap，上传大文件或并发高时容易被 OOM kill
4. 全局安装 PM2
5. ufw 防火墙只放行 22 / 80 / 443（用云服务器的话**还要在控制台安全组**放行，两处都要）

---

## 3. 首次发布（在你自己电脑上执行）

```bash
cd D:\Blog\web-app

# 1) 本地构建（2 核 2G 服务器构建容易 OOM，所以放本地）
npm run build

# 2) 同步 + 服务器装依赖 + PM2 启动
SERVER=root@你的服务器IP bash scripts/publish.sh
```

`publish.sh` 做的事：测试连通性 → `next build` → 同步代码（**排除** `node_modules`、`.next/cache`、`data`、`storage`、`demo`、`screens`，所以服务器上已有的数据和上传文件不会被覆盖/删除）→ 服务器 `npm install --omit=dev` → `pm2 startOrReload ecosystem.config.cjs` → 本机健康检查。

两种登录方式（脚本自动判断）：

| 方式 | 用法 | 说明 |
| --- | --- | --- |
| 密钥（推荐） | `SERVER=root@IP bash scripts/publish.sh` | 提前把公钥加到服务器 `~/.ssh/authorized_keys` |
| 密码 | `SERVER=root@IP SSH_PASSWORD= root密码 bash scripts/publish.sh` | 脚本借 `SSH_ASKPASS` 非交互输入，不会卡在密码提示 |

代码同步优先用 `rsync`；Windows 的 Git Bash 默认没有 rsync，脚本会自动降级为 **tar over ssh** 流式传输，无需额外安装。

发布完先验证：`curl -I http://你的服务器IP/`，看到 `200` 就说明通了。

---

## 4. Nginx 反向代理

```bash
# 服务器上
cp deploy/nginx.conf /etc/nginx/conf.d/community-projects.conf
sed -i 's/example.com/你的域名/' /etc/nginx/conf.d/community-projects.conf
nginx -t && systemctl reload nginx
```

模板里三个关键点：

- `client_max_body_size 2g;`：和 `next.config.mjs` 的上传上限一致，Nginx 不放大文件会被 413 拒绝
- `proxy_read_timeout 300s;`：大文件上传、长视频读取不会被超时切断
- `proxy_request_buffering off;`：上传边传边写，不在 Nginx 里缓冲整个文件

### 绑定域名（三步：DNS → 备案 → 改 Nginx）

**第 1 步：DNS 解析指向服务器**

在域名注册商后台（买域名的那家）或阿里云「云解析 DNS」里加两条 A 记录：

| 主机记录 | 记录类型 | 值 | TTL |
| --- | --- | --- | --- |
| `@` | A | `47.93.131.117` | 600 |
| `www` | A | `47.93.131.117` | 600 |

验证（自己电脑上）：`nslookup 你的域名` 应返回 `47.93.131.117`；生效前会是 NXDOMAIN。
解析生效只代表"域名指向了服务器"，**大陆服务器还必须备案才能对外提供网站访问**。

**第 2 步：ICP 备案（大陆服务器强制）**

服务器地域是 `cn-beijing`（大陆），按《互联网信息服务管理办法》必须完成 ICP 备案，
未备案的域名会被接入商拦截 80/443，域名绑好了也打不开。备案期间可继续用 IP 访问。

前置条件（先确认，不满足要先处理）：

- 域名已完成实名认证，且后缀在工信部可备案列表内（本项目域名 `kskblzdjd.homes` 的 `.homes` 在列表内，可以备案）
- ECS 实例必须是**包年包月**且**剩余时长 ≥ 3 个月**（含续费），且已购买公网带宽；**按量付费实例不能备案**，需先转换计费方式

**按量付费转包年包月（本项目 2026.11.23 实际遇到）**：控制台 → ECS → 实例 → 点实例 ID 进详情页 → **全部操作 → 按量付费转包年包月** → 购买时长选 **1 年**（≥3 个月即可，1 年单价更低且省得续费）→ 挂载的按量数据盘建议一并转 → 开自动续费 → 支付。
前提：非停售规格、非抢占式实例、无未支付订单、未设自动释放时间、实例运行中或已停止。转换**不改变公网 IP、不丢数据**，Nginx / PM2 / DNS 都不用动；但转换后不支持 5 天无理由退款。若实例是**抢占式**则不能转换，只能新建包年包月实例再迁移（打包 `data/`、`storage/` 拷贝 + 重跑 `publish.sh`）。每个 ECS 实例可申请 **5 个备案服务号**，备案成功后该服务号作废、不可复用。

流程：阿里云控制台 → 备案 → 申请备案服务号（12 位）→ 填主体信息（个人：身份证 + 手机号；企业：营业执照 + 法人信息）→ 填网站信息（网站名 / 域名 / 网站内容）→ 下载《网站备案信息真实性核验单》签字并上传，或用阿里云 APP 做人脸核验 → 提交 → 通管局审核（一般 7~20 个工作日）→ 通过后在网站首页页脚展示备案号 → 30 日内再做公安网备案。

**第 3 步：备案通过后改 Nginx（Agent 执行）**

```bash
# 服务器上
sed -i 's/47.93.131.117/你的域名/g' /etc/nginx/conf.d/community-projects.conf
nginx -t && systemctl reload nginx
```

同时把 `ecosystem.config.cjs` 的 `COOKIE_SECURE` 改成 `'true'` 并 `pm2 delete` + `pm2 start ecosystem.config.cjs` + `pm2 save`
（`pm2 restart --update-env` 不刷新已存进程的环境变量，必须 delete + start）。

### HTTPS（有域名且备案通过后）

```bash
mkdir -p /etc/nginx/ssl/你的域名
apt-get install -y acme.sh
acme.sh --issue -d 你的域名 --webroot /var/www/html
acme.sh --install-cert -d 你的域名 \
  --key-file       /etc/nginx/ssl/你的域名/privkey.pem \
  --fullchain-file /etc/nginx/ssl/你的域名/fullchain.pem \
  --reloadcmd     "systemctl reload nginx"
# 证书已自动续期；最后打开 deploy/nginx.conf 里注释掉的 443 段与 http→https 跳转，nginx -t && systemctl reload nginx
```

> 顺序要求：先完成 DNS 指向 → 备案通过 → 再签证书（HTTP-01 验证要求域名已解析到本机且 80 可访问）。
> HTTPS 下 `lib/auth.ts` 的 `wantsSecure()` 会按 Nginx 转发的 `x-forwarded-proto` **自动**给 cookie 加 `Secure`，
> 所以不需要（也不应该）再把 `COOKIE_SECURE` 写死成 `true`——本项目曾因 HTTPS 未上线就把该值设成 true
> 导致浏览器直接丢弃 cookie、登录"看起来成功但刷新就掉线"（2026.11.23 线上事故）。

### 备案没下来、又想先用 HTTPS 看效果：给服务器 IP 签证书（2026.11.24 实操）

首页第一屏的 ShapeWaves 背景依赖 **WebGPU，而 WebGPU 只在「安全上下文」开放（HTTPS 或 localhost）**。
`http://IP` 访问时 `navigator.gpu` 根本不存在，页面会按设计走紫色渐变兜底——这不是 bug。
如果域名还没备案，可以给 **IP** 签一张证书，让 `https://IP` 成为合法 HTTPS：

```bash
# acme.sh 官网脚本与 raw.githubusercontent.com 在大陆 ECS 上常被 reset，github.com 通，改用 git 装
git clone --depth 1 https://github.com/acmesh-official/acme.sh.git /root/acme.sh-src
cd /root/acme.sh-src && ./acme.sh --install --home /root/.acme.sh --accountemail 你的邮箱   # 自带 cron 自动续期
# 域名证书：走 TLS-ALPN-01（443 验证），能绕开 80 端口的备案拦截
/root/.acme.sh/acme.sh --issue -d 你的域名 -d www.你的域名 --alpn --server letsencrypt
# IP 证书：必须显式指定 shortlived（默认 profile 拒绝 IP 标识），且 IP 证书是短效的（约 3 天，靠 cron 续）
/root/.acme.sh/acme.sh --issue -d 47.93.131.117 --webroot /var/www/acme --server letsencrypt --certificate-profile shortlived
/root/.acme.sh/acme.sh --install-cert -d 47.93.131.117 --ecc \
  --key-file /etc/nginx/ssl/ip.key --fullchain-file /etc/nginx/ssl/ip.fullchain.cer \
  --reloadcmd "systemctl reload nginx"
```

要点与坑（全部实测）：

| 事实 | 说明 |
| --- | --- |
| 未备案域名在大陆 ECS 上 **80 和 443 都被阿里云拦** | 80 返回 403 `Server: Beaver` + 标题 `Non-compliance ICP Filing`（请求没到我们的 nginx）；443 一开始能通，正式配好约 10 分钟后也开始 reset 连接 |
| IP 地址不受此限制 | `http://IP` 与 `https://IP` 始终可用，所以先用 IP 证书顶上是唯一可行的临时方案 |
| IP 证书必须 `--certificate-profile shortlived` | 不写会报 `rejectedIdentifier: Default profile does not permit IP address identifiers`；写 `shortterm` 会报 `invalidProfile`（Let's Encrypt 实际只有 classic / shortlived / tlsserver） |
| nginx 1.24.0 不认 `http2 on;` | 那是 1.25.1+ 的写法，1.24 必须写 `listen 443 ssl http2;`，否则 `nginx -t` 报 `unknown directive "http2"` |
| 两个 443 server 块 | 一个 `server_name 47.93.131.117`（IP 证书）、一个 `server_name 你的域名 www.你的域名`（域名证书）；80 server 继续放行 IP 访问 |
| 都别忘了 `proxy_set_header X-Forwarded-Proto $scheme;` | cookie 是否加 `Secure` 全靠它判断 |

实测结果（2026.11.24）：`https://47.93.131.117` 下 `isSecureContext=true`、`navigator.gpu` 存在、
`data-ready=true`、登录后 cookie 为 `Secure; HttpOnly; SameSite=lax`；`http://47.93.131.117` 下
cookie 不带 `Secure`，两种访问都能正常登录不甩客。

---

## 5. 环境变量

统一放在 `ecosystem.config.cjs` 的 `env` 段（`pm2 startOrReload --update-env` 生效）：

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `NODE_ENV` | 开发时为 development | 生产必须 `production` |
| `PORT` | 3000 | Next 监听端口，Nginx 反代到它 |
| `DATA_DIR` | `<项目>/data` | `db.json`（用户/会话/项目元数据）所在目录 |
| `STORAGE_DIR` | `<项目>/storage` | 上传文件根目录（下面是 `projects/<项目id>/…`） |
| `COOKIE_SECURE` | 不设（自动） | 只是**强制开关**：不设时按 Nginx 转发的 `x-forwarded-proto` 自动判断（HTTPS 加 `Secure`、HTTP 不加）；设 `'true'` 会在 http:// 下被浏览器丢 cookie 导致"能登录但刷新掉线"，设 `'false'` 则 HTTPS 下也不加 Secure（不推荐） |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | admin / abc123 | `npm run seed:admin` 种子的账号口令，**上线前必须改** |

---

## 6. 备份与恢复

```bash
# 服务器上加一个每天凌晨 3 点的定时任务
crontab -e
# 0 3 * * * APP_DIR=/var/www/community-projects bash /var/www/community-projects/scripts/backup.sh >> /var/log/community-backup.log 2>&1
```

备份内容 = `data/`（db.json）+ `storage/`（所有上传文件），输出到 `<APP_DIR>/backups/`，默认保留 14 份。

恢复：停服务 → 解压覆盖 `data/`、`storage/` → 起服务。

```bash
pm2 stop community-projects
tar -xzf backups/data-storage-YYYYMMDD-HHMMSS.tar.gz -C /var/www/community-projects
pm2 start community-projects
```

> 更稳妥的做法：让 backup.sh 每天把 tar 包再 scp/rsync 一份到你本地电脑或 OSS。
> 云盘坏了 + 没异地备份 = 数据全丢，别赌。

---

## 7. 升级流程

改代码 → 本地 `npm run build` → `bash scripts/publish.sh`（会构建、同步、`pm2 startOrReload`）→
`pm2 logs community-projects --lines 50` 看一眼有没有报错。

改依赖（package.json 变了）也会走同一条路，因为 `publish.sh` 在服务器上执行了 `npm install --omit=dev`。

### 在服务器上重跑端到端自检

```bash
ssh -i ~/.ssh/aliyun_ecs root@47.93.131.117 \
  'cd /var/www/community-projects && BASE_URL=http://127.0.0.1:3000 DATA_DIR=/var/www/community-projects/data node scripts/e2e-detail.mjs'
```

- **必须先 `cd /var/www/community-projects`**：`e2e-*.mjs` 用 `process.cwd()` 解析 `scripts/fixtures`，在 `/root` 下跑会报 `Cannot find module '/root/scripts/e2e-detail.mjs'`。
- 三个脚本按顺序：`e2e-check.mjs`（注册/登录/上传/浏览/管理）→ `e2e-editing.mjs`（封面/标签/追加文件/README 渲染）→ `e2e-detail.mjs`（详情页文档站三栏/跳转/讲解视频/代码块/删除文件/权限）。
- 自检会新建再删除项目与探针用户，跑完如需演示数据，重新执行 `node scripts/seed-demo-editing.mjs http://47.93.131.117`。

---

## 8. 上线前安全清单（按顺序做）

1. **改管理员口令**：服务器上 `ADMIN_PASSWORD=你的强密码 npm run seed:admin`，然后用新口令登录一次确认，删掉测试账号
2. `COOKIE_SECURE=true`（HTTPS 之后）
3. 安全组 + ufw 只开 22/80/443；22 端口建议改成密钥登录、禁用密码登录
4. 确认 `.env`、`data/`、`storage/` 都在 `.gitignore` 里（已经是了），不要把口令散列提交到公开仓库
5. 评估两件事（当前是"全站公开"）：
   - 上传内容是否要"仅登录可见"（现在是任何人可看）
   - 注册是否要加验证码/限流（现在是开放注册，任何人都能注册上传）
6. 视频多起来之后：storage 迁 OSS + CDN，否则 3M 带宽会被视频占满

---

## 9. 常见问题

| 现象 | 原因 / 处理 |
| --- | --- |
| 上传大文件报 413 | Nginx `client_max_body_size` 太小，确认已设 2g 并 `nginx -t` 通过 |
| 上传到一半断开 | `proxy_read_timeout` 太小，或带宽不够；模板已设 300s |
| 进程莫名重启 | 内存超限（PM2 `max_memory_restart: 512M`）或被系统 OOM kill，`dmesg \| grep -i oom`；确认 swap 已开 |
| 页面 502 | Next 没起来：`pm2 logs community-projects --lines 100` 看报错；端口是否被占 `ss -ltnp \| grep 3000` |
| 改了代码没生效 | 忘了 `npm run build` 或 `publish.sh` 没跑完；`.next/cache` 不同步是正常的 |
| 登录后刷新又掉登录 | cookie 没带上：`COOKIE_SECURE=true` 但跑在 http 上会这样，本地测试时删掉该变量 |
| 域名打不开、IP 能打开 | 三种可能：① DNS 没加 A 记录（`nslookup 你的域名` 看不到服务器 IP）；② 域名在大陆服务器上但没备案，被接入商拦截，需先完成 ICP 备案；③ 安全组没放行 80/443 |
| `nslookup` 返回 NXDOMAIN | 记录还没加或还没生效，等 TTL（10 分钟）后再查；确认加的是 `@` 和 `www` 两条 |
| 备案时选不到服务器 / 没有申请按钮 | ECS 是**按量付费**或包年包月不足 3 个月，或无公网带宽；按量付费需转包年包月并买 3 个月以上才能申请备案服务号 |

---

## 10. 这份部署方案没有做的事

- 没有上 HTTPS（需要域名 + 备案，或香港/海外服务器 + 域名）
- 没有换数据库（仍是 `data/db.json`，单实例够用；多实例/高并发请迁 SQLite/Postgres）
- 没有接对象存储（视频量大了再接 OSS/CDN）
- 没有 CI/CD（目前是本地构建 + rsync 手工发布，一个人维护够用）
