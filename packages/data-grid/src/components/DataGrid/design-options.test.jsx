import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import DataGrid from "../../integrations/charts.jsx";

const rows = [{ id: 1, name: "Keyboard" }, { id: 2, name: "Monitor" }];
const columns = [{ id: "name", field: "name", header: "Name" }];

test("offers exactly the requested six designs and icon-only grid actions", () => {
  render(<DataGrid rows={rows} columns={columns} columnSettingsKey="compact-designs" />);
  const design = screen.getByRole("combobox", { name: "Design" });
  expect([...design.options].map((option) => option.textContent)).toEqual([
    "Inherit", "Graphite", "High contrast", "Light", "Dark", "Minimalist",
  ]);
  for (const name of ["Export", "Column Settings"]) {
    const action = screen.getByRole("button", { name, exact: true });
    expect(action.textContent).toBe("");
    expect(action).toHaveAttribute("title", name);
    expect(action.querySelector("svg")).not.toBeNull();
  }
  fireEvent.click(screen.getByRole("button", { name: "Column Settings", exact: true }));
  expect(screen.getByRole("region", { name: "Column Settings" })).toBeInTheDocument();
});

test("standard search and fuzzy search agree on correct text but differ for a misspelled word", () => {
  render(<DataGrid rows={rows} columns={columns} />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  const search = screen.getByRole("searchbox", { name: "Search all columns" });
  const mode = screen.getByRole("combobox", { name: "Search mode" });
  fireEvent.change(search, { target: { value: "Keyboard" } });
  expect(screen.getByRole("cell", { name: "Keyboard" })).toBeInTheDocument();
  fireEvent.change(search, { target: { value: "keybord" } });
  expect(screen.getByText("No matching records.")).toBeInTheDocument();
  fireEvent.change(mode, { target: { value: "fuzzy" } });
  expect(screen.getByRole("cell", { name: "Keyboard" })).toBeInTheDocument();
  expect(screen.queryByRole("cell", { name: "Monitor" })).not.toBeInTheDocument();
  fireEvent.change(search, { target: { value: "Keyboard" } });
  expect(screen.getByRole("cell", { name: "Keyboard" })).toBeInTheDocument();
});
