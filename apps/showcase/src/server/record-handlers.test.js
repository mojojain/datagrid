// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createRecordResponse, deleteRecordsResponse, recordsResponse, saveRecordResponse } from "./record-handlers.js";
import { getRecordStore } from "./record-store.js";
import { DELETE as deleteEmployee, PATCH as patchEmployee, POST as postEmployee } from "@/app/api/employees/route";
import { PATCH as patchSale } from "@/app/api/sales/route";
import { POST as postBlog } from "@/app/api/blogs/route";
import demoApi from "@/configs/demo-api.json";
import settings from "@/configs/app";

const request = (body) => new Request("http://localhost/api/blogs", {
  method: "PATCH", body: JSON.stringify(body),
});
const permissions = { ...demoApi.permissions };
beforeEach(() => { demoApi.permissions.editing = true; });
afterEach(() => {
  Object.assign(demoApi.permissions, permissions);
  vi.restoreAllMocks();
});

test("replays server history through POST and enforces current permissions and conflict checks", async () => {
  const before = getRecordStore().read("blogs")[0];
  const saved = await saveRecordResponse(request({ id: before.slug, field: "title", value: "History title" }), "blogs");
  const token = saved.headers.get("X-Grid-History");
  const undo = await createRecordResponse(request({ history: { token, direction: "undo" } }), "blogs");
  expect(undo.status).toBe(200);
  expect(getRecordStore().readMany("blogs", [before.slug])[0].title).toBe(before.title);
  demoApi.permissions.editing = false;
  expect((await createRecordResponse(request({ history: { token, direction: "redo" } }), "blogs")).status).toBe(403);
  demoApi.permissions.editing = true;
  expect((await createRecordResponse(request({ history: { token, direction: "redo" } }), "blogs")).status).toBe(200);
  getRecordStore().save("blogs", before.slug, "title", "Concurrent title");
  expect((await createRecordResponse(request({ history: { token, direction: "undo" } }), "blogs")).status).toBe(409);
});

test("validates history tokens and reports stale, forbidden and failed journal access", async () => {
  const store = getRecordStore();
  for (const history of [{ token: "bad", direction: "undo" },
    { token: "00000000-0000-0000-0000-000000000000", direction: "invalid" }]) {
    expect((await createRecordResponse(request({ history }), "blogs")).status).toBe(400);
  }
  expect((await createRecordResponse(request({ history: {
    token: "00000000-0000-0000-0000-000000000000", direction: "undo",
  } }), "blogs")).status).toBe(404);
  store.saveMany("blogs", ["post-4", "post-5"], "author", "Yuki");
  const bulk = store.historyToken;
  demoApi.permissions.bulkEdit = false;
  expect((await createRecordResponse(request({ history: { token: bulk, direction: "undo" } }), "blogs")).status).toBe(403);
  demoApi.permissions.bulkEdit = true;
  expect((await createRecordResponse(request({ history: { token: bulk, direction: "undo" } }), "blogs")).status).toBe(200);
  expect((await createRecordResponse(request({ history: { token: bulk, direction: "undo" } }), "blogs")).status).toBe(409);
  const created = store.create("blogs", { ...store.read("blogs")[0], slug: undefined });
  const creation = store.historyToken;
  demoApi.permissions.deletion = false;
  expect((await createRecordResponse(request({ history: { token: creation, direction: "undo" } }), "blogs")).status).toBe(403);
  demoApi.permissions.deletion = true;
  expect((await createRecordResponse(request({ history: { token: creation, direction: "undo" } }), "blogs")).status).toBe(200);
  expect(store.readMany("blogs", [created.slug])).toEqual([]);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(store, "getHistory").mockImplementation(() => { throw new Error("Unavailable"); });
  expect((await createRecordResponse(request({ history: { token: bulk, direction: "redo" } }), "blogs")).status).toBe(500);
  expect(log).toHaveBeenCalled();
});

test.each([false, true])("API permission rejects edits even when UI editing is enabled (bulk: %s)", async (bulk) => {
  const previous = demoApi.permissions.editing;
  const features = settings.datasets.blogs.features;
  demoApi.permissions.editing = false;
  settings.datasets.blogs.features = { ...features, allowEditing: true };
  try {
    const store = getRecordStore();
    const before = store.read("blogs");
    const save = vi.spyOn(store, bulk ? "saveMany" : "save");
    const response = await saveRecordResponse(request({
      ...(bulk ? { ids: [before[0].slug] } : { id: before[0].slug }),
      field: "author",
      value: before[0].author,
    }), "blogs");

    expect(response.status).toBe(403);
    expect((await response.json()).error).toBe("Editing is disabled.");
    expect(save).not.toHaveBeenCalled();
    expect(store.read("blogs")).toEqual(before);
  } finally {
    demoApi.permissions.editing = previous;
    settings.datasets.blogs.features = features;
  }
});

test.each([
  ["employees", postEmployee, "id"],
  ["blogs", postBlog, "slug"],
])("creates %s with server-generated IDs and all configured fields", async (template, post, idField) => {
  const { [idField]: ignored, ...values } = getRecordStore().read(template)[0];
  const response = await post(request({ values }));
  expect(response.status).toBe(201);
  const { record } = await response.json();
  expect(record[idField]).not.toBe(ignored);
  expect(record).toMatchObject(values);
  expect(getRecordStore().read(template)).toContainEqual(record);
  getRecordStore().deleteMany(template, [record[idField]]);
});

