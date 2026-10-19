module.exports = {
  apps: [
    {
      name: "discicheck",
      script: "server/server.js",
      cwd: "./",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "600M",
      env: {
        NODE_ENV: "production",
        PORT: 3001,
      },
    },
  ],
};
