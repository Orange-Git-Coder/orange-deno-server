/**
 * CRUD 模板生成器
 * 通过命令行生成完整的 CRUD 模块（Model + Service + Router）
 *
 * 用法示例:
 *   deno task gen:module product --fields "name:string:required,price:number,description:text:optional,categoryId:number"
 *   deno task gen:module product --fields "..." --dialect mongodb
 *
 * 字段格式:  name:type[:required|optional][:unique][:default=值]
 *
 * 支持的类型:
 *   string   → DataTypes.STRING
 *   number   → DataTypes.INTEGER
 *   text     → DataTypes.TEXT
 *   boolean  → DataTypes.BOOLEAN
 *   date     → DataTypes.DATE
 *   float    → DataTypes.FLOAT
 *   json     → DataTypes.JSON
 *
 * 该脚本会:
 *   1. 创建 src/database/models/{name}.ts   (Sequelize 模型)
 *   2. 更新 src/database/models.ts          (注册模型)
 *   3. 创建 src/modules/{name}/service.ts   (CRUD 服务层)
 *   4. 创建 src/modules/{name}/router.ts    (CRUD 路由 + Zod 校验)
 *   5. 更新 src/modules/index.ts            (注册模块路由)
 */

import { parse } from "https://deno.land/std@0.224.0/flags/mod.ts";
import { ensureDir } from "https://deno.land/std@0.224.0/fs/ensure_dir.ts";

// ============================================================
// 类型定义
// ============================================================

interface FieldDef {
    name: string;
    tsType: string;
    seqType: string; // Sequelize DataTypes 表达式
    zodType: string; // Zod 校验表达式
    zodCreateType: string; // 创建时的 Zod 表达式 (optional 字段用 .optional())
    zodUpdateType: string; // 更新时的 Zod 表达式 (全部 optional)
    required: boolean;
    unique: boolean;
    defaultValue: string | null;
    comment: string;
    isNumber: boolean;
    isString: boolean;
    isBoolean: boolean;
    sqlType: string;
    isOptional: boolean;
}

interface ModuleConfig {
    name: string; // 模块名 (小写, e.g. "product")
    className: string; // PascalCase, e.g. "Product"
    tableName: string; // 数据库表名 (复数), e.g. "products"
    fields: FieldDef[];
}

// ============================================================
// 辅助函数
// ============================================================

/** 将 snake_case 或 kebab-case 转为 PascalCase */
const toPascalCase = (str: string): string => {
    return str
        .split(/[-_]/)
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase())
        .join("");
};

/** 将 camelCase/PascalCase 转为 snake_case */
const toSnakeCase = (str: string): string => {
    return str
        .replace(/([A-Z])/g, "_$1")
        .toLowerCase()
        .replace(/^_/, "");
};

/** 简单的复数化 (仅处理常见英文规则) */
const pluralize = (str: string): string => {
    if (
        str.endsWith("s") || str.endsWith("x") || str.endsWith("z") ||
        str.endsWith("ch") || str.endsWith("sh")
    ) {
        return str + "es";
    }
    if (
        str.endsWith("y") &&
        !["a", "e", "i", "o", "u"].includes(str[str.length - 2])
    ) {
        return str.slice(0, -1) + "ies";
    }
    return str + "s";
};

