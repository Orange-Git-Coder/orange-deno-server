/**
 * 用户模块服务层 (MongoDB)
 * 通过 MongoDB 原生驱动操作 users 集合
 */
import * as bcrypt from "bcryptjs";
import { logger } from "../../utils/logger.ts";
import { dbClient } from "../../database/client.ts";
import { getUserCollection } from "../../database/mongodb/collections.ts";
import type { UserDocument } from "../../database/mongodb/collections.ts";
import type { CreateUserData, PagedResult, UpdateUserData, UserDTO } from "./service.ts";

const SALT_ROUNDS = 10;

/** MongoDB 计数器集合，用于自增 ID */
const getCounterCol = () => dbClient.getMongoDb().collection("counters");

/** 获取下一个自增 ID */
const nextId = async (): Promise<number> => {
    const col = getCounterCol();
    const result = await col.findOneAndUpdate(
        { _id: "users" as unknown as import("mongodb").ObjectId },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: "after" },
    );
    return result?.seq ?? 1;
};

const toDTO = (doc: UserDocument): UserDTO => ({
    id: doc.id,
    username: doc.username,
    email: doc.email,
    role: doc.role,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
});

export const getAllUsersMongo = async (
    page = 1,
    pageSize = 10,
): Promise<PagedResult<UserDTO>> => {
    logger.info(`📋 获取用户列表 page=${page} pageSize=${pageSize}`);
    const col = getUserCollection(dbClient.getMongoDb());
    const total = await col.countDocuments();
    const docs = await col.find()
        .sort({ id: 1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .toArray();
    return {
        list: docs.map(toDTO),
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
    };
};

export const getUserByIdMongo = async (id: number): Promise<UserDTO | null> => {
    logger.info(`🔍 查询用户 ID: ${id}`);
    const col = getUserCollection(dbClient.getMongoDb());
    const doc = await col.findOne({ id });
    if (!doc) {
        logger.warn(`⚠️ 用户不存在: ID=${id}`);
        return null;
    }
    return toDTO(doc);
};

export const getUserRecordByIdMongo = async (id: number): Promise<UserDocument | null> => {
    logger.info(`🔍 查询用户记录 ID: ${id}`);
    const col = getUserCollection(dbClient.getMongoDb());
    const doc = await col.findOne({ id });
    if (!doc) {
        logger.warn(`⚠️ 用户记录不存在: ID=${id}`);
        return null;
    }
    return doc;
};

export const createUserMongo = async (data: CreateUserData): Promise<UserDTO> => {
    logger.info("📝 创建新用户", { username: data.username, email: data.email });
    const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);
    const id = await nextId();
    const now = new Date();
    const col = getUserCollection(dbClient.getMongoDb());
    const doc: UserDocument = {
        id,
        username: data.username,
        email: data.email,
        password: hashedPassword,
        role: data.role || "普通用户",
        createdAt: now,
        updatedAt: now,
    };
    await col.insertOne(doc);
    return toDTO(doc);
};

export const updateUserMongo = async (
    id: number,
    data: UpdateUserData,
): Promise<UserDTO | null> => {
    logger.info(`✏️ 更新用户 ID: ${id}`);
    const col = getUserCollection(dbClient.getMongoDb());
    const doc = await col.findOne({ id });
    if (!doc) {
        logger.warn(`⚠️ 用户不存在: ID=${id}`);
        return null;
    }
    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (data.username !== undefined) updateData.username = data.username;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.password !== undefined) {
        updateData.password = await bcrypt.hash(data.password, SALT_ROUNDS);
    }
    if (data.role !== undefined) updateData.role = data.role;
    await col.updateOne({ id }, { $set: updateData });
    return getUserByIdMongo(id);
};

export const deleteUserMongo = async (id: number): Promise<boolean> => {
    logger.info(`🗑️ 删除用户 ID: ${id}`);
    const col = getUserCollection(dbClient.getMongoDb());
    const result = await col.deleteOne({ id });
    if (result.deletedCount === 0) {
        logger.warn(`⚠️ 用户不存在: ID=${id}`);
        return false;
    }
    return true;
};

export const isUniqueErrorMongo = (err: unknown): boolean => {
    return (err as Record<string, unknown>)?.code === 11000;
};

export const getUniqueFieldMongo = (err: unknown): string => {
    const msg = String((err as Record<string, unknown>)?.errmsg ?? "");
    if (msg.includes("username")) return "用户名";
    if (msg.includes("email")) return "邮箱";
    return "数据";
};
