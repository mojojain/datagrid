import { fireEvent, screen, within } from "@testing-library/react";
import { renderWithApp as render } from "@/test-utils";
import { afterEach, expect, test, vi } from "vitest";
import RecordsGrid from "./RecordsGrid.jsx";
import gridConfig, { datasetConfigs } from "@/configs/app";
import { GET as getSales } from "@/app/api/sales/route";
import { GET as getBlogs } from "@/app/api/blogs/route";
import { GET as getDefault } from "@/app/api/default/route";

const config = {
  labelKey: "employees",
  title: "Team",
  rowId: "id",
  filtering: { placement: "toolbar" },
  api: {
    url: "/api/team",
    dataKey: "employees",
    defaultScenario: "success",
    scenarios: [{ value: "success", label: "Normal data" }],
  },
  formatting: {
    locale: "de-DE",
    timeZone: "America/Los_Angeles",
    currency: "EUR",
    maximumFractionDigits: 2,
    dateStyle: "short",
  },
  pagination: { defaultPageSize: 2, pageSizes: [2, 3] },
  columns: [
    { id: "person", field: "name", header: "Person", filter: "text" },
    { id: "pay", field: "salary", header: "Pay", type: "number", format: "currency", nullable: true },
    { id: "started", field: "joinedAt", header: "Started", type: "date", format: "date", nullable: true },
  ],
};

const rows = [
  { id: 1, name: "Ada", department: "Engineering", salary: 1234.5, joinedAt: "2024-01-15", status: "Active" },
  { id: 2, name: "Ben", department: "Sales", salary: 200, joinedAt: "2023-06-01", status: "Active" },
  { id: 3, name: "Mia", department: "Design", salary: null, joinedAt: null, status: "On leave" },
];

afterEach(() => vi.unstubAllGlobals());

test("shows recoverable configuration warnings on API-backed demos without interrupting the read", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ employees: rows }),
  }));
  render(<RecordsGrid config={{
    ...config,
    features: { allowEditing: "yes" },
    columns: [{ ...config.columns[0], nullable: "yes" }],
  }} />);

  expect(await screen.findByRole("table", { name: "Team" })).toBeVisible();
  expect(screen.getByRole("alert")).toHaveTextContent(/features\.allowEditing.*columns\[0\]\.nullable/);
});

async function openGrid() {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ employees: rows }),
  }));
  render(<RecordsGrid config={config} />);
  return screen.findByRole("table");
}

test("uses configured columns, locale, currency, timezone, and API endpoint", async () => {
  const table = await openGrid();

  expect(table).toHaveAccessibleName("Team");
  expect(within(table).getAllByRole("columnheader")).toHaveLength(4);
  expect(screen.getByLabelText("Filter Person")).toBeInTheDocument();
  expect(within(table).getByText(/^1\.234,50\s\u20ac$/)).toBeInTheDocument();
  expect(within(table).getByText("14.01.24")).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith("/api/team", {
    signal: expect.any(AbortSignal),
  });

  fireEvent.click(screen.getByRole("button", { name: "Sort by Pay" }));
  const firstRow = within(table).getAllByRole("row")[1];
  expect(within(firstRow).getByRole("cell", { name: "Ben" })).toBeInTheDocument();
});

test("uses configured page sizes and preserves missing-value handling", async () => {
  const table = await openGrid();
  const pageSize = screen.getByLabelText("Rows per page");

  expect(pageSize).toHaveValue("2");
  expect(within(pageSize).getAllByRole("option").map((option) => option.value)).toEqual(["2", "3"]);
  expect(screen.getByText("1-2 of 3 records")).toBeInTheDocument();
  fireEvent.change(pageSize, { target: { value: "3" } });
  expect(screen.getByText("1-3 of 3 records")).toBeInTheDocument();
  expect(within(table).getAllByText("Not provided")).toHaveLength(2);
});

const salesConfig = {
  labelKey: "sales",
  title: "Sales report",
  rowId: "orderId",
  filtering: { placement: "toolbar" },
  api: { url: "/api/sales", dataKey: "sales", defaultScenario: "success", scenarios: [] },
  formatting: {
    locale: "en-GB", currency: "GBP", maximumFractionDigits: 2,
    timeZone: "Europe/London", dateStyle: "medium",
  },
  pagination: { defaultPageSize: 2, pageSizes: [2, 5] },
  columns: [
    { id: "customer", field: "customer", header: "Customer", filter: "text" },
    { id: "region", field: "region", header: "Region", filter: "select" },
    { id: "revenue", field: "amount", header: "Revenue", type: "number", format: "currency" },
    { id: "soldAt", field: "soldAt", header: "Sold", type: "date", format: "date" },
  ],
};

const sales = [
  { orderId: "ORD-1", customer: "North shop", region: "North", amount: 1250.5, soldAt: "2024-06-01T23:30:00Z" },
  { orderId: "ORD-2", customer: "South shop", region: "South", amount: 200, soldAt: "2024-06-01T12:00:00Z" },
  { orderId: "ORD-3", customer: "North market", region: "North", amount: 900, soldAt: "2024-06-03T12:00:00Z" },
];

