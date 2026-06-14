// ============================================================
// 用户模块 - 业务逻辑层
// ============================================================
import * as repo from "./repository.ts";
import { NotFoundError, ConflictError } from "../../middleware/error.ts";
import { now } from "../../middleware/helper.ts";
import type { User, CreateUserBody, UpdateUserBody } from "./types.ts";

export async function list(): Promise<User[]> {
    return repo.findAll();
}

export async function detail(id: number): Promise<User> {
    const u = await repo.findById(id);
    if (!u) throw new NotFoundError(`用户 ${id} 不存在`);
    return u;
}

export async function create(input: CreateUserBody): Promise<User> {
    if (await repo.findByEmail(input.email)) {
        throw new ConflictError(`邮箱 "${input.email}" 已被注册`);
    }
    return repo.create(input);
}

export async function update(id: number, input: UpdateUserBody): Promise<User> {
    await detail(id);

    if (input.email) {
        const dup = await repo.findByEmail(input.email);
        if (dup && dup.id !== id) throw new ConflictError(`邮箱 "${input.email}" 已被使用`);
    }

    return (await repo.update(id, { ...input, updatedAt: now() }))!;
}

export async function remove(id: number): Promise<void> {
    await detail(id);
    await repo.remove(id);
}