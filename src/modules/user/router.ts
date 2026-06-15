/**
 * 用户模块路由
 * 提供用户相关的 API 接口
 */

import { Hono } from "hono";
import { logger } from "../../core/logger.ts";
import { success, fail, error } from "../../core/response.ts";
import { userService } from "./service.ts";

/** 创建用户路由 */
const userRouter = new Hono();

/**
 * GET /api/users - 获取用户列表
 */
userRouter.get("/", (c) => {
    const users = userService.getAllUsers();
    return c.json(success(users, "查询用户列表成功"));
});

/**
 * GET /api/users/:id - 根据ID获取单个用户
 */
userRouter.get("/:id", (c) => {
    const id = Number(c.req.param("id"));
    logger.info(`🔍 查询用户 ID: ${id}`);

    if (Number.isNaN(id)) {
        return c.json(fail("用户ID格式不正确"), 400);
    }

    const user = userService.getUserById(id);
    if (!user) {
        logger.warn(`⚠️ 用户不存在: ID=${id}`);
        return c.json(fail("用户不存在"), 404);
    }

    return c.json(success(user, "查询用户成功"));
});

/**
 * POST /api/users - 创建新用户
 */
userRouter.post("/", async (c) => {
    try {
        const body = await c.req.json();
        const newUser = userService.createUser(body);
        return c.json(success(newUser, "用户创建成功"), 201);
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(`❌ 创建用户失败: ${message}`);
        return c.json(error("请求数据格式错误"), 400);
    }
});

/**
 * PUT /api/users/:id - 更新用户信息
 */
userRouter.put("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    logger.info(`✏️ 更新用户 ID: ${id}`);

    if (Number.isNaN(id)) {
        return c.json(fail("用户ID格式不正确"), 400);
    }

    const user = userService.getUserById(id);
    if (!user) {
        return c.json(fail("用户不存在"), 404);
    }

    try {
        const body = await c.req.json();
        const updated = userService.updateUser(id, body);
        return c.json(success(updated, "用户更新成功"));
    } catch {
        return c.json(error("请求数据格式错误"), 400);
    }
});

/**
 * DELETE /api/users/:id - 删除用户
 */
userRouter.delete("/:id", (c) => {
    const id = Number(c.req.param("id"));
    logger.info(`🗑️ 删除用户 ID: ${id}`);

    if (Number.isNaN(id)) {
        return c.json(fail("用户ID格式不正确"), 400);
    }

    const deleted = userService.deleteUser(id);
    if (!deleted) {
        return c.json(fail("用户不存在"), 404);
    }

    return c.json(success(null, "用户删除成功"));
});

export default userRouter;