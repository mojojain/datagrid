import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import DataGrid from "../../integrations/charts.jsx";

const rows = [
  { id: 1, name: "Ada", score: 0 },
  { id: 2, name: "Ben", score: 50 },
  { id: 3, name: "Cara", score: 100 },
];
const columns = [
  { id: "name", header: "Name", accessor: (row) => row.name, filter: "text" },
  { id: "score", header: "Score", accessor: (row) => row.score, type: "number" },
];
afterEach(() => localStorage.clear());

test("shows a chevron that follows the advanced filter panel state", () => {
  render(<DataGrid rows={rows} columns={columns} getRowId={(row) => row.id} />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  const toggle = screen.getByRole("button", { name: "Advanced filters" });
  const chevron = toggle.querySelector("svg");

  expect(chevron).not.toBeNull();
  expect(chevron).toHaveStyle({ transform: "rotate(0deg)" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");

  fireEvent.click(toggle);
  expect(chevron).toHaveStyle({ transform: "rotate(180deg)" });
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("button", { name: "Add condition" })).toBeInTheDocument();

  fireEvent.click(toggle);
  expect(chevron).toHaveStyle({ transform: "rotate(0deg)" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("button", { name: "Add condition" })).not.toBeInTheDocument();
});

test("combines conditions with AND/OR before sorting and pagination, and clears individual conditions", () => {
  render(<DataGrid rows={rows} columns={columns} getRowId={(row) => row.id} initialPageSize={1} />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  fireEvent.change(screen.getByLabelText("Condition 1 field"), { target: { value: "score" } });
  fireEvent.change(screen.getByLabelText("Condition 1 operator"), { target: { value: "greaterThan" } });
  fireEvent.change(screen.getByLabelText("Condition 1 value"), { target: { value: "60" } });
  expect(screen.getByText("1-1 of 1 records")).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Cara" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  fireEvent.change(screen.getByLabelText("Condition 2 value"), { target: { value: "Ada" } });
  expect(screen.getByText("No matching records.")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Combine conditions"), { target: { value: "or" } });
  fireEvent.click(screen.getByRole("button", { name: "Sort by Score" }));
  fireEvent.click(screen.getByRole("button", { name: "Sort by Score" }));
  expect(screen.getByRole("cell", { name: "Cara" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByRole("cell", { name: "Ada" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove condition 1" }));
  expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Ada" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
  expect(screen.getByText("1-1 of 3 records")).toBeInTheDocument();
  expect(screen.queryByLabelText("Condition 1 field")).not.toBeInTheDocument();
});

test("exports filtered rows separately from a selection hidden by the filter", () => {
  render(<DataGrid rows={rows} columns={columns} getRowId={(row) => row.id}
    initialPageSize={3} columnSettingsKey="advanced-export" filteringOptions={{ placement: "toolbar" }} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
  fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "Cara" } });
  fireEvent.click(screen.getByRole("button", { name: "Export" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "CSV", exact: true }));
  const menu = screen.getByRole("menu");
  expect(within(menu).getByRole("menuitem", { name: "Export filtered rows" })).toBeEnabled();
  expect(within(menu).getByRole("menuitem", { name: "Export selected rows" })).toBeEnabled();
});

test("filters dropdown and calendar attributes and removes the value input for empty-value conditions", () => {
  const data = [
    { id: 1, team: "Engineering", date: "2024-06-01" },
    { id: 2, team: "Sales", date: "2024-06-02" },
    { id: 3, team: "Sales", date: null },
  ];
  const fields = [
    { id: "team", header: "Team", accessor: (row) => row.team, editor: { type: "select", options: ["Engineering", "Sales"] } },
    { id: "date", header: "Date", type: "date", accessor: (row) => row.date },
  ];
  render(<DataGrid rows={data} columns={fields} getRowId={(row) => row.id} initialPageSize={3} timeZone="UTC" />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  fireEvent.change(screen.getByLabelText("Condition 1 value"), { target: { value: "Sales" } });
  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  fireEvent.change(screen.getByLabelText("Condition 2 field"), { target: { value: "date" } });
  fireEvent.change(screen.getByLabelText("Condition 2 operator"), { target: { value: "lessThan" } });
  fireEvent.change(screen.getByLabelText("Condition 2 value"), { target: { value: "2024-06-03" } });
  expect(screen.getByRole("cell", { name: "2024-06-02" })).toBeInTheDocument();
  expect(screen.getByText("1-1 of 1 records")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Condition 2 operator"), { target: { value: "isEmpty" } });
  expect(screen.queryByLabelText("Condition 2 value")).not.toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Not provided" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  expect(screen.queryByRole("button", { name: "Add condition" })).not.toBeInTheDocument();
});
