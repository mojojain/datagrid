
import { splitGridBinding } from "@datagrid/data-grid/validation";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import DataGrid from "../../integrations/charts.jsx";

afterEach(() => localStorage.clear());

const config = {
  rowId: "sku",
  columns: [
    { id: "product", field: "product", header: "Product", pinned: "left", group: "Inventory", width: 250 },
    { id: "quantity", field: "quantity", header: "Quantity", type: "number", group: "Inventory" },
  ],
  rowDetails: {
    field: "locations", rowId: "id", title: "Locations",
    columns: [
      { id: "warehouse", field: "warehouse", header: "Warehouse", sortable: false, filter: "text", editor: { type: "text" } },
      { id: "units", field: "units", header: "Units", type: "number" },
      { id: "value", field: "value", header: "Value", type: "number", format: "currency" },
    ],
  },
};
const rows = [
  { sku: "A", product: "Keyboard", quantity: 23, locations: [
    { id: 1, warehouse: "West", units: 20, value: 1250 },
    { id: 2, warehouse: "East", units: 3, value: 25 },
  ] },
  { sku: "B", product: "Monitor", quantity: 7, locations: [{ id: 1, warehouse: "Central", units: 7, value: null }] },
  { sku: "C", product: "Mouse", quantity: 0, locations: [] },
];

test("expands and collapses a read-only child table without selecting the parent", () => {
  render(<DataGrid {...splitGridBinding(config)} rows={rows} />);
  expect(screen.queryByRole("table", { name: "Locations for row A" })).not.toBeInTheDocument();
  const toggle = screen.getByRole("button", { name: "Show details for row A" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  toggle.focus();
  fireEvent.click(toggle);
  expect(toggle).toHaveAccessibleName("Hide details for row A");
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  const child = screen.getByRole("table", { name: "Locations for row A" });
  expect(child.closest("[id]")).toHaveAttribute("id", toggle.getAttribute("aria-controls"));
  expect(within(child).getByRole("cell", { name: "$1,250.00" })).toBeInTheDocument();
  expect(within(child).queryByRole("button", { name: "Sort by Warehouse" })).not.toBeInTheDocument();
  expect(within(child).getAllByRole("button").map((button) => button.textContent)).toEqual(["Units", "Value"]);
  expect(within(child).queryByRole("checkbox")).not.toBeInTheDocument();
  expect(within(child).queryByRole("searchbox")).not.toBeInTheDocument();
  expect(within(child).queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Select row A" })).not.toBeChecked();
  expect(screen.getByRole("button", { name: "Sort by Product" }).closest("th")).toHaveStyle({ left: "88px" });
  expect(child.closest("td")).toHaveAttribute("colspan", "4");
  fireEvent.click(toggle);
  expect(screen.queryByRole("table", { name: "Locations for row A" })).not.toBeInTheDocument();
  expect(toggle).toHaveFocus();
});

test("sorts each detail table independently without changing parent order or other details", () => {
  render(<DataGrid {...splitGridBinding(config)} rows={rows} />);
  fireEvent.click(screen.getByRole("button", { name: "Show details for row A" }));
  fireEvent.click(screen.getByRole("button", { name: "Show details for row B" }));
  const child = within(screen.getByRole("table", { name: "Locations for row A" }));
  const other = within(screen.getByRole("table", { name: "Locations for row B" }));
  const sort = child.getByRole("button", { name: "Sort by Units" });
  fireEvent.click(sort);
  expect(child.getByRole("columnheader", { name: "Units" })).toHaveAttribute("aria-sort", "ascending");
  expect(child.getAllByRole("row")[1]).toHaveTextContent("East");
  fireEvent.click(sort);
  expect(child.getAllByRole("row")[1]).toHaveTextContent("West");
  expect(other.getByRole("columnheader", { name: "Units" })).not.toHaveAttribute("aria-sort");
  expect(other.getByRole("cell", { name: "Not provided" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Sort by Product" }).closest("th")).not.toHaveAttribute("aria-sort");
  fireEvent.click(sort);
  expect(child.getByRole("columnheader", { name: "Units" })).not.toHaveAttribute("aria-sort");
  expect(child.getAllByRole("row")[1]).toHaveTextContent("West");
  fireEvent.click(screen.getByRole("button", { name: "Sort by Product" }));
  expect(screen.getByRole("button", { name: "Hide details for row A" })).toHaveAttribute("aria-expanded", "true");
});

test("shows empty details and keeps expansion attached to row IDs across pages", () => {
  render(<DataGrid {...splitGridBinding(config)} rows={rows} initialPageSize={1} pageSizeOptions={[1]} features={{ allowSelection: false }} />);
  fireEvent.click(screen.getByRole("button", { name: "Show details for row A" }));
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.queryByRole("table", { name: "Locations for row A" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Show details for row B" })).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.click(screen.getByRole("button", { name: "Show details for row C" }));
  const empty = screen.getByRole("table", { name: "Locations for row C" });
  expect(within(empty).getByText("No detail records.")).toBeInTheDocument();
  expect(empty.closest("td")).toHaveAttribute("colspan", "3");
  fireEvent.click(screen.getByRole("button", { name: "Go to page 1" }));
  expect(screen.getByRole("table", { name: "Locations for row A" })).toBeInTheDocument();
});

test.each([
  "not an array",
  [null],
  [{ id: 1 }, { id: 1 }],
  [{ warehouse: "Missing ID" }],
].map((locations) => ({ locations })))("reports malformed detail data rather than presenting it as an empty success: $locations", ({ locations }) => {
  render(<DataGrid {...splitGridBinding(config)} rows={[{ ...rows[0], locations }]} />);
  fireEvent.click(screen.getByRole("button", { name: "Show details for row A" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Detail records must be objects with unique, nonempty string or finite numeric IDs.");
  expect(screen.queryByText("No detail records.")).not.toBeInTheDocument();
});

test("invalid detail configuration warns and leaves the parent usable", () => {
  render(<DataGrid {...splitGridBinding({ ...config, rowDetails: { ...config.rowDetails, columns: [] } })} rows={rows} />);
  expect(screen.getByRole("alert")).toHaveTextContent("rowDetails");
  expect(screen.getByRole("cell", { name: "Keyboard" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Show details for row A" })).not.toBeInTheDocument();
});

test("treats a missing child field as empty and uses the default detail title", () => {
  const rowDetails = { ...config.rowDetails };
  delete rowDetails.title;
  render(<DataGrid {...splitGridBinding({ ...config, rowDetails })} rows={[{ sku: "D", product: "Desk", quantity: 0 }]} />);
  fireEvent.click(screen.getByRole("button", { name: "Show details for row D" }));
  expect(within(screen.getByRole("table", { name: "Details for row D" })).getByText("No detail records.")).toBeInTheDocument();
});
