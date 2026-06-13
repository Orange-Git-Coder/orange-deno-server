// ============================================================
// 待办事项业务层（Service）
// 调用 Model 层，处理业务校验和错误
// 找不到资源时抛出 http_error，由 router.ts 统一捕获为 JSON 响应
// ============================================================
import { todo_model } from "../models/todo_model.ts";
import type { create_todo_input, todo, update_todo_input } from "../types/index.ts";

/** 业务异常类：status 对应 HTTP 状态码，message 为错误描述 */
class http_error extends Error {
    constructor(public status: number, message: string) {
        super(message);
    }
}

export const todo_service = {
    /** 分页查询待办事项列表 */
    list(page: number, page_size: number) {
        return todo_model.find_paginated(page, page_size);
    },

    /** 根据 ID 查询待办事项，不存在则抛 404 */
    get_by_id(id: string): todo {
        const t = todo_model.find_by_id(id);
        if (!t) throw new http_error(404, `todo ${id} not found`);
        return t;
    },

    /** 创建待办事项 */
    async create(input: create_todo_input): Promise<todo> {
        return await todo_model.create(input);
    },

    /** 更新待办事项，不存在则抛 404 */
    async update(id: string, input: update_todo_input): Promise<todo> {
        const t = await todo_model.update(id, input);
        if (!t) throw new http_error(404, `todo ${id} not found`);
        return t;
    },

    /** 删除待办事项，不存在则抛 404 */
    async remove(id: string): Promise<void> {
        const ok = await todo_model.remove(id);
        if (!ok) throw new http_error(404, `todo ${id} not found`);
    },
};