
import { splitGridBinding } from "@datagrid/data-grid/validation";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import DataGrid from "../../integrations/charts.jsx";
import settings from "../../schema/grid.json";

const rows = ["Ada", "Ben", "Cara", "Dan", "Eve", "Fay"].map((name, id) => ({ id, name, score: id * 10 }));
const columns = [
  { id: "name", header: "Name", accessor: (row) => row.name, filter: "text" },
  { id: "score", header: "Score", accessor: (row) => row.score, type: "number" },
];
const props = {
  rows: rows, columns, getRowId: (row) => row.id, initialPageSize: 2, pageSizeOptions: [2, 3],
  columnSettingsKey: "state-test", filteringOptions: { placement: "toolbar" },
};
afterEach(() => localStorage.clear());

test("uses the supplied config for preferences, column sizing, and advanced filter defaults", () => {
  const custom = {
    rowId: "id",
    columns,
    persistence: { storagePrefix: "custom:query:", version: 2 },
    columnSettings: { ...settings.columnSettings, storagePrefix: "custom:columns:", defaultWidth: 280, minWidth: 180 },
    filtering: { ...settings.filtering, defaultMatch: "or", operators: { ...settings.filtering.operators, text: ["equals"] } },
  };
  const view = render(<DataGrid {...splitGridBinding(custom)} rows={rows} stateKey="query" columnSettingsKey="layout" />);
  expect(screen.getByRole("separator", { name: "Resize Name" })).toHaveAttribute("aria-valuenow", "280");
  const handle = screen.getByRole("separator", { name: "Resize Score" });
  fireEvent.keyDown(handle, { key: "Home" });
  expect(handle).toHaveAttribute("aria-valuenow", "180");
  expect(JSON.parse(localStorage.getItem("custom:columns:layout")).widths.score).toBe(180);

  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  expect(screen.getByLabelText("Combine conditions")).toHaveValue("or");
  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  expect(screen.getByLabelText("Condition 1 operator")).toHaveValue("equals");
  expect(screen.queryByRole("option", { name: "Contains" })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Condition 1 value"), { target: { value: "Ada" } });
  expect(JSON.parse(localStorage.getItem("custom:query:query"))).toMatchObject({
    version: 2, match: "or", conditions: [{ operator: "equals", value: "Ada" }],
  });
  view.unmount();
  render(<DataGrid {...splitGridBinding(custom)} rows={rows} stateKey="query" columnSettingsKey="layout" />);
  expect(screen.getByText("1-1 of 1 records")).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Ada" })).toBeVisible();
});

test("restores filters, multi-column sorting, page, and page size without restoring selection", () => {
  const { unmount } = render(<DataGrid {...props} />);
  fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "a" } });
  fireEvent.click(screen.getByRole("button", { name: "Sort by Score" }));
  fireEvent.click(screen.getByRole("button", { name: "Sort by Score" }));
  fireEvent.click(screen.getByRole("button", { name: "Sort by Name" }));
  fireEvent.change(screen.getByLabelText("Rows per page"), { target: { value: "3" } });
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 0" }));
  unmount();
  render(<DataGrid {...props} />);
  expect(screen.getByLabelText("Filter Name")).toHaveValue("a");
  expect(screen.getByLabelText("Rows per page")).toHaveValue("3");
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Ada" })).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Select row 0" })).not.toBeChecked();
  expect(screen.getByRole("button", { name: "Sort by Score" })).toHaveAccessibleDescription("Score descending (1)");
  expect(screen.getByRole("button", { name: "Sort by Name" })).toHaveAccessibleDescription("Name ascending (2)");
});

test("keeps saved query settings isolated between templates", () => {
  const { rerender } = render(<DataGrid {...props} />);
  fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "Ada" } });
  rerender(<DataGrid {...props} key="other" columnSettingsKey="other-template" />);
  expect(screen.getByLabelText("Filter Name")).toHaveValue("");
  rerender(<DataGrid {...props} key="original" />);
  expect(screen.getByLabelText("Filter Name")).toHaveValue("Ada");
});

