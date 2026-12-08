import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import DataGrid, { ApiGrid } from "@datagrid/data-grid";

const rows = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1, name: `Record ${index + 1}`,
  email: `record${index + 1}@example.com`, score: index,
  amount: null, joinedAt: null, website: null, notes: null,
  status: "Active", category: "Standard", reference: `REF-${index + 1}`,
}));

test.each([undefined, {}])("uses shared defaults with rows and config %j", (config) => {
  render(<DataGrid rows={rows} config={config} />);
  expect(screen.getByRole("cell", { name: "Record 1", exact: true })).toBeVisible();
  expect(screen.getByText("1-10 of 12 records")).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByRole("cell", { name: "Record 12", exact: true })).toBeVisible();
  expect(screen.getByRole("checkbox", { name: "Select row 12", exact: true })).toBeVisible();
});

test("overrides only pagination while inheriting columns, row identity and nested defaults", () => {
  render(<DataGrid rows={rows} config={{ pagination: { mode: "lazy" } }} />);
  expect(screen.getByText("1-10 of 12 records")).toBeVisible();
  expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Load more" }));
  expect(screen.getByRole("cell", { name: "Record 12", exact: true })).toBeVisible();
  expect(screen.getByText("1-12 of 12 records")).toBeVisible();
});

test("custom columns replace default columns without requiring a redundant row ID", () => {
  render(<DataGrid rows={[{ id: 77, amount: 42 }]}
    columns={[{ id: "amount", field: "amount", header: "Total", type: "number" }]} />);
  expect(screen.getByRole("columnheader", { name: "Total", exact: true })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Sort by Name" })).not.toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "42", exact: true })).toBeVisible();
  expect(screen.getByRole("checkbox", { name: "Select row 77", exact: true })).toBeVisible();
});

test("partial overrides do not change defaults for another grid", () => {
  render(<>
    <section aria-label="Custom"><DataGrid rows={rows} config={{ pagination: { mode: "none" } }} /></section>
    <section aria-label="Default"><DataGrid rows={rows} /></section>
  </>);
  const custom = within(screen.getByRole("region", { name: "Custom", exact: true }));
  const standard = within(screen.getByRole("region", { name: "Default", exact: true }));
  expect(custom.getByRole("cell", { name: "Record 12", exact: true })).toBeVisible();
  expect(standard.queryByRole("cell", { name: "Record 12", exact: true })).not.toBeInTheDocument();
  expect(standard.getByText("1-10 of 12 records")).toBeVisible();
});

test.each([{ config: { rowId: "" } }, { columns: [] }])("reports invalid explicit settings or columns: %j", (props) => {
  render(<DataGrid rows={rows} {...props} />);
  expect(screen.getByRole("alert")).toBeVisible();
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test("rejects rowData even when rows is also supplied", () => {
  render(<DataGrid rows={rows} {...{ rowData: rows }} />);
  expect(screen.getByRole("alert")).toHaveTextContent(/rowData.*not supported.*rows/);
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test.each([null, {}])("reports an invalid rows value: %j", (value) => {
  render(<DataGrid rows={value} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Pass rows as an array of records.");
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test.each([{ config: null }, { config: [] }])("reports an invalid config container: $config", ({ config }) => {
  render(<DataGrid rows={rows} config={config} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Grid config must be an object.");
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test("ApiGrid resolves partial config without changing its adapter contract", async () => {
  const adapter = { mode: "client", list: vi.fn().mockResolvedValue(rows) };
  render(<ApiGrid adapter={adapter} config={{ pagination: { mode: "none" } }} />);
  expect(await screen.findByRole("cell", { name: "Record 12", exact: true })).toBeVisible();
  expect(adapter.list).toHaveBeenCalledWith(expect.any(AbortSignal));
});
