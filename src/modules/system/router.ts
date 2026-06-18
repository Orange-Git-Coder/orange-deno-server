/**
 * 系统管理模块路由
 */

import { Hono } from "hono";
import { success, fail } from "../../utils/response.ts";
import { systemService } from "./service.ts";
import { authMiddleware } from "../../middleware/auth.ts";
import { guardByModule } from "../../middleware/guard.ts";

const systemRouter = new Hono();

// JWT 鉴权 + 权限守卫（仅超级管理员可访问）
systemRouter.use("*", authMiddleware(true));
systemRouter.use("*", guardByModule("system"));

systemRouter.get("/info", (c) => c.json(success(systemService.getSystemInfo(), "查询系统信息成功")));

systemRouter.post("/db/open", async (c) => {
    const result = await systemService.openDatabase();
    if (!result.success) return c.json(fail(result.message), 500);
    return c.json(success({ status: result.status }, result.message));
});

systemRouter.post("/db/close", async (c) => {
    const result = await systemService.closeDatabase();
    if (!result.success) return c.json(fail(result.message), 500);
    return c.json(success({ status: result.status }, result.message));
});

systemRouter.get("/db/status", (c) => {
    const dbStatus = systemService.getDbStatus();
    return c.json(success(dbStatus, "查询数据库状态成功"));
});

export default systemRouter;
