#!/usr/bin/env bash
# 在你自己电脑上运行（Git Bash / MSYS / WSL）：
#   本地构建 → 同步代码到服务器 → 服务器安装依赖 → PM2 重载
# 用法：
#   SERVER=root@1.2.3.4 bash scripts/publish.sh
#   （密码登录时另加 SSH_PASSWORD=你的root密码；推荐先用密钥登录，见 docs/DEPLOY.md）
# 说明：
#   - 不在服务器上执行 next build（2 核 2G 构建峰值约 1G+，容易 OOM）
#   - data/ 与 storage/ 被排除，不会被覆盖或删除
set -euo pipefail

SERVER=${SERVER:?请设置 SERVER，例如 root@1.2.3.4}
APP_DIR=${APP_DIR:-/var/www/community-projects}
SSH_PORT=${SSH_PORT:-22}
SSH_KEY=${SSH_KEY:-}   # 私钥路径，如 ~/.ssh/aliyun_ecs；留空则用默认身份

cd "$(dirname "$0")/.."

# ---- SSH 连接方式：密钥（默认）或 SSH_PASSWORD 密码（借助 SSH_ASKPASS 非交互输入）----
ASKPASS=""
if [ -n "${SSH_PASSWORD:-}" ]; then
  ASKPASS="$(mktemp)"
  printf '#!/bin/sh\nprintf "%%s\\n" "$SSH_PASSWORD"\n' > "$ASKPASS"
  chmod +x "$ASKPASS"
  export SSH_ASKPASS="$ASKPASS" SSH_ASKPASS_REQUIRE=force DISPLAY="${DISPLAY:-:0}"
  echo "==> 使用密码登录（临时 askpass：$ASKPASS）"
fi
SSH_OPTS="-o StrictHostKeyChecking=accept-new -o ConnectTimeout=15"
[ -n "$SSH_KEY" ] && SSH_OPTS="$SSH_OPTS -i $SSH_KEY"
RSH="ssh $SSH_OPTS -p $SSH_PORT $SERVER"
cleanup() { [ -n "$ASKPASS" ] && rm -f "$ASKPASS" || true; }
trap cleanup EXIT

echo "==> 0/4 测试服务器连通性"
$RSH "echo connected: \$(hostname) \$(. /etc/os-release 2>/dev/null && echo \$PRETTY_NAME)"

echo "==> 1/4 本地构建"
npm run build

echo "==> 2/4 同步代码到 $SERVER:$APP_DIR"
$RSH "mkdir -p $APP_DIR"
if command -v rsync >/dev/null 2>&1; then
  rsync -az --delete \
    -e "ssh $SSH_OPTS -p $SSH_PORT" \
    --exclude node_modules --exclude .next/cache --exclude data --exclude storage \
    --exclude backups --exclude demo --exclude screens --exclude copycat --exclude .git \
    ./ "$SERVER:$APP_DIR/"
else
  # 没有 rsync（Windows 常见）：用 tar 走 ssh 流式传输，排除项与上面一致
  echo "（未检测到 rsync，改用 tar over ssh）"
  tar -czf - \
    --exclude=./node_modules --exclude=./.next/cache --exclude=./data --exclude=./storage \
    --exclude=./backups --exclude=./demo --exclude=./screens --exclude=./copycat --exclude=./.git \
    . | $RSH "tar -xzf - -C $APP_DIR"
fi

echo "==> 3/4 服务器安装依赖并启动/重载 PM2"
$RSH "cd $APP_DIR && npm install --omit=dev && (pm2 startOrReload ecosystem.config.cjs --update-env || pm2 start ecosystem.config.cjs) && pm2 save"

echo "==> 4/4 健康检查"
sleep 3
$RSH "curl -s -o /dev/null -w 'local http=%{http_code}\\n' http://127.0.0.1:3000/ || true"

echo "完成。查看日志：ssh -p $SSH_PORT $SERVER 'pm2 logs community-projects --lines 50'"
