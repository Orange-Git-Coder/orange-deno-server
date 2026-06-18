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
- 🛡️ **安全响应头** — HSTS / X-Frame-Options / X-Content-Type-Options / Permissions-Policy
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
  apiPrefix: "/api/v1",
  shutdownTimeout: 30000,
  healthEventLoopThreshold: 200,
},
database: {
  enabled: true,
  host: "localhost", port: 3306,
  database: "orange_deno", username: "root", password: "123456",
  logging: false,
},
redis: {
  enabled: false,           // true 启用 Redis（黑名单 + 限流分布式化）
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

```bash
deno task gen:module <模块名> --fields "字段定义"

# 示例
deno task gen:module product --fields "name:string:required,price:float,description:text:optional,categoryId:number"
```

**字段格式：** `name:type[:required|optional][:unique][:default=值]`

| 类型                         | SQL     | Zod                    |
| ---------------------------- | ------- | ---------------------- |
| `string`                     | STRING  | `z.string()`           |
| `number` / `int` / `integer` | INTEGER | `z.number().int()`     |
| `float` / `decimal`          | FLOAT   | `z.number()`           |
| `text`                       | TEXT    | `z.string()`           |
| `boolean` / `bool`           | BOOLEAN | `z.boolean()`          |
| `date`                       | DATE    | `z.string().datetime()`|
| `json`                       | JSON    | `z.record(z.unknown())`|

生成器自动创建 model + controller + service + router 并自动注册，**幂等**。

### 方式二：手动创建

在 `src/modules/` 下创建 `<module>/router.ts` + `controller.ts` + `service.ts`，启动自动扫描注册到 `/api/v1/<module>`。同时在 `src/modules/index.ts` 中追加静态注册条目以支持 `deno compile` 打包。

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
    "database": { "connected": true, "latencyMs": 2, "status": "CONNECTED" },
    "redis": { "connected": true },
    "memory": {
      "heapTotalMB": 10.50, "heapUsedMB": 8.20,
      "externalMB": 1.30, "rss": 45.00
    },
    "eventLoop": { "latencyMs": 0.12, "healthy": true }
  },
  "timestamp": "2026-06-18T06:00:00.000Z"
}
```

| 字段 | 说明 |
|------|------|
| `database.connected` | 数据库是否连通 |
| `database.latencyMs` | 数据库 PING 延迟（毫秒） |
| `redis.connected` | Redis 是否可用 |
| `memory.*` | 堆内存/外部内存/常驻内存使用量 (MB) |
| `eventLoop.latencyMs` | 事件循环延迟（>配置阈值则 `healthy: false`） |

#### `GET /db/status` — 数据库连接状态

```json
{
  "code": 0,
  "message": "查询成功",
  "data": { "status": "CONNECTED", "connected": true },
  "timestamp": "2026-06-18T06:00:00.000Z"
}
```

---

### 2. 认证模块 `POST /api/v1/auth`

#### `POST /register` — 用户注册

**请求体:**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `username` | string | ✅ | 2-50 字符 |
| `email` | string | ✅ | 有效邮箱格式 |
| `password` | string | ✅ | 至少 6 位（可配置） |
| `role` | string | ❌ | 角色名，默认"普通用户" |

**请求示例:**

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"john","email":"john@example.com","password":"aBc123"}'
```

**成功响应 (201):**

```json
{
  "code": 0,
  "message": "注册成功",
  "data": {
    "id": 1,
    "username": "john",
    "email": "john@example.com",
    "role": "普通用户",
    "createdAt": "2026-06-18T06:00:00.000Z",
    "updatedAt": "2026-06-18T06:00:00.000Z"
  },
  "timestamp": "2026-06-18T06:00:00.000Z"
}
```

**错误响应:**

| 状态码 | code | 说明 |
|--------|------|------|
| 400 | -1 | 参数校验失败（具体错误在 message 中） |
| 400 | -1 | 密码强度不足 |
| 409 | -1 | 用户名/邮箱已存在 |

