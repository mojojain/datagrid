// @vitest-environment node
import { expect, test, vi } from "vitest";
import { GET, POST as replayProduct } from "./route.js";
import { POST } from "./query/route.js";
import { PATCH } from "./update/route.js";
import { DELETE } from "./delete/route.js";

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

test("supports fuzzy matching, custom comparator names and totals over all matching products", async () => {
  const result = await POST(request("POST", {
    page: 1, pageSize: 5, search: "Prodct", searchMode: "fuzzy",
    sorting: [{ columnId: "name", direction: "desc" }],
    comparators: { name: { name: "length" } }, aggregations: { stock: "sum", price: "range" },
  }));
  const payload = await result.json();
  const { rows } = await (await GET()).json();
  expect(payload.total).toBe(rows.length);
  expect(payload.aggregates).toEqual({
    stock: rows.reduce((sum, row) => sum + row.stock, 0),
    price: Math.max(...rows.map((row) => row.price)) - Math.min(...rows.map((row) => row.price)),
  });
  expect(payload.rows[0].name).toBe("Product 100");
});

test("the single-row update contract rejects bulk payloads", async () => {
  const response = await PATCH(request("PATCH", { ids: ["SKU-1"], field: "category", value: "Electronics" }));
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: expect.any(String) });
});

test("successful mutations supply a server history token without changing the existing body shape", async () => {
  const response = await PATCH(request("PATCH", { id: "SKU-4", field: "price", value: 32.5 }));
  const token = response.headers.get("X-Grid-History");
  expect(token).toMatch(/^[a-f0-9-]{36}$/);
  expect((await response.json()).record).toMatchObject({ sku: "SKU-4", price: 32.5 });
  expect((await replayProduct(request("POST", { history: { token, direction: "undo" } }))).status).toBe(200);
  expect((await (await GET()).json()).rows.find((row) => row.sku === "SKU-4").price).toBe(17.5);
  expect((await replayProduct(request("POST", { history: { token, direction: "redo" } }))).status).toBe(200);
});

test("exports full filtered and selected product datasets in CSV, Excel and PDF", async () => {
  const { rows } = await (await GET()).json();
  for (const format of ["csv", "xlsx", "pdf"]) {
    const response = await POST(request("POST", {
      page: 1, pageSize: 5, format, columns: ["stock", "name"],
      search: "does-not-match", ids: rows.slice(0, 7).map((row) => row.sku), direction: "rtl",
    }));
    expect(response.status).toBe(200);
    if (format === "csv") expect((await response.text()).trim().split("\r\n")).toHaveLength(8);
    else if (format === "xlsx") {
      const { unzipSync, strFromU8 } = await import("fflate");
      const xml = strFromU8(unzipSync(new Uint8Array(await response.arrayBuffer()))["xl/worksheets/sheet1.xml"]);
      expect(xml.match(/<row /g)).toHaveLength(8);
      expect(xml).toContain('rightToLeft="1"');
    } else {
      const pdf = await response.text();
      expect(pdf).toContain("%PDF-");
      expect(pdf).toContain("%%EOF");
    }
  }
});

test.each([
  { searchMode: "invalid" }, { aggregations: null }, { aggregations: { unknown: "sum" } },
  { aggregations: { name: "sum" } }, { aggregations: { stock: "unknown" } },
  { comparators: { name: { name: "unknown" } } }, { comparators: { name: { name: "priority", sortValues: [] } } },
  { comparators: { unknown: { name: "length" } } },
  { format: "other", columns: ["name"] }, { format: "xlsx", columns: ["unknown"] },
  { format: "xlsx", columns: ["name", "name"] }, { format: "pdf", columns: ["name"], ids: [1] },
])("rejects malformed advanced processing or export options: %j", async (options) => {
  expect((await POST(request("POST", { page: 1, pageSize: 5, ...options }))).status).toBe(400);
});

test("validates product history requests without exposing nonexistent entries", async () => {
  expect((await replayProduct(request("POST", {}))).status).toBe(400);
  expect((await replayProduct(new Request("http://localhost", { method: "POST", body: "{" }))).status).toBe(400);
  expect((await replayProduct(request("POST", { history: { token: "00000000-0000-0000-0000-000000000000", direction: "undo" } }))).status).toBe(404);
});

test("registered priority comparators work on the complete server result set", async () => {
  const response = await POST(request("POST", {
    page: 1, pageSize: 5, sorting: [{ columnId: "category", direction: "asc" }],
    comparators: { category: { name: "priority", sortValues: ["Home", "Electronics", "Office"] } },
  }));
  const result = await response.json();
  expect(result.rows.every((row) => row.category === "Home")).toBe(true);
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
    const { GET: loadUnavailableProducts } = await import("./route.js");
    const response = await loadUnavailableProducts();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Products are temporarily unavailable." });
    expect(log).toHaveBeenCalledWith("Products database request failed.", expect.any(Error));
  } finally {
    vi.unstubAllEnvs();
  }
});