/** 解析字段定义字符串 */
const parseFields = (fieldsStr: string): FieldDef[] => {
    const fields: FieldDef[] = [];

    for (const part of fieldsStr.split(",")) {
        const trimmed = part.trim();
        if (!trimmed) continue;

        const [name, type, ...modifiers] = trimmed.split(":");

        const isRequired = modifiers.includes("required");
        const isOptional = modifiers.includes("optional") || !isRequired;
        const isUnique = modifiers.includes("unique");
        const hasDefault = modifiers.find((m) => m.startsWith("default="));
        const defaultValue = hasDefault ? hasDefault.split("=")[1] : null;

        let seqType: string;
        let zodType: string;
        let tsType: string;
        let sqlType: string;
        let isNumber = false;
        let isString = false;
        let isBoolean = false;

        switch (type?.toLowerCase()) {
            case "string":
                seqType = "DataTypes.STRING";
                zodType = `z.string()`;
                tsType = "string";
                sqlType = "STRING";
                isString = true;
                break;
            case "number":
            case "int":
            case "integer":
                seqType = "DataTypes.INTEGER";
                zodType = `z.number().int()`;
                tsType = "number";
                sqlType = "INTEGER";
                isNumber = true;
                break;
            case "float":
            case "decimal":
                seqType = "DataTypes.FLOAT";
                zodType = `z.number()`;
                tsType = "number";
                sqlType = "FLOAT";
                isNumber = true;
                break;
            case "boolean":
            case "bool":
                seqType = "DataTypes.BOOLEAN";
                zodType = `z.boolean()`;
                tsType = "boolean";
                sqlType = "BOOLEAN";
                isBoolean = true;
                break;
            case "date":
                seqType = "DataTypes.DATE";
                zodType = `z.string().datetime()`;
                tsType = "string";
                sqlType = "DATE";
                isString = true;
                break;
            case "text":
                seqType = "DataTypes.TEXT";
                zodType = `z.string()`;
                tsType = "string";
                sqlType = "TEXT";
                isString = true;
                break;
            case "json":
                seqType = "DataTypes.JSON";
                zodType = `z.record(z.unknown())`;
                tsType = "Record<string, unknown>";
                sqlType = "JSON";
                break;
            default:
                seqType = "DataTypes.STRING";
                zodType = `z.string()`;
                tsType = "string";
                sqlType = "STRING";
                isString = true;
                console.warn(`⚠️  未知类型 "${type}", 默认使用 STRING`);
        }

        const zodCreateType = isOptional ? `${zodType}.optional()` : zodType;
        const zodUpdateType = `${zodType}.optional()`;

        fields.push({
            name: name!.trim(),
            tsType,
            seqType,
            zodType,
            zodCreateType,
            zodUpdateType,
            required: isRequired,
            unique: isUnique,
            defaultValue,
            comment: "",
            isNumber,
            isString,
            isBoolean,
            sqlType,
            isOptional,
        });
    }

    return fields;
};

// ============================================================
// 代码生成函数
// ============================================================

/** 生成 Model 文件内容 */
const generateModel = (cfg: ModuleConfig): string => {
    const { className, fields, tableName } = cfg;
    const upperName = className.toUpperCase();

    const attrLines = fields.map((f) => {
        const optional = f.isOptional || f.name === "id" ? "?" : "";
        return `    ${f.name}${optional}: ${f.tsType};`;
    }).join("\n");

    // 生成 init 中的字段定义
    const fieldDefs = fields
        .filter((f) => f.name !== "id") // id 单独处理
        .map((f) => {
            const parts: string[] = [];
            parts.push(`            ${f.name}: {`);
            if (f.sqlType === "STRING" || f.sqlType === "TEXT") {
                parts.push(`                type: ${f.seqType},`);
            } else {
                parts.push(`                type: ${f.seqType},`);
            }
            parts.push(
                `                allowNull: ${f.isOptional ? "true" : "false"},`,
            );
            if (f.unique) {
                parts.push(`                unique: true,`);
            }
            if (f.defaultValue !== null) {
                if (f.isString) {
                    parts.push(
                        `                defaultValue: "${f.defaultValue}",`,
                    );
                } else if (f.isBoolean) {
                    parts.push(
                        `                defaultValue: ${f.defaultValue},`,
                    );
                } else if (f.isNumber) {
                    parts.push(
                        `                defaultValue: ${Number(f.defaultValue)},`,
                    );
                } else {
                    parts.push(
                        `                defaultValue: ${f.defaultValue},`,
                    );
                }
            }
            parts.push(`                comment: "${f.comment || f.name}",`);
            parts.push(`            },`);
            return parts.join("\n");
        })
        .join("\n");

    return `/**
 * ${className} 模型定义
 * ${tableName} 表 — 由 CRUD 生成器自动生成
 */

import { DataTypes, Model, type Sequelize } from "sequelize";

/** ${className} 表字段属性 */
export interface ${className}Attributes {
${attrLines}
}

/** ${className} Model 类 */
export class ${className}Model
    extends Model<${className}Attributes, Omit<${className}Attributes, "id" | "createdAt" | "updatedAt">>
    implements ${className}Attributes {
    declare id: number;
${
        fields.filter((f) => f.name !== "id").map((f) => `    declare ${f.name}: ${f.tsType};`)
            .join("\n")
    }
    declare readonly createdAt: Date;
    declare readonly updatedAt: Date;
}

/** 初始化 ${className} 表 */
export const init${className}Model = (sequelize: Sequelize): void => {
    ${className}Model.init(
        {
            id: {
                type: DataTypes.INTEGER.UNSIGNED,
                autoIncrement: true,
                primaryKey: true,
            },
${fieldDefs}
        },
        {
            sequelize,
            tableName: "${tableName}",
            timestamps: true,
            comment: "${className}表",
        }
    );
};
`;
};

