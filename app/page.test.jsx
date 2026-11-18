import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Home from "@/app/page";
import { GET } from "@/app/api/employees/route";

const employees = [
  { id: 1, name: "Zoe", department: "Engineering", salary: 90000, joinedAt: "2024-01-15", status: "Active" },
  { id: 2, name: "Ada", department: "Engineering", salary: 120000, joinedAt: "2021-02-10", status: "Active" },
  { id: 3, name: "Ben", department: "Sales", salary: 80000, joinedAt: "2023-06-01", status: "Active" },
  { id: 4, name: "Mia", department: "Design", salary: null, joinedAt: null, status: "On leave" },
  { id: 5, name: "Leo", department: "Engineering", salary: 90000, joinedAt: "2020-11-20", status: "On leave" },
  { id: 6, name: "Ivy", department: "Sales", salary: 95000, joinedAt: "2022-09-10", status: "Active" },
  { id: 7, name: "Sam", department: "Design", salary: 70000, joinedAt: "2023-03-05", status: "On leave" },
  { id: 8, name: "Nia", department: "Engineering", salary: 105000, joinedAt: "2022-01-12", status: "Active" },
];

function response(rows = employees) {
  return { ok: true, json: async () => ({ employees: rows }) };
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response()));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function openGrid() {
  render(<Home />);
  return screen.findByRole("table", { name: "Employees" });
}

function visibleNames() {
  const table = screen.getByRole("table", { name: "Employees" });
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent);
}

function showAllRows() {
  fireEvent.change(screen.getByLabelText("Rows per page"), {
    target: { value: "10" },
  });
}

test("loads employee data from the local API and displays the first page", async () => {
  await openGrid();

  expect(screen.getByRole("heading", { name: "Employee directory" })).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith("/api/employees?scenario=success", {
    signal: expect.any(AbortSignal),
  });
  expect(visibleNames()).toEqual(["Zoe", "Ada", "Ben", "Mia", "Leo"]);
  expect(screen.getByText("1-5 of 8 records")).toBeInTheDocument();
});

test("paginates all 100 records from the actual local API", async () => {
  fetch.mockImplementation((url) =>
    Promise.resolve(GET(new Request(`http://localhost${url}`))),
  );
  await openGrid();
  expect(screen.getByText("1-5 of 100 records")).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("Rows per page"), {
    target: { value: "20" },
  });
  for (let page = 1; page < 5; page += 1) {
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  }

  expect(screen.getByText("81-100 of 100 records")).toBeInTheDocument();
  expect(visibleNames()).toHaveLength(20);
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
});

test("keeps the page focused on the grid without descriptive copy", async () => {
  await openGrid();

  expect(screen.queryByText(/DYNAMIC DATA GRID/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Find the right people/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Local REST API\./)).not.toBeInTheDocument();
  expect(screen.queryByText(/Click a heading to sort/)).not.toBeInTheDocument();
});

