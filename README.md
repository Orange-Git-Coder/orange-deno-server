# 🍊 orange-deno-server

基于 **Deno + Hono** 的轻量级 Web 服务框架。支持自动路由注册、MVC
三层分离（Router → Controller → Service）、MySQL + Sequelize ORM、Redis
缓存/黑名单、JWT 鉴权（含登出黑名单）、分页查询、Zod 参数校验、安全响应头、
日志持久化、Docker 容器化、GitHub Actions CI。

## ✨ 功能特性

- 🚀 **Deno 原生** — 基于 Deno 运行时，无需 Node.js
- 🏗️ **Hono 框架** — 轻量、高性能的 Web 框架
- 📦 **自动路由注册** — 新建模块目录即用，无需手动配置路由
- 🏛️ **MVC 三层分离** — Router（路由）→ Controller（HTTP 处理）→ Service（业务逻辑）
- 🗄️ **Sequelize ORM** — MySQL 数据库支持，Model 定义集中在 `database/models/`
- 🔴 **Redis 支持** — Token 黑名单 + 限流计数器，不可用时自动回退内存
- 🔐 **JWT 鉴权 + 登出** — jose 双 Token，登出后 Token 加入黑名单拒绝请求
- 🛡️ **安全响应头** — HSTS / X-Frame-Options / X-Content-Type-Options / CSP
- ✅ **Zod 校验** — 请求参数类型安全校验
- 📄 **分页查询** — 内置分页支持，统一返回格式
- 📋 **统一响应格式** — 标准化 `{ code, message, data, timestamp }`
- 📝 **日志持久化** — 按日轮转 JSON 日志文件 + 控制台彩色输出
- 🔄 **优雅关闭** — `server.shutdown()` + drain 超时 + DB/Redis/日志清理
- 🩺 **增强健康检查** — 内存、事件循环延迟、DB 延迟、Redis 状态
- 🐳 **Docker 编排** — Dockerfile + docker-compose（app + MySQL + Redis 三容器）
- 🔧 **CI/CD** — GitHub Actions：类型检查 → 格式化 → Lint → 测试 → 构建
- 🧪 **测试** — 基于 `@std/assert` 的测试套件

## 📁 项目结构

```
orange-deno-server/
├── main.ts                       # 应用入口
├── deno.json                     # Deno 配置（任务、依赖、格式化）
├── Dockerfile                    # Docker 镜像
├── docker-compose.yml            # 三容器编排（app + MySQL + Redis）
├── .github/workflows/ci.yml      # CI 流水线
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
    │   ├── client.ts             # 数据库客户端（连接/关闭/状态）
    │   ├── redis.ts              # Redis 客户端（可选，内存回退）
    │   ├── models.ts             # Model Barrel 入口（统一 re-export）
    │   └── models/
    │       └── user.ts           # User 模型定义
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
        ├── index.ts              # 静态模块路由注册表（打包回退）
        ├── user/
        │   ├── router.ts         # 用户路由（JWT 鉴权 + 权限守卫）
        │   ├── controller.ts     # 用户控制器（参数校验 + 响应格式化）
        │   └── service.ts        # 用户业务逻辑（CRUD + 分页）
        ├── auth/
        │   ├── router.ts         # 认证路由
        │   ├── controller.ts     # 认证控制器
        │   └── service.ts        # 认证业务逻辑（bcrypt + JWT + 锁定 + 黑名单）
        └── system/
            ├── router.ts         # 系统管理路由
            ├── controller.ts     # 系统管理控制器
            └── service.ts        # 系统管理业务逻辑
```

## 🚀 快速开始

### 环境要求

