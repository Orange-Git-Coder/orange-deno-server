// ============================================================
// 待办事项数据层（Model）
// 直接操作 todos 表，不包含业务逻辑
// 写操作（create/update/delete）后自动持久化到 .db 文件
// ============================================================
import { eq, sql } from "drizzle-orm";
import { getDatabase, saveDatabase } from "../db/connection.ts";
import { todos } from "../db/schema.ts";
import { generate_id, now } from "../utils/uuid.ts";
import type { todo, create_todo_input, update_todo_input } from "../types/index.ts";

export const todo_model = {
    /** 查询所有待办事项 */
    find_all(): todo[] {
        return getDatabase().select().from(todos).all();
    },

    /** 分页查询待办事项 */
    find_paginated(page: number, page_size: number): { list: todo[]; total: number } {
        const db = getDatabase();
        // 查询总数
        const total = db.select({ count: sql<number>`count(*)` }).from(todos).get()!.count;
        // 分页查询
        const list = db.select().from(todos)
            .limit(page_size)
            .offset((page - 1) * page_size)
            .all();
        return { list, total };
    },

    /** 根据 ID 查询单条待办事项 */
    find_by_id(id: string): todo | undefined {
        return getDatabase().select().from(todos).where(eq(todos.id, id)).get();
    },

    /** 创建待办事项 */
    async create(input: create_todo_input): Promise<todo> {
        const db = getDatabase();
        const t: todo = {
            id: generate_id(),
            title: input.title,
            description: input.description ?? null,
            completed: false,
            created_at: now(),
            updated_at: now(),
        };
        db.insert(todos).values(t).run();
        await saveDatabase(); // 写操作后立即持久化
        return t;
    },

    /** 更新待办事项（部分更新，只修改传入的字段） */
    async update(id: string, input: update_todo_input): Promise<todo | null> {
        const db = getDatabase();
        const existing = db.select().from(todos).where(eq(todos.id, id)).get();
        if (!existing) return null; // 记录不存在

        // 合并更新：传入的值覆盖旧值，未传入的保持原样
        const updated: todo = {
            ...existing,
            title: input.title ?? existing.title,
            description: input.description !== undefined ? input.description : existing.description,
            completed: input.completed ?? existing.completed,
            updated_at: now(),
        };

        db.update(todos)
            .set({
                title: updated.title,
                description: updated.description,
                completed: updated.completed,
                updated_at: updated.updated_at,
            })
            .where(eq(todos.id, id))
            .run();

        await saveDatabase();
        return updated;
    },

    /** 删除待办事项 */
    async remove(id: string): Promise<boolean> {
        const db = getDatabase();
        const existing = db.select().from(todos).where(eq(todos.id, id)).get();
        if (!existing) return false; // 记录不存在
        db.delete(todos).where(eq(todos.id, id)).run();
        await saveDatabase();
        return true;
    },
};