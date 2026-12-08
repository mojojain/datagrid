// @vitest-environment node
import { expect, test } from "vitest";
import * as route from "./route.js";

const request = (method, body) => new Request("http://localhost/api/default", {
  method, body: JSON.stringify(body),
});

test("uses inherited default columns and supports create, inline edit, bulk edit, and delete", async () => {
  const initial = (await (await route.GET()).json()).records;
  const { id, ...values } = initial[0];
  const created = await route.POST(request("POST", { values: { ...values, name: "Created default" } }));
  expect(created.status).toBe(201);
  const { record } = await created.json();
  expect(record.id).not.toBe(id);
  expect(record).toMatchObject({ name: "Created default", reference: values.reference });

  const edited = await route.PATCH(request("PATCH", { id: record.id, field: "score", value: 100 }));
  expect(edited.status).toBe(200);
  expect((await edited.json()).record.score).toBe(100);
  const bulk = await route.PATCH(request("PATCH", { ids: [record.id], field: "status", value: "Paused" }));
  expect(bulk.status).toBe(200);
  expect((await bulk.json()).records[0].status).toBe("Paused");
  expect((await route.PATCH(request("PATCH", { id: record.id, field: "reference", value: "Changed" }))).status).toBe(400);

  const removed = await route.DELETE(request("DELETE", { ids: [record.id] }));
  expect(removed.status).toBe(200);
  expect(await removed.json()).toEqual({ deletedIds: [record.id] });
  expect((await (await route.GET()).json()).records).toEqual(initial);
});
