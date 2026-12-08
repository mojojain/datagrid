import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { AppTestProviders as EmployeesLayout } from "@/test-utils";
import RecordsGrid from "./RecordsGrid.jsx";
import { datasetConfigs } from "@/configs/app";
import { useDemoScenario } from "@/components/AppShell/AppShell";
import DemoApiSelect from "@/components/DemoApiSelect/DemoApiSelect";
import { GET } from "@/app/api/employees/route";

vi.mock("next/navigation", () => ({ usePathname: () => "/configuration" }));

function EmployeesScreen() {
  return <EmployeesLayout><EmployeesGrid /></EmployeesLayout>;
}

function EmployeesGrid() {
  const config = datasetConfigs.employees;
  const [scenario, setScenario] = useDemoScenario(config);
  return <><DemoApiSelect value={scenario} onChange={setScenario} /><RecordsGrid config={config} /></>;
}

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
  render(<EmployeesScreen />);
  return screen.findByRole("table", { name: "Employees" });
}

function visibleNames() {
  const table = screen.getByRole("table", { name: "Employees" });
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[1].textContent);
}

function showAllRows() {
  fireEvent.change(screen.getByLabelText("Rows per page"), {
    target: { value: "10" },
  });
}

test("loads employee data from the local API and displays the first page", async () => {
  await openGrid();

  expect(screen.getByRole("heading", { name: "Employee directory" })).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith("/api/employees", {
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
  render(<EmployeesScreen />);

  expect(screen.getByRole("status")).toHaveTextContent("Loading employees");
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test("filters text without case or surrounding whitespace affecting results", async () => {
  await openGrid();
  fireEvent.click(screen.getByRole("button", { name: "Filter options for Name" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Filter Name" }), {
    target: { value: " ADA " },
  });

  expect(visibleNames()).toEqual(["Ada"]);
});

test("combines filters across columns", async () => {
  await openGrid();
  fireEvent.click(screen.getByRole("button", { name: "Filter options for Department" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Filter Department" }), {
    target: { value: "Engineering" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Filter options for Status" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Filter Status" }), {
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
  expect(screen.getByRole("button", { name: "Sort by Department" })).toHaveAccessibleDescription("Department ascending (1)");
  expect(screen.getByRole("button", { name: "Sort by Salary" })).toHaveAccessibleDescription("Salary ascending (2)");
  fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
  expect(visibleNames()).toEqual(employees.map((employee) => employee.name));
});

test("filters and sorts the complete dataset before paginating", async () => {
  await openGrid();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.click(screen.getByRole("button", { name: "Filter options for Status" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Filter Status" }), {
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
  fireEvent.click(screen.getByRole("button", { name: "Filter options for Name" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Filter Name" }), {
    target: { value: "nobody" },
  });
  fireEvent.keyDown(screen.getByRole("searchbox", { name: "Filter Name" }), { key: "Escape" });
  expect(screen.getByText("No matching records.")).toBeInTheDocument();
  expect(screen.getByText("0-0 of 0 records")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();

  fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
  expect(visibleNames()).toEqual(["Zoe", "Ada", "Ben", "Mia", "Leo"]);
});

test("handles a successful empty dataset", async () => {
  fetch.mockResolvedValue(response([]));
  render(<EmployeesScreen />);

  expect(await screen.findByText("No records available.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
});

test("shows HTTP failures and retries the request successfully", async () => {
  fetch.mockResolvedValueOnce({ ok: false, status: 503 });
  render(<EmployeesScreen />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load employees (HTTP 503).");

  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByRole("table", { name: "Employees" });
  expect(visibleNames()[0]).toBe("Zoe");
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("shows network failures rather than a success-shaped empty grid", async () => {
  fetch.mockRejectedValue(new TypeError("Network unavailable"));
  render(<EmployeesScreen />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Network unavailable");
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test.each([
  { items: [] },
  { employees: [{ ...employees[0], salary: "90000" }] },
  { employees: [employees[0], employees[0]] },
])("rejects malformed API data: %j", async (payload) => {
  fetch.mockResolvedValue({ ok: true, json: async () => payload });
  render(<EmployeesScreen />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Employee API returned invalid data.");
});

test("shows invalid JSON as an explicit error", async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => { throw new SyntaxError("Invalid JSON"); } });
  render(<EmployeesScreen />);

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

test("Retry exits the simulated API failure and loads normal records", async () => {
  fetch.mockImplementation((url) => GET(new Request(`http://localhost${url}`)));
  await openGrid();
  const demo = screen.getByRole("combobox", { name: "Demo API response" });
  fireEvent.change(demo, { target: { value: "error" } });
  expect(await screen.findByRole("alert")).toHaveTextContent("HTTP 503");
  expect(fetch).toHaveBeenLastCalledWith("/api/employees?scenario=error", { signal: expect.any(AbortSignal) });

  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(demo).toHaveValue("success");
  await screen.findByText("1-5 of 100 records");
  expect(fetch).toHaveBeenLastCalledWith("/api/employees", { signal: expect.any(AbortSignal) });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("aborts the request when the page unmounts", async () => {
  const { unmount } = render(<EmployeesScreen />);
  await screen.findByRole("table", { name: "Employees" });
  const signal = fetch.mock.calls[0][1].signal;
  unmount();

  expect(signal.aborted).toBe(true);
});
