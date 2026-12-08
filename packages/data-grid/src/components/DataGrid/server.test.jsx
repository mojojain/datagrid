import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import DataGrid from "../../integrations/charts.jsx";
import settings from "@/configs/app";
import { GET } from "@/app/api/employees/route";

const config = settings.datasets.employees;
const columns = config.columns.map((column) => ({
  ...column, header: column.id === "name" ? "Name" : column.id === "status" ? "Status" : column.id,
  accessor: (row) => row[column.field],
}));
const props = {
  rows: [], columns, getRowId: (row) => row.id, initialPageSize: 5, pageSizeOptions: [5, 10, 20],
  server: { url: "/api/employees?scenario=1000000", config },
};

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

test("requests only server pages and preserves selection while filtering and changing pages", async () => {
  const fetch = vi.fn((url) => GET(new Request(`http://localhost${url}`)));
  vi.stubGlobal("fetch", fetch);
  render(<DataGrid {...props} />);

  await screen.findByText("1-5 of 1000000 records");
  expect(screen.getAllByRole("row")).toHaveLength(6);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await screen.findByText("6-10 of 1000000 records");
  expect(screen.getByText("1 selected")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Filter options for Status" }));
  expect(screen.getByRole("option", { name: "On leave" })).toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "Filter Status" }), { target: { value: "On leave" } });
  fireEvent.keyDown(document, { key: "Escape" });
  await screen.findByText("1-5 of 140000 records");
  expect(screen.getByText("1 selected")).toBeInTheDocument();
  await waitFor(() => {
    const query = JSON.parse(new URL(fetch.mock.calls.at(-1)[0], "http://localhost").searchParams.get("query"));
    expect(query).toMatchObject({ page: 1, filters: { status: "On leave" } });
  });
});

test("reports a server failure and retries the same filtered query", async () => {
  let failed = false;
  vi.stubGlobal("fetch", vi.fn((url) => {
    const request = new Request(`http://localhost${url}`);
    const query = JSON.parse(new URL(request.url).searchParams.get("query"));
    if (query.search && !failed) {
      failed = true;
      return Response.json({ error: "Unavailable" }, { status: 503 });
    }
    return GET(request);
  }));
  render(<DataGrid {...props} />);
  await screen.findByText("1-5 of 1000000 records");
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Ben Parker" } });
  expect(await screen.findByRole("alert")).toHaveTextContent("HTTP 503");
  expect(screen.getByRole("searchbox", { name: "Search all columns" })).toHaveValue("Ben Parker");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByText("1-5 of 10000 records");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("ignores an aborted server response even when the network resolves it later", async () => {
  const pending = Promise.withResolvers();
  vi.stubGlobal("fetch", vi.fn().mockImplementationOnce(() => pending.promise)
    .mockImplementation((url) => GET(new Request(`http://localhost${url}`))));
  render(<DataGrid {...props} />);
  expect(screen.getByRole("status")).toHaveTextContent("Loading records");
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "not-in-the-demo" } });
  await screen.findByText("No matching records.");
  const [url, options] = fetch.mock.calls[0];
  expect(options.signal.aborted).toBe(true);
  await act(async () => pending.resolve(await GET(new Request(`http://localhost${url}`))));
  expect(screen.getByText("No matching records.")).toBeInTheDocument();
  expect(screen.queryByText("1-5 of 1000000 records")).not.toBeInTheDocument();
});

test("retains the current server page while the next page is loading", async () => {
  const next = Promise.withResolvers();
  vi.stubGlobal("fetch", vi.fn((url) => new URL(url, "http://localhost").searchParams.get("query").includes('"page":2')
    ? next.promise : GET(new Request(`http://localhost${url}`))));
  render(<DataGrid {...props} />);
  await screen.findByText("1-5 of 1000000 records");
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByText("1-5 of 1000000 records")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  expect(screen.getAllByRole("row")).toHaveLength(6);
  const url = fetch.mock.calls.at(-1)[0];
  await act(async () => next.resolve(await GET(new Request(`http://localhost${url}`))));
  await screen.findByText("6-10 of 1000000 records");
});

test("uses a shared page as the initial server query without mixing API and page URL parameters", async () => {
  const previousUrl = location.href;
  const fetch = vi.fn((url) => GET(new Request(`http://localhost${url}`)));
  vi.stubGlobal("fetch", fetch);
  history.replaceState(null, "", "/?page=2");
  try {
    render(<DataGrid {...props} features={{ syncUrl: true }} />);
    await screen.findByText("6-10 of 1000000 records");
    const request = new URL(fetch.mock.calls[0][0], "http://localhost");
    expect(request.pathname).toBe("/api/employees");
    expect(JSON.parse(request.searchParams.get("query")).page).toBe(2);
    expect(request.searchParams.has("page")).toBe(false);
    expect(new URLSearchParams(location.search).has("query")).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
  } finally {
    history.replaceState(null, "", previousUrl);
  }
});

test("appends server batches in lazy mode and replaces them for a different search", async () => {
  vi.stubGlobal("fetch", vi.fn((url) => GET(new Request(`http://localhost${url}`))));
  render(<DataGrid {...props} paginationOptions={{ mode: "lazy", lazyLoadTrigger: "button" }} />);
  await screen.findByText("1-5 of 1000000 records");
  fireEvent.click(screen.getByRole("button", { name: "Load more" }));
  await screen.findByText("1-10 of 1000000 records");
  expect(screen.getAllByRole("row")).toHaveLength(11);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Ben Parker" } });
  await screen.findByText("1-5 of 10000 records");
  expect(screen.getAllByRole("row")).toHaveLength(6);
});
