import { expect, test } from "vitest";
import { parseGridQuery, serializeGridQuery } from "./grid-query";

const columns = [
  { id: "name", header: "Name", accessor: (row) => row.name, filter: "text" },
  { id: "owner", header: "Owner", accessor: (row) => row.owner, filter: "select", sortable: false },
  { id: "score", header: "Score", accessor: (row) => row.score, type: "number" },
];
const rows = [
  { name: "Ada", owner: "Ada", score: 0 },
  { name: "Ben", owner: "Ben", score: 10 },
  { name: "Missing", owner: null, score: null },
];

test("normalizes search and select values and round-trips ordered sorts", () => {
  const params = new URLSearchParams("name=+ad+&owner=ada&sort=score:desc,name:asc&pageSize=10");
  const { state, invalid } = parseGridQuery(params, columns, rows);

  expect(state.filters).toEqual({ name: "ad", owner: "Ada" });
  expect(state.sorting).toEqual([
    { columnId: "score", direction: "desc" },
    { columnId: "name", direction: "asc" },
  ]);
  expect(invalid).toEqual([]);
  const serialized = serializeGridQuery(params, state, columns);
  expect(parseGridQuery(serialized, columns, rows).state).toEqual(state);
});

test("reports duplicate parameters and invalid sorts while retaining valid priorities", () => {
  const params = new URLSearchParams(
    "owner=Ada&owner=Ben&sort=score:desc,score:asc,owner:desc,name:asc:extra,name:asc",
  );
  const { state, invalid } = parseGridQuery(params, columns, rows);

  expect(state.filters.owner).toBe("Ada");
  expect(state.sorting).toEqual([
    { columnId: "score", direction: "desc" },
    { columnId: "name", direction: "asc" },
  ]);
  expect(invalid).toEqual(["owner", "sort"]);
  expect(serializeGridQuery(params, state, columns).getAll("owner")).toEqual(["Ada"]);
});

test.each(["0", "-1", "1.5", "1e2", "9007199254740992"])(
  "rejects nonpositive, noninteger, or unsafe numeric query values: %s",
  (value) => {
    const params = new URLSearchParams({ page: value, pageSize: value });
    const { state, invalid } = parseGridQuery(params, columns, rows);

    expect(state.page).toBe(1);
    expect(state.pageSize).toBe(5);
    expect(invalid).toContain("page");
    expect(invalid).toContain("pageSize");
  },
);

test("preserves unrelated repeated parameters and encodes search text safely", () => {
  const params = new URLSearchParams("tag=a&tag=b&name=obsolete&page=9");
  const state = {
    filters: { name: "Ada & Ben" }, sorting: [], page: 1, pageSize: 5,
  };
  const serialized = serializeGridQuery(params, state, columns);

  expect(serialized.getAll("tag")).toEqual(["a", "b"]);
  expect(serialized.get("name")).toBe("Ada & Ben");
  expect(serialized.has("page")).toBe(false);
  expect(new URLSearchParams(serialized.toString()).get("name")).toBe("Ada & Ben");
});