---

#### `POST /login` — 用户登录

> 登录接口有独立限流（默认 60s 内最多 10 次），连续失败 5 次锁定 15 分钟。

**请求体:**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `username` | string | ✅ | |
| `password` | string | ✅ | |

**请求示例:**

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"john","password":"aBc123"}'
```

**成功响应 (200):**

```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "username": "john",
    "expiresIn": 7200
  },
  "timestamp": "2026-06-18T06:00:00.000Z"
}
```

| 字段 | 说明 |
|------|------|
| `accessToken` | Access Token，后续请求放在 Authorization 头中，有效期 2h |
| `refreshToken` | Refresh Token，用于刷新 Access Token，有效期 7d |
| `expiresIn` | Access Token 有效期（秒） |

**错误响应:**

| 状态码 | code | 说明 |
|--------|------|------|
| 400 | -1 | 用户名或密码错误 |
| 400 | -1 | 账号已被锁定（锁定时间倒数中） |
| 400 | -1 | 参数校验失败 |
| 429 | 429 | 登录频率过高 |

---

#### `POST /refresh` — 刷新 Access Token

**请求体:**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `refreshToken` | string | ✅ | 登录时获取的 refreshToken |

**请求示例:**

```bash
curl -X POST http://localhost:3000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"eyJhbGciOiJIUzI1NiIs..."}'
```

**成功响应 (200):**

```json
{
  "code": 0,
  "message": "Token 刷新成功",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 7200
  },
  "timestamp": "2026-06-18T06:00:00.000Z"
}
```

**错误响应:**

| 状态码 | code | 说明 |
|--------|------|------|
| 400 | -1 | 参数校验失败 |
| 401 | -1 | Refresh Token 无效或已过期 |

---

#### `POST /logout` — 用户登出

> 登出后 Access Token 加入黑名单，后续请求返回 401。启用 Redis 可分布式共享黑名单。

**请求体:**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `token` | string | ❌ | 要注销的 Token（不传则从 Authorization 头读取） |

**请求示例:**

```bash
curl -X POST http://localhost:3000/api/v1/auth/logout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..." \
  -d '{}'
```

**成功响应 (200):**

```json
{ "code": 0, "message": "登出成功", "data": null, "timestamp": "2026-06-18T06:00:00.000Z" }
```

> 成功后该 Token 被加入黑名单，再次使用返回 `401 - Token 已登出，请重新登录`。

---

#### `GET /verify` — 验证 Token 有效性

**Query 参数:**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `token` | string | ✅ | |

**请求示例:**

```bash
curl "http://localhost:3000/api/v1/auth/verify?token=eyJhbGciOiJIUzI1NiIs..."
```

**成功响应 (200):**

```json
{
  "code": 0,
  "message": "Token 验证成功",
  "data": { "valid": true },
  "timestamp": "2026-06-18T06:00:00.000Z"
}
```

| 状态码 | 说明 |
|--------|------|
| 200 | `valid: true` / `valid: false` |
| 400 | 缺少 token 参数 |

---

### 3. 用户管理 `✉️ /api/v1/user`

> **所有接口需要 JWT 鉴权**
>
> Header: `Authorization: Bearer <accessToken>`
>
> **权限要求:** 读操作需 `user:read`，写操作需 `user:write`

#### `GET /` — 分页获取用户列表

**Query 参数:**

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `page` | number | ❌ | 1 | 页码（最小 1） |
| `pageSize` | number | ❌ | 10 | 每页条数（最大 100） |

**请求示例:**

```bash
curl "http://localhost:3000/api/v1/user?page=1&pageSize=10" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

**成功响应 (200):**

```json
{
  "code": 0,
  "message": "查询用户列表成功",
  "data": {
    "list": [
      {
        "id": 1,
        "username": "john",
        "email": "john@example.com",
        "role": "普通用户",
        "createdAt": "2026-06-18T06:00:00.000Z",
        "updatedAt": "2026-06-18T06:00:00.000Z"
      }
    ],
    "total": 100,
    "page": 1,
    "pageSize": 10,
    "totalPages": 10
  },
  "timestamp": "2026-06-18T06:00:00.000Z"
}
```

