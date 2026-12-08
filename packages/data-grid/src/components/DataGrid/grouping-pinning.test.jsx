import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import DataGrid from "../../integrations/charts.jsx";

afterEach(() => localStorage.clear());
const columns = [
  { id: "name", field: "name", header: "Name", group: "Identity", pinned: "left", width: 250 },
  { id: "team", field: "team", header: "Team", group: "Identity", width: 260 },
  { id: "score", field: "score", header: "Score", group: "Metrics", type: "number", pinned: "right", groupable: false, width: 270 },
];
const rows = [
  { id: 1, name: "Ada", team: "Engineering", score: 80 },
  { id: 2, name: "Ben", team: "Sales", score: 60 },
  { id: 3, name: "Cara", team: "Engineering", score: 90 },
  { id: 4, name: "Dara", team: null, score: 70 },
];
const props = { columns, rows: rows, features: { allowGrouping: true, allowResize: false }, columnSettingsKey: "grouped", initialPageSize: 3 };

test("supports a controlled row group and custom toolbar controls without changing the existing grid model", () => {
  const change = vi.fn();
  const view = render(<DataGrid {...props} groupBy="team" onGroupByChange={change}
    toolbarActions={<button type="button">Reset external demo</button>}
    toolbarContent={<div role="group" aria-label="External column controls">Columns</div>} />);
  expect(screen.getByRole("button", { name: "Team: Engineering (2)" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Reset external demo" })).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "External column controls" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Group loaded rows by" }), { target: { value: "name" } });
  expect(change).toHaveBeenCalledWith("name");
  view.rerender(<DataGrid {...props} groupBy="name" onGroupByChange={change} />);
  expect(screen.getByRole("button", { name: "Name: Ada (1)" })).toBeInTheDocument();
  view.rerender(<DataGrid {...props} groupBy="" onGroupByChange={change} />);
  expect(screen.queryByRole("button", { name: "Name: Ada (1)" })).not.toBeInTheDocument();
});

test("groups only loaded rows, collapses groups, filters and returns to a flat table", () => {
  render(<DataGrid {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  const groupBy = screen.getByRole("combobox", { name: "Group loaded rows by" });
  expect(within(groupBy).queryByRole("option", { name: "Score" })).not.toBeInTheDocument();
  fireEvent.change(groupBy, { target: { value: "team" } });
  expect(screen.getByText("Groups apply to the current page or loaded rows only.")).toBeInTheDocument();
  const group = screen.getByRole("button", { name: "Team: Engineering (2)" });
  expect(group).toHaveAttribute("aria-expanded", "true");
  fireEvent.click(group);
  expect(screen.queryByRole("cell", { name: "Ada" })).not.toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Ben" })).toBeInTheDocument();
  fireEvent.click(group);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
  expect(screen.getByRole("checkbox", { name: "Select row 1" })).toBeChecked();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Cara" } });
  expect(screen.getByRole("button", { name: "Team: Engineering (1)" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByRole("button", { name: "Team: Not provided (1)" })).toBeInTheDocument();
  fireEvent.change(groupBy, { target: { value: "" } });
  expect(screen.queryByText("Groups apply to the current page or loaded rows only.")).not.toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Dara" })).toBeInTheDocument();
});

test("renders group headings without spanning pin boundaries and persists pin/unpin/reset", () => {
  const view = render(<DataGrid {...props} />);
  expect(screen.getAllByRole("columnheader", { name: "Identity" })).toHaveLength(2);
  expect(screen.getByRole("columnheader", { name: "Metrics" })).toHaveAttribute("scope", "colgroup");
  expect(screen.getByRole("columnheader", { name: "Name" })).toHaveStyle({ left: "44px" });
  expect(screen.getByRole("columnheader", { name: "Score" })).toHaveStyle({ right: "0px" });
  expect(screen.getByRole("cell", { name: "Ada" })).toHaveStyle({ left: "44px" });
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Pin Team" }), { target: { value: "left" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Pin Name" }), { target: { value: "" } });
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.getByRole("columnheader", { name: "Team" })).toHaveStyle({ left: "44px" });
  expect(screen.getByRole("columnheader", { name: "Name" })).not.toHaveAttribute("data-pinned");
  view.unmount();
  render(<DataGrid {...props} />);
  expect(screen.getByRole("columnheader", { name: "Team" })).toHaveAttribute("data-pinned", "left");
  expect(screen.getByRole("columnheader", { name: "Name" })).not.toHaveAttribute("data-pinned");
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  fireEvent.click(screen.getByRole("button", { name: "Reset columns" }));
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.getByRole("columnheader", { name: "Name" })).toHaveAttribute("data-pinned", "left");
  expect(screen.getByRole("columnheader", { name: "Team" })).not.toHaveAttribute("data-pinned");
});

test("combines adjacent headers and removes stale hidden-column offsets", () => {
  render(<DataGrid {...props} columns={columns.map((column) => ({ ...column, pinned: "left" }))} />);
  expect(screen.getByRole("columnheader", { name: "Identity" })).toHaveAttribute("colspan", "2");
  expect(screen.getByRole("columnheader", { name: "Team" })).toHaveStyle({ left: "294px" });
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Show Name" }));
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.getByRole("columnheader", { name: "Team" })).toHaveStyle({ left: "44px" });
  expect(screen.getByRole("columnheader", { name: "Identity" })).toHaveAttribute("colspan", "1");
});