- [Deno](https://deno.com/) >= 2.0
- MySQL 8.0+（可选，可配置关闭）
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

# 4. 打包为独立可执行文件
deno task build

# 5. 格式化代码
deno task fmt
```

服务默认运行在 `http://0.0.0.0:3000`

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
  apiPrefix: "/api/v1",         // API 版本化前缀
  shutdownTimeout: 30000,        // 优雅关闭最大等待时间（ms）
  healthEventLoopThreshold: 200, // 健康检查事件循环延迟阈值（ms）
},
database: {
  enabled: true,                 // false 则跳过数据库连接
  host: "localhost",
  port: 3306,
  database: "orange_deno",
  username: "root",
  password: "123456",
  logging: false,                // true 则打印 SQL 日志
},
redis: {
  enabled: false,                // true 启用 Redis（黑名单 + 限流分布式化）
  host: "localhost",
  port: 6379,
  password: "",
  db: 0,
  keyPrefix: "orange:",          // Redis Key 前缀，避免多项目冲突
},
jwt: {
  secret: "your-secret-key",
  expiresIn: 7200,               // Access Token 有效期（秒）
  refreshSecret: "your-refresh-secret",
  refreshExpiresIn: 604800,      // Refresh Token 有效期（秒）
},
app: {
  name: "orange-deno-server",
  env: "development",            // development | production
  debug: true,
},
cors: { origin: "*", maxBodySize: "10mb" },
pagination: { defaultPageSize: 10, maxPageSize: 100 },
log: { level: "info" },         // debug | info | warn | error
password: {
  minLength: 6, maxLength: 128,
  requireSpecialChar: false,
  requireNumber: false,
  requireUppercase: false,
  maxLoginAttempts: 5,           // 连续失败次数上限
  lockDuration: 900,             // 登录锁定时间（秒）
},
rateLimit: {
  enabled: true,
  windowSeconds: 60,
  maxRequests: 100,
  loginMaxRequests: 10,          // 登录接口更严格的限制
},
```

## 📦 Deno Tasks

| 命令                   | 说明                                                 |
| ---------------------- | ---------------------------------------------------- |
| `deno task dev`        | 开发模式（--watch 热重载）                           |
| `deno task start`      | 生产模式                                             |
| `deno task build`      | 编译为独立可执行文件 → `dist/orange-server`          |
| `deno task test`       | 运行测试                                             |
| `deno task gen:module` | CRUD 模板生成器（一键生成 Service + Controller + Router） |
| `deno task fmt`        | 代码格式化                                           |

## 📦 新增模块

### 方式一：CRUD 模板生成器（推荐）

通过命令行一键生成完整 CRUD 模块（Controller + Service + Router），自动注册：

```bash
# 语法
deno task gen:module <模块名> --fields "字段定义"

# 示例：创建产品模块
deno task gen:module product --fields "name:string:required,price:float,description:text:optional,categoryId:number"
```

**字段格式：** `name:type[:required|optional][:unique][:default=值]`

**支持的类型：**

| 类型                         | 对应 SQL | Zod 校验                |
| ---------------------------- | -------- | ----------------------- |
| `string`                     | STRING   | `z.string()`            |
| `number` / `int` / `integer` | INTEGER  | `z.number().int()`      |
| `float` / `decimal`          | FLOAT    | `z.number()`            |
| `text`                       | TEXT     | `z.string()`            |
| `boolean` / `bool`           | BOOLEAN  | `z.boolean()`           |
| `date`                       | DATE     | `z.string().datetime()` |
| `json`                       | JSON     | `z.record(z.unknown())` |

**修饰符：**

| 修饰符       | 说明                                  |
| ------------ | ------------------------------------- |
| `required`   | 字段必填，allowNull: false            |
| `optional`   | 字段可选（默认行为），allowNull: true |
| `unique`     | 唯一约束，自动生成唯一冲突处理        |
| `default=值` | 设置默认值                            |

生成器自动创建：
- `src/database/models/{name}.ts` — Sequelize 模型
- `src/modules/{name}/controller.ts` — HTTP 控制器（参数校验 + 响应格式化）
- `src/modules/{name}/service.ts` — CRUD 服务层
- `src/modules/{name}/router.ts` — 路由层（JWT + 权限守卫）
- 自动追加到 `src/database/models.ts` 和 `src/modules/index.ts`

**幂等性**：重复执行不会重复注册。

### 方式二：手动创建

在 `src/modules/` 下创建目录：

```
src/modules/
└── article/
    ├── router.ts       ← export default new Hono()
    ├── controller.ts   ← 处理 HTTP 请求/校验/响应
    └── service.ts      ← 纯业务逻辑
