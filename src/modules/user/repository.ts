// ============================================================
// 用户模块 - 数据访问层
// ============================================================
import { User } from "../../database/models/user.model.ts";
import type { User as UserType } from "./types.ts";

export async function findAll(): Promise<UserType[]> {
    const rows = await User.findAll({ raw: true });
    return rows.map(toUser);
}

export async function findById(id: number): Promise<UserType | null> {
    const row = await User.findByPk(id, { raw: true });
    return row ? toUser(row) : null;
}

export async function findByEmail(email: string): Promise<UserType | null> {
    const row = await User.findOne({ where: { email }, raw: true });
    return row ? toUser(row) : null;
}

export async function create(data: { name: string; email: string }): Promise<UserType> {
    const instance = await User.create(data);
    return toUser(instance);
}

export async function update(id: number, data: Record<string, unknown>): Promise<UserType | null> {
    await User.update(data, { where: { id } });
    return findById(id);
}

export async function remove(id: number): Promise<void> {
    await User.destroy({ where: { id } });
}

// deno-lint-ignore no-explicit-any
function toUser(row: any): UserType {
    return {
        id: row.id,
        name: row.name,
        email: row.email,
        createdAt: row.createdAt ?? row.created_at ?? "",
        updatedAt: row.updatedAt ?? row.updated_at ?? "",
    };
}