
import { splitGridBinding } from "@datagrid/data-grid/validation";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import DataGrid from "@datagrid/data-grid";
import * as gridPackage from "@datagrid/data-grid";
import DataGridWithCharts from "@datagrid/data-grid/charts";
import { ChartFigure, buildChartData } from "@datagrid/charts";
import { DynamicForm } from "@datagrid/dynamic-form";

const columns = [
  { id: "name", field: "name", header: "Name" },
  { id: "value", field: "value", header: "Value", type: "number" },
];
const rows = [{ id: 1, name: "Alpha", value: 12 }, { id: 2, name: "Beta", value: 24 }];
const config = { rowId: "id", columns };

test("the public grid works without app providers and charts are opt-in", () => {
  const grid = render(<DataGrid {...splitGridBinding(config)} rows={rows} />);
  expect(screen.getByRole("cell", { name: "Alpha" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Create chart" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Search", exact: true }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Beta" } });
  expect(screen.queryByRole("cell", { name: "Alpha" })).not.toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Beta" })).toBeVisible();
  grid.unmount();

  render(<DataGridWithCharts {...splitGridBinding(config)} rows={rows} />);
  expect(screen.getByRole("button", { name: "Create chart" })).toBeVisible();
});

test("standalone charts render accessible values from the shared data contract", () => {
  const data = buildChartData(rows, columns, { category: "name", fields: ["value"], aggregation: "sum" });
  render(<ChartFigure data={data} columns={columns} type="bar" locale="en-US" />);
  expect(screen.getByRole("img", { name: "Bar chart grouped by Name" })).toBeVisible();
  const table = within(screen.getByRole("table", { hidden: true }));
  expect(table.getByText("Alpha")).toBeInTheDocument();
  expect(table.getByText("24")).toBeInTheDocument();
});

test("the standalone dynamic form rejects invalid values before calling the consumer", () => {
  const formColumns = [{ id: "value", field: "value", header: "Value", type: "number", min: 1, editor: { type: "number" } }];
  render(<DynamicForm config={{ rowId: "id", columns: formColumns }} onCreate={() => {
    throw new Error("Invalid values must not be submitted.");
  }} />);
  fireEvent.change(screen.getByRole("spinbutton", { name: "Value" }), { target: { value: "0" } });
  fireEvent.click(screen.getByRole("button", { name: "Create" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid value for Value.");
});

test("the public API grid accepts a consumer adapter without showcase providers", async () => {
  expect(gridPackage.ApiGrid).toBeTypeOf("function");
  const adapter = { mode: "client", list: vi.fn().mockResolvedValue(rows) };
  const ApiGrid = gridPackage.ApiGrid;
  render(<ApiGrid {...splitGridBinding(config)} adapter={adapter} />);
  expect(await screen.findByRole("cell", { name: "Alpha" })).toBeVisible();
  expect(adapter.list).toHaveBeenCalledWith(expect.any(AbortSignal));
  expect(screen.queryByRole("button", { name: "Create chart" })).not.toBeInTheDocument();
});
