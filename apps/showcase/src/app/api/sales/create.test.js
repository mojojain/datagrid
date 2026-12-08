// @vitest-environment node
import { expect, test } from "vitest";
import * as route from "./route.js";

test("creates a row with a server-generated ID and returns it on GET", async () => {
  expect(route.POST).toBeTypeOf("function");
  const values = { customer: "New shop", region: "West", amount: 25.5, soldAt: "2026-11-24" };
  const response = await route.POST(new Request("http://localhost/api/sales", {
    method: "POST", body: JSON.stringify({ values }),
  }));
  expect(response.status).toBe(201);
  const { record } = await response.json();
  expect(record).toMatchObject(values);
  expect(record.orderId).toBe("ORD-101");
  expect((await (await route.GET()).json()).sales).toContainEqual(record);
});
