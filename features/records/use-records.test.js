import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useRecords } from "./use-records";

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
  const { result, rerender } = renderHook(({ url }) => useRecords(url), {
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
  const { result, rerender } = renderHook(({ url }) => useRecords(url), {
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
  const { result, rerender } = renderHook(({ url }) => useRecords(url), {
    initialProps: { url: "/old" },
  });
  await waitFor(() => expect(result.current.status).toBe("success"));

  rerender({ url: "/new" });
  expect(result.current.status).toBe("loading");
  expect(result.current.rows).toEqual([]);
});
