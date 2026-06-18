/**
 * 系统管理模块控制器
 * 处理 HTTP 请求解析、响应格式化
 */
import { type Context } from "hono";
import { fail, success } from "../../utils/response.ts";
import { systemService } from "./service.ts";

class SystemController {
    /** GET /api/system/info - 获取系统信息 */
    getInfo(c: Context): Response {
        return c.json(
            success(systemService.getSystemInfo(), "查询系统信息成功"),
        );
    }

    /** POST /api/system/db/open - 打开数据库连接 */
    async openDb(c: Context): Promise<Response> {
        const result = await systemService.openDatabase();
        if (!result.success) return c.json(fail(result.message), 500);
        return c.json(success({ status: result.status }, result.message));
    }

    /** POST /api/system/db/close - 关闭数据库连接 */
    async closeDb(c: Context): Promise<Response> {
        const result = await systemService.closeDatabase();
        if (!result.success) return c.json(fail(result.message), 500);
        return c.json(success({ status: result.status }, result.message));
    }

    /** GET /api/system/db/status - 查询数据库状态 */
    getDbStatus(c: Context): Response {
        const dbStatus = systemService.getDbStatus();
        return c.json(success(dbStatus, "查询数据库状态成功"));
    }
}

export const systemController = new SystemController();