test("shows loading while the request is pending", () => {
  fetch.mockReturnValue(new Promise(() => {}));
  render(<Home />);

  expect(screen.getByRole("status")).toHaveTextContent("Loading employees");
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test("filters text without case or surrounding whitespace affecting results", async () => {
  await openGrid();
  fireEvent.change(screen.getByLabelText("Filter Name"), {
    target: { value: " ADA " },
  });

  expect(visibleNames()).toEqual(["Ada"]);
});

test("combines filters across columns", async () => {
  await openGrid();
  fireEvent.change(screen.getByLabelText("Filter Department"), {
    target: { value: "Engineering" },
  });
  fireEvent.change(screen.getByLabelText("Filter Status"), {
    target: { value: "Active" },
  });

  expect(visibleNames()).toEqual(["Zoe", "Ada", "Nia"]);
  expect(screen.getByText("1-3 of 3 records")).toBeInTheDocument();
});

test("moves between pages with correct totals and disabled boundary buttons", async () => {
  await openGrid();
  expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));

  expect(visibleNames()).toEqual(["Ivy", "Sam", "Nia"]);
  expect(screen.getByText("6-8 of 8 records")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
  expect(visibleNames()[0]).toBe("Zoe");
});

test("cycles text sorting through ascending, descending, and unsorted", async () => {
  await openGrid();
  showAllRows();
  const sort = screen.getByRole("button", { name: "Sort by Name" });
  fireEvent.click(sort);
  expect(visibleNames()).toEqual(["Ada", "Ben", "Ivy", "Leo", "Mia", "Nia", "Sam", "Zoe"]);
  expect(sort.closest("th")).toHaveAttribute("aria-sort", "ascending");

  fireEvent.click(sort);
  expect(visibleNames()).toEqual(["Zoe", "Sam", "Nia", "Mia", "Leo", "Ivy", "Ben", "Ada"]);
  fireEvent.click(sort);
  expect(visibleNames()).toEqual(employees.map((employee) => employee.name));
});

test("sorts numbers correctly and keeps missing values last in either direction", async () => {
  await openGrid();
  showAllRows();
  const sort = screen.getByRole("button", { name: "Sort by Salary" });
  fireEvent.click(sort);
  expect(visibleNames()).toEqual(["Sam", "Ben", "Zoe", "Leo", "Ivy", "Nia", "Ada", "Mia"]);

  fireEvent.click(sort);
  expect(visibleNames()).toEqual(["Ada", "Nia", "Ivy", "Zoe", "Leo", "Ben", "Sam", "Mia"]);
});

test("sorts dates chronologically with missing dates last", async () => {
  await openGrid();
  showAllRows();
  fireEvent.click(screen.getByRole("button", { name: "Sort by Joined" }));

  expect(visibleNames()).toEqual(["Leo", "Ada", "Nia", "Ivy", "Sam", "Ben", "Zoe", "Mia"]);
});

test("uses sort priority across columns, preserving the order of tied rows", async () => {
  await openGrid();
  showAllRows();
  fireEvent.click(screen.getByRole("button", { name: "Sort by Department" }));
  fireEvent.click(screen.getByRole("button", { name: "Sort by Salary" }));

  expect(visibleNames()).toEqual(["Sam", "Mia", "Zoe", "Leo", "Nia", "Ada", "Ben", "Ivy"]);
  expect(screen.getByText("Sorted by Department ascending (1), Salary ascending (2).")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Clear sorting" }));
  expect(visibleNames()).toEqual(employees.map((employee) => employee.name));
});

test("filters and sorts the complete dataset before paginating", async () => {
  await openGrid();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.change(screen.getByLabelText("Filter Status"), {
    target: { value: "Active" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sort by Salary" }));

  expect(visibleNames()).toEqual(["Ben", "Zoe", "Ivy", "Nia", "Ada"]);
  expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
});

test("returns to page one when sorting or page size changes", async () => {
  await openGrid();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.click(screen.getByRole("button", { name: "Sort by Name" }));
  expect(visibleNames()).toEqual(["Ada", "Ben", "Ivy", "Leo", "Mia"]);
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  showAllRows();
  expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
  expect(visibleNames()).toHaveLength(8);
});

test("distinguishes no matches from an empty API result and can clear filters", async () => {
  await openGrid();
  fireEvent.change(screen.getByLabelText("Filter Name"), {
    target: { value: "nobody" },
  });
  expect(screen.getByText("No matching records.")).toBeInTheDocument();
  expect(screen.getByText("0-0 of 0 records")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();

  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(visibleNames()).toEqual(["Zoe", "Ada", "Ben", "Mia", "Leo"]);
});

test("handles a successful empty dataset", async () => {
  fetch.mockResolvedValue(response([]));
  render(<Home />);

  expect(await screen.findByText("No records available.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
});

test("shows HTTP failures and retries the request successfully", async () => {
  fetch.mockResolvedValueOnce({ ok: false, status: 503 });
  render(<Home />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load employees (HTTP 503).");

  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByRole("table", { name: "Employees" });
  expect(visibleNames()[0]).toBe("Zoe");
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("shows network failures rather than a success-shaped empty grid", async () => {
  fetch.mockRejectedValue(new TypeError("Network unavailable"));
  render(<Home />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Network unavailable");
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test.each([
  { items: [] },
  { employees: [{ ...employees[0], salary: "90000" }] },
  { employees: [employees[0], employees[0]] },
])("rejects malformed API data: %j", async (payload) => {
  fetch.mockResolvedValue({ ok: true, json: async () => payload });
  render(<Home />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Employee API returned invalid data.");
});

test("shows invalid JSON as an explicit error", async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => { throw new SyntaxError("Invalid JSON"); } });
  render(<Home />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Employee API returned invalid JSON.");
});

test("allows empty and failed API scenarios to be demonstrated", async () => {
  await openGrid();
  fetch.mockResolvedValueOnce(response([]));
  fireEvent.change(screen.getByLabelText("Demo API response"), {
    target: { value: "empty" },
  });

  await screen.findByText("No records available.");
  expect(fetch).toHaveBeenLastCalledWith("/api/employees?scenario=empty", {
    signal: expect.any(AbortSignal),
  });
  fetch.mockResolvedValueOnce({ ok: false, status: 503 });
  fireEvent.change(screen.getByLabelText("Demo API response"), {
    target: { value: "error" },
  });
  expect(await screen.findByRole("alert")).toHaveTextContent("HTTP 503");
});

test("aborts the request when the page unmounts", async () => {
  const { unmount } = render(<Home />);
  await screen.findByRole("table", { name: "Employees" });
  const signal = fetch.mock.calls[0][1].signal;
  unmount();

  expect(signal.aborted).toBe(true);
});

test("restores search, filters, page size, and ordered sorting from a shared URL", async () => {
  window.history.replaceState(null, "", "/?name=a&department=Engineering&status=Active&sort=salary:desc,name:asc&pageSize=10");
  await openGrid();

  expect(screen.getByLabelText("Filter Name")).toHaveValue("a");
  expect(screen.getByLabelText("Filter Department")).toHaveValue("Engineering");
  expect(screen.getByLabelText("Filter Status")).toHaveValue("Active");
  expect(screen.getByLabelText("Rows per page")).toHaveValue("10");
  expect(visibleNames()).toEqual(["Ada", "Nia"]);
  expect(screen.getByText("Sorted by Salary descending (1), Name ascending (2).")).toBeInTheDocument();
});

test("restores the requested page after sorting the entire dataset", async () => {
  window.history.replaceState(null, "", "/?sort=salary:desc&page=2");
  await openGrid();

  expect(visibleNames()).toEqual(["Ben", "Sam", "Mia"]);
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
});

test("writes filter and sort changes to the URL and resets the page", async () => {
  window.history.replaceState(null, "", "/?page=2&utm_source=bookmark#employees");
  await openGrid();
  fireEvent.change(screen.getByLabelText("Filter Department"), { target: { value: "Engineering" } });
  fireEvent.click(screen.getByRole("button", { name: "Sort by Salary" }));
  fireEvent.click(screen.getByRole("button", { name: "Sort by Name" }));

  const params = new URLSearchParams(window.location.search);
  expect(params.get("department")).toBe("Engineering");
  expect(params.get("sort")).toBe("salary:asc,name:asc");
  expect(params.has("page")).toBe(false);
  expect(params.get("utm_source")).toBe("bookmark");
  expect(window.location.hash).toBe("#employees");
  expect(fetch).toHaveBeenCalledTimes(1);

  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(new URLSearchParams(window.location.search).has("department")).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Clear sorting" }));
  expect(new URLSearchParams(window.location.search).has("sort")).toBe(false);
});

test("debounces search URL updates while filtering the visible rows immediately", async () => {
  await openGrid();
  vi.useFakeTimers();
  const input = screen.getByLabelText("Filter Name");
  fireEvent.change(input, { target: { value: "A" } });
  act(() => vi.advanceTimersByTime(200));
  fireEvent.change(input, { target: { value: "Ada" } });

  expect(visibleNames()).toEqual(["Ada"]);
  act(() => vi.advanceTimersByTime(249));
  expect(new URLSearchParams(window.location.search).has("name")).toBe(false);
  act(() => vi.advanceTimersByTime(1));
  expect(new URLSearchParams(window.location.search).get("name")).toBe("Ada");
  expect(window.history.pushState).toHaveBeenCalledTimes(1);
});

test("keeps a pending search when another control changes and cancels its old timer", async () => {
  await openGrid();
  vi.useFakeTimers();
  fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "Ada" } });
  fireEvent.change(screen.getByLabelText("Filter Department"), { target: { value: "Engineering" } });

  expect(new URLSearchParams(window.location.search).get("name")).toBe("Ada");
  expect(new URLSearchParams(window.location.search).get("department")).toBe("Engineering");
  expect(visibleNames()).toEqual(["Ada"]);
  act(() => vi.advanceTimersByTime(500));
  expect(window.history.pushState).toHaveBeenCalledTimes(1);
});

test("restores controls and rows through browser Back and Forward", async () => {
  await openGrid();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  showAllRows();
  expect(visibleNames()).toHaveLength(8);

  act(() => window.history.back());
  await waitFor(() => expect(screen.getByLabelText("Rows per page")).toHaveValue("5"));
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  expect(visibleNames()).toEqual(["Ivy", "Sam", "Nia"]);

  act(() => window.history.forward());
  await waitFor(() => expect(screen.getByLabelText("Rows per page")).toHaveValue("10"));
  expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
  expect(visibleNames()).toHaveLength(8);
});

test("resets invalid query values, reports them, and preserves unrelated URL parts", async () => {
  const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  window.history.replaceState(null, "", "/?department=Unknown&status=Unknown&sort=missing:asc,name:wrong&page=-3&pageSize=999&utm_source=bookmark#employees");
  await openGrid();

  expect(screen.getByLabelText("Filter Department")).toHaveValue("");
  expect(screen.getByLabelText("Filter Status")).toHaveValue("");
  expect(screen.getByLabelText("Rows per page")).toHaveValue("5");
  expect(visibleNames()).toEqual(["Zoe", "Ada", "Ben", "Mia", "Leo"]);
  await waitFor(() => expect(window.location.search).toBe("?utm_source=bookmark"));
  expect(window.location.hash).toBe("#employees");
  expect(warning).toHaveBeenCalledWith(expect.stringContaining("Invalid grid URL parameters reset:"));
});

test("clamps and persists a bookmarked page outside the dataset range", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  window.history.replaceState(null, "", "/?page=999");
  await openGrid();

  expect(visibleNames()).toEqual(["Ivy", "Sam", "Nia"]);
  await waitFor(() => expect(new URLSearchParams(window.location.search).get("page")).toBe("2"));
});

test("Back and Forward discard unfinished searches instead of resurrecting them", async () => {
  await openGrid();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "Ada" } });
  expect(visibleNames()).toEqual(["Ada"]);

  act(() => window.history.back());
  await waitFor(() => expect(window.location.search).toBe(""));
  expect(screen.getByLabelText("Filter Name")).toHaveValue("");
  await act(async () => new Promise((resolve) => setTimeout(resolve, 300)));
  expect(window.location.search).toBe("");

  act(() => window.history.forward());
  await waitFor(() => expect(screen.getByText("Page 2 of 2")).toBeInTheDocument());
  expect(screen.getByLabelText("Filter Name")).toHaveValue("");
  expect(visibleNames()).toEqual(["Ivy", "Sam", "Nia"]);
});

test("does not create another history entry for an unchanged normalized search", async () => {
  window.history.replaceState(null, "", "/?name=Ada");
  await openGrid();
  vi.useFakeTimers();
  fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "Ada " } });
  act(() => vi.advanceTimersByTime(250));

  expect(window.location.search).toBe("?name=Ada");
  expect(window.history.pushState).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Filter Name")).toHaveValue("Ada");
});

test("cancels pending URL writes when the page unmounts", async () => {
  const { unmount } = render(<Home />);
  await screen.findByRole("table", { name: "Employees" });
  vi.useFakeTimers();
  fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "Ada" } });
  unmount();
  act(() => vi.advanceTimersByTime(500));

  expect(window.location.search).toBe("");
  expect(window.history.pushState).not.toHaveBeenCalled();
});
