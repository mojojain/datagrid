// @vitest-environment node
import { expect, test, vi } from "vitest";
import { GET as employees } from "@/app/api/employees/route";
import { GET as sales } from "@/app/api/sales/route";
import { GET as blogs } from "@/app/api/blogs/route";
import { createGridState } from "@datagrid/data-grid/state";
import { getRecordStore } from "./record-store.js";

const request = (template, scenario, query) => new Request(
  `http://localhost/api/${template}?scenario=${scenario}${query ? `&query=${encodeURIComponent(JSON.stringify(query))}` : ""}`,
);

test.each([
  ["employees", employees, "employees", "id"],
  ["sales", sales, "sales", "orderId"],
  ["blogs", blogs, "posts", "slug"],
])("provides 10,000 client-side %s records and only one page of a million", async (template, get, key, id) => {
  const client = await get(request(template, "10000"));
  expect(client.status).toBe(200);
  const all = (await client.json())[key];
  expect(all).toHaveLength(10000);
  expect(new Set(all.map((row) => row[id])).size).toBe(10000);

  const server = await get(request(template, "1000000"));
  expect(server.status).toBe(200);
  const payload = await server.json();
  expect(payload.pagination.total).toBe(1000000);
  expect(payload[key]).toHaveLength(payload.pagination.end);
  expect(payload[key].length).toBeLessThanOrEqual(10);
});

test("filters and sorts the entire million-row dataset before returning the requested page", async () => {
  const query = {
    ...createGridState(10), page: 2, search: "Customer",
    conditions: [{ id: 1, columnId: "customer", operator: "startsWith", value: "Customer 99999" }],
    sorting: [{ columnId: "revenue", direction: "desc" }],
  };
  const response = await sales(request("sales", "1000000", query));
  expect(response.status).toBe(200);
  const payload = await response.json();
  expect(payload.pagination).toMatchObject({ page: 2, total: 11, start: 11, end: 11, pageCount: 2 });
  expect(payload.sales.map((row) => row.orderId)).toEqual(["ORD-99999"]);
});

test("returns full filtered-dataset aggregates and applies registered comparator and fuzzy search options", async () => {
  const query = {
    ...createGridState(10), search: "Custmer", searchMode: "fuzzy",
    filters: { customer: "Customer 1" },
    sorting: [{ columnId: "customer", direction: "desc" }],
    comparators: { customer: { name: "length" } },
    aggregations: { revenue: "sum", region: "count" },
  };
  const response = await sales(request("sales", "10000", query));
  const payload = await response.json();
  expect(payload.pagination.total).toBeGreaterThan(5);
  const all = getRecordStore().read("sales", 10000).filter((row) => row.customer.toLowerCase().includes("customer 1"));
  expect(payload.aggregates).toEqual({ revenue: all.reduce((sum, row) => sum + row.amount, 0), region: all.length });
  expect(payload.sales).toHaveLength(10);
  expect(payload.sales[0].customer.length).toBe(Math.max(...all.map((row) => row.customer.length)));
});

test("provides an XLSX file with every filtered server record", async () => {
  const url = new URL(request("sales", "10000", {
    ...createGridState(10), filters: { customer: "Customer 999" },
  }).url);
  url.searchParams.set("format", "xlsx");
  url.searchParams.set("columns", JSON.stringify(["customer", "revenue"]));
  const result = await sales(new Request(url));
  expect(result.headers.get("content-type")).toContain("spreadsheetml");
  const { unzipSync, strFromU8 } = await import("fflate");
  const files = unzipSync(new Uint8Array(await result.arrayBuffer()));
  const xml = strFromU8(files["xl/worksheets/sheet1.xml"]);
  expect(xml.match(/<row /g)).toHaveLength(12);
  expect(xml).toContain("Customer 9999");
});

test("rejects malformed or oversized server queries explicitly", async () => {
  for (const changes of [{ pageSize: 1000000 }, { sorting: [{ columnId: "missing", direction: "asc" }] }]) {
    const response = await sales(request("sales", "1000000", { ...createGridState(10), ...changes }));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBeTypeOf("string");
  }
});

test("streams all filtered rows to CSV in the visible column order, not just the current page", async () => {
  const url = new URL(request("sales", "1000000", {
    ...createGridState(10),
    conditions: [{ id: 1, columnId: "customer", operator: "startsWith", value: "Customer 99999" }],
    sorting: [{ columnId: "revenue", direction: "desc" }],
  }).url);
  url.searchParams.set("format", "csv");
  url.searchParams.set("columns", JSON.stringify(["revenue", "customer"]));
  const response = await sales(new Request(url));
  expect(response.headers.get("content-type")).toContain("text/csv");
  const lines = (await response.text()).trim().split("\r\n");
  expect(lines).toHaveLength(12);
  expect(lines[0]).toBe('"Revenue","Customer"');
  expect(lines[1]).toContain('"Customer 999999"');
  expect(lines.at(-1)).toContain('"Customer 99999"');
});

test.each([
  ["employees", employees, "employees"],
  ["sales", sales, "sales"],
  ["blogs", blogs, "posts"],
])("%s supports empty and failed demo responses", async (template, get, key) => {
  const empty = await get(request(template, "empty"));
  expect(empty.status).toBe(200);
  expect(await empty.json()).toEqual({ [key]: [] });
  const failed = await get(request(template, "error"));
  expect(failed.status).toBe(503);
  expect((await failed.json()).error).toBeTypeOf("string");
});

test("exports selected server records across pages even when filters hide them", async () => {
  const url = new URL(request("sales", "1000000", {
    ...createGridState(10), search: "not-in-the-data",
    sorting: [{ columnId: "revenue", direction: "desc" }],
  }).url);
  url.searchParams.set("format", "csv");
  url.searchParams.set("columns", JSON.stringify(["customer"]));
  url.searchParams.set("ids", JSON.stringify(["ORD-2", "ORD-999999"]));
  const response = await sales(new Request(url));
  expect(response.status).toBe(200);
  expect((await response.text()).trim().split("\r\n")).toEqual([
    '"Customer"', '"Customer 999999"', '"Customer 2"',
  ]);
});

test("rejects malformed queries and invalid CSV column or record identifiers", async () => {
  for (const parameters of [
    { query: "{" },
    { format: "csv", columns: '["missing"]' },
    { format: "csv", columns: '["customer"]', ids: "[1]" },
  ]) {
    const url = new URL(request("sales", "1000000").url);
    for (const [key, value] of Object.entries(parameters)) url.searchParams.set(key, value);
    const response = await sales(new Request(url));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBeTypeOf("string");
  }
});

test("reports large-dataset storage failures explicitly", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(getRecordStore(), "getSource").mockImplementation(() => { throw new Error("Database unavailable"); });
  const response = await sales(request("sales", "1000000"));
  expect(response.status).toBe(500);
  expect((await response.json()).error).toMatch(/database/);
  expect(log).toHaveBeenCalled();
});
