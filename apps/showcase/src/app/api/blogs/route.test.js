// @vitest-environment node
import { connection } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import * as route from "./route.js";
import { getRecordStore } from "@/server/record-store";
import demoApi from "@/configs/demo-api.json";

const editing = demoApi.permissions.editing;
beforeEach(() => { demoApi.permissions.editing = true; });
afterEach(() => { demoApi.permissions.editing = editing; });

test("saves a cell through PATCH and returns it on a later GET", async () => {
  expect(route.PATCH).toBeTypeOf("function");
  const response = await route.PATCH(new Request("http://localhost/api/blogs", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: "post-1", field: "title", value: "Updated article" }),
  }));
  expect(response.status).toBe(200);
  expect((await response.json()).record.title).toBe("Updated article");
  const { posts } = await (await route.GET()).json();
  expect(posts[0].title).toBe("Updated article");
});

test("rejects changes to row IDs and read-only columns", async () => {
  expect(route.PATCH).toBeTypeOf("function");
  for (const field of ["slug", "publishedAt"]) {
    const response = await route.PATCH(new Request("http://localhost/api/blogs", {
      method: "PATCH",
      body: JSON.stringify({ id: "post-1", field, value: "changed" }),
    }));
    expect(response.status).toBe(400);
  }
});

test("reads current records at request time instead of capturing a prerendered snapshot", async () => {
  const request = Promise.withResolvers();
  vi.mocked(connection).mockReturnValueOnce(request.promise);
  const response = Promise.resolve(route.GET());
  getRecordStore().save("blogs", "post-1", "title", "Current runtime title");
  request.resolve();
  const { posts } = await (await response).json();
  expect(posts[0].title).toBe("Current runtime title");
});
