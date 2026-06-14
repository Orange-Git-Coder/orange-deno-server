# orange-deno 🍊

轻量级 Deno HTTP 框架，自定义路由 + MVC 分层架构，基于 sql.js + Drizzle ORM。

## 📁 项目结构

```
orange-deno/
├── main.ts                    # 入口：初始化数据库 → 注册路由 → 启动服务
├── deno.json                  # Deno 配置 & 任务
├── src/
│   ├── app.ts                 # 路由注册（集中管理）
│   ├── router.ts              # HTTP 路由器（支持 GET/POST/PUT/DELETE）
│   ├── config/
│   │   └── index.ts           # 配置（端口、数据库路径）
│   ├── db/
│   │   ├── connection.ts      # 数据库连接 & 自动建表
│   │   └── schema.ts          # Drizzle ORM 表定义
│   ├── controllers/           # 控制器（请求解析、响应封装）
│   │   └── todo_controller.ts
│   ├── services/              # 业务逻辑层
│   │   └── todo_service.ts
│   ├── models/                # 数据模型（数据库操作）
│   │   └── todo_model.ts
│   ├── types/
│   │   └── index.ts           # TypeScript 类型定义
│   └── utils/
│       ├── response.ts        # 统一 JSON 响应格式
│       └── uuid.ts            # UUID 生成 & 时间工具
└── tests/
    └── main_test.ts           # API 集成测试
```

## 🚀 快速开始

```bash
# 开发模式（热重载）
deno task dev

# 生产模式
deno task start

# 运行测试
deno task test
```

## 📡 API 接口

### 待办事项

| 方法   | 路径             | 说明             |
| ------ | ---------------- | ---------------- |
| GET    | `/api/todos`     | 待办列表（分页） |
| GET    | `/api/todos/:id` | 待办详情         |
| POST   | `/api/todos`     | 创建待办         |
| PUT    | `/api/todos/:id` | 更新待办         |
| DELETE | `/api/todos/:id` | 删除待办         |

### 查询参数

`GET /api/todos?page=1&page_size=10`

### 请求示例

```bash
# 查询列表
curl http://localhost:3000/api/todos

# 创建待办
curl -X POST http://localhost:3000/api/todos \
  -H "Content-Type: application/json" \
  -d '{"title": "学习 Deno"}'

# 更新待办
curl -X PUT http://localhost:3000/api/todos/{id} \
  -H "Content-Type: application/json" \
  -d '{"title": "学习 Deno 路由", "completed": true}'
```

## 📝 统一响应格式

```json
{
    "code": 200,
    "message": "success",
    "data": {},
    "timestamp": "2026-06-13T14:00:00.000Z"
}
```

## 🛠 技术栈

| 组件        | 用途                      |
| ----------- | ------------------------- |
| Deno        | 运行时                    |
| TypeScript  | 开发语言                  |
| sql.js      | SQLite 数据库引擎（WASM） |
| Drizzle ORM | 类型安全的数据库查询      |
| URLPattern  | 路由匹配（Deno 原生）     |

## 🏗 路由风格

Controller 内声明路由，`app.ts` 一行注册：

```ts
// src/controllers/todo_controller.ts
export const routes = {
    "GET /": list,
    "GET /:id": get_by_id,
    "POST /": create,
    "PUT /:id": update,
    "DELETE /:id": remove,
};

// src/app.ts
register("/api/todos", todo_routes);
```
project/
│
├── deno.json
│
├── main.ts                # 项目入口
│
├── src/
│   │
│   ├── app.ts             # Hono实例
│   │
│   ├── config/
│   │   └── constants.ts
│   │
│   ├── database/
│   │   ├── mysql.ts
│   │   ├── redis.ts
│   │   └── index.ts
│   │
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── logger.ts
│   │   ├── cors.ts
│   │   └── error.ts
│   │
│   ├── modules/
│   │   │
│   │   ├── user/
│   │   │   ├── controller.ts
│   │   │   ├── service.ts
│   │   │   ├── repository.ts
│   │   │   ├── schema.ts
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   │
│   │   ├── auth/
│   │   │   ├── controller.ts
│   │   │   ├── service.ts
│   │   │   ├── repository.ts
│   │   │   └── index.ts
│   │   │
│   ├── utils/
│   │   ├── response.ts
│   │   ├── crypto.ts
│   │   ├── logger.ts
│   │   └── helper.ts
│   │
│   └── types/
│       └── global.d.ts
│
├── storage/
│   ├── uploads/
│   ├── temp/
│   └── logs/
│
└── 