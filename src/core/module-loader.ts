/**
 * 模块自动加载器
 * 扫描 src/modules/ 目录，自动发现并注册所有模块路由
 */

import { type Hono } from "hono";
import { logger } from "../utils/logger.ts";
import { config } from "../config/index.ts";

const importRouter = async (filePath: string): Promise<{ default: Hono }> => {
    const url = new URL(filePath, import.meta.url);
    return await import(url.href);
};

const autoRegisterRoutes = async (app: Hono): Promise<void> => {
    logger.info("🔍 正在扫描模块路由...");

    const modulesDir = new URL("../modules", import.meta.url);
    let registeredCount = 0;

    try {
        for await (const entry of Deno.readDir(modulesDir)) {
            if (!entry.isDirectory) continue;

            const moduleName = entry.name;
            const routerPath = new URL(`../modules/${moduleName}/router.ts`, import.meta.url);

            try {
                await Deno.stat(routerPath);
            } catch {
                logger.warn(`⚠️ 模块 "${moduleName}" 缺少 router.ts，已跳过`);
                continue;
            }

            try {
                const module = await importRouter(routerPath.href);
                const prefix = `${config.server.apiPrefix}/${moduleName}`;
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

export const moduleLoader = { autoRegisterRoutes };