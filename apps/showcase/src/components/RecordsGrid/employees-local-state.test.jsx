import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { AppTestProviders as EmployeesLayout } from "@/test-utils";
import RecordsGrid from "./RecordsGrid.jsx";
import { datasetConfigs } from "@/configs/app";
import { GET } from "@/app/api/employees/route";
import defaults from "@datagrid/data-grid/config";

vi.mock("next/navigation", () => ({ usePathname: () => "/configuration" }));

function EmployeesScreen() {
  return <EmployeesLayout><RecordsGrid config={datasetConfigs.employees} /></EmployeesLayout>;
}

beforeEach(() => {
  sessionStorage.setItem("datagrid:session-config:v1", JSON.stringify({
    ...defaults, features: { ...defaults.features, syncUrl: false },
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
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
  const url = "/configuration?name=Ben&department=Sales&sort=salary:desc&page=2&pageSize=20#employees";
  window.history.replaceState(null, "", url);
  await openGrid();

  fireEvent.click(screen.getByRole("button", { name: "Filter options for Name" }));
  expect(screen.getByRole("searchbox", { name: "Filter Name" })).toHaveValue("");
  fireEvent.keyDown(screen.getByRole("searchbox", { name: "Filter Name" }), { key: "Escape" });
  fireEvent.click(screen.getByRole("button", { name: "Filter options for Department" }));
  expect(screen.getByRole("combobox", { name: "Filter Department" })).toHaveValue("");
  expect(screen.getByLabelText("Rows per page")).toHaveValue("5");
  expect(screen.getByText("1-5 of 100 records")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Filter options for Name" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Filter Name" }), { target: { value: "Ada" } });
  fireEvent.click(screen.getByRole("button", { name: "Filter options for Department" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Filter Department" }), { target: { value: "Engineering" } });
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

test("toggles URL sync from Configs without resetting the page or refetching the dataset", async () => {
  await openGrid();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.click(screen.getByRole("button", { name: "Configs" }));
  const toggle = screen.getByRole("checkbox", { name: "Sync grid state with URL" });
  expect(toggle).not.toBeChecked();
  fireEvent.click(toggle);

  expect(new URLSearchParams(location.search).get("page")).toBe("2");
  fireEvent.click(toggle);
  expect(new URLSearchParams(location.search).has("page")).toBe(false);
  expect(screen.getByRole("button", { name: "Go to page 2" })).toHaveAttribute("aria-current", "page");
  expect(fetch).toHaveBeenCalledTimes(1);
});
