#!/usr/bin/env bash
# 服务器一次性初始化：Node 22 + 2G swap + PM2 + 防火墙
# 适用：Ubuntu 22.04 / Debian 12（root 或 sudo）
# 用法：APP_DIR=/var/www/community-projects bash scripts/deploy-init.sh
set -euo pipefail

APP_DIR=${APP_DIR:-/var/www/community-projects}

if [ "$(id -u)" -ne 0 ]; then
  echo "请用 root 运行（或自行去掉 sudo 相关命令）"
  exit 1
fi

echo "==> 1/5 安装基础工具"
apt-get update -y
apt-get install -y curl ca-certificates rsync nginx

echo "==> 2/5 安装 Node.js 22"
if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
node -v
npm -v

echo "==> 3/5 配置 2G swap（2 核 2G 小机器必备，防构建/上传时 OOM）"
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  free -h
else
  echo "swapfile 已存在，跳过"
fi

echo "==> 4/5 全局安装 PM2"
npm install -g pm2

echo "==> 5/5 防火墙只开放 22 / 80 / 443"
if command -v ufw >/dev/null 2>&1; then
  ufw allow OpenSSH
  ufw allow 'Nginx Full'
  ufw --force enable
  ufw status
else
  echo "未安装 ufw，跳过（如用阿里云/腾讯云，请在控制台安全组里只放行 22/80/443）"
fi

mkdir -p "$APP_DIR"
echo "完成。下一步：在你自己电脑上执行 scripts/publish.sh 首次发布。"
echo "提示：阿里云/腾讯云等还需在控制台安全组放行 80/443，光靠 ufw 不够。"
