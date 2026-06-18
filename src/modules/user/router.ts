/**
 * 用户模块路由
 * 提供用户相关的 API 接口 - 需要 JWT 鉴权 - 使用 Zod 校验 - 支持分页
 */

import { Hono } from "hono";
import { z } from "zod";
import { logger } from "../../utils/logger.ts";
import { success, fail, error } from "../../utils/response.ts";
import { authMiddleware } from "../../middleware/auth.ts";
import { guardByModule } from "../../middleware/guard.ts";
import { userService } from "./service.ts";
import { config } from "../../config/index.ts";

const userRouter = new Hono();

const createUserSchema = z.object({
    username: z.string().min(2, "用户名至少2个字符").max(50, "用户名最多50个字符"),
    email: z.string().email("邮箱格式不正确"),
    password: z.string().min(6, "密码至少6个字符"),
    role: z.string().optional(),
});

const updateUserSchema = z.object({
    username: z.string().min(2).max(50).optional(),
    email: z.string().email("邮箱格式不正确").optional(),
    password: z.string().min(6, "密码至少6个字符").optional(),
    role: z.string().optional(),
});

userRouter.use("*", authMiddleware(true));
userRouter.use("*", guardByModule("user"));

userRouter.get("/", async (c) => {
    try {
        const { defaultPageSize, maxPageSize } = config.pagination;
        const page = Math.max(1, Number(c.req.query("page")) || 1);
        const pageSize = Math.min(maxPageSize, Math.max(1, Number(c.req.query("pageSize")) || defaultPageSize));
        const result = await userService.getAllUsers(page, pageSize);
        return c.json(success(result, "查询用户列表成功"));
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(`❌ 获取用户列表失败: ${message}`);
        return c.json(error("获取用户列表失败"), 500);
    }
});

userRouter.get("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (Number.isNaN(id)) return c.json(fail("用户ID格式不正确"), 400);
    try {
        const user = await userService.getUserById(id);
        if (!user) return c.json(fail("用户不存在"), 404);
        return c.json(success(user, "查询用户成功"));
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(`❌ 查询用户失败: ${message}`);
        return c.json(error("查询用户失败"), 500);
    }
});

userRouter.post("/", async (c) => {
    try {
        const body = await c.req.json();
        const parsed = createUserSchema.safeParse(body);
        if (!parsed.success) {
            const msg = parsed.error.errors.map((e) => e.message).join("; ");
            return c.json(fail(msg), 400);
        }
        const newUser = await userService.createUser(parsed.data);
        return c.json(success(newUser, "用户创建成功"), 201);
    } catch (err: unknown) {
        if (userService.isUniqueError(err)) {
            return c.json(fail(`${userService.getUniqueField(err)}已存在`), 409);
        }
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(`❌ 创建用户失败: ${message}`);
        return c.json(error("请求数据格式错误"), 400);
    }
});

userRouter.put("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (Number.isNaN(id)) return c.json(fail("用户ID格式不正确"), 400);
    try {
        const body = await c.req.json();
        const parsed = updateUserSchema.safeParse(body);
        if (!parsed.success) {
            const msg = parsed.error.errors.map((e) => e.message).join("; ");
            return c.json(fail(msg), 400);
        }
        const updated = await userService.updateUser(id, parsed.data);
        if (!updated) return c.json(fail("用户不存在"), 404);
        return c.json(success(updated, "用户更新成功"));
    } catch (err: unknown) {
        if (userService.isUniqueError(err)) {
            return c.json(fail(`${userService.getUniqueField(err)}已存在`), 409);
        }
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(`❌ 更新用户失败: ${message}`);
        return c.json(error("请求数据格式错误"), 400);
    }
});

userRouter.delete("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (Number.isNaN(id)) return c.json(fail("用户ID格式不正确"), 400);
    try {
        const deleted = await userService.deleteUser(id);
        if (!deleted) return c.json(fail("用户不存在"), 404);
        return c.json(success(null, "用户删除成功"));
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(`❌ 删除用户失败: ${message}`);
        return c.json(error("删除用户失败"), 500);
    }
});

export default userRouter;