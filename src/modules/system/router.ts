/**
 * 系统管理模块路由
 * 提供系统信息、数据库管理等接口
 */

import { Hono } from "hono";
import { success, fail } from "../../core/response.ts";
import { systemService } from "./service.ts";

/** 创建系统管理路由 */
const systemRouter = new Hono();

/**
 * GET /api/system/info - 获取系统信息
 */
systemRouter.get("/info", (c) => {
    const info = systemService.getSystemInfo();
    return c.json(success(info, "查询系统信息成功"));
});

/**
 * POST /api/system/db/open - 开启数据库连接
 */
systemRouter.post("/db/open", async (c) => {
    const result = await systemService.openDatabase();
    if (!result.success) {
        return c.json(fail(result.message), 500);
    }
    return c.json(success({ status: result.status }, result.message));
});

/**
 * POST /api/system/db/close - 关闭数据库连接
 */
systemRouter.post("/db/close", async (c) => {
    const result = await systemService.closeDatabase();
    if (!result.success) {
        return c.json(fail(result.message), 500);
    }
    return c.json(success({ status: result.status }, result.message));
});

/**
 * GET /api/system/db/status - 查询数据库连接状态
 */
systemRouter.get("/db/status", (c) => {
    const dbStatus = systemService.getDbStatus();
    return c.json(success(dbStatus, "查询数据库状态成功"));
});

export default systemRouter;