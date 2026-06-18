# 🍊 orange-deno-server

基于 **Deno + Hono** 的轻量级 Web 服务框架。支持自动路由注册、模块化 router+service 分层、MySQL + Sequelize ORM、JWT 鉴权、分页查询、Zod 参数校验、统一响应格式。

## ✨ 功能特性

- 🚀 **Deno 原生** — 基于 Deno 运行时，无需 Node.js
- 🏗️ **Hono 框架** — 轻量、高性能的 Web 框架
- 📦 **自动路由注册** — 新建模块目录即用，无需手动配置路由
- 🔀 **Router + Service 分层** — 路由只处理 HTTP，业务逻辑在 service
- 🗄️ **Sequelize ORM** — MySQL 数据库支持，Model 定义集中在 `database/models/`
- 🔐 **JWT 鉴权** — 基于 jose 的 Token 签发与验证中间件
- ✅ **Zod 校验** — 请求参数类型安全校验
- 📄 **分页查询** — 内置分页支持，统一返回格式
- 📋 **统一响应格式** — 标准化 `{ code, message, data, timestamp }`
- 📝 **中文注释和日志** — 全部中文注释，日志带时间戳和 emoji
- 🔄 **优雅关闭** — 信号监听，安全释放数据库连接

## 📁 项目结构

```
orange-deno-server/
├── main.ts                     # 应用入口
├── deno.json                   # Deno 配置（任务、依赖、格式化）
├── README.md
└── src/
    ├── config/
    │   └── index.ts            # 应用配置（硬编码，无需环境变量）
    │
    ├── core/
    │   ├── app.ts              # Hono 应用初始化（中间件 + 路由注册）
    │   └── module-loader.ts    # 模块路由自动扫描注册
    │
    ├── database/
    │   ├── client.ts           # 数据库客户端（连接/关闭/状态）
    │   ├── models.ts           # Model Barrel 入口（统一 re-export）
    │   └── models/
    │       └── user.ts         # User 模型定义
    │
    ├── middleware/
    │   └── auth.ts             # JWT 鉴权中间件 + signJwt / verifyJwt
    │
    ├── utils/
    │   ├── errors.ts           # 自定义错误类
    │   ├── logger.ts           # 日志工具（带时间戳和级别）
    │   └── response.ts         # 统一响应格式工具
    │
    └── modules/
        ├── user/
        │   ├── router.ts       # 用户路由（JWT 鉴权）
        │   └── service.ts      # 用户业务逻辑（CRUD + 分页）
        ├── auth/
        │   ├── router.ts       # 认证路由（login / register / logout / verify）
        │   └── service.ts      # 认证业务逻辑（bcrypt + JWT）
        └── system/
            ├── router.ts       # 系统管理路由
            └── service.ts      # 系统管理业务逻辑
```

## 🚀 快速开始

### 环境要求

