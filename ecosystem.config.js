/** PM2: website on port 3001
 *  VPS: pnpm build && pm2 start ecosystem.config.js
 */
module.exports = {
  apps: [
    {
      name: "bazarify-marketplace-website",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3001",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        PORT: 3001,
      },
    },
  ],
};