/** 生成 Sequelize Service 文件内容 */
const generateServiceSequelize = (cfg: ModuleConfig): string => {
    const { className, fields, name } = cfg;

    // 去掉 id 后的字段
    const dataFields = fields.filter((f) => f.name !== "id");

    // DTO 属性
    const dtoFields = [
        "    id: number;",
        ...dataFields.map((f) => {
            const optional = f.tsType.endsWith("?") ? "" : "";
            return `    ${f.name}: ${f.tsType};`;
        }),
        "    createdAt: string;",
        "    updatedAt: string;",
    ].join("\n");

    // DTO 输出映射
    const dtoMapping = [
        `        id: record.id,`,
        ...dataFields.map((f) => {
            if (
                f.tsType === "string" && f.name.includes("Date") ||
                f.name.includes("date")
            ) {
                return `        ${f.name}: record.${f.name} ? new Date(record.${f.name}).toISOString() : "",`;
            }
            return `        ${f.name}: record.${f.name},`;
        }),
        `        createdAt: record.createdAt.toISOString(),`,
        `        updatedAt: record.updatedAt.toISOString(),`,
    ].join("\n");

    // Create 参数接口
    const createParams = dataFields.map((f) => {
        if (f.isOptional) {
            return `    ${f.name}?: ${f.tsType};`;
        }
        return `    ${f.name}: ${f.tsType};`;
    }).join("\n");

    // Update 参数接口
    const updateParams = dataFields.map((f) => {
        return `    ${f.name}?: ${f.tsType};`;
    }).join("\n");

    // create 时的数据构造
    const createData = dataFields.map((f) => {
        return `            ${f.name}: data.${f.name},`;
    }).join("\n");

    // update 数据构造
    const updateData = `            ...data,`;

    // 是否有 unique 字段
    const uniqueFields = dataFields.filter((f) => f.unique);
    const humanNames: Record<string, string> = {};
    for (const f of uniqueFields) {
        humanNames[f.name] = f.comment || f.name;
    }
    const uniqueChecks = uniqueFields.map((f) => {
        return `        if (err.message.includes("${f.name}")) return "${
            humanNames[f.name] || f.name
        }";`;
    }).join("\n        ");

    return `/**
 * ${className} 模块服务层
 * 通过 Sequelize ORM 操作 ${cfg.tableName} 表
 * 由 CRUD 生成器自动生成
 */

import { logger } from "../../utils/logger.ts";
import { ${className}Model } from "../../database/models.ts";

export interface ${className}DTO {
${dtoFields}
}

export interface PagedResult<T> {
    list: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

const toDTO = (record: ${className}Model): ${className}DTO => ({
${dtoMapping}
});

const getAll${className}s = async (page = 1, pageSize = 10): Promise<PagedResult<${className}DTO>> => {
    logger.info(\`📋 获取${className}列表 page=\${page} pageSize=\${pageSize}\`);
    const offset = (page - 1) * pageSize;
    const { count, rows } = await ${className}Model.findAndCountAll({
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

const get${className}ById = async (id: number): Promise<${className}DTO | null> => {
    logger.info(\`🔍 查询${className} ID: \${id}\`);
    const record = await ${className}Model.findByPk(id);
    if (!record) {
        logger.warn(\`⚠️ ${className}不存在: ID=\${id}\`);
        return null;
    }
    return toDTO(record);
};

const create${className} = async (data: {
${createParams}
}): Promise<${className}DTO> => {
    logger.info(\`📝 创建新${className}\`, { ${
        dataFields.map((f) => `${f.name}: data.${f.name}`).join(", ")
    } });
    const record = await ${className}Model.create({
${createData}
    });
    return toDTO(record);
};

const update${className} = async (
    id: number,
    data: {
${updateParams}
    }
): Promise<${className}DTO | null> => {
    logger.info(\`✏️ 更新${className} ID: \${id}\`);
    const record = await ${className}Model.findByPk(id);
    if (!record) {
        logger.warn(\`⚠️ ${className}不存在: ID=\${id}\`);
        return null;
    }
    await record.update({
${updateData}
    });
    return toDTO(record);
};

const delete${className} = async (id: number): Promise<boolean> => {
    logger.info(\`🗑️ 删除${className} ID: \${id}\`);
    const count = await ${className}Model.destroy({ where: { id } });
    if (count === 0) {
        logger.warn(\`⚠️ ${className}不存在: ID=\${id}\`);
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
${uniqueChecks || `        // 无 unique 字段`}
    }
    return "数据";
};

