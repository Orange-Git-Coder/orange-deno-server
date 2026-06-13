// ============================================================
// 待办事项控制器（Controller）
// 解析 HTTP 请求（路径参数、查询参数、请求体），进行参数校验
// 调用 Service 层处理业务，返回统一格式 JSON 响应
// ============================================================
import { todo_service } from "../services/todo_service.ts";
import { success, created } from "../utils/response.ts";
import type { create_todo_input, update_todo_input } from "../types/index.ts";

/** 构造 JSON 响应对象 */
const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json" },
    });

/** GET /api/todos - 分页查询待办事项列表 */
export const list = async (req: Request, _params: Record<string, string>) => {
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get("page") || "1");
    const page_size = parseInt(url.searchParams.get("page_size") || "10");
    return json(success(todo_service.list(page, page_size)));
};

/** GET /api/todos/:id - 查询单条待办事项 */
export const get_by_id = (_req: Request, params: Record<string, string>) => {
    return json(success(todo_service.get_by_id(params.id)));
};

/** POST /api/todos - 创建待办事项 */
export const create = async (req: Request, _params: Record<string, string>) => {
    const body = await req.json() as create_todo_input;

    // 参数校验：title 必填
    if (!body.title) {
        return json({ code: 400, message: "title required", data: null }, 400);
    }

    return json(created(await todo_service.create(body)), 201);
};

/** PUT /api/todos/:id - 更新待办事项 */
export const update = async (req: Request, params: Record<string, string>) => {
    const body = await req.json() as update_todo_input;
    return json(success(await todo_service.update(params.id, body)));
};

/** DELETE /api/todos/:id - 删除待办事项 */
export const remove = async (_req: Request, params: Record<string, string>) => {
    await todo_service.remove(params.id);
    return json(success(null, "deleted"));
};

/** 路由声明 */
export const routes = {
    "GET /":     list,
    "GET /:id":  get_by_id,
    "POST /":    create,
    "PUT /:id":  update,
    "DELETE /:id": remove,
};
