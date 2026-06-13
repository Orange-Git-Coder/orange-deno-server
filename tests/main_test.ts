import { assertEquals, assertExists } from "@std/assert";
import { initDatabase } from "../src/db/connection.ts";
import { config } from "../src/config/index.ts";
import { handle } from "../src/app.ts";

// 测试前初始化数据库
await initDatabase(config.db_path);

const req = (path: string, method = "GET", body?: unknown): Request => {
    const init: RequestInit = { method, headers: new Headers() };
    if (body) {
        init.body = JSON.stringify(body);
        (init.headers as Headers).set("Content-Type", "application/json");
    }
    return new Request(`http://localhost${path}`, init);
};

const json = (res: Response) => res.json();

Deno.test("GET /api/todos", async () => {
    const res = await handle(new Request("http://localhost/api/todos"));
    assertEquals(res.status, 200);
    const data = await json(res);
    assertEquals(data.code, 200);
    assertExists(data.data.list);
});

Deno.test("POST /api/todos", async () => {
    const res = await handle(req("/api/todos", "POST", { title: "test" }));
    assertEquals(res.status, 201);
    const data = await json(res);
    assertEquals(data.code, 201);
    assertEquals(data.data.title, "test");
});

Deno.test("GET /api/todos/:id", async () => {
    const list = await handle(new Request("http://localhost/api/todos"));
    const { data: { list: items } } = await json(list);
    const id = items[0].id;

    const res = await handle(new Request(`http://localhost/api/todos/${id}`));
    assertEquals(res.status, 200);
    const data = await json(res);
    assertEquals(data.data.id, id);
});

Deno.test("PUT /api/todos/:id", async () => {
    const list = await handle(new Request("http://localhost/api/todos"));
    const { data: { list: items } } = await json(list);
    const id = items[0].id;

    const res = await handle(req(`/api/todos/${id}`, "PUT", { title: "renamed" }));
    assertEquals(res.status, 200);
    const data = await json(res);
    assertEquals(data.data.title, "renamed");
});

Deno.test("DELETE /api/todos/:id", async () => {
    const list = await handle(new Request("http://localhost/api/todos"));
    const { data: { list: items } } = await json(list);
    const id = items[items.length - 1].id;

    const res = await handle(new Request(`http://localhost/api/todos/${id}`, { method: "DELETE" }));
    assertEquals(res.status, 200);
});

Deno.test("POST /api/todos 400", async () => {
    const res = await handle(req("/api/todos", "POST", {}));
    assertEquals(res.status, 400);
});

Deno.test("GET /api/todos/:id 404", async () => {
    const res = await handle(new Request("http://localhost/api/todos/no-id"));
    assertEquals(res.status, 404);
});