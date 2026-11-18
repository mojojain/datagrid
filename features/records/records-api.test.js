// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";
import { fetchEmployees } from "./records-api";
import { GET } from "@/app/api/employees/route";

const employee = {
  id: 1, name: "Ada", department: "Engineering",
  salary: 120000, joinedAt: "2021-02-10", status: "Active",
};

afterEach(() => vi.unstubAllGlobals());

test("consumes the real local route response using the agreed API contract", async () => {
  vi.stubGlobal("fetch", vi.fn((url) => GET(new Request(`http://localhost${url}`))));
  const rows = await fetchEmployees("/api/employees");

  expect(rows.length).toBeGreaterThan(0);
  expect(rows[0]).toMatchObject({ id: expect.any(Number), name: expect.any(String) });
});

test.each([
  null,
  { ...employee, id: 0 },
  { ...employee, name: " " },
  { ...employee, department: "" },
  { ...employee, status: "Unknown" },
  { ...employee, salary: -1 },
  { ...employee, salary: Infinity },
  { ...employee, joinedAt: "not-a-date" },
  { ...employee, joinedAt: "2024-02-30" },
])("rejects invalid records: %j", async (record) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ employees: [record] }),
  }));

  await expect(fetchEmployees("/api/employees")).rejects.toThrow("Employee API returned invalid data.");
});
