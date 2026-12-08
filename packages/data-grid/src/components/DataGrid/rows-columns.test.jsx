import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import DataGrid, { ApiGrid } from "@datagrid/data-grid";
import defaults from "@datagrid/data-grid/config";
import { validateGridConfig } from "@datagrid/data-grid/validation";

const rows = [{ id: 1, person: "Ada", age: 30 }, { id: 2, person: "Ben", age: 25 }];
const columns = [
  { id: "person", field: "person", header: "Person" },
  { id: "age", field: "age", header: "Age", type: "number" },
];

test("accepts independent rows, columns and partial behavior config", () => {
  render(<DataGrid rows={rows} columns={columns} config={{ pagination: { mode: "none" } }} />);
  const table = within(screen.getByRole("table", { name: "Records" }));
  expect(table.getByRole("cell", { name: "Ada" })).toBeVisible();
  expect(table.getByRole("cell", { name: "30" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Sort by Name" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Sort by Age" }));
  expect(table.getAllByRole("row")[1]).toHaveTextContent("Ben");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("supports a column model without a config object", () => {
  render(<DataGrid rows={rows} columns={columns} />);
  expect(screen.getByRole("cell", { name: "Ada" })).toBeVisible();
  expect(screen.getByRole("checkbox", { name: "Select row 1", exact: true })).toBeVisible();
});

test("the exported core defaults and strict config validation exclude columns", () => {
  expect(defaults).not.toHaveProperty("columns");
  expect(() => validateGridConfig(defaults)).not.toThrow();
  expect(() => validateGridConfig({ ...defaults, columns })).toThrow(/columns/);
});

test("reports columns inside config instead of treating them as a supported alias", () => {
  render(<DataGrid rows={rows} columns={columns} config={{ columns }} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Pass columns through the columns prop, not config.columns.");
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test("rejects rowData instead of retaining two names for the same data prop", () => {
  render(<DataGrid rows={rows} columns={columns} rowData={rows} />);
  expect(screen.getByRole("alert")).toHaveTextContent(/rowData.*not supported.*rows/);
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test("a column model without rows retains its own table and inline warning", () => {
  render(<DataGrid columns={columns} />);
  const table = within(screen.getByRole("table", { name: "Records" }));
  expect(table.getByRole("columnheader", { name: /Person/ })).toBeVisible();
  expect(table.getByRole("alert")).toHaveTextContent("No data was provided. Pass your records using the rows prop.");
  expect(screen.queryByRole("table", { name: "Sample data preview" })).not.toBeInTheDocument();
});

test("ApiGrid accepts columns separately while preserving its adapter contract", async () => {
  const adapter = { mode: "client", list: vi.fn().mockResolvedValue(rows) };
  render(<ApiGrid columns={columns} adapter={adapter} config={{ pagination: { mode: "none" } }} />);
  expect(await screen.findByRole("cell", { name: "Ada" })).toBeVisible();
  expect(adapter.list).toHaveBeenCalledWith(expect.any(AbortSignal));
});
