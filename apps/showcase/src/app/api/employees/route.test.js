// @vitest-environment node
import { expect, test } from "vitest";
import { GET } from "./route.js";

test("returns exactly 100 distinct records in the normal dataset", async () => {
  const response = GET(new Request("http://localhost/api/employees"));
  const { employees } = await response.json();

  expect(response.status).toBe(200);
  expect(employees).toHaveLength(100);
  expect(new Set(employees.map((employee) => employee.id)).size).toBe(100);
  expect(new Set(employees.map((employee) => employee.name)).size).toBe(100);
});

test("returns a successful empty dataset for the empty demo scenario", async () => {
  const response = GET(new Request("http://localhost/api/employees?scenario=empty"));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ employees: [] });
});

test("returns a real HTTP failure for the failure demo scenario", async () => {
  const response = GET(new Request("http://localhost/api/employees?scenario=error"));
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "The demo API is temporarily unavailable." });
});

test("rejects unknown scenarios instead of returning success", async () => {
  const response = GET(new Request("http://localhost/api/employees?scenario=missing"));
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "Unknown demo scenario." });
});
