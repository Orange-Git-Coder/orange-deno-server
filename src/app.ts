// ============================================================
// Hono 应用实例（路由从 barrel 自动注册）
// ============================================================
import { Hono } from "hono";
import { requestLogger } from "./middleware/logger.ts";
import { corsMiddleware } from "./middleware/cors.ts";
import { globalErrorHandler } from "./middleware/error.ts";
import { moduleMap } from "./modules/index.ts";
import type { AppConfig } from "./config/constants.ts";

// deno-lint-ignore no-explicit-any
export function createApp(_config: AppConfig): Hono<any, any, any> {
    const app = new Hono();

    app.use("*", requestLogger());
    app.use("*", corsMiddleware());
    app.onError(globalErrorHandler);

    app.get("/", (c) => c.json({ status: "ok" }));

    for (const [prefix, controller] of moduleMap) {
        app.route(prefix as string, controller);
    }

    return app;
}