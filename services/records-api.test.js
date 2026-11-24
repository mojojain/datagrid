// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";
import { bulkEditRecords, createRecord, deleteRecords, fetchRecordPage, fetchRecords, saveRecord } from "./records-api";
import { GET } from "@/app/api/employees/route";
import { GET as getSales } from "@/app/api/sales/route";
import { GET as getBlogs } from "@/app/api/blogs/route";
import gridConfig from "@/config/grid.json";

vi.mock("@/config/grid", async () => ({
  activeTemplate: (await import("@/config/grid.json")).default.templates.employees,
}));

const employee = {
  id: 1, name: "Ada", department: "Engineering",
  salary: 120000, joinedAt: "2021-02-10", status: "Active",
};

afterEach(() => vi.unstubAllGlobals());

test.each([
  undefined,
  { total: -1, page: 1, pageCount: 1, start: 1, end: 1 },
  { total: 10, page: 1, pageCount: 2, start: 1, end: 5 },
  { total: 1, page: 1, pageCount: 1, start: 0, end: 1 },
])("rejects missing, inconsistent, or truncated server pagination: %j", async (pagination) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ employees: [employee], pagination })));
  await expect(fetchRecordPage("/api/employees", JSON.stringify({ pageSize: 5 }),
    undefined, gridConfig.templates.employees)).rejects.toThrow("invalid data");
});

test.each(["invalid JSON", "incomplete record"])("rejects a creation response containing %s", async (scenario) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
    new Response(scenario === "invalid JSON" ? "{" : JSON.stringify({ record: { id: 101 } }), { status: 201 }),
  ));
  await expect(createRecord({}, gridConfig.templates.employees)).rejects.toBeInstanceOf(Error);
});

test("consumes the real local route response using the agreed API contract", async () => {
  vi.stubGlobal("fetch", vi.fn((url) => GET(new Request(`http://localhost${url}`))));
  const rows = await fetchRecords("/api/employees");

  expect(rows.length).toBeGreaterThan(0);
  expect(rows[0]).toMatchObject({ id: expect.any(Number), name: expect.any(String) });
});

test("sends one bulk PATCH and one DELETE to custom endpoints and validates their result IDs", async () => {
  const config = {
    ...gridConfig.templates.employees,
    api: { bulkUrl: "/custom/bulk", deleteUrl: "/custom/delete" },
  };
  const records = [{ ...employee, department: "Sales" }, { ...employee, id: 2, department: "Sales" }];
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ records }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ deletedIds: [2, 1] }) }));
  expect(await bulkEditRecords([1, 2], config.columns[1], "Sales", config)).toEqual(records);
  expect(await deleteRecords([1, 2], config)).toEqual([2, 1]);
  expect(fetch.mock.calls).toEqual([
    ["/custom/bulk", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [1, 2], field: "department", value: "Sales" }),
    }],
    ["/custom/delete", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [1, 2] }),
    }],
  ]);
});

test.each([
  { records: [] },
  { records: [employee, employee] },
  { records: [{ ...employee, department: "Sales" }, { ...employee, id: 3, department: "Sales" }] },
  { records: [{ ...employee, department: "Sales" }, { ...employee, id: 2, salary: "invalid" }] },
  { records: [employee, { ...employee, id: 2 }] },
])("rejects partial, wrong, duplicate, or unchanged bulk edit responses: %j", async (payload) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => payload }));
  const config = gridConfig.templates.employees;
  await expect(bulkEditRecords([1, 2], config.columns[1], "Sales", config)).rejects.toThrow("invalid bulk-action response");
});

test.each([{}, { deletedIds: [1] }, { deletedIds: [1, 1] }, { deletedIds: [1, 3] }])(
  "rejects incomplete or wrong deletion acknowledgements: %j", async (payload) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => payload }));
    await expect(deleteRecords([1, 2], gridConfig.templates.employees)).rejects.toThrow("invalid bulk-action response");
  },
);

