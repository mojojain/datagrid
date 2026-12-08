import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import DataGrid from "@datagrid/data-grid";

afterEach(cleanup);

test.each([
  {
    name: "empty data and config",
    props: { rows: [], config: { pagination: { mode: "lazy" } } },
    message: "No records available.",
  },
  {
    name: "empty data without config",
    props: { rows: [] },
    message: "No records available.",
  },
  {
    name: "config without data",
    props: { config: { pagination: { mode: "lazy" } } },
    message: "No data was provided. Pass your records using the rows prop.",
  },
])("renders a table with a left-aligned body message for $name", async ({ props, message }) => {
  await page.viewport(1200, 900);
  render(<DataGrid {...props} features={{ syncUrl: false }} />);
  const table = screen.getByRole("table", { name: "Records", exact: true });
  const cell = within(table).getByRole("cell", { name: message, exact: true });
  const content = within(cell).queryByRole("alert") ?? cell;
  expect(cell.closest("tbody")).not.toBeNull();
  expect(cell.colSpan).toBe(within(table).getAllByRole("columnheader").length);
  expect(getComputedStyle(cell).textAlign).toBe("left");
  expect(getComputedStyle(content).textAlign).toBe("left");
});
