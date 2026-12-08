
import { splitGridBinding } from "@datagrid/data-grid/validation";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { GET as listProducts } from "@/app/api/products/route";
import { POST as queryProducts } from "@/app/api/products/query/route";
import { PATCH as updateProduct } from "@/app/api/products/update/route";
import { DELETE as deleteProducts } from "@/app/api/products/delete/route";
import ApiGrid from "./ApiGrid.jsx";

const rows = [
  { sku: "A", name: "Adapter", price: 10 },
  { sku: "B", name: "Bag", price: 20 },
];
const config = {
  title: "Inventory", rowId: "sku", columns: [
    { id: "name", field: "name", header: "Name", filter: "text", editor: { type: "text" } },
    { id: "price", field: "price", header: "Price", type: "number" },
  ],
  features: { allowEditing: true, syncUrl: false },
  pagination: { defaultPageSize: 1, pageSizes: [1] },
};

const productConfig = {
  ...config, title: "Products",
  api: { mode: "server", queryUrl: "/api/products/query", updateUrl: "/api/products/update", deleteUrl: "/api/products/delete" },
  pagination: { defaultPageSize: 5, pageSizes: [5, 10, 20] },
};

afterEach(() => vi.unstubAllGlobals());

test("loads all rows from a configured endpoint and hides unconfigured mutations", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ items: rows })));
  render(<ApiGrid {...splitGridBinding({ ...config, api: { mode: "client", listUrl: "/inventory", dataKey: "items" } })} />);
  await screen.findByText("1-1 of 2 records");
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByRole("cell", { name: "Bag" })).toBeVisible();
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row B" }));
  expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Edit Name" })).not.toBeInTheDocument();
  expect(fetch).toHaveBeenCalledExactlyOnceWith("/inventory", { signal: expect.any(AbortSignal) });
});

test("accepts a custom adapter and refreshes server results after deletion", async () => {
  const query = vi.fn()
    .mockResolvedValueOnce({ rows: [rows[0]], total: 2 })
    .mockResolvedValueOnce({ rows: [rows[1]], total: 2 })
    .mockResolvedValueOnce({ rows: [rows[0]], total: 1 });
  const remove = vi.fn().mockResolvedValue(["B"]);
  const adapter = { mode: "server", query, remove };
  render(<ApiGrid {...splitGridBinding(config)} adapter={adapter} />);
  await screen.findByText("1-1 of 2 records");
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByText("2-2 of 2 records");
  expect(query).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2, pageSize: 1 }), expect.any(AbortSignal));
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row B" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  await screen.findByText("1-1 of 1 records");
  expect(remove).toHaveBeenCalledWith(["B"]);
  expect(screen.queryByRole("button", { name: "Export" })).not.toBeInTheDocument();
});

test("ApiGrid uses real Products query, update and delete routes and refreshes matching rows", async () => {
  const endpoints = {
    "/api/products/query": queryProducts,
    "/api/products/update": updateProduct,
    "/api/products/delete": deleteProducts,
  };
  vi.stubGlobal("fetch", vi.fn((url, options) => endpoints[url](new Request(`http://localhost${url}`, options))));
  render(<ApiGrid {...splitGridBinding(productConfig)} />);
  await screen.findByText("1-5 of 100 records");
  fireEvent.click(screen.getByRole("button", { name: "Sort by Price" }));
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Product 50" } });
  await screen.findByText("1-1 of 1 records");
  const query = fetch.mock.calls.at(-1);
  expect(query[0]).toBe("/api/products/query");
  expect(query[1].method).toBe("POST");
  expect(JSON.parse(query[1].body)).toMatchObject({
    page: 1, pageSize: 5, search: "Product 50", sorting: [{ columnId: "price", direction: "asc" }],
  });

  const table = screen.getByRole("table", { name: "Products" });
  fireEvent.click(within(table).getByRole("button", { name: "Edit Name" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Edit Name" }), { target: { value: "Product 50 (updated)" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText("Product 50 (updated)");
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row SKU-50" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  await screen.findByText("No matching records.");
  expect(fetch).toHaveBeenCalledWith("/api/products/update", expect.objectContaining({
    method: "PATCH", body: JSON.stringify({ id: "SKU-50", field: "name", value: "Product 50 (updated)" }),
  }));
  expect(fetch).toHaveBeenCalledWith("/api/products/delete", expect.objectContaining({
    method: "DELETE", body: JSON.stringify({ ids: ["SKU-50"] }),
  }));
  const { rows: remaining } = await (await listProducts()).json();
  expect(remaining).toHaveLength(99);
  expect(remaining.some((row) => row.sku === "SKU-50")).toBe(false);
});

test("reports a malformed paged response then retries the same query", async () => {
  const query = vi.fn()
    .mockResolvedValueOnce({ rows: [], total: 2 })
    .mockResolvedValueOnce({ rows: [rows[0]], total: 2 });
  render(<ApiGrid {...splitGridBinding(config)} adapter={{ mode: "server", query }} />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Records API returned invalid data");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByText("1-1 of 2 records");
  expect(query.mock.calls[0][0]).toEqual(query.mock.calls[1][0]);
});

test("requires a read endpoint or a matching adapter method", () => {
  expect(() => render(<ApiGrid {...splitGridBinding({ ...config, api: { mode: "server" } })} />)).toThrow("queryUrl");
  expect(() => render(<ApiGrid {...splitGridBinding(config)} adapter={{ mode: "client" }} />)).toThrow("provide list");
});

test("client adapters can report errors and return additional server-updated fields", async () => {
  const list = vi.fn().mockRejectedValueOnce(new Error("Unavailable")).mockResolvedValueOnce(rows);
  const update = vi.fn().mockResolvedValue({ ...rows[0], name: "New name", price: 99 });
  render(<ApiGrid {...splitGridBinding(config)} adapter={{ mode: "client", list, update }} />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Unavailable");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  fireEvent.click(await screen.findByRole("button", { name: "Edit Name" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Edit Name" }), { target: { value: "New name" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByRole("cell", { name: "99" })).toBeVisible();
});

test("the Products query handler rejects an invalid page size", async () => {
  const response = await queryProducts(new Request("http://localhost/api/products/query", {
    method: "POST",
    body: JSON.stringify({ page: 1, pageSize: 99, search: "", filters: {}, sorting: [], conditions: [], match: "and" }),
  }));
  expect(response.status).toBe(400);
});

