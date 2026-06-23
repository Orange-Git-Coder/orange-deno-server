/**
 * 认证模块路由
 * 提供登录、注册、登出、token 刷新、token 验证等 API
 */
import { Hono } from "hono";
import { authController } from "./controller.ts";
import { authMiddleware } from "../../middleware/auth.ts";
import { loginRateLimiter } from "../../middleware/rate-limiter.ts";

const authRouter = new Hono();

authRouter.post("/register", (c) => authController.register(c));
authRouter.post("/login", loginRateLimiter(), (c) => authController.login(c));
authRouter.post("/refresh", (c) => authController.refresh(c));
authRouter.post("/logout", authMiddleware(true), (c) => authController.logout(c));
authRouter.get("/verify", (c) => authController.verify(c));

export default authRouter;
