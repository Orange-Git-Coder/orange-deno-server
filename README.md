# 🍊 orange-deno-server

基于 **Deno + Hono** 的轻量级 Web 服务框架。支持自动路由注册、MVC 三层分离（Router → Controller →
Service）、多数据库支持（MySQL / SQLite / MongoDB 配置切换）、Redis 缓存/黑名单、JWT 鉴权（含登出黑名单）、分页查询、Zod
参数校验、安全响应头、日志持久化、Docker 容器化、GitHub Actions CI。

## ✨ 功能特性

- 🚀 **Deno 原生** — 基于 Deno 运行时，无需 Node.js
- 🏗️ **Hono 框架** — 轻量、高性能的 Web 框架
- 📦 **自动路由注册** — 新建模块目录即用，无需手动配置路由
- 🏛️ **MVC 三层分离** — Router（路由）→ Controller（HTTP 处理）→ Service（业务逻辑）
- 🗄️ **多数据库支持** — MySQL / SQLite / MongoDB 配置即切换，服务层自动分发
- 🔄 **Sequelize + MongoDB 双轨** — SQL 方言用 Sequelize ORM，MongoDB 用原生驱动
- 🔴 **Redis 支持** — Token 黑名单 + 限流计数器，不可用时自动回退内存
- 🔐 **JWT 鉴权 + 登出** — jose 双 Token，登出后 Token 加入黑名单拒绝请求
- 🛡️ **安全响应头** — HSTS / X-Frame-Options / X-Content-Type-Options / Permissions-Policy
- ✅ **Zod 校验** — 请求参数类型安全校验
- 📄 **分页查询** — 内置分页支持，统一返回格式
- 📋 **统一响应格式** — 标准化 `{ code, message, data, timestamp }`
- 📝 **日志持久化** — 按日轮转 JSON 日志文件 + 控制台彩色输出
- 🔄 **优雅关闭** — `server.shutdown()` + drain 超时 + DB/Redis/日志清理
- 🩺 **增强健康检查** — 内存、事件循环延迟、DB 状态、Redis 状态
- 🐳 **Docker 编排** — Dockerfile + docker-compose（app + MySQL + Redis 三容器）
- 🔧 **CI/CD** — GitHub Actions：类型检查 → 格式化 → Lint → 测试 → 双产物构建
- 🧪 **测试** — 基于 `@std/assert` 的测试套件
- 📦 **双产物构建** — 同时生成独立二进制与 JS 产物

## 📁 项目结构

```text
orange-deno-server/
├── main.ts                       # 应用入口
├── deno.json                     # Deno 配置（任务、依赖、格式化）
├── Dockerfile                    # Docker 镜像
├── docker-compose.yml            # 三容器编排（app + MySQL + Redis）
├── .github/workflows/ci.yml      # CI 流水线
├── dist/
│   ├── bin/                      # 编译后的二进制产物
│   └── js/                       # 打包后的 JS 产物
├── tests/
│   └── basic.test.ts             # 基础测试
├── README.md
└── src/
    ├── config/
    │   ├── index.ts              # 应用配置
    │   └── permissions.ts        # 角色权限定义
    │
    ├── core/
    │   ├── app.ts                # Hono 应用初始化（中间件 + 优雅关闭 + 健康检查）
    │   └── module-loader.ts      # 模块路由自动扫描注册
    │
    ├── database/
    │   ├── client.ts             # 数据库客户端（多方言工厂：MySQL/SQLite/MongoDB）
    │   ├── redis.ts              # Redis 客户端（可选，内存回退）
    │   ├── models.ts             # Model Barrel 入口（Sequelize 统一 re-export）
    │   ├── models/
    │   │   └── user.ts           # User 模型定义
    │   └── mongodb/
    │       ├── collections.ts    # MongoDB 集合 Barrel + syncMongoCollections
    │       └── collections/
    │           └── user.ts       # MongoDB User 集合 + 索引定义
    │
    ├── middleware/
    │   ├── auth.ts               # JWT 鉴权中间件 + 签到/验证 + 黑名单校验
    │   ├── guard.ts              # 路由权限守卫
    │   ├── rate-limiter.ts       # 请求频率限制（Redis 优先）
    │   ├── security.ts           # 安全响应头 + X-Request-Id
    │   └── token-blacklist.ts    # Token 黑名单（Redis 优先 + 内存回退）
    │
    ├── utils/
    │   ├── errors.ts             # 自定义错误类（AppError 体系）
    │   ├── logger.ts             # 日志工具（控制台 + 文件 JSON 轮转）
    │   └── response.ts           # 统一响应格式工具
    │
    └── modules/
        ├── index.ts              # 静态模块路由注册表（构建产物回退）
        ├── user/
        │   ├── router.ts              # 用户路由（JWT 鉴权 + 权限守卫）
        │   ├── controller.ts          # 用户控制器（参数校验 + 响应格式化）
        │   ├── service.ts             # 方言分发器（Sequelize ↔ MongoDB）
        │   ├── service.sequelize.ts   # Sequelize 实现（MySQL + SQLite）
        │   └── service.mongodb.ts     # MongoDB 实现
        ├── auth/
        │   ├── router.ts              # 认证路由
        │   ├── controller.ts          # 认证控制器
        │   ├── service.ts             # 方言分发器
        │   ├── service.sequelize.ts   # Sequelize 实现
        │   └── service.mongodb.ts     # MongoDB 实现
        └── system/
            ├── router.ts              # 系统管理路由
            ├── controller.ts          # 系统管理控制器
            └── service.ts             # 系统管理业务逻辑
```

