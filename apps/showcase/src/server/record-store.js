import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { dataDirectory } from "./data-directory.js";
import { DatabaseSync } from "node:sqlite";
import settings from "@/configs/app";
import seedData, { createMockRecord } from "./mock-data.js";
import { createMutationHistory } from "./mutation-history.js";

const scopeFor = (template, size) => size === seedData[template].length ? template : `${template}:${size}`;

export function createRecordStore(path) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  database.exec(`
    CREATE TABLE IF NOT EXISTS edited_cells (
      template TEXT NOT NULL,
      row_id TEXT NOT NULL,
      field TEXT NOT NULL,
      value TEXT NOT NULL,
      PRIMARY KEY (template, row_id, field)
    );
    CREATE TABLE IF NOT EXISTS deleted_rows (
      template TEXT NOT NULL,
      row_id TEXT NOT NULL,
      PRIMARY KEY (template, row_id)
    );
    CREATE TABLE IF NOT EXISTS created_records (
      template TEXT NOT NULL,
      row_id TEXT NOT NULL,
      data TEXT NOT NULL,
      PRIMARY KEY (template, row_id)
    );
    CREATE TABLE IF NOT EXISTS id_sequences (
      template TEXT PRIMARY KEY,
      value INTEGER NOT NULL
    )
  `);
  const readEdits = database.prepare("SELECT row_id, field, value FROM edited_cells WHERE template = ?");
  const writeEdit = database.prepare(`
    INSERT INTO edited_cells (template, row_id, field, value) VALUES (?, ?, ?, ?)
    ON CONFLICT (template, row_id, field) DO UPDATE SET value = excluded.value
  `);
  const readDeleted = database.prepare("SELECT row_id FROM deleted_rows WHERE template = ?");
  const writeDeleted = database.prepare("INSERT INTO deleted_rows (template, row_id) VALUES (?, ?)");
  const removeEdits = database.prepare("DELETE FROM edited_cells WHERE template = ? AND row_id = ?");
  const readCreated = database.prepare("SELECT row_id, data FROM created_records WHERE template = ? ORDER BY rowid");
  const writeCreated = database.prepare(`INSERT INTO created_records (template, row_id, data) VALUES (?, ?, ?)
    ON CONFLICT (template, row_id) DO UPDATE SET data = excluded.data`);
  const removeCreated = database.prepare("DELETE FROM created_records WHERE template = ? AND row_id = ?");
  const readSequence = database.prepare("SELECT value FROM id_sequences WHERE template = ?");
  const writeSequence = database.prepare(`
    INSERT INTO id_sequences (template, value) VALUES (?, ?)
    ON CONFLICT (template) DO UPDATE SET value = excluded.value
  `);
  const scopeParts = (scope) => {
    const [template, size] = scope.split(":");
    return [template, size === undefined ? seedData[template].length : Number(size)];
  };
  const history = createMutationHistory(database, (scope, id) => {
    const [template, size] = scopeParts(scope);
    return getSource(template, size).getById(id);
  }, (scope, id, record) => {
    const [template, size] = scopeParts(scope);
    removeEdits.run(scope, String(id));
    if (record === null) {
      database.prepare("INSERT OR IGNORE INTO deleted_rows (template, row_id) VALUES (?, ?)").run(scope, String(id));
      removeCreated.run(scope, String(id));
      return;
    }
    database.prepare("DELETE FROM deleted_rows WHERE template = ? AND row_id = ?").run(scope, String(id));
    const config = settings.datasets[template];
    const numeric = config.rowIdType === "number" ? id : Number(String(id).slice(config.creation.idPrefix.length));
    if (numeric > 0 && numeric <= size) {
      for (const [field, value] of Object.entries(record)) {
        if (field !== config.rowId) writeEdit.run(scope, String(id), field, JSON.stringify(value));
      }
    } else writeCreated.run(scope, String(id), JSON.stringify(record));
  });

  function transaction(write) {
    database.exec("BEGIN IMMEDIATE");
    try {
      write();
      database.exec("COMMIT");
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  }

  function getSource(template, size = seedData[template].length) {
    const config = settings.datasets[template];
    const scope = scopeFor(template, size);
    const created = readCreated.all(scope).map((row) => JSON.parse(row.data));
    const createdIndices = new Map(created.map((row, index) => [row[config.rowId], size + index]));
    const deleted = new Set(readDeleted.all(scope).map((row) => row.row_id));
    const edits = new Map();
    for (const edit of readEdits.all(scope)) {
      if (!edits.has(edit.row_id)) edits.set(edit.row_id, {});
      edits.get(edit.row_id)[edit.field] = JSON.parse(edit.value);
    }
    const idAt = (index) => index < size
      ? (config.rowIdType === "number" ? index + 1 : `${config.creation.idPrefix}${index + 1}`)
      : created[index - size][config.rowId];
    function get(index) {
      if (!Number.isInteger(index) || index < 0 || index >= size + created.length) return undefined;
      const id = String(idAt(index));
      if (deleted.has(id)) return undefined;
      return {
        ...(index < size ? createMockRecord(template, index) : created[index - size]),
        ...edits.get(id),
      };
    }
    return {
      *indices() {
        for (let index = 0; index < size + created.length; index++) {
          if (!deleted.has(String(idAt(index)))) yield index;
        }
      },
      get,
      getById(id) {
        if (createdIndices.has(id)) return get(createdIndices.get(id));
        const number = config.rowIdType === "number" ? id : Number(String(id).slice(config.creation.idPrefix.length));
        const index = number - 1;
        return index >= 0 && index < size && idAt(index) === id ? get(index) : undefined;
      },
    };
  }

  function read(template, size) {
    const source = getSource(template, size);
    return Array.from(source.indices(), source.get);
  }

  function readMany(template, ids, size) {
    const source = getSource(template, size);
    return ids.map(source.getById).filter(Boolean);
  }

  return {
    read,
    readMany,
    getSource,
    get historyToken() { return history.token; },
    getHistory: (template, token, size = seedData[template].length) => history.get(scopeFor(template, size), token),
    replay: (template, token, direction, size = seedData[template].length) => history.replay(scopeFor(template, size), token, direction),
    create(template, values, size = seedData[template].length) {
      const config = settings.datasets[template];
      const prefix = config.creation.idPrefix;
      const scope = scopeFor(template, size);
      let record;
      transaction(() => {
        const next = Math.max(size, readSequence.get(scope)?.value ?? 0) + 1;
        writeSequence.run(scope, next);
        record = { ...values, [config.rowId]: config.rowIdType === "number" ? next : `${prefix}${next}` };
        writeCreated.run(scope, String(record[config.rowId]), JSON.stringify(record));
        history.record(scope, "create", [{ id: record[config.rowId], before: null, after: record }]);
      });
      return record;
    },
    save(template, id, field, value, size = seedData[template].length) {
      const scope = scopeFor(template, size);
      transaction(() => {
        const before = getSource(template, size).getById(id) ?? null;
        writeEdit.run(scope, String(id), field, JSON.stringify(value));
        history.record(scope, "edit", [{ id, before, after: getSource(template, size).getById(id) ?? null }]);
      });
      return getSource(template, size).getById(id);
    },
    saveMany(template, ids, field, value, size = seedData[template].length) {
      const scope = scopeFor(template, size);
      transaction(() => {
        const source = getSource(template, size);
        const before = ids.map((id) => source.getById(id) ?? null);
        for (const id of ids) writeEdit.run(scope, String(id), field, JSON.stringify(value));
        const updated = getSource(template, size);
        history.record(scope, "bulk", ids.map((id, index) => ({ id, before: before[index], after: updated.getById(id) ?? null })));
      });
      return readMany(template, ids, size);
    },
    deleteMany(template, ids, size = seedData[template].length) {
      const scope = scopeFor(template, size);
      transaction(() => {
        const source = getSource(template, size);
        const before = ids.map((id) => source.getById(id) ?? null);
        for (const id of ids) {
          writeDeleted.run(scope, String(id));
          removeEdits.run(scope, String(id));
          removeCreated.run(scope, String(id));
        }
        history.record(scope, "delete", ids.map((id, index) => ({ id, before: before[index], after: null })));
      });
    },
    close: () => database.close(),
  };
}

let store;
export function getRecordStore() {
  store ??= createRecordStore(process.env.GRID_DATABASE_PATH ?? join(dataDirectory, "grid.sqlite"));
  return store;
}
