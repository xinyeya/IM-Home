# imHome 轻量级即时通讯系统

imHome 是一款专为小微服务器打造的极简即时通讯工具，包含**响应式聊天室**与**独立的管理后台**。为了节省服务器空间，该系统剔除了语音、大文件等高耗能功能，并且内置了基于 `node-cron` 的文件定期自动清理机制。

## 🎯 核心特性

- **极致轻量**：仅支持文字和图片发送，没有多余的富媒体功能，图片默认存储在本地并会自动定期清理（默认 7 天）。
- **聊天室机制**：支持多个聊天室隔离。提供默认的“公共聊天室”，并且管理员可以在后台创建“私密聊天室”（指定特定用户才可见）。
- **全平台兼容**：前端基于 `uni-app` 开发，默认提供高度响应式的 H5 版本，PC 端表现如桌面应用，移动端则自动铺满。
- **简易后台**：基于 Node.js + Layui 的服务端渲染后台（SSR），管理员可在后台直接增删用户、管理聊天室并分配权限。
- **免密体验支持**：自带本地内存数据库模拟（MemoryStore）兜底方案，在未安装 MongoDB 的环境下依然可以直接启动体验。

---

## 🛠 技术架构

### 后端 (Backend)
- **框架**: Node.js + Express
- **实时通讯**: Socket.io
- **数据库**: MongoDB + Mongoose (并自带 fallback 的内存模拟存储)
- **后台页面**: EJS (模板引擎) + Layui + jQuery (经典前后端不分离架构)
- **定时任务**: node-cron (自动清理过期图片与消息)
- **文件上传**: Multer

### 前端 (Frontend)
- **框架**: Vue 2 + uni-app
- **实时通讯**: socket.io-client
- **UI 风格**: 仿微信响应式聊天室界面

---

## 📂 项目结构

```text
imHome/
├── backend/                  # 服务端及后台管理
│   ├── config/               # 数据库及环境配置
│   ├── models/               # Mongoose 数据模型 (User, Room, Message)
│   ├── public/               # 静态资源 (图片上传目录 public/uploads)
│   ├── routes/               # API 路由与后台页面路由
│   ├── views/                # EJS 模板 (Layui 后台界面)
│   ├── cron.js               # 定时清理任务
│   ├── memoryStore.js        # 无 MongoDB 时的内存数据库兜底方案
│   ├── seed.js               # 数据库初始化种子文件 (生成默认账号)
│   └── server.js             # 服务端入口
│
├── frontend/                 # uni-app 前端
│   ├── src/
│   │   ├── pages/            # 页面 (index 聊天室，login 登录页)
│   │   ├── static/           # 静态图片资源
│   │   ├── App.vue           # 根组件
│   │   └── main.js           # 前端入口
│   └── package.json          
│
├── package.json              # 根目录聚合脚本
└── README.md                 # 项目文档
```

---

## 🚀 快速启动

### 环境要求
- Node.js (>= 14)
- (可选) MongoDB (如果未安装，后端会自动启用 `MemoryStore` 内存模式)

### 1. 安装依赖

进入项目根目录，一键安装所有依赖：
```bash
npm install
```

### 2. 启动服务

在根目录执行以下命令，将同时启动 `backend` 和 `frontend` 服务：
```bash
npm run dev
```

*若需分别启动：*
- 后端：`cd backend && npm install && npm run dev` (默认端口 3000)
- 前端：`cd frontend && npm install && npm run serve` (默认端口 8080)

### 3. 访问体验

- **聊天室 (前端)**: http://localhost:8080
- **管理后台 (后端)**: http://localhost:3000/admin

---

## 🔑 默认体验账号

系统在初次启动（或内存模式）时，会自动生成以下账号（密码均为 `123456`）：

| 用户名 | 角色 | 权限说明 |
| --- | --- | --- |
| `admin` | **管理员** | 可登录后台，管理用户与聊天室。**无法用于聊天室。** |
| `demo` | **普通用户** | 仅限登录前端聊天室。 |
| `test1` | **普通用户** | 仅限登录前端聊天室。 |
| `test2` | **普通用户** | 仅限登录前端聊天室。 |
| `test3` | **普通用户** | 仅限登录前端聊天室。 |

> **提示：** 可以在不同的浏览器（或无痕模式）中分别登录 `demo` 和 `test1`，来测试实时聊天与私密聊天室的功能。

---

## ⚙️ 生产环境部署指南

### 1. 端口开放要求 (安全组/防火墙)
在部署前，请确保服务器的安全组或防火墙已经放行了以下端口：
- **`3005`**: 后端 API 与 Socket.io 服务的默认运行端口（必须放行，供前端建立连接）。
- **`80` / `443`**: 如果使用 Nginx 部署前端静态页面，请放行标准的 Web 端口。
- *(内部通信)* `27017`: MongoDB 默认端口（仅内网互通，**不要**对外网开放以保安全）。

### 2. 前端 (H5) 打包与配置
前端是纯静态文件，只需要在本地编译后上传至服务器即可。
1. **修改配置文件**：打开 `frontend/src/config.js`，将 `baseURL` 修改为你云服务器公网 IP 与端口（或绑定的域名）。
   ```javascript
   const config = {
     // 修改为你服务器后端的实际 IP 或域名，例如：
     baseURL: 'http://127.0.0.1:3005'
   };
   export default config;
   ```
2. **执行打包命令**：
   在 `frontend/` 目录下执行：
   ```bash
   npm run build:h5
   ```
3. **上传服务器**：将编译后生成的 `frontend/dist/build/h5` 文件夹内所有内容上传至服务器（通常放置于 Nginx 的网站根目录下，如 `/var/www/html`）。

### 3. 后端服务部署
后端是 Node.js 应用程序，源码必须放置于服务器上运行。
1. **安装 MongoDB**：在服务器上安装并启动 MongoDB（如果无法安装，后端支持降级使用内存数据库，数据在重启后会丢失）。
2. **上传代码并安装依赖**：将 `backend/` 目录上传至服务器（**不包含 node_modules**），然后进入目录执行：
   ```bash
   npm install
   ```
3. **管理后台服务进程**：
   后端内置了 PM2 的 `ecosystem.config.js` 配置文件。你只需在 `backend/` 目录下通过 npm 脚本来管理生命周期：
   - 首次启动：`npm start`  (服务将在后台运行于 3005 端口)
   - 重启服务：`npm run restart` (当更新了后端代码后使用)
   - 停止服务：`npm run stop`
   - 彻底移除：`npm run delete`

### 4. Nginx 配置 (反向代理 / 可选)
如果你的前端由 Nginx 代理，请确保在 Nginx 配置中加入对 Socket.io WebSocket 长连接的支持（放行 `Upgrade` 头）：
```nginx
location /socket.io/ {
    proxy_pass http://localhost:3005;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "Upgrade";
    proxy_set_header Host $host;
}
```

---

## 🧹 关于自动清理机制

为了防止服务器磁盘空间耗尽，后端在 `backend/cron.js` 中配置了定时任务，基于 `node-cron`，默认在每天凌晨 `03:00` 自动执行：
- 扫描数据库中的图片类型的消息记录。
- 将创建时间早于 **7 天前** 的记录从数据库删除。
- 同步删除 `public/uploads/` 目录下对应的物理图片文件。