## 🚀 快速开始

### 环境要求

- [Deno](https://deno.com/) >= 2.8
- MySQL 8.0+ / SQLite 3.x / MongoDB 6.0+（三选一，配置切换）
- Redis 7.0+（可选，未启用时自动回退内存）

### 本地运行

```bash
# 1. 克隆项目
git clone https://github.com/Orange-Git-Coder/orange-deno-server.git
cd orange-deno-server

# 2. 启动开发服务器（热重载）
deno task dev

# 3. 启动生产服务器
deno task start

# 4. 同时构建二进制和 JS 产物
deno task build

# 5. 单独构建二进制
deno task build:bin

# 6. 单独构建 JS
deno task build:js

# 7. 格式化代码
deno task fmt
```

服务默认运行在 `http://0.0.0.0:3000`

### 构建产物

- 二进制产物：`dist/bin/orange-server`
- JS 产物：`dist/js/main.js`

二进制适合无 Deno 运行时的部署场景；JS 产物适合保留 Deno 运行时、希望直接分发构建后入口的场景。

### Docker 运行

```bash
# 一键启动（MySQL + Redis + App）
docker compose up -d

# 查看日志
docker compose logs -f app

# 停止
docker compose down
```

### 配置说明

所有配置在 `src/config/index.ts` 中直接修改：

```ts
server: {
  port: 3000,
  host: "0.0.0.0",
  apiPrefix: "/api/v1",
  shutdownTimeout: 30000,
  healthEventLoopThreshold: 200,
},
database: {
  enabled: true,
  dialect: "mysql",  // "mysql" | "sqlite" | "mongodb"
  logging: false,

  // MySQL
  host: "localhost", port: 3306,
  database: "orange_deno", username: "root", password: "123456",

  // SQLite
  sqliteStorage: "./data",

  // MongoDB
  mongoUri: "mongodb://localhost:27017/orange_deno",
  mongoPoolSize: 10,
},
redis: {
  enabled: false,
  host: "localhost", port: 6379,
  password: "", db: 0,
  keyPrefix: "orange:",
},
jwt: {
  secret: "your-secret-key", expiresIn: 7200,
  refreshSecret: "your-refresh-secret", refreshExpiresIn: 604800,
},
app: { name: "orange-deno-server", env: "development", debug: true },
cors: { origin: "*", maxBodySize: "10mb" },
pagination: { defaultPageSize: 10, maxPageSize: 100 },
log: { level: "info" },
password: {
  minLength: 6, maxLength: 128,
  requireSpecialChar: false, requireNumber: false, requireUppercase: false,
  maxLoginAttempts: 5, lockDuration: 900,
},
rateLimit: {
  enabled: true, windowSeconds: 60,
  maxRequests: 100, loginMaxRequests: 10,
},
```

## 📦 Deno Tasks

| 命令                   | 说明                                                      |
| ---------------------- | --------------------------------------------------------- |
| `deno task dev`        | 开发模式（--watch 热重载）                                |
| `deno task start`      | 生产模式                                                  |
| `deno task build`      | 同时构建二进制和 JS 产物                                  |
| `deno task build:bin`  | 编译为独立可执行文件 → `dist/bin/orange-server`           |
| `deno task build:js`   | 打包 JS 入口文件 → `dist/js/main.js`                      |
| `deno task test`       | 运行测试                                                  |
| `deno task gen:module` | CRUD 模板生成器（一键生成 Service + Controller + Router） |
| `deno task fmt`        | 代码格式化                                                |

## 📦 新增模块

### 方式一：CRUD 模板生成器（推荐）

```bash
deno task gen:module <模块名> --fields "字段定义"

# Sequelize 模型（MySQL / SQLite）
deno task gen:module product --fields "name:string:required,price:float,description:text:optional,categoryId:number"

# MongoDB 集合
deno task gen:module product --fields "name:string:required,price:float" --dialect mongodb
```

**字段格式：** `name:type[:required|optional][:unique][:default=值]`

| 类型                         | SQL     | Zod                     |
| ---------------------------- | ------- | ----------------------- |
| `string`                     | STRING  | `z.string()`            |
| `number` / `int` / `integer` | INTEGER | `z.number().int()`      |
| `float` / `decimal`          | FLOAT   | `z.number()`            |
| `text`                       | TEXT    | `z.string()`            |
| `boolean` / `bool`           | BOOLEAN | `z.boolean()`           |
| `date`                       | DATE    | `z.string().datetime()` |
| `json`                       | JSON    | `z.record(z.unknown())` |

生成器自动创建 model + controller + service + router 并自动注册，**幂等**。

### 方式二：手动创建

在 `src/modules/` 下创建 `<module>/router.ts` + `controller.ts` + `service.ts`，启动自动扫描注册到
`/api/v1/<module>`。同时在 `src/modules/index.ts` 中追加静态注册条目，以兼容二进制和 JS
构建产物场景。

---

## 📡 API 接口文档

### 基础约定

**Base URL:** `http://localhost:3000`

**认证方式:** 需要鉴权的接口在 Header 中携带 `Authorization: Bearer <accessToken>`

**请求体格式:** `Content-Type: application/json`

**响应格式:** 所有接口统一返回 `{ code, message, data, timestamp }` 结构

**响应头:** 每个响应携带 `X-Request-Id` 用于链路追踪

---

### 1. 健康检查

#### `GET /health` — 服务健康检查

无需认证。

**响应示例 (200):**

```json
{
    "code": 0,
    "message": "服务运行正常",
    "data": {
        "status": "ok",
        "uptime": 123.45,
        "database": { "connected": true, "latencyMs": 0, "status": "CONNECTED" },
        "redis": { "connected": true },
        "memory": {
            "heapTotalMB": 10.50,
            "heapUsedMB": 8.20,
            "externalMB": 1.30,
            "rss": 45.00
        },
        "eventLoop": { "latencyMs": 0.12, "healthy": true }
    },
    "timestamp": "2026-06-18T06:00:00.000Z"
}
```

| 字段                  | 说明                                                    |
| --------------------- | ------------------------------------------------------- |
| `database.connected`  | 数据库是否连通                                          |
| `database.latencyMs`  | 当前实现固定为 `0`，表示不再对 `/health` 做实时 DB PING |
| `redis.connected`     | Redis 是否可用                                          |
| `memory.*`            | 堆内存/外部内存/常驻内存使用量 (MB)                     |
| `eventLoop.latencyMs` | 事件循环延迟（>配置阈值则 `healthy: false`）            |

#### `GET /db/status` — 数据库连接状态

```json
{
    "code": 0,
    "message": "查询成功",
    "data": { "status": "CONNECTED", "connected": true },
    "timestamp": "2026-06-18T06:00:00.000Z"
}
```
