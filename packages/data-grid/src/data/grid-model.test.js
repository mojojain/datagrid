import { expect, test } from "vitest";
import { filterRows, paginateRows, sortRows } from "./grid-model.js";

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

test("combines numeric and text conditions with AND or OR, keeping zero as a valid value", () => {
  const rows = [{ name: "Ada", score: 0 }, { name: "Ben", score: 50 }, { name: "Cara", score: 100 }];
  const conditions = [
    { id: 1, columnId: "score", operator: "greaterThan", value: "60" },
    { id: 2, columnId: "name", operator: "contains", value: "AD" },
  ];
  expect(filterRows(rows, columns, {}, conditions, "and")).toEqual([]);
  expect(filterRows(rows, columns, {}, conditions, "or")).toEqual([rows[0], rows[2]]);
  expect(filterRows(rows, columns, {}, [{ id: 1, columnId: "score", operator: "equals", value: "0" }]))
    .toEqual([rows[0]]);
});

test("compares dates by the displayed calendar day in the configured timezone", () => {
  const columns = [{ id: "date", type: "date", accessor: (row) => row.date }];
  const rows = [{ date: "2024-06-01T23:30:00Z" }, { date: "2024-06-02T23:30:00Z" }];
  const conditions = [{ id: 1, columnId: "date", operator: "equals", value: "2024-06-02" }];
  expect(filterRows(rows, columns, {}, conditions, "and", "Asia/Tokyo")).toEqual([rows[0]]);
  expect(filterRows(rows, columns, {}, conditions, "and", "UTC")).toEqual([rows[1]]);
});

test.each([
  ["contains", "AD", ["Ada"]],
  ["equals", " ada ", ["Ada"]],
  ["notEquals", "Ada", ["Ben", "Cara", "  "]],
  ["startsWith", "b", ["Ben"]],
  ["endsWith", "RA", ["Cara"]],
  ["isEmpty", "", [null, "  "]],
  ["isNotEmpty", "", ["Ada", "Ben", "Cara"]],
])("applies the %s text condition without matching missing values accidentally", (operator, value, expected) => {
  const rows = ["Ada", "Ben", "Cara", null, "  "].map((name) => ({ name }));
  expect(filterRows(rows, columns, {}, [{ columnId: "name", operator, value }]).map((row) => row.name)).toEqual(expected);
});

test.each([
  ["equals", [50]], ["notEquals", [0, 100]], ["greaterThan", [100]],
  ["greaterOrEqual", [50, 100]], ["lessThan", [0]], ["lessOrEqual", [0, 50]],
  ["isEmpty", [null]], ["isNotEmpty", [0, 50, 100]],
])("applies numeric %s using numbers rather than string ordering", (operator, expected) => {
  const rows = [0, 50, 100, null].map((score) => ({ score }));
  expect(filterRows(rows, columns, {}, [{ columnId: "score", operator, value: "50" }]).map((row) => row.score)).toEqual(expected);
});

test("ignores incomplete draft conditions in OR groups and combines advanced filters with existing filters", () => {
  const rows = [{ name: "Ada", score: 0 }, { name: "Ben", score: 50 }, { name: "Cara", score: 100 }];
  const conditions = [
    { columnId: "score", operator: "greaterThan", value: "" },
    { columnId: "name", operator: "equals", value: "Ada" },
  ];
  expect(filterRows(rows, columns, {}, conditions, "or")).toEqual([rows[0]]);
  expect(filterRows(rows, columns, { name: "Ben" }, conditions, "or")).toEqual([]);
});

test.each([
  { columnId: "missing", operator: "contains", value: "Ada" },
  { columnId: "score", operator: "contains", value: "50" },
  { columnId: "score", operator: "equals", value: "Infinity" },
  { columnId: "score", operator: "equals", value: 50 },
  { columnId: "date", operator: "equals", value: "2024-02-30" },
  { columnId: "date", operator: "equals", value: "not a date" },
])("rejects invalid condition metadata or values: %j", (condition) => {
  expect(() => filterRows([], [...columns, { id: "date", type: "date" }], {}, [condition]))
    .toThrow("Invalid filter condition");
});

test("rejects an invalid condition combination instead of silently treating it as AND", () => {
  expect(() => filterRows([], columns, {}, [], "xor")).toThrow("Invalid filter condition");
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

test("supports custom and named comparators while retaining stable ties and missing values last", () => {
  const rows = [{ name: "medium" }, { name: null }, { name: "x" }, { name: "yy" }];
  const custom = [{ ...columns[0], comparator: (left, right) => left.length - right.length }];
  expect(sortRows(rows, custom, [{ columnId: "name", direction: "asc" }])).toEqual([rows[2], rows[3], rows[0], rows[1]]);
  const named = [{ ...columns[0], comparator: "length" }];
  expect(sortRows(rows, named, [{ columnId: "name", direction: "desc" }])).toEqual([rows[0], rows[3], rows[2], rows[1]]);
  expect(() => sortRows(rows, [{ ...columns[0], comparator: () => NaN }], [{ columnId: "name", direction: "asc" }])).toThrow("finite");
});

test("fuzzy search tolerates a typo but keeps unrelated rows and exact column filters out", () => {
  const rows = [{ name: "Keyboard", team: "Office" }, { name: "Monitor", team: "Office" }, { name: "Keyboard", team: "Home" }];
  expect(filterRows(rows, columns, { team: "Office" }, [], "and", "UTC", "keybord", undefined, "fuzzy")).toEqual([rows[0]]);
  expect(filterRows(rows, columns, {}, [], "and", "UTC", "keybord")).toEqual([]);
  expect(filterRows(rows, columns, {}, [], "and", "UTC", "xyzq", undefined, "fuzzy")).toEqual([]);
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
