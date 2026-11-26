// @vitest-environment node
import { expect, test, vi } from "vitest";
import { GET } from "./route";
import { POST } from "./query/route";
import { PATCH } from "./update/route";
import { DELETE } from "./delete/route";

// Send the same JSON a client would send to the standalone routes.
function request(method, body) {
  return new Request("http://localhost/api/products", {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
}

test("accepts page and pageSize on their own and returns exactly the rows and total contract", async () => {
  const response = await POST(request("POST", { page: 2, pageSize: 5 }));
  expect(response.status).toBe(200);
  const { rows } = await (await GET()).json();
  expect(await response.json()).toStrictEqual({ rows: rows.slice(5, 10), total: rows.length });
});

test("the single-row update contract rejects bulk payloads", async () => {
  const response = await PATCH(request("PATCH", { ids: ["SKU-1"], field: "category", value: "Electronics" }));
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: expect.any(String) });
});

test("returns the saved product and deletes only when every requested ID exists", async () => {
  const response = await PATCH(request("PATCH", { id: "SKU-3", field: "price", value: 12.5 }));
  expect(response.status).toBe(200);
  const product = { sku: "SKU-3", name: "Product 3", category: "Home", price: 12.5, stock: 27 };
  expect(await response.json()).toStrictEqual({ record: product });

  const missing = await DELETE(request("DELETE", { ids: ["SKU-3", "SKU-missing"] }));
  expect(missing.status).toBe(404);
  expect((await (await GET()).json()).rows).toContainEqual(product);

  const deleted = await DELETE(request("DELETE", { ids: ["SKU-3"] }));
  expect(deleted.status).toBe(200);
  expect(await deleted.json()).toStrictEqual({ deletedIds: ["SKU-3"] });
  expect((await (await GET()).json()).rows).not.toContainEqual(product);
});

test("combines search, column filters, and advanced rules before sorting and clamping the page", async () => {
  const response = await POST(request("POST", {
    page: 99,
    pageSize: 5,
    search: " PRODUCT ",
    filters: { name: "Product 1", category: "Office" },
    sorting: [{ columnId: "category", direction: "asc" }, { columnId: "price", direction: "desc" }],
    conditions: [
      { id: 1, columnId: "price", operator: "greaterThan", value: "30" },
      { id: 2, columnId: "stock", operator: "greaterOrEqual", value: "34" },
      { id: 3, columnId: "name", operator: "contains", value: "" },
    ],
    match: "or",
  }));
  expect(response.status).toBe(200);
  const result = await response.json();
  expect(result.total).toBe(5);
  expect(result.rows.map((row) => row.sku)).toEqual(["SKU-100", "SKU-19", "SKU-16", "SKU-13", "SKU-10"]);
});

test("applies typed comparisons and text operators, and counts zero matches before pagination", async () => {
  const rules = [
    ["name", "contains", "duct"],
    ["name", "startsWith", "PRODUCT"],
    ["name", "endsWith", "2"],
    ["category", "notEquals", "Office"],
    ["stock", "isNotEmpty", ""],
    ["price", "equals", "12.5"],
    ["price", "lessThan", "15"],
    ["stock", "lessOrEqual", "26"],
  ].map(([columnId, operator, value], index) => ({ id: index + 1, columnId, operator, value }));
  const query = { page: 1, pageSize: 5, conditions: rules };
  const result = await POST(request("POST", query));
  expect(await result.json()).toStrictEqual({
    rows: [{ sku: "SKU-2", name: "Product 2", category: "Electronics", price: 12.5, stock: 26 }],
    total: 1,
  });
  const empty = await POST(request("POST", {
    ...query, conditions: [...rules, { id: 9, columnId: "name", operator: "isEmpty", value: "" }],
  }));
  expect(await empty.json()).toStrictEqual({ rows: [], total: 0 });
});

test.each([
  { page: 0 },
  { filters: { sku: "SKU-1" } },
  { sorting: [{ columnId: "price", direction: "down" }] },
  { conditions: [{ id: 1, columnId: "price", operator: "contains", value: "1" }] },
  { conditions: [{ id: 1, columnId: "price", operator: "lessThan", value: "cheap" }] },
  { match: "xor" },
])("rejects malformed or unsupported queries: %j", async (invalid) => {
  const response = await POST(request("POST", { page: 1, pageSize: 5, ...invalid }));
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: expect.any(String) });
});

test("reports invalid mutations and unknown product IDs", async () => {
  expect((await PATCH(request("PATCH", { id: "SKU-1", field: "sku", value: "new" }))).status).toBe(400);
  expect((await PATCH(request("PATCH", { id: "SKU-1", field: "price", value: -1 }))).status).toBe(400);
  expect((await PATCH(request("PATCH", { id: "SKU-1", field: "category", value: "Unknown" }))).status).toBe(400);
  expect((await PATCH(request("PATCH", { id: "SKU-missing", field: "name", value: "Valid name" }))).status).toBe(404);
  expect((await DELETE(request("DELETE", { ids: ["SKU-2", "SKU-2"] }))).status).toBe(400);
  expect((await DELETE(request("DELETE", { ids: [] }))).status).toBe(400);
});

test.each([["POST", POST], ["PATCH", PATCH], ["DELETE", DELETE]])("rejects invalid %s JSON", async (method, handler) => {
  const response = await handler(new Request("http://localhost/api/products", { method, body: "{" }));
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: expect.any(String) });
});

test("reports a database failure without leaking its filesystem details", async () => {
  vi.resetModules();
  vi.stubEnv("PRODUCTS_DATABASE_PATH", process.cwd());
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const { GET: loadUnavailableProducts } = await import("./route");
    const response = await loadUnavailableProducts();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Products are temporarily unavailable." });
    expect(log).toHaveBeenCalledWith("Products database request failed.", expect.any(Error));
  } finally {
    vi.unstubAllEnvs();
  }
});
