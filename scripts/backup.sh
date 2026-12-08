#!/usr/bin/env bash
# 备份 data/ 与 storage/（建议服务器 crontab 每天执行一次）
# 用法：APP_DIR=/var/www/community-projects KEEP=14 bash scripts/backup.sh
# crontab 示例（每天凌晨 3 点）：
#   0 3 * * * APP_DIR=/var/www/community-projects bash /var/www/community-projects/scripts/backup.sh >> /var/log/community-backup.log 2>&1
set -euo pipefail

APP_DIR=${APP_DIR:-/var/www/community-projects}
KEEP=${KEEP:-14}
OUT_DIR="$APP_DIR/backups"
TS=$(date +%Y%m%d-%H%M%S)

mkdir -p "$OUT_DIR"
tar -czf "$OUT_DIR/data-storage-$TS.tar.gz" -C "$APP_DIR" data storage

# 只保留最近 KEEP 份
ls -1t "$OUT_DIR"/data-storage-*.tar.gz | tail -n +$((KEEP + 1)) | xargs -r rm -f

echo "备份完成：$OUT_DIR/data-storage-$TS.tar.gz"
du -sh "$OUT_DIR"