export const ${name}Service = {
    getAll${className}s,
    get${className}ById,
    create${className},
    update${className},
    delete${className},
    isUniqueError,
    getUniqueField,
};
`;
};

/** 生成 Router 文件内容 */
const generateRouter = (cfg: ModuleConfig): string => {
    const { className, fields, name } = cfg;

    const dataFields = fields.filter((f) => f.name !== "id");

    // Create schema
    const createSchemaFields = dataFields
        .filter((f) => !f.isOptional)
        .map((f) => {
            const fieldZod = f.zodType;
            return `    ${f.name}: ${fieldZod}${
                f.isString ? `.min(1, "${f.comment || f.name}不能为空")` : ""
            },`;
        })
        .join("\n");

    const createOptionalFields = dataFields
        .filter((f) => f.isOptional)
        .map((f) => {
            return `    ${f.name}: ${f.zodType}.optional(),`;
        })
        .join("\n");

    // Update schema
    const updateSchemaFields = dataFields
        .map((f) => {
            return `    ${f.name}: ${f.zodType}.optional(),`;
        })
        .join("\n");

    return `/**
 * ${className} 模块路由
 * 提供 ${className} CRUD API 接口
 * 由 CRUD 生成器自动生成
 */

import { Hono } from "hono";
import { z } from "zod";
import { logger } from "../../utils/logger.ts";
import { success, fail, error } from "../../utils/response.ts";
import { authMiddleware } from "../../middleware/auth.ts";
import { guardByModule } from "../../middleware/guard.ts";
import { ${name}Service } from "./service.ts";
import { config } from "../../config/index.ts";

const ${name}Router = new Hono();

const create${className}Schema = z.object({
${createSchemaFields}
${createOptionalFields}});

const update${className}Schema = z.object({
${updateSchemaFields}});

${name}Router.use("*", authMiddleware(true));
${name}Router.use("*", guardByModule("${name}"));

