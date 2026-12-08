/**
 * PM2 配置（服务器上用）。
 * 用法：pm2 startOrReload ecosystem.config.cjs --update-env && pm2 save
 * 说明：单实例运行（JSON 文件库不适合多实例）；内存超限自动重启。
 */
module.exports = {
  apps: [
    {
      name: 'community-projects',
      cwd: '/var/www/community-projects', // ← 改成服务器上的实际部署目录
      script: 'npm',
      args: 'start -- -p 3000',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      max_memory_restart: '512M',
      out_file: '/var/log/community-projects-out.log',
      error_file: '/var/log/community-projects-error.log',
      merge_logs: true,
      time: true,
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        DATA_DIR: '/var/www/community-projects/data',
        STORAGE_DIR: '/var/www/community-projects/storage',
        // COOKIE_SECURE 不再固定写死：留空时 lib/auth.ts 的 wantsSecure() 按 Nginx 转发的
        // x-forwarded-proto 自动判断——HTTPS 下给 cookie 加 Secure，HTTP 下不加，
        // 两种访问都不会出现"登录接口 200 但刷新就掉线"（2026.11.23 线上事故就是误设 'true' 导致）。
        // 只有在明确想强制开关时才设置：'true' 强制加 Secure、'false' 强制不加。
      },
    },
  ],
};
