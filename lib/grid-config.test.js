import { expect, test } from "vitest";
import defaults from "@/config/grid.json";
import { resolveGridConfig, validateCellTag, validateGridConfig } from "./grid-config";
import { validateSessionConfig } from "./session-config";

test("merges setting sections but replaces dataset columns and arrays without mutating defaults", () => {
  const columns = [{ id: "title", field: "title" }];
  const merged = resolveGridConfig(defaults, {
    columns, api: { url: "/records" }, pagination: { defaultPageSize: 5, pageSizes: [5] },
    features: { allowEditing: false },
  });
  expect(merged.columns).toBe(columns);
  expect(merged.api.url).toBe("/records");
  expect(merged.features).toEqual({ ...defaults.features, allowEditing: false });
  expect(merged.pagination).toEqual({ ...defaults.pagination, defaultPageSize: 5, pageSizes: [5] });
  expect(defaults.features.allowEditing).toBe(true);
  expect(defaults.columns).not.toBe(columns);
});

test.each([
  [(config) => { config.columnSettings.defaultWidth = config.columnSettings.maxWidth + 1; }, "columnSettings"],
  [(config) => { config.pagination.pageSizes = [999]; }, "pagination.defaultPageSize"],
  [(config) => { config.formatting.timeZone = "Invalid/Zone"; }, "formatting"],
  [(config) => { config.columns.push({ ...config.columns[0] }); }, "columns[10]"],
  [(config) => { config.columns[2].min = 101; }, "columns[2]"],
  [(config) => { config.columns[0].width = 1; }, "columns[0].width"],
  [(config) => { delete config.columns[7].options; }, "columns[7].options"],
  [(config) => { config.columns[0].format = "currency"; }, "columns[0].format"],
  [(config) => { config.features.unknown = true; }, "config.features.unknown"],
])("rejects invalid saved configuration at the relevant path", (change, path) => {
  const candidate = structuredClone(defaults);
  change(candidate);
  expect(() => validateGridConfig(candidate)).toThrow(path);
});

test("accepts named/hex tag colors and rejects unsupported CSS values and unknown options", () => {
  expect(() => validateCellTag({ background: "plum", color: "#1234", colors: { Active: { color: "#12345678" } } })).not.toThrow();
  for (const tag of [{ color: "var(--color)" }, { color: "#12" }, { dismissible: true }]) {
    expect(() => validateCellTag(tag)).toThrow("column.tag");
  }
});

test("session previews accept editable presentation and reordered JSON keys", () => {
  const candidate = structuredClone(defaults);
  candidate.appearance.design = "graphite";
  candidate.filtering.placement = "toolbar";
  const reordered = Object.fromEntries(Object.entries(candidate).reverse());
  expect(validateSessionConfig(reordered)).toBe(reordered);
});

test.each([
  [(config) => { config.rowId = "other"; }, "read-only settings"],
  [(config) => { config.columns[0].header = "Other"; }, "read-only settings"],
  [(config) => { config.columnSettings.defaultWidth += 10; }, "read-only settings"],
  [(config) => { config.filtering.defaultMatch = "or"; }, "filtering"],
  [(config) => { config.pagination.defaultPageSize = 3; config.pagination.pageSizes = [3]; }, "pagination.pageSizes"],
])("rejects changes to session-owned API/schema boundaries", (change, path) => {
  const candidate = structuredClone(defaults);
  change(candidate);
  expect(() => validateSessionConfig(candidate)).toThrow(path);
});
