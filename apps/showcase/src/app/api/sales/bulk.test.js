// @vitest-environment node
import { afterEach, beforeEach, expect, test } from "vitest";
import * as route from "./route.js";
import demoApi from "@/configs/demo-api.json";

const editing = demoApi.permissions.editing;
beforeEach(() => { demoApi.permissions.editing = true; });
afterEach(() => { demoApi.permissions.editing = editing; });

const request = (method, body) => new Request("http://localhost/api/sales", {
  method, body: JSON.stringify(body),
});

test("updates all selected dropdown values through a single PATCH request", async () => {
  const response = await route.PATCH(request("PATCH", {
    ids: ["ORD-1", "ORD-2"], field: "region", value: "West",
  }));
  expect(response.status).toBe(200);
  expect((await response.json()).records.map((row) => row.region)).toEqual(["West", "West"]);
  const { sales } = await (await route.GET()).json();
  expect(sales.slice(0, 3).map((row) => row.region)).toEqual(["West", "West", "East"]);
});

test("does not partially edit rows when a selected ID is missing or the field is not a dropdown", async () => {
  const before = await (await route.GET()).json();
  const missing = await route.PATCH(request("PATCH", {
    ids: ["ORD-3", "missing"], field: "region", value: "North",
  }));
  expect(missing.status).toBe(404);
  const text = await route.PATCH(request("PATCH", {
    ids: ["ORD-3"], field: "customer", value: "Changed",
  }));
  expect(text.status).toBe(400);
  expect(await (await route.GET()).json()).toEqual(before);
});

test("deletes selected rows and rejects mixed valid/missing IDs without partially deleting", async () => {
  expect(route.DELETE).toBeTypeOf("function");
  const missing = await route.DELETE(request("DELETE", { ids: ["ORD-3", "missing"] }));
  expect(missing.status).toBe(404);
  const response = await route.DELETE(request("DELETE", { ids: ["ORD-3", "ORD-4"] }));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ deletedIds: ["ORD-3", "ORD-4"] });
  const { sales } = await (await route.GET()).json();
  expect(sales).toHaveLength(98);
  expect(sales.some((row) => ["ORD-3", "ORD-4"].includes(row.orderId))).toBe(false);
});
