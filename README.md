# 🍊 orange-deno-server

基于 **Deno + Hono** 的轻量级 Web 服务框架。支持自动路由注册、模块化 router+service 分层、数据库可开关状态、统一响应格式。

## ✨ 功能特性

- 🚀 **Deno 原生** — 基于 Deno 运行时，无需 Node.js
- 🏗️ **Hono 框架** — 轻量、高性能的 Web 框架
- 📦 **自动路由注册** — 新建模块目录即用，无需配置
- 🔀 **Router + Service 分层** — 路由只处理 HTTP，业务逻辑在 service
- 🗄️ **数据库可开关** — 支持 API 动态开启/关闭，配置项一行控制
- 📋 **统一响应格式** — 标准化 `{ code, message, data, timestamp }`
- 📝 **中文注释和日志** — 全部中文注释，日志带时间戳和 emoji
- 🔄 **优雅关闭** — 信号监听，安全释放资源

## 📁 项目结构

```
orange-deno-server/
├── main.ts                     # 应用入口
├── deno.json                   # Deno 配置（任务与依赖）
├── README.md
├── src/
│   ├── config/
│   │   └── index.ts            # 应用配置（硬编码，无需环境变量）
│   │
│   ├── core/
│   │   ├── app.ts              # Hono 应用初始化（中间件 + 路由注册）
│   │   ├── errors.ts           # 自定义错误类
│   │   ├── logger.ts           # 日志工具（带时间戳和级别）
│   │   ├── module-loader.ts    # 模块路由自动扫描注册
│   │   └── response.ts         # 统一响应格式工具
│   │
│   ├── database/
│   │   └── client.ts           # 数据库客户端（开/关/状态查询）
│   │
│   └── modules/
│       ├── user/
│       │   ├── router.ts       # 用户路由
│       │   └── service.ts      # 用户业务逻辑
│       ├── auth/
│       │   ├── router.ts       # 认证路由
│       │   └── service.ts      # 认证业务逻辑（token 管理）
│       └── system/
│           ├── router.ts       # 系统管理路由
│           └── service.ts      # 系统管理业务逻辑
```

## 🚀 快速开始

### 环境要求

- [Deno](https://deno.com/) >= 2.0

### 安装与运行

```bash
# 1. 克隆项目
git clone https://github.com/Orange-Git-Coder/orange-deno-server.git
cd orange-deno-server

# 2. 启动开发服务器（热重载）
deno task dev

# 3. 启动生产服务器
deno task start
```

服务默认运行在 `http://0.0.0.0:3000`

### 配置说明

所有配置在 `src/config/index.ts` 中直接修改，无需环境变量：

```ts
server: { port: 3000, host: "0.0.0.0" },
database: {
    enabled: false,  // 改为 true 开启数据库
    host: "localhost",
    port: 3306,
    database: "orange_koa",
    username: "root",
    password: "123456",
    logging: false,
},
app: { name: "orange-koa-server", env: "development", debug: true },
```

## 📦 自动路由注册

新增模块无需修改任何配置文件，只需在 `src/modules/` 下创建目录：

```
src/modules/
└── order/              ← 创建新模块
    ├── router.ts       ← export default new Hono()
    └── service.ts      ← 业务逻辑
```

启动时自动扫描并注册到 `/api/order`，日志输出：`✅ 自动注册模块路由: /api/order`

## 📡 API 接口

### 健康检查

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/health` | 服务健康检查（含数据库连接状态） |
| GET | `/db/status` | 数据库连接状态 |

### 用户模块 `/api/users`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/users` | 获取用户列表 |
| GET | `/api/users/:id` | 获取单个用户 |
| POST | `/api/users` | 创建新用户 |
| PUT | `/api/users/:id` | 更新用户信息 |
| DELETE | `/api/users/:id` | 删除用户 |

### 认证模块 `/api/auth`

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/login` | 用户登录，返回 token |
| POST | `/api/auth/logout` | 用户登出 |
| GET | `/api/auth/verify?token=xxx` | 验证 token 有效性 |

### 系统管理 `/api/system`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/system/info` | 系统信息（Deno 版本、内存、数据库状态） |
| GET | `/api/system/db/status` | 查询数据库连接状态 |
| POST | `/api/system/db/open` | **开启**数据库连接 |
| POST | `/api/system/db/close` | **关闭**数据库连接 |

### 统一响应格式

```json
{
  "code": 0,
  "message": "操作成功",
  "data": {},
  "timestamp": "2026-06-15T12:00:00.000Z"
}
```

- `code: 0` 成功，非 0 失败
- `data` 为返回数据，失败时为 `null`

## 🗄️ 数据库管理

| 状态 | 说明 |
|------|------|
| `DISCONNECTED` | 未连接/已关闭 |
| `CONNECTING` | 连接中 |
| `CONNECTED` | 已连接 |
| `ERROR` | 连接失败 |

- 配置 `database.enabled = false` 跳过数据库
- 运行时通过 API 动态开关：`POST /api/system/db/open` / `POST /api/system/db/close`
- 启动失败不阻止服务运行

## 🛠️ 技术栈

| 类别 | 技术 |
|------|------|
| 运行时 | Deno |
| Web 框架 | Hono |
| ORM | Sequelize |
| 数据库 | MySQL (mysql2) |
| 校验 | Zod |

## 📄 许可证

MIT License