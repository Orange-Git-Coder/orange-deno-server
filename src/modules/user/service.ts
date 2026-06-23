/**
 * 用户模块服务层（方言分发器）
 *
 * 根据 config.database.dialect 自动选择 Sequelize 或 MongoDB 实现。
 * Controller 只 import 本文件，无需感知底层数据库。
 */
import { config } from "../../config/index.ts";
import {
    createUserSequelize,
    deleteUserSequelize,
    getAllUsersSequelize,
    getUniqueFieldSequelize,
    getUserByIdSequelize,
    getUserRecordByIdSequelize,
    isUniqueErrorSequelize,
    updateUserSequelize,
} from "./service.sequelize.ts";
import {
    createUserMongo,
    deleteUserMongo,
    getAllUsersMongo,
    getUniqueFieldMongo,
    getUserByIdMongo,
    getUserRecordByIdMongo,
    isUniqueErrorMongo,
    updateUserMongo,
} from "./service.mongodb.ts";

// ========== 类型导出（Controller 依赖） ==========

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

export interface CreateUserData {
    username: string;
    email: string;
    password: string;
    role?: string;
}

export interface UpdateUserData {
    username?: string;
    email?: string;
    password?: string;
    role?: string;
}

// ========== 分发 ==========

const isMongo = () => config.database.dialect === "mongodb";

export const userService = {
    getAllUsers: (page?: number, pageSize?: number) =>
        isMongo() ? getAllUsersMongo(page, pageSize) : getAllUsersSequelize(page, pageSize),

    getUserById: (id: number) => isMongo() ? getUserByIdMongo(id) : getUserByIdSequelize(id),

    getUserRecordById: (id: number) =>
        isMongo() ? getUserRecordByIdMongo(id) : getUserRecordByIdSequelize(id),

    createUser: (data: CreateUserData) =>
        isMongo() ? createUserMongo(data) : createUserSequelize(data),

    updateUser: (id: number, data: UpdateUserData) =>
        isMongo() ? updateUserMongo(id, data) : updateUserSequelize(id, data),

    deleteUser: (id: number) => isMongo() ? deleteUserMongo(id) : deleteUserSequelize(id),

    isUniqueError: (err: unknown) =>
        isMongo() ? isUniqueErrorMongo(err) : isUniqueErrorSequelize(err),

    getUniqueField: (err: unknown) =>
        isMongo() ? getUniqueFieldMongo(err) : getUniqueFieldSequelize(err),
};