| 分页字段 | 说明 |
|----------|------|
| `list` | 当前页数据 |
| `total` | 总条数 |
| `page` | 当前页码 |
| `pageSize` | 每页条数 |
| `totalPages` | 总页数 |

**错误:** 401 未授权 / 403 权限不足 / 500 服务器错误

---

#### `GET /:id` — 获取单个用户

**路径参数:**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | number | ✅ | 用户 ID |

**请求示例:**

```bash
curl "http://localhost:3000/api/v1/user/1" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

**成功响应 (200):**

```json
{
  "code": 0,
  "message": "查询用户成功",
  "data": {
    "id": 1,
    "username": "john",
    "email": "john@example.com",
    "role": "普通用户",
    "createdAt": "2026-06-18T06:00:00.000Z",
    "updatedAt": "2026-06-18T06:00:00.000Z"
  },
  "timestamp": "2026-06-18T06:00:00.000Z"
}
```

| 状态码 | code | 说明 |
|--------|------|------|
| 200 | 0 | 成功 |
| 400 | -1 | ID 格式不正确 |
| 404 | -1 | 用户不存在 |

---

#### `POST /` — 创建用户

> 密码使用 bcrypt 哈希存储，返回的 data 中不包含密码。

**请求体:**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `username` | string | ✅ | 2-50 字符 |
| `email` | string | ✅ | 有效邮箱格式 |
| `password` | string | ✅ | 至少 6 位 |
| `role` | string | ❌ | 默认"普通用户" |

**请求示例:**

```bash
curl -X POST http://localhost:3000/api/v1/user \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..." \
  -d '{"username":"alice","email":"alice@example.com","password":"p@ssw0rd","role":"管理员"}'
```

**成功响应 (201):**

```json
{
  "code": 0,
  "message": "用户创建成功",
  "data": {
    "id": 2,
    "username": "alice",
    "email": "alice@example.com",
    "role": "管理员",
    "createdAt": "2026-06-18T06:00:00.000Z",
    "updatedAt": "2026-06-18T06:00:00.000Z"
  },
  "timestamp": "2026-06-18T06:00:00.000Z"
}
```

| 状态码 | code | 说明 |
|--------|------|------|
| 201 | 0 | 创建成功 |
| 400 | -1 | 参数校验失败 |
| 409 | -1 | 用户名/邮箱已存在 |

---

#### `PUT /:id` — 更新用户

**路径参数:** `id` — 用户 ID

**请求体（所有字段可选，只更新传入的字段）:**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `username` | string | ❌ | 2-50 字符 |
| `email` | string | ❌ | 有效邮箱格式 |
| `password` | string | ❌ | 至少 6 位 |
| `role` | string | ❌ | |

**请求示例:**

```bash
curl -X PUT http://localhost:3000/api/v1/user/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..." \
  -d '{"role":"超级管理员"}'
```

**成功响应 (200):**

```json
{
  "code": 0,
  "message": "用户更新成功",
  "data": {
    "id": 1,
    "username": "john",
    "email": "john@example.com",
    "role": "超级管理员",
    "createdAt": "2026-06-18T06:00:00.000Z",
    "updatedAt": "2026-06-18T06:01:00.000Z"
  },
  "timestamp": "2026-06-18T06:01:00.000Z"
}
```

| 状态码 | code | 说明 |
|--------|------|------|
| 200 | 0 | 更新成功 |
| 400 | -1 | ID 格式不正确 / 参数校验失败 |
| 404 | -1 | 用户不存在 |
| 409 | -1 | 用户名/邮箱已存在 |

---

#### `DELETE /:id` — 删除用户

**路径参数:** `id` — 用户 ID

**请求示例:**

```bash
curl -X DELETE http://localhost:3000/api/v1/user/1 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

**成功响应 (200):**

