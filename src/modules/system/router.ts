/**
 * 系统管理模块路由
 */
import { Hono } from "hono";
import { systemController } from "./controller.ts";
import { authMiddleware } from "../../middleware/auth.ts";
import { guardByModule } from "../../middleware/guard.ts";

const systemRouter = new Hono();

// JWT 鉴权 + 权限守卫（仅超级管理员可访问）
systemRouter.use("*", authMiddleware(true));
systemRouter.use("*", guardByModule("system"));

systemRouter.get("/info", (c) => systemController.getInfo(c));
systemRouter.post("/db/open", (c) => systemController.openDb(c));
systemRouter.post("/db/close", (c) => systemController.closeDb(c));
systemRouter.get("/db/status", (c) => systemController.getDbStatus(c));

export default systemRouter;
