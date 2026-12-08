import { expect, test, vi } from "vitest";
import { gridConfig, savedGridWarnings } from "./grid.js";
import defaultColumns, { savedColumnWarnings } from "./default-columns.js";
import { validateGridConfig } from "../data/grid-config.js";

vi.mock("./grid.json", async (importOriginal) => {
  const { default: saved } = await importOriginal();
  return {
    default: {
      ...saved, features: { ...saved.features, allowEditing: "true" },
      pagination: { ...saved.pagination, pageSizes: "all" },
    },
  };
});

vi.mock("./columns.json", () => ({
  default: [{ id: "name", field: "name", header: "Name", width: "wide" }],
}));

test("repairs corrupt saved options before app startup without dropping valid settings", () => {
  expect(gridConfig.features.allowEditing).toBe(false);
  expect(gridConfig.pagination.pageSizes).toEqual([5, 10, 20, 50]);
  expect(gridConfig).not.toHaveProperty("columns");
  expect(defaultColumns).toEqual([{ id: "name", field: "name", header: "Name" }]);
  expect([...savedGridWarnings, ...savedColumnWarnings].join("\n"))
    .toMatch(/features\.allowEditing[\s\S]*pagination\.pageSizes[\s\S]*columns\[0\]\.width/);
  expect(validateGridConfig(gridConfig)).toBe(gridConfig);
});