```json
{
  "code": 0,
  "message": "用户删除成功",
  "data": null,
  "timestamp": "2026-06-18T06:00:00.000Z"
}
```

| 状态码 | code | 说明 |
|--------|------|------|
| 200 | 0 | 删除成功 |
| 400 | -1 | ID 格式不正确 |
| 404 | -1 | 用户不存在 |

---

### 4. 系统管理 `⚙️ /api/v1/system`

> **所有接口需要 JWT 鉴权 + `system:manage` 权限（仅超级管理员）**

#### `GET /info` — 系统信息

**请求示例:**

```bash
curl "http://localhost:3000/api/v1/system/info" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

**成功响应 (200):**

```json
{
  "code": 0,
  "message": "查询系统信息成功",
  "data": {
    "appName": "orange-deno-server",
    "env": "development",
    "debug": true,
    "denoVersion": "2.2.11",
    "v8Version": "13.4.x",
    "tsVersion": "5.7.x",
    "memory": {
      "heapTotal": "10.50 MB",
      "heapUsed": "8.20 MB",
      "external": "1.30 MB"
    },
    "database": { "status": "CONNECTED", "connected": true },
    "uptime": "120.45 秒"
  },
  "timestamp": "2026-06-18T06:00:00.000Z"
}
```

#### `GET /db/status` — 数据库状态

```json
{
  "code": 0,
  "message": "查询数据库状态成功",
  "data": { "status": "CONNECTED", "connected": true, "statusText": "数据库已连接" },
  "timestamp": "2026-06-18T06:00:00.000Z"
}
```

| 状态 | 说明 |
|------|------|
| `DISCONNECTED` | 未连接 |
| `CONNECTING` | 连接中 |
| `CONNECTED` | 已连接 |
| `ERROR` | 异常 |

#### `POST /db/open` — 开启数据库连接

```bash
curl -X POST http://localhost:3000/api/v1/system/db/open \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

#### `POST /db/close` — 关闭数据库连接

```bash
curl -X POST http://localhost:3000/api/v1/system/db/close \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

---

### 5. 统一响应格式

**成功:**

```json
{ "code": 0, "message": "操作成功", "data": {}, "timestamp": "..." }
```

**失败:**

```json
{ "code": -1, "message": "错误描述", "data": null, "timestamp": "..." }
```

| code | 含义 |
|------|------|
| `0` | 成功 |
| `-1` | 业务错误（校验失败、不存在、冲突等） |
| `401` | 未认证 / Token 无效 |
| `403` | 权限不足 |
| `404` | 路由不存在 |
| `413` | 请求体过大 |
| `429` | 请求频率超限 |
| `500` | 服务器内部错误 |

**分页结构:**

```json
{
  "code": 0,
  "data": {
    "list": [...],
    "total": 100,
    "page": 1,
    "pageSize": 10,
    "totalPages": 10
  }
}
```

---

## 🗄️ 数据库管理

- 配置 `database.enabled = false` 跳过连接
- 开发环境自动 `alter` 模式同步表结构
- 运行时 API：`POST /api/v1/system/db/open` / `close`
- 启动失败不阻止服务运行

## 🔐 权限体系

| 角色 | 权限 |
|------|------|
| **超级管理员** | `user:read` `user:write` `system:manage` |
| **管理员** | `user:read` `user:write` |
| **普通用户** | `user:read` |

配置在 `src/config/permissions.ts`，通过 `guardByModule("moduleName")` 中间件校验。

## 🛠️ 技术栈

| 类别 | 技术 |
|------|------|
| 运行时 | Deno |
| Web 框架 | Hono |
| ORM | Sequelize |
| 数据库 | MySQL (mysql2) |
| 缓存/黑名单 | Redis (@db/redis) |
| 鉴权 | jose (JWT) |
| 密码哈希 | bcryptjs |
| 校验 | Zod |
| 容器化 | Docker + Compose |
| CI/CD | GitHub Actions |

## 📄 许可证

MIT License