import { expect, test } from "vitest";
import { aggregateRows } from "./aggregates.js";
import { sortRows, filterRows } from "@datagrid/data-grid/model";

test("aggregates finite values, zero and empty datasets with built-in and custom functions", () => {
  const columns = ["sum", "avg", "min", "max", "count", "range"].map((aggregate) => ({ id: aggregate, aggregate, accessor: (row) => row.value }));
  columns.push({ id: "custom", aggregate: (values) => values.reduce((total, value) => total + value * 2, 0), accessor: (row) => row.value });
  expect(aggregateRows([{ value: 0 }, { value: -2 }, { value: 5 }, { value: null }], columns)).toEqual({
    sum: 3, avg: 1, min: -2, max: 5, count: 3, range: 7, custom: 6,
  });
  expect(aggregateRows([], columns)).toEqual({ sum: 0, avg: null, min: null, max: null, count: 0, range: null, custom: 0 });
});

test("invalid aggregation functions and data fail explicitly", () => {
  for (const [aggregate, value] of [["missing", 1], ["sum", "bad"], ["range", "bad"], [() => Infinity, 1]]) {
    expect(() => aggregateRows([{ value }], [{ id: "value", accessor: (row) => row.value, aggregate }])).toThrow();
  }
});

test("priority sorting preserves ties for unlisted values, and fuzzy search tolerates transpositions", () => {
  const rows = ["Other", "Normal", "Urgent", "Unknown"].map((value) => ({ value }));
  const columns = [{ id: "value", accessor: (row) => row.value, comparator: "priority", sortValues: ["Urgent", "Normal"] }];
  expect(sortRows(rows, columns, [{ columnId: "value", direction: "asc" }]).map((row) => row.value))
    .toEqual(["Urgent", "Normal", "Other", "Unknown"]);
  expect(filterRows([{ value: "Keyboard" }], columns, {}, [], "and", "UTC", "keybaord", undefined, "fuzzy")).toHaveLength(1);
  expect(filterRows([{ value: "Cat" }], columns, {}, [], "and", "UTC", "cot", undefined, "fuzzy")).toHaveLength(0);
});
