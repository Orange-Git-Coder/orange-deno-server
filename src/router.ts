// ============================================================
// HTTP 路由层
// 提供类似 Express/Koa 风格的路由注册和请求分发
// 支持 GET/POST/PUT/DELETE 方法，使用 URLPattern 匹配路径
// 统一捕获所有异常并返回 JSON 错误响应
// ============================================================

/** 路由处理函数签名：接收原始 Request 和路径参数，返回 Response */
type handler = (req: Request, params: Record<string, string>) => Response | Promise<Response>;

/** 单条路由记录 */
type route = {
    method: string;       // HTTP 方法（GET/POST/PUT/DELETE）
    pattern: URLPattern;  // URL 匹配模式（支持 :id 参数）
    handler: handler;     // 处理函数
};

/** 路由表：按注册顺序存储，匹配时按序遍历 */
const routes: route[] = [];

/**
 * 批量注册路由（推荐方式）
 * 
 * 使用示例：
 *   register("/api/todos", {
 *     "GET /":     list,
 *     "GET /:id":  getById,
 *     "POST /":    create,
 *     "PUT /:id":  update,
 *     "DELETE /:id": remove,
 *   });
 */
export const register = (prefix: string, routeMap: Record<string, handler>) => {
    for (const [spec, h] of Object.entries(routeMap)) {
        // spec 格式: "METHOD /path"
        const spaceIndex = spec.indexOf(" ");
        const method = spec.slice(0, spaceIndex).toUpperCase();
        const subPath = spec.slice(spaceIndex + 1);
        // 拼接后去掉尾部斜杠（如 "/api/todos/" → "/api/todos"）
        const fullPath = (prefix + subPath).replace(/\/$/, "") || "/";

        routes.push({ method, pattern: new URLPattern({ pathname: fullPath }), handler: h });
    }
};

/** 注册 GET 路由（保留兼容） */
export const get = (path: string, h: handler) => {
    routes.push({ method: "GET", pattern: new URLPattern({ pathname: path }), handler: h });
};

/** 注册 POST 路由（保留兼容） */
export const post = (path: string, h: handler) => {
    routes.push({ method: "POST", pattern: new URLPattern({ pathname: path }), handler: h });
};

/** 注册 PUT 路由（保留兼容） */
export const put = (path: string, h: handler) => {
    routes.push({ method: "PUT", pattern: new URLPattern({ pathname: path }), handler: h });
};

/** 注册 DELETE 路由（保留兼容） */
export const del = (path: string, h: handler) => {
    routes.push({ method: "DELETE", pattern: new URLPattern({ pathname: path }), handler: h });
};

/**
 * 核心请求处理函数
 * 遍历路由表，找到第一个匹配的路径和方法，执行对应 handler
 * - 匹配成功 → 执行 handler，记录日志并返回响应
 * - handler 抛出异常 → 捕获后返回 JSON 错误响应（status 和 message 取自异常）
 * - 无匹配路由 → 返回 404
 */
export const handle = async (req: Request): Promise<Response> => {
    const url = new URL(req.url);

    for (const r of routes) {
        // 方法不匹配则跳过
        if (r.method !== req.method) continue;
        // URLPattern 路径匹配
        const match = r.pattern.exec(url);
        if (match) {
            // 提取路径参数（如 :id → { id: "xxx" }）
            const params = match.pathname.groups as Record<string, string>;
            try {
                const start = Date.now();
                const res = await r.handler(req, params);
                console.log(`${req.method} ${url.pathname} → ${res.status} ${Date.now() - start}ms`);
                return res;
            } catch (err) {
                // 统一异常处理：Service 层抛出的 http_error 在此处转为 JSON 响应
                const message = err instanceof Error ? err.message : "server error";
                const status = (err as { status?: number }).status ?? 500;
                console.error("error:", message);
                return new Response(
                    JSON.stringify({ code: status, message, data: null }),
                    { status, headers: { "content-type": "application/json" } },
                );
            }
        }
    }

    // 无匹配路由 → 404
    return new Response(JSON.stringify({ code: 404, message: "not found", data: null }), {
        status: 404,
        headers: { "content-type": "application/json" },
    });
};

/** 启动 Deno HTTP 服务器 */
export const serve = (port: number) => {
    Deno.serve({ port }, handle);
};