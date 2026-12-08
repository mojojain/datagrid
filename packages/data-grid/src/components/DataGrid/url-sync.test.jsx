
import { splitGridBinding } from "@datagrid/data-grid/validation";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import gridConfig from "../../schema/grid.js";
import DataGrid from "../../integrations/charts.jsx";

const rows = [
  { id: 1, name: "Ada & team", score: 60 },
  { id: 2, name: "Ada & team", score: 90 },
  { id: 3, name: "Ada & team", score: 75 },
  { id: 4, name: "Other", score: 100 },
];
const config = {
  rowId: "id",
  features: { syncUrl: false },
  columns: [
    { id: "name", field: "name", header: "Name", filter: "text" },
    { id: "score", field: "score", header: "Score", type: "number" },
  ],
  filtering: { placement: "toolbar" },
  pagination: { defaultPageSize: 1, pageSizes: [1, 2] },
};
const props = { rows: rows, ...splitGridBinding(config) };
const enabled = { syncUrl: true };

// Inspect the individual parameters without depending on their order.
function urlParams() {
  return new URLSearchParams(location.search);
}

afterEach(() => {
  vi.restoreAllMocks();
  history.replaceState(null, "", "/");
});

test("shares and restores fuzzy matching with the search text", () => {
  const data = [{ id: 1, name: "Keyboard", score: 60 }];
  const view = render(<DataGrid {...splitGridBinding(config)} rows={data} features={enabled} stateKey="fuzzy-share" />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Search mode" }), { target: { value: "fuzzy" } });
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "keybord" } });
  expect(urlParams().get("fuzzy-share.searchMode")).toBe("fuzzy");
  view.unmount();
  localStorage.clear();
  render(<DataGrid {...splitGridBinding(config)} rows={data} features={enabled} stateKey="fuzzy-share" />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  expect(screen.getByRole("combobox", { name: "Search mode" })).toHaveValue("fuzzy");
  expect(screen.getByRole("cell", { name: "Keyboard" })).toBeInTheDocument();
});

