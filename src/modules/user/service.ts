/**
 * 用户模块服务层
 * 通过 Sequelize ORM 操作 users 表，处理用户 CRUD 业务逻辑
 * 密码使用 bcrypt 哈希存储
 */

import * as bcrypt from "bcryptjs";
import { logger } from "../../utils/logger.ts";
import { UserModel } from "../../database/models.ts";

export interface UserDTO {
    id: number;
    username: string;
    email: string;
    role: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface PagedResult<T> {
    list: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

const SALT_ROUNDS = 10;

const toDTO = (user: UserModel): UserDTO => ({
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
});

const getAllUsers = async (
    page = 1,
    pageSize = 10,
): Promise<PagedResult<UserDTO>> => {
    logger.info(`📋 获取用户列表 page=${page} pageSize=${pageSize}`);
    const offset = (page - 1) * pageSize;
    const { count, rows } = await UserModel.findAndCountAll({
        order: [["id", "ASC"]],
        limit: pageSize,
        offset,
    });
    return {
        list: rows.map(toDTO),
        total: count,
        page,
        pageSize,
        totalPages: Math.ceil(count / pageSize),
    };
};

const getUserById = async (id: number): Promise<UserDTO | null> => {
    logger.info(`🔍 查询用户 ID: ${id}`);
    const user = await UserModel.findByPk(id);
    if (!user) {
        logger.warn(`⚠️ 用户不存在: ID=${id}`);
        return null;
    }
    return toDTO(user);
};

const createUser = async (data: {
    username: string;
    email: string;
    password: string;
    role?: string;
}): Promise<UserDTO> => {
    logger.info("📝 创建新用户", {
        username: data.username,
        email: data.email,
    });
    const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);
    const user = await UserModel.create({
        username: data.username,
        email: data.email,
        password: hashedPassword,
        role: data.role || "普通用户",
    });
    return toDTO(user);
};

const updateUser = async (
    id: number,
    data: Partial<
        { username: string; email: string; password: string; role: string }
    >,
): Promise<UserDTO | null> => {
    logger.info(`✏️ 更新用户 ID: ${id}`);
    const user = await UserModel.findByPk(id);
    if (!user) {
        logger.warn(`⚠️ 用户不存在: ID=${id}`);
        return null;
    }
    const updateData = { ...data };
    if (updateData.password) {
        updateData.password = await bcrypt.hash(
            updateData.password,
            SALT_ROUNDS,
        );
    }
    await user.update(updateData);
    return toDTO(user);
};

const deleteUser = async (id: number): Promise<boolean> => {
    logger.info(`🗑️ 删除用户 ID: ${id}`);
    const count = await UserModel.destroy({ where: { id } });
    if (count === 0) {
        logger.warn(`⚠️ 用户不存在: ID=${id}`);
        return false;
    }
    return true;
};

const isUniqueError = (err: unknown): boolean => {
    if (!(err instanceof Error)) return false;
    if (err.name === "SequelizeUniqueConstraintError") return true;
    if (err.message && err.message.includes("Duplicate entry")) return true;
    return false;
};

const getUniqueField = (err: unknown): string => {
    if (err instanceof Error) {
        if (err.message.includes("username")) return "用户名";
        if (err.message.includes("email")) return "邮箱";
    }
    return "数据";
};

export const userService = {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser,
    isUniqueError,
    getUniqueField,
};