```

启动时自动扫描并注册到 `/api/v1/article`。

## 📡 API 接口

### 健康检查

| 方法 | 路径         | 说明                                                   |
| ---- | ------------ | ------------------------------------------------------ |
| GET  | `/health`    | 增强健康检查（内存/事件循环/DB 延迟/Redis 状态）       |
| GET  | `/db/status` | 数据库连接状态                                         |

**`/health` 响应示例：**

```json
{
  "code": 0,
  "message": "服务运行正常",
  "data": {
    "status": "ok",
    "uptime": 123.45,
    "database": { "connected": true, "latencyMs": 2, "status": "CONNECTED" },
    "redis": { "connected": true },
    "memory": { "heapTotalMB": 10.5, "heapUsedMB": 8.2, "externalMB": 1.3, "rss": 45.0 },
    "eventLoop": { "latencyMs": 0.12, "healthy": true }
  }
}
```

### 用户模块 `/api/v1/user`

> 所有接口需要 JWT 鉴权（Header: `Authorization: Bearer <token>`）

| 方法   | 路径                               | 说明             |
| ------ | ---------------------------------- | ---------------- |
| GET    | `/api/v1/user?page=1&pageSize=10`  | 分页获取用户列表 |
| GET    | `/api/v1/user/:id`                 | 获取单个用户     |
| POST   | `/api/v1/user`                     | 创建新用户       |
| PUT    | `/api/v1/user/:id`                 | 更新用户信息     |
| DELETE | `/api/v1/user/:id`                 | 删除用户         |

### 认证模块 `/api/v1/auth`

| 方法 | 路径                             | 说明                                 |
| ---- | -------------------------------- | ------------------------------------ |
| POST | `/api/v1/auth/register`          | 用户注册                             |
| POST | `/api/v1/auth/login`             | 用户登录，返回 Access + Refresh Token |
| POST | `/api/v1/auth/refresh`           | 刷新 Access Token                    |
| POST | `/api/v1/auth/logout`            | 用户登出（Token 加入黑名单）         |
| GET  | `/api/v1/auth/verify?token=xxx`  | 验证 Token 有效性                    |

> **注意**：`logout` 后 Token 会被加入黑名单，后续请求将返回 401。启用 Redis 可分布式共享黑名单。

### 系统管理 `/api/v1/system`

| 方法 | 路径                        | 说明                                    |
| ---- | --------------------------- | --------------------------------------- |
| GET  | `/api/v1/system/info`       | 系统信息（Deno 版本、内存、数据库状态） |
| GET  | `/api/v1/system/db/status`  | 查询数据库连接状态                      |
| POST | `/api/v1/system/db/open`    | **开启**数据库连接                      |
| POST | `/api/v1/system/db/close`   | **关闭**数据库连接                      |

### 统一响应格式

```json
{
    "code": 0,
    "message": "操作成功",
    "data": {},
    "timestamp": "2026-06-16T12:00:00.000Z"
}
```

- `code: 0` 成功，非 0 失败
- `data` 为返回数据，失败时为 `null`
- 所有响应携带 `X-Request-Id` 头用于链路追踪

### 分页响应格式

```json
{
  "code": 0,
  "message": "查询成功",
  "data": {
    "list": [...],
    "total": 100,
    "page": 1,
    "pageSize": 10,
    "totalPages": 10
  },
  "timestamp": "..."
}
```

## 🗄️ 数据库管理

| 状态           | 说明          |
| -------------- | ------------- |
| `DISCONNECTED` | 未连接/已关闭 |
| `CONNECTING`   | 连接中        |
| `CONNECTED`    | 已连接        |
| `ERROR`        | 连接失败      |

- 配置 `database.enabled = false` 跳过数据库连接
- 配置 `redis.enabled = true` 启用 Redis（Token 黑名单 + 限流分布式化）
- 开发环境自动使用 `alter` 模式同步表结构
- 运行时通过 API 动态开关：`POST /api/v1/system/db/open` / `POST /api/v1/system/db/close`
- 启动失败不阻止服务运行

## 🔐 权限体系

角色 | 权限
--- | ---
**超级管理员** | `user:read` `user:write` `system:manage`
**管理员** | `user:read` `user:write`
**普通用户** | `user:read`

权限配置在 `src/config/permissions.ts`，通过 `guardByModule("moduleName")` 中间件自动校验。

## 🛠️ 技术栈

| 类别       | 技术               |
| ---------- | ------------------ |
| 运行时     | Deno               |
| Web 框架   | Hono               |
| ORM        | Sequelize          |
| 数据库     | MySQL (mysql2)     |
| 缓存/黑名单 | Redis (@db/redis) |
| 鉴权       | jose (JWT)         |
| 密码哈希   | bcryptjs           |
| 校验       | Zod                |
| 容器化     | Docker + Compose   |
| CI/CD      | GitHub Actions     |

## 📄 许可证

MIT License