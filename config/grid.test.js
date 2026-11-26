import { expect, test, vi } from "vitest";
import { gridConfig, savedGridWarnings } from "./grid";
import { validateGridConfig } from "@/lib/grid-config";

vi.mock("./grid.json", async (importOriginal) => {
  const { default: saved } = await importOriginal();
  return {
    default: {
      ...saved, features: { ...saved.features, allowEditing: "true" },
      pagination: { ...saved.pagination, pageSizes: "all" },
      columns: [{ id: "name", field: "name", header: "Name", width: "wide" }],
    },
  };
});

test("repairs corrupt saved options before app startup without dropping valid settings", () => {
  expect(gridConfig.features.allowEditing).toBe(false);
  expect(gridConfig.pagination.pageSizes).toEqual([5, 10, 20, 50]);
  expect(gridConfig.columns).toEqual([{ id: "name", field: "name", header: "Name" }]);
  expect(savedGridWarnings.join("\n")).toMatch(/features\.allowEditing[\s\S]*pagination\.pageSizes[\s\S]*columns\[0\]\.width/);
  expect(validateGridConfig(gridConfig)).toBe(gridConfig);
});