const blogsConfig = {
  ...salesConfig,
  labelKey: "blogs",
  title: "Blog posts",
  rowId: "slug",
  api: { url: "/api/blogs", dataKey: "posts", defaultScenario: "success", scenarios: [] },
  formatting: {
    locale: "en-US", currency: "JPY", maximumFractionDigits: 0,
    timeZone: "Asia/Tokyo", dateStyle: "medium",
  },
  columns: [
    { id: "postTitle", field: "title", header: "Title", filter: "text" },
    { id: "author", field: "author", header: "Author", filter: "select" },
    { id: "earnings", field: "earnings", header: "Earnings", type: "number", format: "currency" },
    { id: "publishedAt", field: "publishedAt", header: "Published", type: "date", format: "date" },
  ],
};

test("reuses the complete API-to-grid pipeline for a sales schema and GBP/London formatting", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ sales }),
  }));
  render(<RecordsGrid config={salesConfig} />);
  const table = await screen.findByRole("table", { name: "Sales report" });

  expect(fetch).toHaveBeenCalledWith("/api/sales", { signal: expect.any(AbortSignal) });
  expect(within(table).getByText(/\u00a31,250\.50/)).toBeInTheDocument();
  expect(within(table).getByText("2 Jun 2024")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Filter Region"), { target: { value: "North" } });
  fireEvent.click(screen.getByRole("button", { name: "Sort by Revenue" }));
  expect(within(table).getAllByRole("row")[1]).toHaveTextContent("North market");
  expect(screen.getByText("1-2 of 2 records")).toBeInTheDocument();
});

test("switches templates without retaining the previous schema, controls, or formatting", async () => {
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ sales }) })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({ posts: [
        { slug: "first-post", title: "First post", author: "Kai", earnings: 1250, publishedAt: "2024-06-01T18:00:00Z" },
      ] }),
    }));
  const { rerender } = render(<RecordsGrid config={salesConfig} />);
  await screen.findByRole("table", { name: "Sales report" });
  fireEvent.change(screen.getByLabelText("Filter Customer"), { target: { value: "North" } });
  rerender(<RecordsGrid config={blogsConfig} />);
  const table = await screen.findByRole("table", { name: "Blog posts" });

  expect(within(table).getByText("First post")).toBeInTheDocument();
  expect(within(table).getByText(/\u00a51,250/)).toBeInTheDocument();
  expect(within(table).getByText("Jun 2, 2024")).toBeInTheDocument();
  expect(screen.getByLabelText("Filter Title")).toHaveValue("");
  expect(screen.queryByLabelText("Filter Customer")).not.toBeInTheDocument();
});

test("reports invalid sales fields without using employee-specific errors", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ sales: [{ ...sales[0], amount: "invalid" }] }),
  }));
  render(<RecordsGrid config={salesConfig} />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Sales API returned invalid data.");
});

test.each([
  ["sales", getSales, "Sales report", "Filter Customer", "Customer 100"],
  ["blogs", getBlogs, "Blog posts", "Filter Title", "Article 100"],
])("renders and searches the actual %s template without employee fields", async (
  template, handler, title, filterLabel, search,
) => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(handler())));
  render(<RecordsGrid config={{
    ...gridConfig.datasets[template],
    filtering: { placement: "toolbar" },
  }} />);
  const table = await screen.findByRole("table", { name: title });

  expect(screen.getByText(/of 100 records$/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(filterLabel), { target: { value: search } });
  expect(within(table).getByText(search)).toBeInTheDocument();
  expect(screen.getByText("1-1 of 1 records")).toBeInTheDocument();
  expect(screen.queryByLabelText("Filter Department")).not.toBeInTheDocument();
  expect(screen.getAllByLabelText("Demo API response")).toHaveLength(1);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("uses a template's configured edit-action display instead of the global default", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ employees: rows }),
  }));
  render(<RecordsGrid config={{
    ...config,
    editing: { actionDisplay: "text", actionPosition: "left" },
    columns: config.columns.map((column, index) => index === 0
      ? { ...column, editor: { type: "text" } }
      : column),
  }} />);
  const table = await screen.findByRole("table", { name: "Team" });
  fireEvent.click(within(table).getAllByRole("button", { name: "Edit Person" })[0]);
  expect(screen.getByRole("button", { name: "Save" })).toHaveTextContent("Save");
  expect(screen.getByRole("button", { name: "Cancel" })).toHaveTextContent("Cancel");
});

test("previews grid designs through the app configuration without refetching records", async () => {
  vi.stubGlobal("fetch", vi.fn(() => getDefault()));
  render(<RecordsGrid config={datasetConfigs.default} />);
  const table = await screen.findByRole("table", { name: "Default grid" });
  fireEvent.change(screen.getByRole("combobox", { name: "Design" }), { target: { value: "minimalist" } });
  expect(table.closest("[data-design]")).toHaveAttribute("data-design", "minimalist");
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(JSON.parse(sessionStorage.getItem("datagrid:session-config:v1")).appearance.design).toBe("minimalist");
});
