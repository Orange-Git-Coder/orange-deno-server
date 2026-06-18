/**
 * @hono/zod-openapi 使用参考
 * 集中管理 OpenAPI 路由定义、Schema、Swagger UI 配置
 *
 * 用法:
 *   import { createRoute, z } from "@hono/zod-openapi";
 *   import { openapiConfig } from "./openapi.ts";
 *
 * 导入路径: import { ... } from "@hono/zod-openapi"
 *
 * 核心 API:
 *   createRoute({ method, path, request, responses })  — 定义路由契约
 *   app.openapi(route, handler)                         — 注册路由（自动校验+注入元数据）
 *   c.req.valid("query"|"json"|"param"|"header")        — 获取已校验参数
 *   .openapi({ example, description, ... })              — 给 Zod schema 附加 OpenAPI 元信息
 */

import { z } from "@hono/zod-openapi";

// ============================================================
// 通用 Schema 组件（可复用）
// ============================================================

/** 统一响应格式 */
export const apiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
    z.object({
        code: z.number().openapi({ description: "业务状态码，0=成功", example: 0 }),
        message: z.string().openapi({ description: "提示信息", example: "操作成功" }),
        data: dataSchema.openapi({ description: "响应数据" }),
        timestamp: z.string().datetime().openapi({ description: "响应时间戳" }),
    });

/** 分页查询参数 */
export const paginationQuery = {
    page: z.coerce.number().int().min(1).optional().default(1)
        .openapi({ description: "页码", example: 1 }),
    pageSize: z.coerce.number().int().min(1).max(100).optional().default(10)
        .openapi({ description: "每页条数", example: 10 }),
};

/** 分页响应 data 结构 */
export const pagedDataSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
    z.object({
        list: z.array(itemSchema).openapi({ description: "数据列表" }),
        total: z.number().openapi({ description: "总条数", example: 100 }),
        page: z.number().openapi({ description: "当前页码", example: 1 }),
        pageSize: z.number().openapi({ description: "每页条数", example: 10 }),
        totalPages: z.number().openapi({ description: "总页数", example: 10 }),
    });

/** ID 路径参数 */
export const idParam = {
    id: z.string().regex(/^\d+$/, "ID 必须为正整数")
        .openapi({ description: "记录 ID", example: "1" }),
};

// ============================================================
// createRoute 使用示例
// ============================================================

/**
 * ┌─────────────────────────────────────────────────────────┐
 * │ 示例 1: GET 列表（分页查询）                              │
 * │ 对比当前写法的改进:                                       │
 * │   - query 参数自动校验，不再手动 Number() || 1            │
 * │   - 通过 c.req.valid("query") 获取类型安全参数            │
 * │   - 自动生成 OpenAPI 文档                                │
 * └─────────────────────────────────────────────────────────┘
 *
 * import { createRoute } from "@hono/zod-openapi";
 *
 * const getUserListRoute = createRoute({
 *   method: "get",
 *   path: "/",
 *   request: {
 *     query: z.object({
 *       page: z.coerce.number().int().min(1).optional().default(1),
 *       pageSize: z.coerce.number().int().min(1).max(100).optional().default(10),
 *     }),
 *   },
 *   responses: {
 *     200: {
 *       description: "用户列表",
 *       content: { "application/json": { schema: apiResponseSchema(pagedDataSchema(userItemSchema)) } },
 *     },
 *   },
 * });
 *
 * userRouter.openapi(getUserListRoute, async (c) => {
 *   const { page, pageSize } = c.req.valid("query"); // ✅ 自动校验
 *   const result = await userService.getAllUsers(page, pageSize);
 *   return c.json({ code: 0, message: "成功", data: result, timestamp: new Date().toISOString() });
 * });
 */

/**
 * ┌─────────────────────────────────────────────────────────┐
 * │ 示例 2: POST 创建（JSON Body 校验）                      │
 * │ 对比当前写法的改进:                                       │
 * │   - 不再手动 c.req.json() + safeParse()                   │
 * │   - c.req.valid("json") 返回已校验+类型推导的数据          │
 * │   - 422 响应由框架自动返回                                │
 * └─────────────────────────────────────────────────────────┘
 *
 * const createUserRoute = createRoute({
 *   method: "post",
 *   path: "/",
 *   request: {
 *     body: {
 *       content: {
 *         "application/json": {
 *           schema: z.object({
 *             username: z.string().min(2).max(50),
 *             email: z.string().email(),
 *             password: z.string().min(6),
 *             role: z.string().optional(),
 *           }),
 *         },
 *       },
 *     },
 *   },
 *   responses: {
 *     201: { description: "创建成功", content: { "application/json": { schema: apiResponseSchema(userItemSchema) } } },
 *     409: { description: "字段冲突" },
 *   },
 * });
 *
 * userRouter.openapi(createUserRoute, async (c) => {
 *   const body = c.req.valid("json"); // ✅ 类型自动推导
 *   const newUser = await userService.createUser(body);
 *   return c.json({ code: 0, message: "创建成功", data: newUser, timestamp: new Date().toISOString() }, 201);
 * });
 */

