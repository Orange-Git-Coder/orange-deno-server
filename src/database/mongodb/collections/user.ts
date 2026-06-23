/**
 * User 集合定义 (MongoDB)
 * 定义文档结构、获取集合引用、创建索引
 */
import type { Db } from "mongodb";

/** User 文档接口 */
export interface UserDocument {
    id: number;
    username: string;
    email: string;
    password: string;
    role: string;
    createdAt: Date;
    updatedAt: Date;
}

/** 获取 users 集合（带类型） */
export const getUserCollection = (db: Db) => db.collection<UserDocument>("users");

/** 创建索引（启动时调用一次） */
export const ensureUserIndexes = async (db: Db): Promise<void> => {
    const col = getUserCollection(db);
    await col.createIndex({ id: 1 }, { unique: true });
    await col.createIndex({ username: 1 }, { unique: true });
    await col.createIndex({ email: 1 }, { unique: true });
};