test.each([
  null, {}, { values: [] }, { values: { id: 1000 } },
  { values: { title: "Test", author: "Unknown" } },
])("rejects incomplete or client-supplied creation fields: %j", async (body) => {
  const response = await createRecordResponse(request(body), "blogs");
  expect(response.status).toBe(400);
  expect((await response.json()).error).toBeTruthy();
});

test("reports invalid creation JSON and persistence failure explicitly", async () => {
  const invalid = await createRecordResponse(new Request("http://localhost", { method: "POST", body: "{" }), "blogs");
  expect(invalid.status).toBe(400);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const values = { ...getRecordStore().read("blogs")[0] };
  delete values.slug;
  vi.spyOn(getRecordStore(), "create").mockImplementation(() => { throw new Error("Disk full"); });
  const failed = await createRecordResponse(request({ values }), "blogs");
  expect(failed.status).toBe(500);
  expect(log).toHaveBeenCalled();
});

test.each([
  null,
  [],
  {},
  { field: 1, value: "invalid" },
  { id: "post-1", field: "title" },
  { id: "post-1", field: "title", value: "" },
  { id: "post-1", field: "earnings", value: -1 },
  { id: "post-1", field: "author", value: "Unknown" },
  { id: "post-1", field: "authorEmail", value: "invalid" },
  { id: "post-1", field: "title", value: "x".repeat(201) },
])("rejects malformed or invalid edits without changing records: %j", async (body) => {
  const before = getRecordStore().read("blogs");
  const response = await saveRecordResponse(request(body), "blogs");
  expect(response.status).toBe(400);
  expect((await response.json()).error).toBeTypeOf("string");
  expect(getRecordStore().read("blogs")).toEqual(before);
});

test("rejects invalid JSON and nonexistent row IDs", async () => {
  expect((await saveRecordResponse(new Request("http://localhost", {
    method: "PATCH", body: "{",
  }), "blogs")).status).toBe(400);
  const response = await saveRecordResponse(request({
    id: "missing", field: "title", value: "Valid title",
  }), "blogs");
  expect(response.status).toBe(404);
});

test("saves numeric and date values through the employee and sales routes", async () => {
  const employee = await patchEmployee(request({ id: 2, field: "joinedAt", value: "2025-01-02" }));
  expect(employee.status).toBe(200);
  expect((await employee.json()).record.joinedAt).toBe("2025-01-02");
  const sale = await patchSale(request({ id: "ORD-2", field: "amount", value: 250.75 }));
  expect(sale.status).toBe(200);
  expect((await sale.json()).record.amount).toBe(250.75);
});

test("logs storage failures and returns explicit errors for reading and saving", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const store = getRecordStore();
  vi.spyOn(store, "read").mockImplementation(() => { throw new Error("Disk unavailable"); });
  expect(recordsResponse("blogs").status).toBe(500);
  const response = await saveRecordResponse(request({
    id: "post-1", field: "title", value: "Update",
  }), "blogs");
  expect(response.status).toBe(500);
  expect((await response.json()).error).toMatch(/database/);
  expect(log).toHaveBeenCalledTimes(2);
});

test.each([[], null, {}, ["post-1", "post-1"], [1], [""]])(
  "rejects invalid bulk ID lists for editing and deletion: %j", async (ids) => {
    const before = getRecordStore().read("blogs");
    const body = { ids, field: "author", value: "Yuki" };
    expect((await saveRecordResponse(request(body), "blogs")).status).toBe(400);
    expect((await deleteRecordsResponse(request(body), "blogs")).status).toBe(400);
    expect(getRecordStore().read("blogs")).toEqual(before);
  },
);

test("rejects malformed deletion JSON and ambiguous single/bulk edit requests", async () => {
  expect((await deleteRecordsResponse(new Request("http://localhost", {
    method: "DELETE", body: "{",
  }), "blogs")).status).toBe(400);
  expect((await saveRecordResponse(request({
    id: "post-1", ids: ["post-1"], field: "author", value: "Yuki",
  }), "blogs")).status).toBe(400);
});

test.each([
  { editing: false, deletion: false },
  { bulkEdit: false, deletion: false },
])("enforces independent API bulk-action permissions: %j", async (overrides) => {
  const previous = { ...demoApi.permissions };
  Object.assign(demoApi.permissions, overrides);
  try {
    expect((await saveRecordResponse(request({
      ids: ["post-1"], field: "author", value: "Yuki",
    }), "blogs")).status).toBe(403);
    expect((await deleteRecordsResponse(request({ ids: ["post-1"] }), "blogs")).status).toBe(403);
  } finally {
    Object.assign(demoApi.permissions, previous);
  }
});

test("deletes employee IDs through the configured route", async () => {
  const response = await deleteEmployee(request({ ids: [100] }));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ deletedIds: [100] });
  expect(getRecordStore().read("employees")).toHaveLength(99);
});

test("logs failed bulk writes and returns explicit errors instead of claiming success", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const store = getRecordStore();
  vi.spyOn(store, "saveMany").mockImplementation(() => { throw new Error("Write failed"); });
  vi.spyOn(store, "deleteMany").mockImplementation(() => { throw new Error("Write failed"); });
  expect((await saveRecordResponse(request({
    ids: ["post-1"], field: "author", value: "Yuki",
  }), "blogs")).status).toBe(500);
  expect((await deleteRecordsResponse(request({ ids: ["post-1"] }), "blogs")).status).toBe(500);
  expect(log).toHaveBeenCalledTimes(2);
});
