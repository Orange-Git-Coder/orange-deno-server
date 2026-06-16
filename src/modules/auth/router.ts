/**
 * 认证模块路由
 * 提供登录、注册、登出、token 验证等 API
 */

import { Hono } from "hono";
import { z } from "zod";
import { logger } from "../../utils/logger.ts";
import { success, fail } from "../../utils/response.ts";
import { authService } from "./service.ts";
import { userService } from "../user/service.ts";

const authRouter = new Hono();

const loginSchema = z.object({
    username: z.string().min(1, "用户名不能为空"),
    password: z.string().min(1, "密码不能为空"),
});

const registerSchema = z.object({
    username: z.string().min(2, "用户名至少2个字符").max(50),
    email: z.string().email("邮箱格式不正确"),
    password: z.string().min(6, "密码至少6个字符"),
    role: z.string().optional(),
});

authRouter.post("/register", async (c) => {
    try {
        const body = await c.req.json();
        const parsed = registerSchema.safeParse(body);
        if (!parsed.success) {
            const msg = parsed.error.errors.map((e) => e.message).join("; ");
            return c.json(fail(msg), 400);
        }
        const newUser = await userService.createUser(parsed.data);
        logger.info(`✅ 新用户注册成功: ${newUser.username}`);
        return c.json(success(newUser, "注册成功"), 201);
    } catch (err: unknown) {
        if (userService.isUniqueError(err)) {
            return c.json(fail(`${userService.getUniqueField(err)}已存在`), 409);
        }
        return c.json(fail("注册失败"), 400);
    }
});

authRouter.post("/login", async (c) => {
    try {
        const body = await c.req.json();
        const parsed = loginSchema.safeParse(body);
        if (!parsed.success) {
            const msg = parsed.error.errors.map((e) => e.message).join("; ");
            return c.json(fail(msg), 400);
        }
        const result = await authService.login(parsed.data.username, parsed.data.password);
        if ("error" in result) return c.json(fail(result.error), 400);
        return c.json(success(result, "登录成功"));
    } catch (err: unknown) {
        return c.json(fail("登录失败"), 400);
    }
});

authRouter.post("/logout", async (c) => {
    try {
        const body = await c.req.json();
        await authService.logout(body.token || "");
        return c.json(success(null, "登出成功"));
    } catch {
        return c.json(success(null, "登出成功"));
    }
});

authRouter.get("/verify", async (c) => {
    const token = c.req.query("token");
    if (!token) return c.json(fail("token 参数不能为空"), 400);
    try {
        const isValid = await authService.verifyToken(token);
        return c.json(success({ valid: isValid }, isValid ? "Token 验证成功" : "Token 无效"));
    } catch (err: unknown) {
        return c.json(fail("Token 验证失败"), 500);
    }
});

export default authRouter;