test("mirrors the active query and restores a shared link without saving row selection", () => {
  history.replaceState(null, "", "/?source=email#results");
  const historyLength = history.length;
  const view = render(<DataGrid {...props} features={enabled} />);
  expect(location.search).toBe("?source=email");

  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Ada & team" } });
  fireEvent.change(screen.getByRole("searchbox", { name: "Filter Name" }), { target: { value: "team" } });
  fireEvent.click(screen.getByRole("button", { name: "Sort by Score" }));
  fireEvent.click(screen.getByRole("button", { name: "Sort by Name" }));
  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  fireEvent.change(screen.getByLabelText("Condition 1 field"), { target: { value: "score" } });
  fireEvent.change(screen.getByLabelText("Condition 1 operator"), { target: { value: "greaterThan" } });
  fireEvent.change(screen.getByLabelText("Condition 1 value"), { target: { value: "50" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Rows per page" }), { target: { value: "2" } });
  fireEvent.click(screen.getByRole("button", { name: "Go to page 2" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 2" }));

  expect(Object.fromEntries(urlParams())).toEqual({
    source: "email", search: "Ada & team", "filter.name": "team", sort: "name.asc",
    "rule.score.greaterThan": "50", page: "2", pageSize: "2",
  });
  expect(urlParams().getAll("sort")).toEqual(["score.asc", "name.asc"]);
  expect(location.hash).toBe("#results");
  expect(history.length).toBe(historyLength);

  view.unmount();
  render(<DataGrid {...props} features={enabled} />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  expect(screen.getByRole("searchbox", { name: "Search all columns" })).toHaveValue("Ada & team");
  expect(screen.getByRole("searchbox", { name: "Filter Name" })).toHaveValue("team");
  expect(screen.getByRole("cell", { name: "90" })).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Select row 2" })).not.toBeChecked();
});

test("keeps local state intact when URL sync is switched on and off", () => {
  history.replaceState(null, "", "/?grid=old&source=email#results");
  const view = render(<DataGrid {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(new URLSearchParams(location.search).get("grid")).toBe("old");
  view.rerender(<DataGrid {...props} features={enabled} />);
  expect(urlParams().get("page")).toBe("2");
  expect(urlParams().has("grid")).toBe(false);
  view.rerender(<DataGrid {...props} features={{ syncUrl: false }} />);
  expect(location.search).toBe("?source=email");
  expect(location.hash).toBe("#results");
  expect(screen.getByRole("button", { name: "Go to page 2" })).toHaveAttribute("aria-current", "page");
});

test("reports invalid URL state and falls back to saved preferences", () => {
  localStorage.setItem(`${gridConfig.persistence.storagePrefix}team`, JSON.stringify({
    version: gridConfig.persistence.version, page: 2, pageSize: 1, search: "Ada",
    filters: {}, conditions: [], match: "and", sorting: [],
  }));
  history.replaceState(null, "", "/?team.page=invalid&other.page=7");
  render(<DataGrid {...props} features={enabled} stateKey="team" />);

  expect(screen.getByRole("alert")).toHaveTextContent("Grid settings in the URL are invalid");
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  expect(screen.getByRole("searchbox", { name: "Search all columns" })).toHaveValue("Ada");
  expect(urlParams().get("team.page")).toBe("2");
  expect(urlParams().get("other.page")).toBe("7");
});

test("reports a blocked address-bar update without blocking pagination", () => {
  const replace = vi.spyOn(history, "replaceState").mockImplementation(() => { throw new Error("Blocked"); });
  render(<DataGrid {...props} features={enabled} />);
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Unable to update grid settings in the URL");
  expect(screen.getByRole("button", { name: "Go to page 2" })).toHaveAttribute("aria-current", "page");
  replace.mockRestore();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(urlParams().get("page")).toBe("3");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("clears the URL warning when sync is disabled after a blocked first write", () => {
  const replace = vi.spyOn(history, "replaceState").mockImplementation(() => { throw new Error("Blocked"); });
  const view = render(<DataGrid {...props} features={enabled} />);
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByRole("alert")).toBeInTheDocument();
  replace.mockRestore();
  view.rerender(<DataGrid {...props} />);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(location.search).toBe("");
});

test("restores a legacy link ahead of local preferences and rewrites it in readable form", () => {
  const snapshot = {
    version: gridConfig.persistence.version, page: 1, pageSize: 1,
    filters: {}, conditions: [], match: "and", sorting: [],
  };
  localStorage.setItem(`${gridConfig.persistence.storagePrefix}team`, JSON.stringify({
    ...snapshot, search: "Other",
  }));
  const params = new URLSearchParams({ "grid.team": JSON.stringify({ ...snapshot, page: 2, search: "Ada" }) });
  history.replaceState(null, "", `/?${params}`);
  render(<DataGrid {...props} features={enabled} stateKey="team" />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  expect(screen.getByRole("searchbox", { name: "Search all columns" })).toHaveValue("Ada");
  expect(screen.getByRole("button", { name: "Go to page 2" })).toHaveAttribute("aria-current", "page");
  expect(Object.fromEntries(urlParams())).toEqual({ "team.page": "2", "team.search": "Ada" });
});

test("lazy mode shares filters without making a link load all previous batches", () => {
  const options = { ...config.pagination, mode: "lazy", lazyLoadTrigger: "button" };
  const view = render(<DataGrid {...props} features={enabled} paginationOptions={options} />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Ada" } });
  fireEvent.click(screen.getByRole("button", { name: "Load more" }));
  expect(screen.getByText("1-2 of 3 records")).toBeInTheDocument();
  expect(Object.fromEntries(urlParams())).toEqual({ search: "Ada" });
  view.unmount();
  render(<DataGrid {...props} features={enabled} paginationOptions={options} />);
  expect(screen.getByText("1-1 of 3 records")).toBeInTheDocument();
});

test("restores repeated advanced rules, and omits drafts and disabled advanced filters", () => {
  history.replaceState(null, "", "/?rule.name.contains=Ada&rule.name.contains=Other&match=or");
  const view = render(<DataGrid {...props} features={enabled} />);
  expect(screen.getByText("1-1 of 4 records")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  expect(screen.getByLabelText("Combine conditions")).toHaveValue("or");
  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  expect(urlParams().getAll("rule.name.contains")).toEqual(["Ada", "Other"]);
  view.rerender(<DataGrid {...props} features={{ ...enabled, allowAdvancedFilters: false }} />);
  expect(location.search).toBe("");
});

test("keeps an empty-value rule for a column whose ID contains a dot", () => {
  const columns = [...config.columns, { id: "profile.note", field: "note", header: "Note" }];
  history.replaceState(null, "", "/?rule.profile.note.isEmpty=");
  render(<DataGrid {...splitGridBinding({ ...config, columns })} features={enabled}
    rows={[{ ...rows[0], note: null }, { ...rows[1], note: "Present" }]} />);
  expect(screen.getByText("1-1 of 1 records")).toBeInTheDocument();
  expect(urlParams().get("rule.profile.note.isEmpty")).toBe("");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("rejects a sort parameter missing its direction separator", () => {
  const columns = [{ ...config.columns[0], id: "as" }];
  history.replaceState(null, "", "/?sort=asc");
  render(<DataGrid {...splitGridBinding({ ...config, columns })} features={enabled} rows={rows} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Grid settings in the URL are invalid");
  expect(urlParams().has("sort")).toBe(false);
});
