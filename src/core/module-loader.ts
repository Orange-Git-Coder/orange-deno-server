/**
 * 模块自动加载器
 * 扫描 src/modules/ 目录，自动发现并注册所有模块路由
 */

import { type Hono } from "hono";
import { logger } from "./logger.ts";

/**
 * 从文件路径导入模块路由（默认导出）
 * @param filePath - router.ts 的完整路径
 * @returns 导入的模块对象
 */
const importRouter = async (filePath: string): Promise<{ default: Hono }> => {
    // 使用 file:// URL 进行动态导入
    const url = new URL(filePath, import.meta.url);
    return await import(url.href);
};

/**
 * 自动扫描并注册所有模块路由
 * 遍历 src/modules/ 下的每个子目录，查找 router.ts 并注册到 /api/{目录名}
 * @param app - Hono 应用实例
 */
const autoRegisterRoutes = async (app: Hono): Promise<void> => {
    logger.info("🔍 正在扫描模块路由...");

    // 获取 src/modules 目录的路径
    const modulesDir = new URL("../modules", import.meta.url);

    let registeredCount = 0;

    try {
        // 遍历 modules 目录下的所有子目录
        for await (const entry of Deno.readDir(modulesDir)) {
            if (!entry.isDirectory) continue;

            const moduleName = entry.name;
            const routerPath = new URL(`../modules/${moduleName}/router.ts`, import.meta.url);

            // 检查 router.ts 是否存在
            try {
                await Deno.stat(routerPath);
            } catch {
                logger.warn(`⚠️ 模块 "${moduleName}" 缺少 router.ts，已跳过`);
                continue;
            }

            // 动态导入路由模块
            try {
                const module = await importRouter(routerPath.href);
                const prefix = `/api/${moduleName}`;
                app.route(prefix, module.default);
                registeredCount++;
                logger.info(`✅ 自动注册模块路由: ${prefix}`);
            } catch (err: unknown) {
                const message = err instanceof Error ? err.message : "未知错误";
                logger.error(`❌ 加载模块 "${moduleName}" 失败: ${message}`);
            }
        }
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(`❌ 扫描模块目录失败: ${message}`);
    }

    logger.info(`📦 共注册 ${registeredCount} 个模块路由`);
};

export const moduleLoader = {
    autoRegisterRoutes,
};