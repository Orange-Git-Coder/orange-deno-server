// ============================================================
// CRUD 模块生成器 (Sequelize)
// 用法: deno task gen:module <name> <table> <label>
// ============================================================
import { existsSync } from "node:fs";

const [name, table, label] = Deno.args;
if (!name || !table || !label) {
    console.log("用法: deno task gen:module <模块名> <表名> <中文名>");
    console.log("示例: deno task gen:module product products 商品");
    Deno.exit(1);
}

const dir = `src/modules/${name}`;
const Name = name[0].toUpperCase() + name.slice(1);

if (existsSync(dir)) {
    console.log(`❌ 模块 [${name}] 已存在`);
    Deno.exit(1);
}

// ── model.ts ──
const model = `// ============================================================
// ${label}模型
// ============================================================
import { DataTypes, Model, type InferAttributes, type InferCreationAttributes, type CreationOptional } from "sequelize";
import { sequelize } from "../mysql.ts";

export class ${Name} extends Model<InferAttributes<${Name}>, InferCreationAttributes<${Name}>> {
    declare id: CreationOptional<number>;
    declare name: string;
    declare createdAt: CreationOptional<string>;
    declare updatedAt: CreationOptional<string>;
}

${Name}.init({
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
    },
    name: {
        type: DataTypes.STRING(100),
        allowNull: false,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
}, {
    sequelize,
    tableName: "${table}",
    timestamps: true,
    underscored: true,
});
`;

// ── repository.ts ──
const repository = `// ============================================================
// ${label}模块 - 数据访问层
// ============================================================
import { ${Name} } from "../../database/models/${name}.model.ts";

export async function findAll() {
    return ${Name}.findAll({ raw: true });
}

export async function findById(id: number) {
    return ${Name}.findByPk(id, { raw: true });
}

export async function create(data: { name: string }) {
    return ${Name}.create(data);
}

export async function update(id: number, data: Record<string, unknown>) {
    await ${Name}.update(data, { where: { id } });
    return findById(id);
}

export async function remove(id: number) {
    await ${Name}.destroy({ where: { id } });
}
`;

// ── service.ts ──
const service = `// ============================================================
// ${label}模块 - 业务逻辑层
// ============================================================
import * as repo from "./repository.ts";
import { NotFoundError } from "../../middleware/error.ts";

export async function list() {
    return repo.findAll();
}

export async function detail(id: number) {
    const item = await repo.findById(id);
    if (!item) throw new NotFoundError(\`${label} \${id} 不存在\`);
    return item;
}

export async function create(data: { name: string }) {
    return repo.create(data);
}

export async function update(id: number, data: { name: string }) {
    await detail(id);
    return repo.update(id, data);
}

export async function remove(id: number) {
    await detail(id);
    await repo.remove(id);
}
`;

// ── controller.ts ──
const controller = `// ============================================================
// ${label}模块 - 控制器
// ============================================================
import { Hono } from "hono";
import { ok, created, fail, deleted } from "../../middleware/response.ts";
import * as svc from "./service.ts";

export const ${name}Controller = new Hono();

${name}Controller.get("/", async (c) => {
    return ok(c, await svc.list());
});

${name}Controller.get("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (isNaN(id)) return fail(c, "无效的 ID", 400);
    return ok(c, await svc.detail(id));
});

${name}Controller.post("/", async (c) => {
    const body = await c.req.json();
    return created(c, await svc.create(body));
});

${name}Controller.put("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (isNaN(id)) return fail(c, "无效的 ID", 400);
    const body = await c.req.json();
    return ok(c, await svc.update(id, body));
});

${name}Controller.delete("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (isNaN(id)) return fail(c, "无效的 ID", 400);
    await svc.remove(id);
    return deleted(c);
});
`;

// ── index.ts ──
const index = `// ============================================================
// ${label}模块入口
// ============================================================
export { ${name}Controller } from "./controller.ts";
`;

// ── 写入模块文件 ──
await Deno.mkdir(dir, { recursive: true });
await Deno.writeTextFile(`${dir}/repository.ts`, repository);
await Deno.writeTextFile(`${dir}/service.ts`, service);
await Deno.writeTextFile(`${dir}/controller.ts`, controller);
await Deno.writeTextFile(`${dir}/index.ts`, index);

// ── 写入模型文件到 src/database/models/ ──
await Deno.writeTextFile(`src/database/models/${name}.model.ts`, model);

// ── 追加到 models/index.ts ──
const modelsIndexPath = "src/database/models/index.ts";
let modelsIndex = await Deno.readTextFile(modelsIndexPath);
const modelExport = `export { ${Name} } from "./${name}.model.ts";`;
if (!modelsIndex.includes(modelExport)) {
    modelsIndex += `\n${modelExport}\n`;
}
await Deno.writeTextFile(modelsIndexPath, modelsIndex);

// ── 自动注册到 barrel ──
const barrelPath = "src/modules/index.ts";
let barrel = await Deno.readTextFile(barrelPath);

const exportLine = `export { ${name}Controller } from "./${name}/index.ts";`;
const importLine = `import { ${name}Controller } from "./${name}/index.ts";`;
const mapLine = `    ["/api/${table}", ${name}Controller],`;

if (!barrel.includes(exportLine)) {
    barrel = barrel.replace(
        /(\/\/ ── 路由导出 ──\n)/,
        `$1${exportLine}\n`,
    );
    barrel = barrel.replace(
        /(\/\/ ── 路由导入 ──\n)/,
        `$1${importLine}\n`,
    );
    barrel = barrel.replace(
        /(export const moduleMap.*?\n)(\s*\];)/s,
        `$1${mapLine}\n$2`,
    );
}

await Deno.writeTextFile(barrelPath, barrel);

console.log(`✅ 模块 [${label}] 生成完成`);
console.log(`   📦 模型: src/database/models/${name}.model.ts`);
console.log(`   📁 src/modules/${name}/`);
console.log(`   ├── repository.ts`);
console.log(`   ├── service.ts`);
console.log(`   ├── controller.ts`);
console.log(`   └── index.ts`);
console.log(`   🔗 已自动注册路由 & 模型`);