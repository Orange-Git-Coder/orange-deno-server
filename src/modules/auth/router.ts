/**
 * 认证模块路由
 * 提供登录、登出等认证相关 API 接口
 */

import { Hono } from "hono";
import { logger } from "../../core/logger.ts";
import { success, fail } from "../../core/response.ts";
import { authService } from "./service.ts";

/** 创建认证路由 */
const authRouter = new Hono();

/**
 * POST /api/auth/login - 用户登录
 */
authRouter.post("/login", async (c) => {
    try {
        const body = await c.req.json();
        const { username, password } = body;

        const result = authService.login(username, password);

        // 登录失败
        if ("error" in result) {
            return c.json(fail(result.error), 400);
        }

        return c.json(success(result, "登录成功"));
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(`❌ 登录失败: ${message}`);
        return c.json(fail("请求数据格式错误"), 400);
    }
});

/**
 * POST /api/auth/logout - 用户登出
 */
authRouter.post("/logout", async (c) => {
    try {
        const body = await c.req.json();
        const { token } = body;

        authService.logout(token || "");
        return c.json(success(null, "登出成功"));
    } catch {
        return c.json(success(null, "登出成功"));
    }
});

/**
 * GET /api/auth/verify - 验证 token 是否有效
 */
authRouter.get("/verify", (c) => {
    const token = c.req.query("token");

    if (!token) {
        return c.json(fail("token 参数不能为空"), 400);
    }

    const isValid = authService.verifyToken(token);
    return c.json(
        success(
            { valid: isValid },
            isValid ? "Token 验证成功" : "Token 无效"
        )
    );
});

export default authRouter;