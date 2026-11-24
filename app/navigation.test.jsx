import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { usePathname } from "next/navigation";
import EmployeesLayout from "./employees/layout";
import EmployeesPage from "./employees/page";
import EmployeesStructure from "./employees/structure/page";
import SalesLayout from "./sales/layout";
import SalesPage from "./sales/page";
import SalesStructure from "./sales/structure/page";
import BlogsLayout from "./blogs/layout";
import BlogsPage from "./blogs/page";
import BlogsStructure from "./blogs/structure/page";
import { GET as sales } from "./api/sales/route";
import { GET as blogs } from "./api/blogs/route";
import { GET as employees } from "./api/employees/route";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test.each([
  ["employees", "Employees", "Employees", "name", "Add employee", EmployeesLayout, EmployeesPage, EmployeesStructure],
  ["sales", "Sales", "Sales report", "amount", "Add sale", SalesLayout, SalesPage, SalesStructure],
  ["blogs", "Blogs", "Blog posts", "authorEmail", "Add blog post", BlogsLayout, BlogsPage, BlogsStructure],
])("renders the %s grid and Structure routes with shared demo state", async (
  name, label, title, field, addLabel, Layout, Page, Structure,
) => {
  vi.stubGlobal("fetch", vi.fn((url) => {
    const request = new Request(`http://localhost${url}`);
    if (url.startsWith("/api/sales")) return sales(request);
    if (url.startsWith("/api/blogs")) return blogs(request);
    return employees(request);
  }));
  usePathname.mockReturnValue(`/${name}`);
  const view = render(<Layout><Page /></Layout>);
  const scenario = within(screen.getByRole("banner")).getByRole("combobox", { name: "Demo API response" });

  expect(screen.getByRole("heading", { name: "Data Grid", level: 1 })).toBeInTheDocument();
  expect(within(scenario).getByRole("option", { name: "10,000 records" })).toBeInTheDocument();
  expect(within(scenario).getByRole("option", { name: "1 million records" })).toBeInTheDocument();
  await screen.findByRole("table", { name: title });
  expect(screen.getByRole("button", { name: addLabel })).toBeInTheDocument();
  const reportHeader = screen.getByRole("heading", { level: 2 }).closest("header");
  expect(within(reportHeader).getAllByRole("button")).toHaveLength(3);
  expect(screen.getByRole("link", { name: `${label} Data Grid` })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: `${label} Structure` })).toHaveAttribute("href", `/${name}/structure`);

  fireEvent.change(scenario, { target: { value: "empty" } });
  usePathname.mockReturnValue(`/${name}/structure`);
  view.rerender(<Layout><Structure /></Layout>);
  const json = JSON.parse(screen.getByLabelText("Grid configuration").textContent);
  expect(json.columns.some((column) => column.field === field)).toBe(true);
  expect(json.features.allowResize).toBeTypeOf("boolean");
  expect(json.demoApi.value).toBe("empty");
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: `${label} Structure` })).toHaveAttribute("aria-current", "page");

  usePathname.mockReturnValue(`/${name}`);
  view.rerender(<Layout><Page /></Layout>);
  await screen.findByRole("table", { name: title });
  expect(scenario).toHaveValue("empty");
  expect(window.location.search).toBe("");
});
