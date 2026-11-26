import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { usePathname } from "next/navigation";
import { renderWithApp } from "@/test-utils";
import EmployeesPage from "./employees/page";
import SalesPage from "./sales/page";
import BlogsPage from "./blogs/page";
import DefaultPage from "./default/page";
import ConfigurationPage from "./configuration/page";
import { GET as sales } from "./api/sales/route";
import { GET as blogs } from "./api/blogs/route";
import { GET as employees } from "./api/employees/route";
import { GET as defaults } from "./api/default/route";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test.each([
  ["default", "Default", "Default grid", "Add record", DefaultPage, defaults],
  ["employees", "Employees", "Employees", "Add employee", EmployeesPage, employees],
  ["sales", "Sales", "Sales report", "Add sale", SalesPage, sales],
  ["blogs", "Blogs", "Blog posts", "Add blog post", BlogsPage, blogs],
])("preserves the %s demo scenario while visiting shared documentation", async (
  name, label, title, addLabel, Page, handler,
) => {
  vi.stubGlobal("fetch", vi.fn((url) => handler(new Request(`http://localhost${url}`))));
  usePathname.mockReturnValue(`/${name}`);
  const view = renderWithApp(<Page />);
  const scenario = within(screen.getByRole("banner")).getByRole("combobox", { name: "Demo API response" });
  expect(within(scenario).getByRole("option", { name: "10,000 records" })).toBeInTheDocument();
  expect(within(scenario).getByRole("option", { name: "1 million records" })).toBeInTheDocument();
  await screen.findByRole("table", { name: title });
  expect(screen.getByRole("button", { name: addLabel })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: label, exact: true })).toHaveAttribute("aria-current", "page");

  fireEvent.change(scenario, { target: { value: "empty" } });
  await screen.findByText("No records available.");
  usePathname.mockReturnValue("/configuration");
  view.rerender(<ConfigurationPage />);
  expect(screen.getByRole("table", { name: "Column options" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Documentation" })).toHaveAttribute("aria-current", "page");
  expect(screen.queryByLabelText("Demo API response")).not.toBeInTheDocument();

  usePathname.mockReturnValue(`/${name}`);
  view.rerender(<Page />);
  await screen.findByText("No records available.");
  expect(screen.getByLabelText("Demo API response")).toHaveValue("empty");
  expect(new URLSearchParams(location.search).has("scenario")).toBe(false);
});
