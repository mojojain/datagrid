import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import DataGrid from "../../integrations/charts.jsx";

const columns = [
  { id: "name", field: "name", header: "Company", display: { type: "icon", icon: "business" } },
  { id: "price", field: "price", header: "Price", type: "number", format: "currency", display: { type: "stock", changeField: "change" } },
  { id: "progress", field: "progress", header: "Allocation", type: "number", display: { type: "progress" } },
  { id: "trend", field: "trend", header: "Trend", display: { type: "barChart" }, sortable: false },
  { id: "rating", field: "rating", header: "Rating", type: "number", display: { type: "rating" } },
];
const row = { id: 1, name: "Acme", price: 120, change: 2.5, progress: 65, trend: [2, -1, 4], rating: 4.5 };

test("renders icon/text, stock movement, percentage bars, bar charts and fractional stars", () => {
  render(<DataGrid columns={columns} rows={[row]} />);
  expect(screen.getByRole("cell", { name: "Acme" }).querySelector("svg")).not.toBeNull();
  expect(screen.getByText("$120.00")).toBeInTheDocument();
  expect(screen.getByText("+2.5%")).toBeInTheDocument();
  expect(screen.getByRole("progressbar", { name: "Allocation" })).toHaveAttribute("aria-valuenow", "65");
  expect(screen.getByText("65%")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Trend: 2, -1, 4" }).querySelectorAll("rect")).toHaveLength(3);
  expect(screen.getByRole("img", { name: "Rating: 4.5 out of 5" })).toBeInTheDocument();
});

test("handles zero/negative change, clamps visual ranges and keeps sorting on raw numbers", () => {
  render(<DataGrid columns={columns} rows={[
    { ...row, id: 1, change: -1.25, progress: -10, rating: 0 },
    { ...row, id: 2, name: "Beta", price: 20, change: 0, progress: 110, rating: 9, trend: [0, 0] },
  ]} />);
  expect(screen.getByText("-1.25%")).toBeInTheDocument();
  expect(within(screen.getByRole("row", { name: /Beta/ })).getByText("0%")).toBeInTheDocument();
  expect(screen.getAllByRole("progressbar").map((bar) => bar.getAttribute("aria-valuenow"))).toEqual(["0", "100"]);
  expect(screen.getByRole("img", { name: "Rating: 0 out of 5" })).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Rating: 5 out of 5" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Sort by Price" }));
  expect(within(screen.getAllByRole("row")[1]).getByText("Beta")).toBeInTheDocument();
});

test("retains missing-value and custom renderer behavior and reports malformed visual data", () => {
  render(<DataGrid columns={[
    ...columns,
    { id: "custom", field: "custom", render: (value) => <a href="/detail">{value}</a>, display: { type: "rating" } },
  ]} rows={[{ ...row, price: null, progress: "invalid", trend: [], rating: Infinity, custom: "Details" }]} />);
  expect(screen.getByRole("cell", { name: "Not provided" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Details" })).toBeInTheDocument();
  expect(screen.getAllByText("Invalid display value")).toHaveLength(2);
  expect(screen.getByText("No chart data")).toBeInTheDocument();
});
