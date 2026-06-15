/**
 * 用户模块服务层
 * 处理用户相关的业务逻辑
 */

import { logger } from "../../core/logger.ts";

/** 用户数据类型 */
export interface User {
    id: number;
    username: string;
    email: string;
    role: string;
}

/** 模拟用户数据 */
const mockUsers: User[] = [
    { id: 1, username: "admin", email: "admin@example.com", role: "管理员" },
    { id: 2, username: "user1", email: "user1@example.com", role: "普通用户" },
    { id: 3, username: "user2", email: "user2@example.com", role: "普通用户" },
];

/** 用于自增 ID */
let nextId = 4;

/**
 * 获取所有用户
 * @returns 用户列表
 */
const getAllUsers = (): User[] => {
    logger.info("📋 获取用户列表");
    return [...mockUsers];
};

/**
 * 根据 ID 获取单个用户
 * @param id - 用户ID
 * @returns 用户对象，不存在返回 null
 */
const getUserById = (id: number): User | null => {
    logger.info(`🔍 查询用户 ID: ${id}`);
    const user = mockUsers.find((u) => u.id === id);
    if (!user) {
        logger.warn(`⚠️ 用户不存在: ID=${id}`);
        return null;
    }
    return user;
};

/**
 * 创建新用户
 * @param data - 用户数据
 * @returns 创建的用户对象
 */
const createUser = (data: Partial<User>): User => {
    logger.info("📝 创建新用户", data);
    const newUser: User = {
        id: nextId++,
        username: data.username || "新用户",
        email: data.email || "",
        role: data.role || "普通用户",
    };
    mockUsers.push(newUser);
    return newUser;
};

/**
 * 更新用户信息
 * @param id - 用户ID
 * @param data - 要更新的字段
 * @returns 更新后的用户，不存在返回 null
 */
const updateUser = (id: number, data: Partial<User>): User | null => {
    logger.info(`✏️ 更新用户 ID: ${id}`);
    const user = mockUsers.find((u) => u.id === id);
    if (!user) {
        logger.warn(`⚠️ 用户不存在: ID=${id}`);
        return null;
    }
    if (data.username) user.username = data.username;
    if (data.email) user.email = data.email;
    if (data.role) user.role = data.role;
    return user;
};

/**
 * 删除用户
 * @param id - 用户ID
 * @returns 删除成功返回 true，用户不存在返回 false
 */
const deleteUser = (id: number): boolean => {
    logger.info(`🗑️ 删除用户 ID: ${id}`);
    const index = mockUsers.findIndex((u) => u.id === id);
    if (index === -1) {
        logger.warn(`⚠️ 用户不存在: ID=${id}`);
        return false;
    }
    mockUsers.splice(index, 1);
    return true;
};

export const userService = {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser,
};