test("reports bulk HTTP and JSON failures without returning a successful operation", async () => {
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce({ ok: false, status: 503 })
    .mockResolvedValueOnce({ ok: true, json: async () => { throw new SyntaxError("Invalid JSON"); } }));
  const config = gridConfig.templates.employees;
  await expect(bulkEditRecords([1], config.columns[1], "Sales", config)).rejects.toThrow("HTTP 503");
  await expect(deleteRecords([1], config)).rejects.toThrow("Employee API returned invalid JSON.");
});

test("PATCHes the configured field and returns the validated server record", async () => {
  const config = {
    ...gridConfig.templates.employees,
    api: { ...gridConfig.templates.employees.api, updateUrl: "/custom/update" },
  };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ record: { ...employee, name: "Updated" } }),
  }));
  expect(await saveRecord(employee, config.columns[0], "Updated", config))
    .toMatchObject({ id: 1, name: "Updated" });
  expect(fetch).toHaveBeenCalledWith("/custom/update", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: 1, field: "name", value: "Updated" }),
  });
});

test.each([
  [{ ok: false, status: 503 }, "Unable to save changes (HTTP 503)."],
  [{ ok: true, json: async () => { throw new SyntaxError("Invalid JSON"); } }, "Employee API returned invalid JSON."],
  [{ ok: true, json: async () => ({ record: { ...employee, id: 2 } }) }, "The save API returned an invalid record."],
  [{ ok: true, json: async () => ({ record: { ...employee, salary: "invalid" } }) }, "The save API returned an invalid record."],
])("reports failed or invalid save responses without returning a successful edit", async (response, error) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
  const config = gridConfig.templates.employees;
  await expect(saveRecord(employee, config.columns[0], "Updated", config)).rejects.toThrow(error);
});

test.each([
  null,
  { ...employee, id: 0 },
  { ...employee, name: " " },
  { ...employee, department: "" },
  { ...employee, status: "Unknown" },
  { ...employee, salary: -1 },
  { ...employee, salary: Infinity },
  { ...employee, joinedAt: "not-a-date" },
  { ...employee, joinedAt: "2024-02-30" },
])("rejects invalid records: %j", async (record) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ employees: [record] }),
  }));

  await expect(fetchRecords("/api/employees")).rejects.toThrow("Employee API returned invalid data.");
});

test.each([
  ["sales", getSales],
  ["blogs", getBlogs],
])("loads and validates all records from the real %s mock route", async (name, handler) => {
  const config = gridConfig.templates[name];
  vi.stubGlobal("fetch", vi.fn(() => handler()));
  const rows = await fetchRecords(config.api.url, undefined, config);

  expect(rows).toHaveLength(100);
  expect(new Set(rows.map((row) => row[config.rowId])).size).toBe(100);
});

const salesConfig = gridConfig.templates.sales;
const sale = {
  orderId: "ORD-1", customer: "Shop", region: "North",
  amount: 12.5, soldAt: "2024-06-01T23:30:00+01:00",
};

test("accepts a root-array response when no data key is configured", async () => {
  const config = { ...salesConfig, api: { url: "/external/sales" } };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true, json: async () => [sale],
  }));
  await expect(fetchRecords(config.api.url, undefined, config)).resolves.toEqual([sale]);
});

test.each([
  [{ ...sale, orderId: "" }],
  [{ ...sale, orderId: 1 }],
  [{ ...sale, customer: "" }],
  [{ ...sale, amount: -1 }],
  [{ ...sale, soldAt: "2024-02-30T12:00:00Z" }],
  [{ ...sale, soldAt: "June 1, 2024" }],
  [{ ...sale, soldAt: null }],
  [{ ...sale, region: undefined }],
  [sale, sale],
])("rejects invalid or duplicate records in a nonemployee schema: %j", async (...rows) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ sales: rows }),
  }));
  await expect(fetchRecords("/api/sales", undefined, salesConfig))
    .rejects.toThrow("Sales API returned invalid data.");
});
