import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import Features from "./FeaturesPage";

function featureRow(name) {
  return screen.getByRole("rowheader", { name, exact: true }).closest("tr");
}

test("covers the requested categories with honest boundaries and additional implemented capabilities", () => {
  render(<Features />);
  for (const name of [
    "Sorting & Filtering", "Data Modeling & Hierarchy", "Editing & Spreadsheet Workflows",
    "Layout, Columns & Rendering", "Exports, UI & Platform Support", "Additional Capabilities",
  ]) {
    expect(screen.getByRole("table", { name, exact: true })).toBeInTheDocument();
  }
  expect(within(featureRow("Column pinning / freezing")).getByText("Available", { exact: true })).toBeInTheDocument();
  expect(within(featureRow("Master-detail views")).getByText("Available", { exact: true })).toBeInTheDocument();
  expect(featureRow("Master-detail views")).toHaveTextContent("read-only child table");
  expect(within(featureRow("Row grouping")).getByText("Partial", { exact: true })).toBeInTheDocument();
  expect(featureRow("Row grouping")).toHaveTextContent("current page or loaded batches");
  expect(within(featureRow("Bulk editing")).getByText("Partial", { exact: true })).toBeInTheDocument();
  for (const name of ["Pivot tables", "Row virtualization", "Row drag-and-drop"]) {
    expect(within(featureRow(name)).getByText("Not available", { exact: true })).toBeInTheDocument();
  }
  for (const name of ["Shareable URL state", "Stock movement cells", "Fractional star ratings", "Custom comparators / sort functions",
    "Fuzzy matching", "Built-in aggregations", "Custom aggregations", "Footer aggregations", "Summary rows",
    "Excel export", "PDF export", "Undo / redo history", "Right-to-left (RTL) layouts", "High-contrast theme"]) {
    expect(within(featureRow(name)).getByText("Available", { exact: true })).toBeInTheDocument();
  }
  expect(screen.getByRole("link", { name: "Explore the grid" })).toHaveAttribute("href", "/advanced-data-grid/showcase");
});

test("summary and category counts match the unique capability rows", () => {
  render(<Features />);
  const summary = screen.getByLabelText("Capability summary");
  const count = (label) => Number.parseInt(within(summary).getByText(label, { exact: true }).closest("div").querySelector("dd").textContent, 10);
  const rows = screen.getAllByRole("rowheader");
  expect(new Set(rows.map((row) => row.textContent)).size).toBe(rows.length);
  expect(count("Capabilities reviewed")).toBe(rows.length);
  expect(count("Available") + count("Partial") + count("Not available")).toBe(rows.length);
  for (const status of ["Available", "Partial", "Not available"]) {
    expect(screen.getAllByRole("cell", { name: status, exact: true })).toHaveLength(count(status));
  }
});

test("searches case-insensitively and narrows the category navigation with the results", () => {
  render(<Features />);
  fireEvent.change(screen.getByRole("searchbox", { name: "Search capabilities" }), { target: { value: "  PIVOT  " } });
  expect(screen.getAllByRole("rowheader").map((row) => row.textContent)).toEqual([
    "Pivot tables", "Pivot measures", "Pivot sorting", "Pivot filtering",
  ]);
  expect(screen.getByRole("status")).toHaveTextContent(/^Showing 4 of \d+ capabilities$/);
  const navigation = within(screen.getByRole("navigation", { name: "Feature categories" }));
  expect(navigation.getAllByRole("link")).toHaveLength(1);
  expect(navigation.getByRole("link", { name: /Data Modeling & Hierarchy/ })).toHaveAttribute("href", "#modeling-hierarchy");
});

test("combines support filters with search and resets an empty result without losing totals", () => {
  render(<Features />);
  const originalCount = screen.getAllByRole("rowheader").length;
  fireEvent.click(screen.getByRole("button", { name: "Available", exact: true }));
  expect(screen.getByRole("button", { name: "Available", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(screen.queryByRole("rowheader", { name: "Pivot tables", exact: true })).not.toBeInTheDocument();
  expect(screen.getAllByRole("cell", { name: "Available", exact: true })).toHaveLength(screen.getAllByRole("rowheader").length);
  fireEvent.click(screen.getByRole("button", { name: "Partial", exact: true }));
  expect(screen.getByRole("rowheader", { name: "Row grouping", exact: true })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Not available", exact: true }));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Fractional star ratings" } });
  expect(screen.getByRole("heading", { name: "No matching capabilities" })).toBeInTheDocument();
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent(`Showing 0 of ${originalCount} capabilities`);
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(screen.getByRole("searchbox")).toHaveValue("");
  expect(screen.getAllByRole("rowheader")).toHaveLength(originalCount);
  expect(screen.getByRole("button", { name: "All capabilities" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Clear filters" })).toBeDisabled();
});
