import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import DataGrid from "../../integrations/charts.jsx";

test("shows full filtered-data aggregates and group summaries rather than page-only totals", () => {
  render(<DataGrid rows={[
    { id: 1, name: "One", team: "A", score: 2 },
    { id: 2, name: "Two", team: "A", score: 4 },
    { id: 3, name: "Three", team: "B", score: 10 },
  ]} columns={[
    { id: "name", field: "name", header: "Name" },
    { id: "team", field: "team", header: "Team" },
    { id: "score", field: "score", header: "Score", type: "number", aggregate: "sum" },
  ]} features={{ allowGrouping: true }} initialPageSize={2} pageSizeOptions={[2, 5]} />);
  const footer = screen.getByRole("row", { name: /Filtered totals/ });
  expect(within(footer).getByRole("cell", { name: "16" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Group loaded rows by" }), { target: { value: "team" } });
  expect(screen.getByRole("row", { name: /Group summary: Team: A/ })).toHaveTextContent("6");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Three" } });
  expect(screen.getByRole("row", { name: /Filtered totals/ })).toHaveTextContent("10");
});

test("formats fractional aggregate values with the grid's configured precision", () => {
  render(<DataGrid config={{ rowId: "id", formatting: { locale: "en-US", maximumFractionDigits: 2 } }} columns={[{ id: "name", field: "name" }, { id: "score", field: "score", type: "number", aggregate: "avg" }]}
    rows={[{ id: 1, name: "One", score: 0 }, { id: 2, name: "Two", score: 1 }, { id: 3, name: "Three", score: 0 }]}
     />);
  expect(within(screen.getByRole("row", { name: "Filtered totals" })).getByRole("cell", { name: "0.33" })).toBeInTheDocument();
});
