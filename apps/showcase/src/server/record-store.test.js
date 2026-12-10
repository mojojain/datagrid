// @vitest-environment node
import { existsSync, mkdtempSync, rmSync, rmdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { expect, test, vi } from "vitest";
import { createRecordStore } from "./record-store.js";

test("isolates large demo edits, deletions, and generated IDs from the normal dataset", () => {
  const store = createRecordStore(":memory:");
  try {
    expect(store.read("sales", 10000)).toHaveLength(10000);
    expect(store.save("sales", "ORD-9999", "region", "West", 10000)).toMatchObject({
      orderId: "ORD-9999", region: "West",
    });

    store.deleteMany("sales", ["ORD-9998"], 10000);
    const created = store.create("sales", { customer: "New large-demo customer" }, 10000);
    expect(created.orderId).toBe("ORD-10001");
    const large = store.read("sales", 10000);
    expect(large).toHaveLength(10000);
    expect(large.find((row) => row.orderId === "ORD-9999").region).toBe("West");
    expect(large.some((row) => row.orderId === "ORD-9998")).toBe(false);
    expect(store.read("sales")).toHaveLength(100);
    expect(store.create("sales", { customer: "Normal customer" }).orderId).toBe("ORD-101");
  } finally {
    store.close();
  }
});

test("undoes and redoes cell edits, bulk edits, creation and deletion with original IDs and values", () => {
  const store = createRecordStore(":memory:");
  try {
    const original = store.read("default");
    store.save("default", 1, "name", "Changed");
    const edit = store.historyToken;
    expect(edit).toBeTypeOf("string");
    store.replay("default", edit, "undo");
    expect(store.read("default")[0]).toEqual(original[0]);
    store.replay("default", edit, "redo");
    expect(store.read("default")[0].name).toBe("Changed");
    store.saveMany("default", [1, 2], "status", "Paused");
    const bulk = store.historyToken;
    store.replay("default", bulk, "undo");
    expect(store.read("default").slice(0, 2).map((row) => row.status)).toEqual(original.slice(0, 2).map((row) => row.status));
    store.replay("default", bulk, "redo");
    const created = store.create("default", { name: "Created" });
    const creation = store.historyToken;
    store.replay("default", creation, "undo");
    expect(store.readMany("default", [created.id])).toEqual([]);
    store.replay("default", creation, "redo");
    expect(store.readMany("default", [created.id])).toEqual([created]);
    const beforeDelete = store.readMany("default", [1, created.id]);
    store.deleteMany("default", [1, created.id]);
    const deletion = store.historyToken;
    store.replay("default", deletion, "undo");
    expect(store.readMany("default", [1, created.id])).toEqual(beforeDelete);
    store.replay("default", deletion, "redo");
    expect(store.readMany("default", [1, created.id])).toEqual([]);
  } finally { store.close(); }
});

test("history replay detects conflicts atomically and is isolated by scenario", () => {
  const store = createRecordStore(":memory:");
  try {
    store.saveMany("default", [1, 2], "name", "Batch");
    const token = store.historyToken;
    expect(token).toBeTypeOf("string");
    store.save("default", 2, "name", "Another client's edit");
    expect(() => store.replay("default", token, "undo")).toThrow(/changed/i);
    expect(store.readMany("default", [1, 2]).map((row) => row.name)).toEqual(["Batch", "Another client's edit"]);
    expect(store.getHistory("default", token, 10000)).toBeUndefined();
  } finally { store.close(); }
});

test("keeps cell edits after reopening the database and isolates templates and fields", () => {
  const directory = mkdtempSync(join(process.env.TMPDIR, "datagrid-store-"));
  const path = join(directory, "grid.sqlite");
  let store = createRecordStore(path);
  try {
    store.save("blogs", "post-1", "title", "Persistent title");
    store.save("blogs", "post-1", "earnings", null);
    store.save("employees", 1, "name", "Updated employee");
    store.close();
    store = createRecordStore(path);
    expect(store.read("blogs")[0]).toMatchObject({
      slug: "post-1", title: "Persistent title", earnings: null, author: "Kai",
    });

    expect(store.read("employees")[0].name).toBe("Updated employee");
    expect(store.read("sales")[0].customer).toBe("Customer 1");
    store.save("blogs", "post-1", "title", "Revised title");
    expect(store.read("blogs")[0].title).toBe("Revised title");
    expect(store.read("blogs")).toHaveLength(100);
  } finally {
    store.close();
    unlinkSync(path);
    rmdirSync(directory);
  }
});

test("uses a persistent local database by default and reuses the connection", async () => {
  const directory = mkdtempSync(join(process.env.TMPDIR, "datagrid-default-"));
  vi.resetModules();
  vi.stubEnv("VERCEL", undefined);
  vi.stubEnv("GRID_DATABASE_PATH", undefined);
  const cwd = vi.spyOn(process, "cwd").mockReturnValue(directory);
  const { getRecordStore } = await import("./record-store.js");
  const store = getRecordStore();
  try {
    expect(getRecordStore()).toBe(store);
    store.save("blogs", "post-2", "title", "Default storage");
    const reopened = createRecordStore(join(directory, ".data", "grid.sqlite"));
    try {
      expect(reopened.read("blogs")[1].title).toBe("Default storage");
    } finally {
      reopened.close();
    }
  } finally {
    store.close();
    cwd.mockRestore();
    vi.unstubAllEnvs();
    unlinkSync(join(directory, ".data", "grid.sqlite"));
    rmdirSync(join(directory, ".data"));
    rmdirSync(directory);
  }
});

test("loads seeded employees and stores demo edits in temporary storage on Vercel", async () => {
  const directory = mkdtempSync(join(tmpdir(), "datagrid-vercel-"));
  vi.resetModules();
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("TMPDIR", directory);
  vi.stubEnv("TMP", directory);
  vi.stubEnv("TEMP", directory);
  vi.stubEnv("GRID_DATABASE_PATH", undefined);
  vi.spyOn(process, "cwd").mockReturnValue(directory);
  let store;
  try {
    const { getRecordStore } = await import("./record-store.js");
    store = getRecordStore();
    expect(store.read("employees")).toHaveLength(100);
    expect(Array.from(store.getSource("employees", 50000).indices())).toHaveLength(50000);
    store.save("employees", 1, "name", "Temporary employee edit");
    const path = join(directory, "datagrid", "grid.sqlite");
    expect(existsSync(path)).toBe(true);
    expect(existsSync(join(directory, ".data"))).toBe(false);
    const reopened = createRecordStore(path);
    try {
      expect(reopened.read("employees")[0].name).toBe("Temporary employee edit");
    } finally {
      reopened.close();
    }
  } finally {
    store?.close();
    vi.unstubAllEnvs();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("honors an explicit database path on Vercel", async () => {
  const directory = mkdtempSync(join(tmpdir(), "datagrid-vercel-override-"));
  const path = join(directory, "custom.sqlite");
  vi.resetModules();
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("GRID_DATABASE_PATH", path);
  let store;
  try {
    const { getRecordStore } = await import("./record-store.js");
    store = getRecordStore();
    store.save("employees", 1, "name", "Explicit database edit");
    const reopened = createRecordStore(path);
    try {
      expect(reopened.read("employees")[0].name).toBe("Explicit database edit");
    } finally {
      reopened.close();
    }
  } finally {
    store?.close();
    vi.unstubAllEnvs();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("keeps bulk edits and deletions after reopening the database without affecting other templates", () => {
  const directory = mkdtempSync(join(process.env.TMPDIR, "datagrid-bulk-"));
  const path = join(directory, "grid.sqlite");
  let store = createRecordStore(path);
  try {
    store.saveMany("sales", ["ORD-1", "ORD-2"], "region", "West");
    store.save("blogs", "post-1", "title", "An edited post");
    store.deleteMany("blogs", ["post-1", "post-2"]);
    store.close();
    store = createRecordStore(path);
    expect(store.read("sales").slice(0, 3).map((row) => row.region)).toEqual(["West", "West", "East"]);
    expect(store.read("blogs")).toHaveLength(98);
    expect(store.read("blogs")[0].slug).toBe("post-3");
    expect(store.read("employees")).toHaveLength(100);
  } finally {
    store.close();
    unlinkSync(path);
    rmdirSync(directory);
  }
});

test.each(["edit", "delete"])("rolls back the entire bulk %s if a later row fails to write", (operation) => {
  const directory = mkdtempSync(join(process.env.TMPDIR, "datagrid-rollback-"));
  const path = join(directory, "grid.sqlite");
  const store = createRecordStore(path);
  const database = new DatabaseSync(path);
  try {
    store.save("blogs", "post-1", "title", "Keep this edit");
    const before = store.read("blogs");
    const table = operation === "edit" ? "edited_cells" : "deleted_rows";
    database.exec(`
      CREATE TRIGGER reject_write BEFORE INSERT ON ${table}
      WHEN NEW.row_id = 'post-2'
      BEGIN SELECT RAISE(ABORT, 'write failure'); END
    `);
    expect(() => {
      if (operation === "edit") store.saveMany("blogs", ["post-1", "post-2"], "author", "Yuki");
      else store.deleteMany("blogs", ["post-1", "post-2"]);
    }).toThrow("write failure");
    expect(store.read("blogs")).toEqual(before);
  } finally {
    database.close();
    store.close();
    unlinkSync(path);
    rmdirSync(directory);
  }
});

test("persists created rows and ID sequences without reusing deleted IDs", () => {
  const directory = mkdtempSync(join(process.env.TMPDIR, "datagrid-create-"));
  const path = join(directory, "grid.sqlite");
  let store = createRecordStore(path);
  try {
    const employee = store.create("employees", { name: "New employee" });
    const sale = store.create("sales", { customer: "New shop" });
    const blog = store.create("blogs", { title: "New post" });
    expect(employee.id).toBe(101);
    expect(sale.orderId).toBe("ORD-101");
    expect(blog.slug).toBe("post-101");
    store.deleteMany("employees", [employee.id]);
    store.close();
    store = createRecordStore(path);
    expect(store.create("employees", { name: "Another employee" }).id).toBe(102);
    expect(store.read("employees").some((row) => row.id === 101)).toBe(false);
    expect(store.read("sales")).toContainEqual(sale);
    expect(store.read("blogs")).toContainEqual(blog);
    store.save("blogs", blog.slug, "title", "Updated post");
    expect(store.read("blogs").find((row) => row.slug === blog.slug).title).toBe("Updated post");
  } finally {
    store.close();
    unlinkSync(path);
    rmdirSync(directory);
  }
});
