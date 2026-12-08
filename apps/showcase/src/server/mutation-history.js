import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";

export function replayHistoryResponse(input, journal, permissions) {
  if (!input || typeof input.token !== "string" || !/^[a-f0-9-]{36}$/.test(input.token) ||
      !["undo", "redo"].includes(input.direction)) return Response.json({ error: "Send a valid history token and direction." }, { status: 400 });
  try {
    const entry = journal.get(input.token);
    if (!entry) return Response.json({ error: "History entry not found." }, { status: 404 });
    const allowed = entry.kind === "edit" ? permissions.editing
      : entry.kind === "bulk" ? permissions.editing && permissions.bulkEdit
        : permissions.creation && permissions.deletion;
    if (!allowed) return Response.json({ error: "History replay is disabled by API permissions." }, { status: 403 });
    journal.replay(input.token, input.direction);
    return Response.json({ history: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof RangeError) return Response.json({ error: error.message }, { status: 409 });
    console.error("History persistence failed.", error);
    return Response.json({ error: "Unable to replay history." }, { status: 500 });
  }
}

export function createMutationHistory(database, read, replace) {
  database.exec(`CREATE TABLE IF NOT EXISTS mutation_history (
    token TEXT PRIMARY KEY, scope TEXT NOT NULL, kind TEXT NOT NULL,
    changes TEXT NOT NULL, undone INTEGER NOT NULL DEFAULT 0
  )`);
  const insert = database.prepare("INSERT INTO mutation_history (token, scope, kind, changes) VALUES (?, ?, ?, ?)");
  const lookup = database.prepare("SELECT kind, changes, undone FROM mutation_history WHERE token = ? AND scope = ?");
  const update = database.prepare("UPDATE mutation_history SET undone = ? WHERE token = ? AND scope = ?");
  let token;
  return {
    get token() { return token; },
    record(scope, kind, changes) {
      const next = randomUUID();
      insert.run(next, scope, kind, JSON.stringify(changes));
      token = next;
    },
    get: (scope, id) => lookup.get(id, scope),
    replay(scope, id, direction) {
      if (!["undo", "redo"].includes(direction)) throw new RangeError("Invalid history direction.");
      database.exec("BEGIN IMMEDIATE");
      try {
        const entry = lookup.get(id, scope);
        if (!entry || Boolean(entry.undone) !== (direction === "redo")) throw new RangeError("This history entry is no longer available.");
        const changes = JSON.parse(entry.changes);
        const expected = direction === "undo" ? "after" : "before";
        const target = direction === "undo" ? "before" : "after";
        for (const change of changes) {
          if (!isDeepStrictEqual(read(scope, change.id) ?? null, change[expected])) {
            throw new RangeError("Records have changed since this operation. Refresh before retrying.");
          }
        }
        for (const change of changes) replace(scope, change.id, change[target]);
        update.run(direction === "undo" ? 1 : 0, id, scope);
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
  };
}