${name}Router.get("/", async (c) => {
    try {
        const { defaultPageSize, maxPageSize } = config.pagination;
        const page = Math.max(1, Number(c.req.query("page")) || 1);
        const pageSize = Math.min(maxPageSize, Math.max(1, Number(c.req.query("pageSize")) || defaultPageSize));
        const result = await ${name}Service.getAll${className}s(page, pageSize);
        return c.json(success(result, "查询${className}列表成功"));
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(\`❌ 获取${className}列表失败: \${message}\`);
        return c.json(error("获取${className}列表失败"), 500);
    }
});

${name}Router.get("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (Number.isNaN(id)) return c.json(fail("ID格式不正确"), 400);
    try {
        const record = await ${name}Service.get${className}ById(id);
        if (!record) return c.json(fail("${className}不存在"), 404);
        return c.json(success(record, "查询${className}成功"));
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(\`❌ 查询${className}失败: \${message}\`);
        return c.json(error("查询${className}失败"), 500);
    }
});

${name}Router.post("/", async (c) => {
    try {
        const body = await c.req.json();
        const parsed = create${className}Schema.safeParse(body);
        if (!parsed.success) {
            const msg = parsed.error.errors.map((e) => e.message).join("; ");
            return c.json(fail(msg), 400);
        }
        const newRecord = await ${name}Service.create${className}(parsed.data);
        return c.json(success(newRecord, "${className}创建成功"), 201);
    } catch (err: unknown) {
        if (${name}Service.isUniqueError(err)) {
            return c.json(fail(\`\${${name}Service.getUniqueField(err)}已存在\`), 409);
        }
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(\`❌ 创建${className}失败: \${message}\`);
        return c.json(error("请求数据格式错误"), 400);
    }
});

${name}Router.put("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (Number.isNaN(id)) return c.json(fail("ID格式不正确"), 400);
    try {
        const body = await c.req.json();
        const parsed = update${className}Schema.safeParse(body);
        if (!parsed.success) {
            const msg = parsed.error.errors.map((e) => e.message).join("; ");
            return c.json(fail(msg), 400);
        }
        const updated = await ${name}Service.update${className}(id, parsed.data);
        if (!updated) return c.json(fail("${className}不存在"), 404);
        return c.json(success(updated, "${className}更新成功"));
    } catch (err: unknown) {
        if (${name}Service.isUniqueError(err)) {
            return c.json(fail(\`\${${name}Service.getUniqueField(err)}已存在\`), 409);
        }
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(\`❌ 更新${className}失败: \${message}\`);
        return c.json(error("请求数据格式错误"), 400);
    }
});

${name}Router.delete("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (Number.isNaN(id)) return c.json(fail("ID格式不正确"), 400);
    try {
        const deleted = await ${name}Service.delete${className}(id);
        if (!deleted) return c.json(fail("${className}不存在"), 404);
        return c.json(success(null, "${className}删除成功"));
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(\`❌ 删除${className}失败: \${message}\`);
        return c.json(error("删除${className}失败"), 500);
    }
});

export default ${name}Router;
`;
};

// ============================================================
// 注册表更新函数
// ============================================================

const updateModelsRegistry = (cfg: ModuleConfig): void => {
    const modelsPath = new URL("../src/database/models.ts", import.meta.url);
    const lines = Deno.readTextFileSync(modelsPath).split("\n");
    const newLines: string[] = [];

    const importLine = `import { init${cfg.className}Model } from "./models/${cfg.name}.ts";`;
    const exportModelLine = `export { ${cfg.className}Model } from "./models/${cfg.name}.ts";`;
    const exportAttrLine =
        `export type { ${cfg.className}Attributes } from "./models/${cfg.name}.ts";`;
    const initLine = `    (s) => init${cfg.className}Model(s),`;

    // 幂等检查：如果任一线已存在，跳过
    if (lines.some((l) => l.includes(`init${cfg.className}Model`))) {
        console.log(`⏭️  模型注册表已包含 ${cfg.className}，跳过更新`);
        return;
    }

    let section:
        | "before_imports"
        | "imports"
        | "rexports"
        | "init_start"
        | "inits" = "before_imports";

    for (const line of lines) {
        if (section === "before_imports") {
            newLines.push(line);
            if (line.trim() === "// ========== 导入各 Model 文件 ==========") {
                section = "imports";
            }
        } else if (section === "imports") {
            newLines.push(line);
            if (
                line.trim().startsWith("// import {") ||
                line.trim() === "// ========== 统一重新导出" ||
                line.trim().startsWith("// ========== 统一重新导出")
            ) {
                newLines.push(importLine);
                section = "rexports";
            }
        } else if (section === "rexports") {
            if (line.trim().startsWith("// ========== 统一重新导出")) {
                newLines.push(line);
                continue;
            }
            newLines.push(line);
            if (
                line.trim().startsWith("// export { XxxModel") ||
                line.trim().startsWith("// export type")
            ) {
                newLines.push(exportModelLine);
                newLines.push(exportAttrLine);
                section = "init_start";
            }
        } else if (section === "init_start") {
            if (line.trim().startsWith("const modelInitializers")) {
                newLines.push(line);
                section = "inits";
            } else {
                newLines.push(line);
            }
        } else if (section === "inits") {
            if (line.trim().startsWith("// (s) => initXxxModel")) {
                newLines.push(initLine);
                newLines.push(line);
            } else {
                newLines.push(line);
            }
        }
    }

    Deno.writeTextFileSync(modelsPath, newLines.join("\n"));
    console.log(`✅ 已更新模型注册表: src/database/models.ts`);
};

const updateModuleRegistry = (cfg: ModuleConfig): void => {
    const indexPath = new URL("../src/modules/index.ts", import.meta.url);
    const lines = Deno.readTextFileSync(indexPath).split("\n");
    const newLines: string[] = [];

    const importLine = `import ${cfg.name}Router from "./${cfg.name}/router.ts";`;
    const entryLine = `    { name: "${cfg.name}", router: ${cfg.name}Router },`;

    // 幂等检查
    if (lines.some((l) => l.includes(`${cfg.name}Router`))) {
        console.log(`⏭️  模块注册表已包含 ${cfg.name}，跳过更新`);
        return;
    }

    let section: "before_imports" | "imports" | "before_array" | "in_array" = "before_imports";

    for (const line of lines) {
        if (section === "before_imports") {
            newLines.push(line);
            if (line.startsWith("import ") && line.includes("hono")) {
                // 跳过 Hono 类型导入，继续等待实际模块 import
            } else if (line.startsWith("import ") && line.includes("Router")) {
                // 当前行是最后一个 import
                newLines.push(importLine);
                section = "before_array";
            }
        } else if (section === "before_array") {
            if (line.trim().startsWith("export const moduleRegistries")) {
                newLines.push(line);
                section = "in_array";
            } else {
                newLines.push(line);
            }
        } else if (section === "in_array") {
            if (line.trim() === "];") {
                // 在数组末尾前插入新条目
                newLines.push(entryLine);
                newLines.push(line);
            } else {
                newLines.push(line);
            }
        }
    }

    Deno.writeTextFileSync(indexPath, newLines.join("\n"));
    console.log(`✅ 已更新模块注册表: src/modules/index.ts`);
};

// ============================================================
// 主入口
// ============================================================

const main = async (): Promise<void> => {
    const flags = parse(Deno.args, {
        string: ["name", "fields", "dialect"],
        alias: { n: "name", f: "fields", d: "dialect" },
    });

    const dialect = (flags.dialect || "mysql") as "mysql" | "sqlite" | "mongodb";

    // 支持 --name xxx 或位置参数
    const moduleName = (flags.name || (flags._ && flags._[0]?.toString()))
        ?.toLowerCase().trim();
    const fieldsStr = flags.fields;

    if (!moduleName || !fieldsStr) {
        console.log("");
        console.log("╔══════════════════════════════════════════╗");
        console.log("║     🍊 CRUD 模板生成器                     ║");
        console.log("╚══════════════════════════════════════════╝");
        console.log("");
        console.log("用法:");
        console.log('  deno task gen:module <名称> --fields "字段定义"');
        console.log("");
        console.log("示例:");
        console.log(
            '  deno task gen:module product --fields "name:string:required,price:float,description:text:optional"',
        );
        console.log(
            '  deno task gen:module product --fields "..." --dialect mongodb',
        );
        console.log("");
        console.log("可选参数:");
        console.log(
            "  --dialect  数据库方言: mysql (默认), sqlite, mongodb",
        );
        console.log("");
        console.log(
            "字段格式:  name:type[:required|optional][:unique][:default=值]",
        );
        console.log("");
        console.log("支持的类型:");
        console.log("  string   - 字符串 (STRING)");
        console.log("  number   - 整数 (INTEGER)");
        console.log("  float    - 浮点数 (FLOAT)");
        console.log("  text     - 长文本 (TEXT)");
        console.log("  boolean  - 布尔值 (BOOLEAN)");
        console.log("  date     - 日期时间 (DATE)");
        console.log("  json     - JSON 对象 (JSON)");
        console.log("");
        Deno.exit(0);
    }

    const className = toPascalCase(moduleName);
    const tableName = pluralize(toSnakeCase(moduleName));
    const fields = parseFields(fieldsStr);

    if (fields.length === 0) {
        console.error("❌ 错误: 至少需要一个字段定义");
        Deno.exit(1);
    }

    const cfg: ModuleConfig = {
        name: moduleName,
        className,
        tableName,
        fields,
    };

    console.log("");
    console.log("╔══════════════════════════════════════════╗");
    console.log("║     🍊 正在生成 CRUD 模块...              ║");
    console.log("╚══════════════════════════════════════════╝");
    console.log("");
    console.log(`  模块名:   ${cfg.name}`);
    console.log(`  类名:     ${cfg.className}`);
    console.log(`  表名:     ${cfg.tableName}`);
    console.log(`  方言:     ${dialect}`);
    console.log(`  字段数:   ${cfg.fields.length}`);
    for (const f of cfg.fields) {
        const flags: string[] = [];
        if (f.required) flags.push("必填");
        if (f.isOptional || !f.required) flags.push("可选");
        if (f.unique) flags.push("唯一");
        if (f.defaultValue) flags.push(`默认=${f.defaultValue}`);
        console.log(
            `    - ${f.name}: ${f.sqlType}${flags.length ? " (" + flags.join(", ") + ")" : ""}`,
        );
    }
    console.log("");

    // 1. 创建 model / collection 文件
    if (dialect === "mongodb") {
        const mongoDir = new URL("../src/database/mongodb/collections/", import.meta.url);
        await ensureDir(mongoDir);
        const mongoContent = generateMongoCollection(cfg);
        Deno.writeTextFileSync(new URL(`./${cfg.name}.ts`, mongoDir), mongoContent);
        console.log(`✅ 已创建 MongoDB 集合: src/database/mongodb/collections/${cfg.name}.ts`);
        updateMongoRegistry(cfg);
    } else {
        const modelDir = new URL("../src/database/models/", import.meta.url);
        await ensureDir(modelDir);
        const modelContent = generateModel(cfg);
        Deno.writeTextFileSync(new URL(`./${cfg.name}.ts`, modelDir), modelContent);
        console.log(`✅ 已创建模型文件: src/database/models/${cfg.name}.ts`);
        updateModelsRegistry(cfg);
    }

    // 2. 创建 service 文件（分发器 + Sequelize 实现 + MongoDB 实现）
    const serviceDir = new URL(`../src/modules/${cfg.name}/`, import.meta.url);
    await ensureDir(serviceDir);
    // 分发器
    const dispatcherContent = generateServiceDispatcher(cfg);
    Deno.writeTextFileSync(new URL(`./service.ts`, serviceDir), dispatcherContent);
    console.log(`✅ 已创建服务分发器: src/modules/${cfg.name}/service.ts`);
    // Sequelize 实现
    const seqServiceContent = generateServiceSequelize(cfg);
    Deno.writeTextFileSync(new URL(`./service.sequelize.ts`, serviceDir), seqServiceContent);
    console.log(`✅ 已创建 Sequelize 服务: src/modules/${cfg.name}/service.sequelize.ts`);
    // MongoDB 实现
    const mongoServiceContent = generateServiceMongo(cfg);
    Deno.writeTextFileSync(new URL(`./service.mongodb.ts`, serviceDir), mongoServiceContent);
    console.log(`✅ 已创建 MongoDB 服务: src/modules/${cfg.name}/service.mongodb.ts`);

    // 3. 创建 router 文件
    const routerContent = generateRouter(cfg);
    Deno.writeTextFileSync(new URL(`./router.ts`, serviceDir), routerContent);
    console.log(`✅ 已创建路由文件: src/modules/${cfg.name}/router.ts`);

    // 4. 更新模块注册表
    updateModuleRegistry(cfg);

    console.log("");
    console.log("╔══════════════════════════════════════════╗");
    console.log("║     ✅ CRUD 模块生成完毕！                 ║");
    console.log("╚══════════════════════════════════════════╝");
    console.log("");
    console.log(`  API 路由: /api/${cfg.name}`);
    console.log(`  支持: GET | POST | PUT | DELETE`);
    console.log(`  鉴权: JWT + 模块权限守卫`);
    console.log("");
};

main();
