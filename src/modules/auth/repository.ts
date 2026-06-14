// ============================================================
// 认证模块 - 数据访问层
// ============================================================
import { Account } from "../../database/models/account.model.ts";

export async function findByUsername(username: string) {
    return Account.findOne({ where: { username }, raw: true });
}

export async function create(data: { username: string; password: string }) {
    return Account.create(data);
}