test("reports invalid saved state and allows resetting it", () => {
  localStorage.setItem(`${settings.persistence.storagePrefix}state-test`, "{");
  render(<DataGrid {...props} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Saved grid preferences are invalid");
  fireEvent.click(screen.getByRole("button", { name: "Reset grid preferences" }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
});

test("keeps filtering usable and reports a failure when browser storage cannot save preferences", () => {
  const save = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Blocked"); });
  render(<DataGrid {...props} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Unable to save grid preferences");
  fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "Ada" } });
  expect(screen.getByRole("cell", { name: "Ada" })).toBeInTheDocument();
  expect(screen.getByText("1-1 of 1 records")).toBeInTheDocument();
  save.mockRestore();
  fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "Ben" } });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("restores AND/OR conditions and their values after remounting", () => {
  const { unmount } = render(<DataGrid {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  fireEvent.change(screen.getByLabelText("Condition 1 field"), { target: { value: "score" } });
  fireEvent.change(screen.getByLabelText("Condition 1 operator"), { target: { value: "greaterThan" } });
  fireEvent.change(screen.getByLabelText("Condition 1 value"), { target: { value: "20" } });
  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  fireEvent.change(screen.getByLabelText("Condition 2 value"), { target: { value: "Ada" } });
  fireEvent.change(screen.getByLabelText("Combine conditions"), { target: { value: "or" } });
  unmount();
  render(<DataGrid {...props} />);
  expect(screen.getByText("1-2 of 4 records")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  expect(screen.getByLabelText("Combine conditions")).toHaveValue("or");
  expect(screen.getByLabelText("Condition 1 value")).toHaveValue(20);
  expect(screen.getByLabelText("Condition 2 value")).toHaveValue("Ada");
});

test("discards outdated fields and page sizes without losing compatible saved filters", () => {
  localStorage.setItem(`${settings.persistence.storagePrefix}state-test`, JSON.stringify({
    version: settings.persistence.version, filters: { name: "a", retired: "old" },
    conditions: [
      { id: 1, columnId: "score", operator: "greaterThan", value: "20" },
      { id: 2, columnId: "retired", operator: "equals", value: "old" },
    ],
    sorting: [{ columnId: "score", direction: "desc" }, { columnId: "retired", direction: "asc" }],
    match: "and", page: 2, pageSize: 99,
  }));
  render(<DataGrid {...props} />);
  expect(screen.getByRole("alert")).toHaveTextContent("outdated");
  expect(screen.getByLabelText("Filter Name")).toHaveValue("a");
  expect(screen.getByLabelText("Rows per page")).toHaveValue("2");
  expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Sort by Score" })).toHaveAccessibleDescription("Score descending (1)");
  expect(screen.getByRole("cell", { name: "Fay" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reset grid preferences" }));
  expect(screen.getByLabelText("Filter Name")).toHaveValue("");
  expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test.each([
  { version: 999 },
  { version: 1, filters: [] },
  { version: 1, filters: {}, sorting: [], conditions: [], match: "and", page: -1, pageSize: 2 },
])("rejects invalid or unsupported saved preferences: %j", (saved) => {
  localStorage.setItem(`${settings.persistence.storagePrefix}state-test`, JSON.stringify(saved));
  render(<DataGrid {...props} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Saved grid preferences are invalid");
  expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
});

test("persists a clamped page so deleted rows cannot revive an out-of-range page after refresh", () => {
  const { rerender, unmount } = render(<DataGrid {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  rerender(<DataGrid {...props} rows={rows.slice(0, 1)} />);
  expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
  unmount();
  render(<DataGrid {...props} />);
  expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
});

test("reports read and reset failures explicitly", () => {
  const read = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Blocked"); });
  render(<DataGrid {...props} />);
  expect(screen.getByText("Unable to read saved grid preferences.")).toBeInTheDocument();
  read.mockRestore();
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("Blocked"); });
  fireEvent.click(screen.getByRole("button", { name: "Reset grid preferences" }));
  expect(screen.getByText("Unable to save grid preferences.")).toBeInTheDocument();
});

test("restores substring searches on numeric and date columns without treating them as typed comparisons", () => {
  const data = [
    { id: 1, name: "Ada", score: 0.5, date: "2024-06-01" },
    { id: 2, name: "Ben", score: 10, date: "2025-06-01" },
  ];
  const fields = [
    ...props.columns.map((column) => ({ ...column, filter: "text" })),
    { id: "date", header: "Date", type: "date", filter: "text", accessor: (row) => row.date },
  ];
  const custom = { ...props, rows: data, columns: fields };
  const { unmount } = render(<DataGrid {...custom} />);
  fireEvent.change(screen.getByLabelText("Filter Score"), { target: { value: "." } });
  fireEvent.change(screen.getByLabelText("Filter Date"), { target: { value: "2024" } });
  unmount();
  render(<DataGrid {...custom} />);
  expect(screen.getByLabelText("Filter Score")).toHaveValue(".");
  expect(screen.getByLabelText("Filter Date")).toHaveValue("2024");
  expect(screen.getByRole("cell", { name: "Ada" })).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test.each(["Active", "Retired", " ACTIVE "])("restores only displayable configured dropdown preferences: %s", (status) => {
  const custom = {
    ...props,
    rows: rows.map((row, index) => ({ ...row, status: index % 2 ? "Paused" : "Active" })),
    columns: [...props.columns, {
      id: "status", header: "Status", filter: "select", accessor: (row) => row.status,
      editor: { type: "select", options: ["Active", "Paused"] },
    }],
  };
  localStorage.setItem(`${settings.persistence.storagePrefix}state-test`, JSON.stringify({
    version: settings.persistence.version, filters: { status }, conditions: [],
    sorting: [], match: "and", page: 1, pageSize: 2,
  }));
  render(<DataGrid {...custom} />);
  const valid = status === "Active";
  expect(screen.getByLabelText("Filter Status")).toHaveValue(valid ? "Active" : "");
  expect(screen.getByText(`1-2 of ${valid ? 3 : 6} records`)).toBeInTheDocument();
  if (!valid) expect(screen.getByRole("alert")).toHaveTextContent("outdated");
});
