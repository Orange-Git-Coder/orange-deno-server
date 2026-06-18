/**
 * 基础功能测试
 */
import { assertEquals, assertExists, assertNotEquals } from "jsr:@std/assert";

Deno.test("应用入口模块可正常导入", async () => {
    const mod = await import("../main.ts");
    assertExists(mod);
});

Deno.test("配置模块导出有效", async () => {
    const { config } = await import("../src/config/index.ts");
    assertExists(config);
    assertEquals(config.server.port, 3000);
    assertEquals(config.app.name, "orange-deno-server");
    assertExists(config.server.apiPrefix);
});

Deno.test("响应工具函数正常", async () => {
    const { success, fail, error } = await import(
        "../src/utils/response.ts"
    );

    const s = success({ id: 1 }, "OK");
    assertEquals(s.code, 0);
    assertEquals(s.message, "OK");
    assertEquals(s.data?.id, 1);
    assertExists(s.timestamp);

    const f = fail("错误");
    assertEquals(f.code, -1);
    assertEquals(f.message, "错误");
    assertEquals(f.data, null);

    const e = error("异常", 502);
    assertEquals(e.code, 502);
});
