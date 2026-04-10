module.exports = {
  apps: [
    {
      name: "imHome-backend",
      script: "./server.js",
      instances: 1, // 对于简单的单实例应用，1就够了
      autorestart: true, // 崩溃后自动重启
      watch: false, // 生产环境不要开启 watch，否则上传图片也会重启
      max_memory_restart: "500M", // 内存超出 500M 时自动重启
      env: {
        NODE_ENV: "development",
      },
      env_production: {
        NODE_ENV: "production",
        // 如果你的服务器没有装 MongoDB 想要强行走内存模式，可以取消下面的注释
        // USE_MEMORY_DB: "1" 
      }
    }
  ]
};