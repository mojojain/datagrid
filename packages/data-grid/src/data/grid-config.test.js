import { expect, test } from "vitest";
import defaults from "../schema/grid.json";
import defaultColumns from "../schema/columns.json";
import { resolveGridConfig, splitGridBinding, validateCellTag, validateGridColumns, validateGridConfig } from "./grid-config.js";
import { validateSessionConfig } from "@/lib/session-config";

test("separates column models from merged dataset settings without mutating defaults", () => {
  const columns = [{ id: "title", field: "title" }];
  const binding = resolveGridConfig(defaults, {
    columns, api: { url: "/records" }, pagination: { defaultPageSize: 5, pageSizes: [5] },
    features: { allowEditing: false },
  });
  const { config: merged, columns: model } = splitGridBinding(binding);
  expect(model).toBe(columns);
  expect(merged).not.toHaveProperty("columns");
  expect(merged.api.url).toBe("/records");
  expect(merged.features).toEqual({ ...defaults.features, allowEditing: false });
  expect(merged.pagination).toEqual({ ...defaults.pagination, defaultPageSize: 5, pageSizes: [5] });
  expect(defaults.features.allowEditing).toBe(true);
  expect(defaultColumns).not.toBe(columns);
});

test.each([
  [(config) => { config.columnSettings.defaultWidth = config.columnSettings.maxWidth + 1; }, "columnSettings"],
  [(config) => { config.pagination.pageSizes = [999]; }, "pagination.defaultPageSize"],
  [(config) => { config.formatting.timeZone = "Invalid/Zone"; }, "formatting"],
  [(config) => { config.features.unknown = true; }, "config.features.unknown"],
])("rejects invalid saved configuration at the relevant path", (change, path) => {
  const candidate = structuredClone(defaults);
  change(candidate);
  expect(() => validateGridConfig(candidate)).toThrow(path);
});

test.each([
  [(columns) => { columns.push({ ...columns[0] }); }, "columns[10]"],
  [(columns) => { columns[2].min = 101; }, "columns[2]"],
  [(columns) => { columns[0].width = 1; }, "columns[0].width"],
  [(columns) => { delete columns[7].options; }, "columns[7].options"],
  [(columns) => { columns[0].format = "currency"; }, "columns[0].format"],
])("rejects invalid column models independently from behavior config", (change, path) => {
  const columns = structuredClone(defaultColumns);
  change(columns);
  expect(() => validateGridColumns(columns, defaults.columnSettings)).toThrow(path);
});

test("accepts named/hex tag colors and rejects unsupported CSS values and unknown options", () => {
  expect(() => validateCellTag({ background: "plum", color: "#1234", colors: { Active: { color: "#12345678" } } })).not.toThrow();
  for (const tag of [{ color: "var(--color)" }, { color: "#12" }, { dismissible: true }]) {
    expect(() => validateCellTag(tag)).toThrow("column.tag");
  }
});

test("validates rich display, initial pinning and grouped header column options", () => {
  const columns = structuredClone(defaultColumns);
  Object.assign(columns[0], {
    display: { type: "icon", icon: "business" }, pinned: "left", group: "Identity", groupable: false,
  });
  expect(() => validateGridColumns(columns, defaults.columnSettings)).not.toThrow();
  for (const display of [
    { type: "unknown" }, { type: "rating", max: 0 }, { type: "stock" }, { type: "icon", icon: "unknown" },
  ]) {
    columns[0].display = display;
    expect(() => validateGridColumns(columns, defaults.columnSettings)).toThrow("display");
  }
});

test("session previews accept editable presentation and reordered JSON keys", () => {
  const candidate = structuredClone(defaults);
  candidate.appearance.design = "graphite";
  candidate.filtering.placement = "toolbar";
  const reordered = Object.fromEntries(Object.entries(candidate).reverse());
  expect(validateSessionConfig(reordered)).toBe(reordered);
});

test("validates optional row-details configuration and child column identities", () => {
  const config = structuredClone(defaults);
  config.rowDetails = {
    field: "locations", rowId: "id", columns: [{ id: "quantity", field: "quantity", type: "number" }],
  };
  expect(validateGridConfig(config)).toBe(config);
  config.rowDetails.columns.push({ id: "quantity", field: "other" });
  expect(() => validateGridConfig(config)).toThrow("rowDetails.columns[1]");
  config.rowDetails.columns = [];
  expect(() => validateGridConfig(config)).toThrow("rowDetails.columns");
});

test.each([
  [(config) => { config.rowId = "other"; }, "read-only settings"],
  [(config) => { config.columns = defaultColumns; }, "config.columns"],
  [(config) => { config.columnSettings.defaultWidth += 10; }, "read-only settings"],
  [(config) => { config.filtering.defaultMatch = "or"; }, "filtering"],
  [(config) => { config.pagination.defaultPageSize = 3; config.pagination.pageSizes = [3]; }, "pagination.pageSizes"],
])("rejects changes to session-owned API/schema boundaries", (change, path) => {
  const candidate = structuredClone(defaults);
  change(candidate);
  expect(() => validateSessionConfig(candidate)).toThrow(path);
});
