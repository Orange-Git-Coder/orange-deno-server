/**
 * 用户模块路由
 * 提供用户相关的 API 接口 - 需要 JWT 鉴权 - 使用 Zod 校验 - 支持分页
 */
import { Hono } from "hono";
import { userController } from "./controller.ts";
import { authMiddleware } from "../../middleware/auth.ts";
import { guardByModule } from "../../middleware/guard.ts";

const userRouter = new Hono();

userRouter.use("*", authMiddleware(true));
userRouter.use("*", guardByModule("user"));

userRouter.get("/", (c) => userController.getAll(c));
userRouter.get("/:id", (c) => userController.getById(c));
userRouter.post("/", (c) => userController.create(c));
userRouter.put("/:id", (c) => userController.update(c));
userRouter.delete("/:id", (c) => userController.remove(c));

export default userRouter;
