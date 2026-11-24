import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import DataGrid from "./DataGrid";
import settings from "@/config/grid.json";
import { GET } from "@/app/api/employees/route";

const config = settings.templates.employees;
const columns = config.columns.map((column) => ({
  ...column, header: column.id === "name" ? "Name" : column.id === "status" ? "Status" : column.id,
  accessor: (row) => row[column.field],
}));
const props = {
  rows: [], columns, getRowId: (row) => row.id, initialPageSize: 5, pageSizeOptions: [5, 10, 20],
  selectionOptions: { enabled: true }, server: { url: "/api/employees?scenario=1000000", config },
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
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "not-in-the-demo" } });
  await screen.findByText("No matching records.");
  const [url, options] = fetch.mock.calls[0];
  expect(options.signal.aborted).toBe(true);
  await act(async () => pending.resolve(await GET(new Request(`http://localhost${url}`))));
  expect(screen.getByText("No matching records.")).toBeInTheDocument();
  expect(screen.queryByText("1-5 of 1000000 records")).not.toBeInTheDocument();
});
