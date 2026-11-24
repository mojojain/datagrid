import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import EmployeesLayout from "./layout";
import EmployeesPage from "./page";
import { GET } from "../api/employees/route";

vi.mock("@/config/grid", async () => ({
  activeTemplate: (await import("@/config/grid.json")).default.templates.employees,
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/employees" }));

function EmployeesScreen() {
  return <EmployeesLayout><EmployeesPage /></EmployeesLayout>;
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

async function openGrid() {
  vi.stubGlobal("fetch", vi.fn((url) =>
    Promise.resolve(GET(new Request(`http://localhost${url}`))),
  ));
  const view = render(<EmployeesScreen />);
  await screen.findByRole("table", { name: "Employees" });
  return view;
}

test("ignores grid URL parameters and keeps all grid controls local", async () => {
  const url = "/employees?name=Ben&department=Sales&sort=salary:desc&page=2&pageSize=20#employees";
  window.history.replaceState(null, "", url);
  await openGrid();

  expect(screen.getByLabelText("Filter Name")).toHaveValue("");
  expect(screen.getByLabelText("Filter Department")).toHaveValue("");
  expect(screen.getByLabelText("Rows per page")).toHaveValue("5");
  expect(screen.getByText("1-5 of 100 records")).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "Ada" } });
  fireEvent.change(screen.getByLabelText("Filter Department"), { target: { value: "Engineering" } });
  fireEvent.click(screen.getByRole("button", { name: "Sort by Salary" }));
  fireEvent.change(screen.getByLabelText("Rows per page"), { target: { value: "10" } });

  expect(screen.getByText("1-5 of 5 records")).toBeInTheDocument();
  const table = screen.getByRole("table", { name: "Employees" });
  expect(within(table).getAllByRole("row")).toHaveLength(6);
  expect(`${window.location.pathname}${window.location.search}${window.location.hash}`).toBe(url);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("restores local grid state after remounting without using URL parameters", async () => {
  const { unmount } = await openGrid();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByText("Page 2 of 20")).toBeInTheDocument();
  unmount();

  await openGrid();
  expect(screen.getByText("Page 2 of 20")).toBeInTheDocument();
  expect(window.location.search).toBe("");
});
