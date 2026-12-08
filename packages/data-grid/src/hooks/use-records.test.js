import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useRecords } from "./use-records.js";
import settings from "@/configs/app";
import { createEndpointAdapter } from "../adapters/records-api.js";

const config = settings.datasets.employees;

test("tracks successful API mutations, replays history and retains redo after a failed replay", async () => {
  let current = { ...employee };
  let fail = false;
  const adapter = createEndpointAdapter({ ...config, api: {
    mode: "client", listUrl: "/list", updateUrl: "/update", historyUrl: "/history",
  } });
  vi.stubGlobal("fetch", vi.fn((url, options) => {
    if (url === "/list") return Promise.resolve(Response.json({ rows: [current] }));
    if (url === "/update") {
      current = { ...current, name: "Changed" };
      return Promise.resolve(Response.json({ record: current }, { headers: { "X-Grid-History": "edit-token" } }));
    }
    if (fail) return Promise.resolve(Response.json({ error: "Concurrent change" }, { status: 409 }));
    const { direction } = JSON.parse(options.body).history;
    current = { ...current, name: direction === "undo" ? employee.name : "Changed" };
    return Promise.resolve(Response.json({ history: true }));
  }));
  const { result } = renderHook(() => useRecords(null, config, adapter));
  await waitFor(() => expect(result.current.status).toBe("success"));
  expect(result.current.history).toEqual(expect.objectContaining({ canUndo: false, canRedo: false }));
  await act(() => result.current.saveCell(employee, config.columns[0], "Changed"));
  expect(result.current.history.canUndo).toBe(true);
  await act(() => result.current.history.undo());
  await waitFor(() => expect(result.current.rows[0].name).toBe("Ada"));
  expect(result.current.history.canRedo).toBe(true);
  fail = true;
  await act(() => result.current.history.redo());
  expect(result.current.history.error).toBe("Concurrent change");
  expect(result.current.history.canRedo).toBe(true);
  fail = false;
  await act(() => result.current.history.redo());
  await waitFor(() => expect(result.current.rows[0].name).toBe("Changed"));
  expect(result.current.history.canRedo).toBe(false);
});

const employee = {
  id: 1, name: "Ada", department: "Engineering",
  salary: 120000, joinedAt: "2021-02-10", status: "Active",
};
const response = (rows) => ({ ok: true, json: async () => ({ employees: rows }) });

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

afterEach(() => vi.unstubAllGlobals());

test("ignores an old response even when the network does not honor cancellation", async () => {
  const oldRequest = deferred();
  vi.stubGlobal("fetch", vi.fn()
    .mockReturnValueOnce(oldRequest.promise)
    .mockResolvedValueOnce(response([])));
  const { result, rerender } = renderHook(({ url }) => useRecords(url, config), {
    initialProps: { url: "/old" },
  });
  const oldSignal = fetch.mock.calls[0][1].signal;

  rerender({ url: "/new" });
  expect(oldSignal.aborted).toBe(true);
  expect(result.current.status).toBe("loading");
  await waitFor(() => expect(result.current.status).toBe("success"));
  await act(async () => oldRequest.resolve(response([employee])));
  expect(result.current.rows).toEqual([]);
});

test("ignores an old failure instead of replacing a newer successful result", async () => {
  const oldRequest = deferred();
  vi.stubGlobal("fetch", vi.fn()
    .mockReturnValueOnce(oldRequest.promise)
    .mockResolvedValueOnce(response([employee])));
  const { result, rerender } = renderHook(({ url }) => useRecords(url, config), {
    initialProps: { url: "/old" },
  });

  rerender({ url: "/new" });
  await waitFor(() => expect(result.current.rows).toEqual([employee]));
  await act(async () => oldRequest.reject(new Error("Old request failed")));
  expect(result.current.status).toBe("success");
  expect(result.current.error).toBeNull();
});

test("hides stale data immediately when the URL changes", async () => {
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(response([employee]))
    .mockReturnValueOnce(new Promise(() => {})));
  const { result, rerender } = renderHook(({ url }) => useRecords(url, config), {
    initialProps: { url: "/old" },
  });
  await waitFor(() => expect(result.current.status).toBe("success"));

  rerender({ url: "/new" });
  expect(result.current.status).toBe("loading");
  expect(result.current.rows).toEqual([]);
});

test("merges independent cell saves even when their full-record responses arrive out of order", async () => {
  const firstSave = deferred();
  const secondSave = deferred();
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(response([employee]))
    .mockReturnValueOnce(firstSave.promise)
    .mockReturnValueOnce(secondSave.promise));
  const { result } = renderHook(() => useRecords("/api/employees", config));
  await waitFor(() => expect(result.current.status).toBe("success"));

  let first, second;
  act(() => {
    first = result.current.saveCell(employee, config.columns[0], "Updated");
    second = result.current.saveCell(employee, config.columns[2], 500);
  });
  await act(async () => {
    secondSave.resolve({ ok: true, json: async () => ({ record: { ...employee, name: "Updated", salary: 500 } }) });
    await second;
  });
  await act(async () => {
    firstSave.resolve({ ok: true, json: async () => ({ record: { ...employee, name: "Updated" } }) });
    await first;
  });
  expect(result.current.rows[0]).toMatchObject({ name: "Updated", salary: 500 });
});

test("does not apply a late save to a newer dataset", async () => {
  const save = deferred();
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(response([employee]))
    .mockReturnValueOnce(save.promise)
    .mockResolvedValueOnce(response([{ ...employee, name: "New dataset" }])));
  const { result, rerender } = renderHook(({ url }) => useRecords(url, config), {
    initialProps: { url: "/old" },
  });
  await waitFor(() => expect(result.current.status).toBe("success"));
  let saving;
  act(() => { saving = result.current.saveCell(employee, config.columns[0], "Late edit"); });
  rerender({ url: "/new" });
  await waitFor(() => expect(result.current.rows[0]?.name).toBe("New dataset"));
  await act(async () => {
    save.resolve({ ok: true, json: async () => ({ record: { ...employee, name: "Late edit" } }) });
    await saving;
  });
  expect(result.current.rows[0].name).toBe("New dataset");
});

test("ignores an old save even after navigating away and back to the same endpoint", async () => {
  const save = deferred();
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(response([employee]))
    .mockReturnValueOnce(save.promise)
    .mockResolvedValueOnce(response([]))
    .mockResolvedValueOnce(response([{ ...employee, name: "Reloaded record" }])));
  const { result, rerender } = renderHook(({ url }) => useRecords(url, config), {
    initialProps: { url: "/original" },
  });
  await waitFor(() => expect(result.current.status).toBe("success"));
  let saving;
  act(() => { saving = result.current.saveCell(employee, config.columns[0], "Old response"); });
  rerender({ url: "/other" });
  await waitFor(() => expect(result.current.rows).toEqual([]));
  rerender({ url: "/original" });
  await waitFor(() => expect(result.current.rows[0]?.name).toBe("Reloaded record"));
  await act(async () => {
    save.resolve({ ok: true, json: async () => ({ record: { ...employee, name: "Old response" } }) });
    await saving;
  });
  expect(result.current.rows[0].name).toBe("Reloaded record");
});
