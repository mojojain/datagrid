import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import DataGrid from "../../integrations/charts.jsx";

const rows = [{ id: 1, name: "Ada", team: "Engineering" }, { id: 2, name: "Ben", team: "Sales" }];
const columns = [{ id: "name", field: "name", header: "Name" }, { id: "team", field: "team", header: "Team" }];

test("the rightmost icon expands search, grouping and advanced filters inside the shared header", () => {
  render(<DataGrid rows={rows} columns={columns} features={{ allowGrouping: true }}
    columnSettingsKey="inline-toolbar" toolbarActions={<button>Reset</button>} />);
  const toggle = screen.getByRole("button", { name: "Search and filters" });
  const header = toggle.closest("header");
  expect(toggle).toHaveTextContent(/^$/);
  expect(toggle.querySelector("svg")).not.toBeNull();
  expect(toggle).toHaveAttribute("title", "Search and filters");
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(within(header).getAllByRole("button").at(-1)).toBe(toggle);
  expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("combobox", { name: "Group loaded rows by" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Advanced filters" })).not.toBeInTheDocument();
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(within(header).getByRole("searchbox", { name: "Search all columns" })).toHaveFocus();
  expect(within(header).getByRole("combobox", { name: "Group loaded rows by" })).toBeVisible();
  expect(within(header).getByRole("button", { name: "Advanced filters" })).toBeVisible();
});

test("collapsing retains query and grouping, and Escape respects the advanced-filter popover", () => {
  render(<DataGrid rows={rows} columns={columns} features={{ allowGrouping: true }} />);
  const toggle = screen.getByRole("button", { name: "Search and filters" });
  fireEvent.click(toggle);
  const search = screen.getByRole("searchbox", { name: "Search all columns" });
  fireEvent.change(search, { target: { value: "Ada" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Group loaded rows by" }), { target: { value: "team" } });
  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  fireEvent.change(screen.getByLabelText("Condition 1 value"), { target: { value: "Ada" } });
  fireEvent.keyDown(screen.getByLabelText("Condition 1 value"), { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: "Advanced filters" })).not.toBeInTheDocument();
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  fireEvent.keyDown(search, { key: "Escape" });
  expect(toggle).toHaveFocus();
  expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Ada" })).toBeInTheDocument();
  expect(screen.queryByRole("cell", { name: "Ben" })).not.toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: /Remove.*Ada/ }).length).toBeGreaterThan(0);
  fireEvent.click(toggle);
  expect(screen.getByRole("searchbox", { name: "Search all columns" })).toHaveValue("Ada");
  expect(screen.getByRole("combobox", { name: "Group loaded rows by" })).toHaveValue("team");
  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  expect(screen.getByLabelText("Condition 1 value")).toHaveValue("Ada");
});

test("disclosures are independent per grid and respect grouping and advanced-filter feature flags", () => {
  render(<>
    <DataGrid rows={rows} columns={columns} title="First" columnSettingsKey="inline-first" features={{ allowGrouping: true }} />
    <DataGrid rows={rows} columns={columns} title="Second" columnSettingsKey="inline-second"
      features={{ allowGrouping: false, allowAdvancedFilters: false }} />
  </>);
  const first = within(screen.getByRole("table", { name: "First" }).closest("[data-design]"));
  const second = within(screen.getByRole("table", { name: "Second" }).closest("[data-design]"));
  fireEvent.click(first.getByRole("button", { name: "Search and filters" }));
  expect(first.getByRole("searchbox")).toBeVisible();
  expect(second.queryByRole("searchbox")).not.toBeInTheDocument();
  fireEvent.click(second.getByRole("button", { name: "Search and filters" }));
  expect(second.getByRole("searchbox")).toHaveFocus();
  expect(second.queryByRole("combobox", { name: "Group loaded rows by" })).not.toBeInTheDocument();
  expect(second.queryByRole("button", { name: "Advanced filters" })).not.toBeInTheDocument();
  expect(first.getByRole("searchbox")).toBeVisible();
});
