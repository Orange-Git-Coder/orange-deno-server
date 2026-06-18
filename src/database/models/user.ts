/**
 * User 模型定义
 * 用户表 — 存储系统用户信息
 */

import { DataTypes, Model, type Sequelize } from "sequelize";

/** User 表字段属性 */
export interface UserAttributes {
    id?: number;
    username: string;
    email: string;
    password: string;
    role: string;
    createdAt?: Date;
    updatedAt?: Date;
}

/** User Model 类 */
export class UserModel extends Model<
    UserAttributes,
    Omit<UserAttributes, "id" | "createdAt" | "updatedAt">
> implements UserAttributes {
    declare id: number;
    declare username: string;
    declare email: string;
    declare password: string;
    declare role: string;
    declare readonly createdAt: Date;
    declare readonly updatedAt: Date;
}

/** 初始化 User 表 */
export const initUserModel = (sequelize: Sequelize): void => {
    UserModel.init(
        {
            id: {
                type: DataTypes.INTEGER.UNSIGNED,
                autoIncrement: true,
                primaryKey: true,
            },
            username: {
                type: DataTypes.STRING(50),
                allowNull: false,
                unique: true,
                comment: "用户名",
            },
            email: {
                type: DataTypes.STRING(100),
                allowNull: false,
                unique: true,
                comment: "邮箱",
            },
            password: {
                type: DataTypes.STRING(255),
                allowNull: false,
                comment: "密码(bcrypt哈希)",
            },
            role: {
                type: DataTypes.STRING(20),
                allowNull: false,
                defaultValue: "普通用户",
                comment: "角色",
            },
        },
        {
            sequelize,
            tableName: "users",
            timestamps: true,
            comment: "用户表",
        },
    );
};