- [Deno](https://deno.com/) >= 2.0
- MySQL 8.0+（可选，可配置关闭）

### 安装与运行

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
```

服务默认运行在 `http://0.0.0.0:3000`

### 配置说明

所有配置在 `src/config/index.ts` 中直接修改，无需环境变量：

```ts
server: { port: 3000, host: "0.0.0.0", apiPrefix: "/api" },
database: {
    enabled: true,    // false 则跳过数据库连接
    host: "localhost",
    port: 3306,
    database: "orange_deno",
    username: "root",
    password: "123456",
    logging: false,   // true 则打印 SQL 日志
},
jwt: { secret: "your-secret-key", expiresIn: 7200 },
app: { name: "orange-deno-server", env: "development", debug: true },
```

## 📦 Deno Tasks

| 命令 | 说明 |
|------|------|
| `deno task dev` | 开发模式（--watch 热重载） |
| `deno task start` | 生产模式 |
| `deno task build` | 编译为独立可执行文件 → `dist/orange-server` |
| `deno task test` | 运行测试 |
| `deno task gen:module` | CRUD 模板生成器（一键生成 Model + Service + Router） |

## 📦 新增模块

### 方式一：CRUD 模板生成器（推荐）

通过命令行一键生成完整 CRUD 模块，包含 Model、Service、Router，并自动注册：

```bash
# 语法
deno task gen:module <模块名> --fields "字段定义"

# 示例：创建产品模块
deno task gen:module product --fields "name:string:required,price:float,description:text:optional,categoryId:number"
```

**字段格式：** `name:type[:required|optional][:unique][:default=值]`

**支持的类型：**

| 类型 | 对应 SQL | Zod 校验 |
|------|----------|----------|
| `string` | STRING | `z.string()` |
| `number` / `int` / `integer` | INTEGER | `z.number().int()` |
| `float` / `decimal` | FLOAT | `z.number()` |
| `text` | TEXT | `z.string()` |
| `boolean` / `bool` | BOOLEAN | `z.boolean()` |
| `date` | DATE | `z.string().datetime()` |
| `json` | JSON | `z.record(z.unknown())` |

**修饰符：**

| 修饰符 | 说明 |
|--------|------|
| `required` | 字段必填，allowNull: false |
| `optional` | 字段可选（默认行为），allowNull: true |
| `unique` | 唯一约束，自动生成唯一冲突处理 |
| `default=值` | 设置默认值 |

**更多示例：**

```bash
# 带唯一约束的分类
deno task gen:module category --fields "name:string:required:unique,sort:number"

# 布尔字段 + 默认值
deno task gen:module task --fields "title:string:required,done:boolean:default=false"

# JSON 配置字段
deno task gen:module config --fields "key:string:required:unique,value:json,remark:text:optional"
```

运行后自动生成：

- `src/database/models/{name}.ts` — Sequelize 模型
- `src/database/models.ts` — 追加 import + re-export + init 注册
- `src/modules/{name}/service.ts` — CRUD 服务层（分页 + 唯一约束处理）
- `src/modules/{name}/router.ts` — 路由层（GET/POST/PUT/DELETE + Zod 校验 + JWT + 权限守卫）
- `src/modules/index.ts` — 追加静态路由注册

API 自动挂载到 `/api/{name}`，生成器具有**幂等性**，重复执行不会重复注册。

### 方式二：手动创建

在 `src/modules/` 下创建目录：

```
src/modules/
└── article/            ← 创建新模块
    ├── router.ts       ← export default new Hono()
    └── service.ts      ← 业务逻辑
```

如需数据库表，在 `src/database/models/` 下新建 Model 文件，并在 `src/database/models.ts` 中追加 import + re-export + init 注册。

启动时自动扫描并注册到 `/api/article`，日志输出：`✅ 自动注册模块路由: /api/article`

## 📡 API 接口

### 健康检查

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/health` | 服务健康检查（含数据库连接状态） |
| GET | `/db/status` | 数据库连接状态 |

### 用户模块 `/api/user`

> 所有接口需要 JWT 鉴权（Header: `Authorization: Bearer <token>`）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/user?page=1&pageSize=10` | 分页获取用户列表 |
| GET | `/api/user/:id` | 获取单个用户 |
| POST | `/api/user` | 创建新用户 |
| PUT | `/api/user/:id` | 更新用户信息 |
| DELETE | `/api/user/:id` | 删除用户 |

### 认证模块 `/api/auth`

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/register` | 用户注册 |
| POST | `/api/auth/login` | 用户登录，返回 JWT Token |
| POST | `/api/auth/logout` | 用户登出 |
| GET | `/api/auth/verify?token=xxx` | 验证 Token 有效性 |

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
  "timestamp": "2026-06-16T12:00:00.000Z"
}
```

- `code: 0` 成功，非 0 失败
- `data` 为返回数据，失败时为 `null`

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

| 状态 | 说明 |
|------|------|
| `DISCONNECTED` | 未连接/已关闭 |
| `CONNECTING` | 连接中 |
| `CONNECTED` | 已连接 |
| `ERROR` | 连接失败 |

- 配置 `database.enabled = false` 跳过数据库连接
- 开发环境自动使用 `alter` 模式同步表结构
- 运行时通过 API 动态开关：`POST /api/system/db/open` / `POST /api/system/db/close`
- 启动失败不阻止服务运行

## 🛠️ 技术栈

| 类别 | 技术 |
|------|------|
| 运行时 | Deno |
| Web 框架 | Hono |
| ORM | Sequelize |
| 数据库 | MySQL (mysql2) |
| 鉴权 | jose (JWT) |
| 密码哈希 | bcryptjs |
| 校验 | Zod |

## 📄 许可证

MIT License