/**
 * ┌─────────────────────────────────────────────────────────┐
 * │ 示例 3: GET 详情（路径参数）                              │
 * └─────────────────────────────────────────────────────────┘
 *
 * const getUserByIdRoute = createRoute({
 *   method: "get",
 *   path: "/{id}",
 *   request: { params: z.object({ id: z.string().regex(/^\d+$/) }) },
 *   responses: {
 *     200: { description: "用户详情", content: { ... } },
 *     404: { description: "用户不存在" },
 *   },
 * });
 *
 * userRouter.openapi(getUserByIdRoute, async (c) => {
 *   const { id } = c.req.valid("param");
 *   const user = await userService.getUserById(Number(id));
 *   if (!user) return c.json({ code: 404, message: "用户不存在", ... }, 404);
 *   return c.json({ code: 0, message: "成功", data: user, ... });
 * });
 */

/**
 * ┌─────────────────────────────────────────────────────────┐
 * │ 示例 4: PUT 更新（路径参数 + JSON Body）                   │
 * └─────────────────────────────────────────────────────────┘
 *
 * const updateUserRoute = createRoute({
 *   method: "put",
 *   path: "/{id}",
 *   request: {
 *     params: z.object({ id: z.string().regex(/^\d+$/) }),
 *     body: {
 *       content: {
 *         "application/json": {
 *           schema: z.object({
 *             username: z.string().min(2).max(50).optional(),
 *             email: z.string().email().optional(),
 *             password: z.string().min(6).optional(),
 *             role: z.string().optional(),
 *           }),
 *         },
 *       },
 *     },
 *   },
 *   responses: {
 *     200: { description: "更新成功" },
 *     404: { description: "用户不存在" },
 *     409: { description: "字段冲突" },
 *   },
 * });
 *
 * userRouter.openapi(updateUserRoute, async (c) => {
 *   const { id } = c.req.valid("param");
 *   const body = c.req.valid("json");
 *   const updated = await userService.updateUser(Number(id), body);
 *   if (!updated) return c.json({ code: 404, message: "用户不存在", ... }, 404);
 *   return c.json({ code: 0, message: "更新成功", data: updated, ... });
 * });
 */

/**
 * ┌─────────────────────────────────────────────────────────┐
 * │ 示例 5: DELETE 删除                                      │
 * └─────────────────────────────────────────────────────────┘
 *
 * const deleteUserRoute = createRoute({
 *   method: "delete",
 *   path: "/{id}",
 *   request: { params: z.object({ id: z.string().regex(/^\d+$/) }) },
 *   responses: {
 *     200: { description: "删除成功" },
 *     404: { description: "用户不存在" },
 *   },
 * });
 *
 * userRouter.openapi(deleteUserRoute, async (c) => {
 *   const { id } = c.req.valid("param");
 *   const deleted = await userService.deleteUser(Number(id));
 *   if (!deleted) return c.json({ code: 404, message: "用户不存在", ... }, 404);
 *   return c.json({ code: 0, message: "删除成功", data: null, ... });
 * });
 */

// ============================================================
// Swagger UI 配置（在 app.ts 中挂载）
// ============================================================
//
//   import { swaggerUI } from "@hono/swagger-ui";
//   app.get("/docs", swaggerUI({ url: "/openapi.json" }));
//
// 访问 http://localhost:3000/docs 即可查看 API 文档
//
// 如果需要 @hono/swagger-ui，在 deno.json 添加:
//   "@hono/swagger-ui": "npm:@hono/swagger-ui@^1"

// ============================================================
// 中间件兼容说明
// ============================================================
//
// authMiddleware / guardByModule 等中间件依然可用:
//   userRouter.use("*", authMiddleware(true));
//   userRouter.use("*", guardByModule("user"));
//   userRouter.openapi(getUserListRoute, handler);  // ✅ 正常工作
//
// 注意: app.openapi() 与 app.get() 返回的 handler 签名兼容，
// 因此 router.openapi() 与现有中间件无缝配合。

// ============================================================
// 从现有写法迁移 checklist
// ============================================================
//
// 1. import { z } from "zod"  → import { createRoute, z } from "@hono/zod-openapi"
// 2. router.get("/", handler) → router.openapi(createRoute({...}), handler)
// 3. const body = await c.req.json()    → const body = c.req.valid("json")
// 4. const page = Number(c.req.query("page")) || 1 → c.req.valid("query").page
// 5. const id = Number(c.req.param("id")) → c.req.valid("param").id
// 6. schema.safeParse(body)   → 不再需要，框架自动校验
//
// Zod schema 定义语法基本相同，只是多了 .openapi() 链式调用添加元信息。