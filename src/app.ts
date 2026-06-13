// ============================================================
// 路由注册（应用入口）
// 在这里将所有 Controller 的路由批量注册
// ============================================================
import { register } from "./router.ts";
import { routes as todo_routes } from "./controllers/todo_controller.ts";

// 批量注册路由
register("/api/todos", todo_routes);

export { handle } from "./router.ts";