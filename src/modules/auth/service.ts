// ============================================================
// 认证模块 - 业务逻辑层（骨架）
// ============================================================
import { ConflictError } from "../../middleware/error.ts";

export async function register(data: { username: string; password: string }) {
    // TODO: 实现注册逻辑
    return { id: 1, username: data.username };
}

export async function login(data: { username: string; password: string }) {
    // TODO: 实现登录逻辑
    return { token: "placeholder" };
}