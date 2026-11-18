import { expect, test } from "vitest";
import { filterRows, paginateRows, sortRows } from "./grid-model";

const columns = [
  { id: "name", header: "Name", accessor: (row) => row.name, filter: "text" },
  { id: "team", header: "Team", accessor: (row) => row.team, filter: "select" },
  { id: "score", header: "Score", accessor: (row) => row.score, type: "number" },
];

test("select filters ignore surrounding whitespace in data as well as input", () => {
  const rows = [
    { name: "Ada", team: " Engineering " },
    { name: "Ben", team: "Sales" },
  ];

  expect(filterRows(rows, columns, { team: " Engineering " })).toEqual([rows[0]]);
});

test("filters missing values without treating them as the text 'null'", () => {
  const rows = [{ name: null }, { name: "Ada" }];
  expect(filterRows(rows, columns, { name: "null" })).toEqual([]);
  expect(filterRows(rows, columns, { name: "ad" })).toEqual([rows[1]]);
});

test("sorts text naturally without mutating the source array", () => {
  const rows = Object.freeze([
    { name: "Item 10" },
    { name: "item 2" },
    { name: "Item 1" },
  ]);
  const result = sortRows(rows, columns, [{ columnId: "name", direction: "asc" }]);

  expect(result.map((row) => row.name)).toEqual(["Item 1", "item 2", "Item 10"]);
  expect(rows[0].name).toBe("Item 10");
});

test("sorts zero correctly and preserves ties including multiple missing values", () => {
  const rows = [
    { name: "Missing first", score: null },
    { name: "Zero", score: 0 },
    { name: "Missing second", score: null },
    { name: "Ten first", score: 10 },
    { name: "Ten second", score: 10 },
  ];

  expect(sortRows(rows, columns, [{ columnId: "score", direction: "desc" }]))
    .toEqual([rows[3], rows[4], rows[1], rows[0], rows[2]]);
});

test("rejects an unknown sort column instead of silently sorting incorrectly", () => {
  expect(() => sortRows([], columns, [{ columnId: "missing", direction: "asc" }]))
    .toThrow("Unknown sort column: missing");
});

test("clamps a page after the dataset shrinks and reports the actual range", () => {
  expect(paginateRows(["a", "b", "c"], 5, 2)).toEqual({
    rows: ["c"], page: 2, pageCount: 2, total: 3, start: 3, end: 3,
  });
  expect(paginateRows([], 5, 2)).toEqual({
    rows: [], page: 1, pageCount: 1, total: 0, start: 0, end: 0,
  });
});

test.each([0, -1, 1.5, NaN])("rejects invalid page sizes: %s", (pageSize) => {
  expect(() => paginateRows([], 1, pageSize)).toThrow("Page size must be a positive integer.");
});

test.each([0, -1, 1.5, NaN])("rejects invalid pages: %s", (page) => {
  expect(() => paginateRows([], page, 5)).toThrow("Page must be a positive integer.");
});
