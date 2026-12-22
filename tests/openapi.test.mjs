// API contract (ROADMAP G12.4): the OpenAPI document is valid, covers every route handler and
// every row of docs/reference/API.md, is published unchanged, and its request schemas are enforced.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import SwaggerParser from "@apidevtools/swagger-parser";
import { OPERATIONS } from "../server/api/operations.mjs";
import { REQUEST_SCHEMAS } from "../server/api/schemas.mjs";
import { openApiDocument, validateRequestBody } from "../server/openapi.mjs";
import { Store } from "../server/store.mjs";
import { createApplication } from "../server/server.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8");

test("the OpenAPI document is a valid OpenAPI 3.1 description", async () => {
  const api = await SwaggerParser.validate(structuredClone(openApiDocument()));
  assert.equal(api.openapi, "3.1.0");
  assert.ok(Object.keys(api.paths).length > 100);
});

test("every endpoint row in API.md is an operation, and every operation has a row", () => {
  const rows = [...read("docs/reference/API.md").matchAll(/^\| (GET|POST|PUT|PATCH|DELETE) \| `([^`?]+)(?:\?[^`]*)?` \|/gm)].map((m) => `${m[1]} ${m[2]}`);
  const operations = OPERATIONS.map((op) => `${op.method} ${op.path}`);
  assert.deepEqual([...new Set(operations)].length, operations.length, "duplicate operations");
  assert.deepEqual(rows.filter((row) => !operations.includes(row)), [], "rows in API.md without an operation");
  assert.deepEqual(operations.filter((op) => !rows.includes(op)), [], "operations without a row in API.md");
});

test("every API path in the route handlers belongs to an operation", () => {
  const sources = readdirSync(join(root, "server"), { recursive: true })
    .filter((file) => /\.mjs$/.test(file))
    .map((file) => read(join("server", file)));
  const literals = new Set(sources.flatMap((text) => [...text.matchAll(/["'`](\/api\/[\w/:.-]*)/g)].map((m) => m[1].replace(/\/+$/, ""))));
  literals.delete("/api/chat"); // Ollama's API, not a Wayline route
  for (const retired of ["/api/booking", "/api/payments"]) literals.delete(retired);
  const paths = OPERATIONS.map((op) => op.path);
  const missing = [...literals].filter((literal) => !paths.some((path) => path === literal || path.startsWith(literal + "/") || path.startsWith(literal))).sort();
  assert.deepEqual(missing, []);
});

test("every request schema names an existing operation", () => {
  const operations = new Set(OPERATIONS.map((op) => `${op.method} ${op.path}`));
  assert.deepEqual(Object.keys(REQUEST_SCHEMAS).filter((key) => !operations.has(key)), []);
});

test("docs/reference/openapi.json matches the generated contract", () => {
  assert.deepEqual(JSON.parse(read("docs/reference/openapi.json")), openApiDocument(), "run npm run docs:openapi");
});

test("request validation rejects wrong field types and passes everything else to the handler", () => {
  assert.throws(
    () => validateRequestBody("POST", "/api/auth/login", { email: 5, password: "secret" }),
    (error) => error.status === 400 && error.code === "INVALID_INPUT" && error.details[0].path === "/email",
  );
  assert.throws(() => validateRequestBody("POST", "/api/alerts/read", {}), (error) => error.details[0].path === "/ids");
  assert.throws(() => validateRequestBody("PATCH", "/api/records/favorite/abc", { version: "2" }), (error) => error.details[0].path === "/version");
  assert.doesNotThrow(() => validateRequestBody("POST", "/api/auth/login", { email: "a@example.com", password: "x", extra: true }));
  assert.doesNotThrow(() => validateRequestBody("POST", "/api/search", { anything: 1 }));
  assert.doesNotThrow(() => validateRequestBody("GET", "/api/auth/login", {}));
});

test("the server publishes the contract without a session and enforces it on requests", async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "wayline-openapi-"));
  const store = new Store({ directory, key: "78".repeat(32), production: false });
  const travel = { status: { name: "Travel MCP", status: "not checked", lastSuccess: null }, close: async () => {}, probe: async () => [] };
  const app = createApplication({ store, travel, production: false, quiet: true, drainIntervalMs: 60000, immediateJobs: false });
  await new Promise((resolve) => app.server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    await new Promise((resolve) => app.server.close(resolve));
    await app.stopBackgroundJobs();
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const spec = await fetch(base + "/api/openapi.json");
  assert.equal(spec.status, 200);
  assert.deepEqual(await spec.json(), openApiDocument());

  const boot = await fetch(base + "/api/bootstrap");
  const cookie = boot.headers.get("set-cookie").split(";")[0];
  const { csrf } = await boot.json();
  const post = (path, body) =>
    fetch(base + path, { method: "POST", headers: { cookie, "x-csrf-token": csrf, "content-type": "application/json" }, body: JSON.stringify(body) });
  const invalid = await post("/api/auth/login", { email: ["a@example.com"], password: "x" });
  assert.equal(invalid.status, 400);
  const body = await invalid.json();
  assert.equal(body.code, "INVALID_INPUT");
  assert.deepEqual(body.details, [{ path: "/email", message: "must be string" }]);
  // A body that matches the contract reaches the handler, whose own errors carry no `details`.
  const wrongPassword = await post("/api/auth/login", { email: "nobody@example.com", password: "not-the-password" });
  const handled = await wrongPassword.json();
  assert.ok(wrongPassword.status >= 400 && wrongPassword.status < 500);
  assert.equal(handled.details, undefined);
  assert.doesNotMatch(handled.error, /API contract/);
});
