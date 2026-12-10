import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { redirect, usePathname } from "next/navigation";
import { renderWithApp } from "@/test-utils";
import ConfigurationPage from "./advanced-data-grid/documentation/configuration/page.js";
import RecordsGrid from "@/components/RecordsGrid/RecordsGrid";
import { datasetConfigs } from "@/configs/app";
import { GET as getSales } from "./api/sales/route.js";
import LegacyDemo from "./demo/page";
import LegacyShowcase from "./showcase/page";
import LegacyFeatures from "./features/page";
import LegacyForms from "./forms/page";
import LegacyCharts from "./charts/page";
import LegacyPlayground from "./playground/page";
import LegacyFormsPlayground from "./playground/forms/page";
import LegacyConfiguration from "./configuration/page";
import LegacyApis from "./apis/page";
import LegacyArchitecture from "./architecture/page";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(() => "/advanced-data-grid/documentation/configuration"), redirect: vi.fn(),
}));
afterEach(() => {
  vi.unstubAllGlobals();
  usePathname.mockReturnValue("/advanced-data-grid/documentation/configuration");
  redirect.mockClear();
});

test("links to retained demos and guides without links to deleted dataset pages", () => {
  renderWithApp(<ConfigurationPage />);
  const navigation = within(screen.getByRole("navigation", { name: "Navigation" }));
  for (const [name, id] of [["Advanced Data Grid", "advanced-data-grid"], ["Dynamic Form", "dynamic-form"], ["Charts", "charts"]]) {
    const group = within(navigation.getByRole("group", { name }));
    for (const [label, section] of [["Showcase", "showcase"], ["Playground", "playground"],
      ["Components", "components"], ["Documentation", "documentation"]]) {
      expect(group.getByRole("link", { name: label })).toHaveAttribute("href", `/${id}/${section}`);
    }
  }
  for (const label of ["Default", "Employees", "Sales", "Products", "Blogs"]) {
    expect(navigation.queryByRole("link", { name: label, exact: true })).not.toBeInTheDocument();
  }
  expect(screen.queryByText("Resources")).not.toBeInTheDocument();
  expect(navigation.queryByRole("link", { name: "APIs", exact: true })).not.toBeInTheDocument();
  expect(navigation.queryByRole("link", { name: "Architecture", exact: true })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "APIs", exact: true })).toHaveAttribute("href", "/advanced-data-grid/documentation/api");
  expect(screen.getByRole("link", { name: "Architecture", exact: true })).toHaveAttribute("href", "/advanced-data-grid/documentation/architecture");
  expect(screen.getByRole("link", { name: "DataGrid UI home", exact: true })).toHaveAttribute("href", "/");
  const grid = within(navigation.getByRole("group", { name: "Advanced Data Grid" }));
  expect(grid.getByRole("link", { name: "Documentation" })).toHaveAttribute("aria-current", "location");
  expect(screen.queryByRole("link", { name: /Structure/ })).not.toBeInTheDocument();
});

test("opens navigation from the hamburger and closes it with Escape, returning focus", () => {
  renderWithApp(<p>Page contents</p>);
  const toggle = screen.getByRole("button", { name: "Navigation menu" });
  const navigation = screen.getByRole("navigation", { name: "Navigation" });
  expect(toggle).toHaveAttribute("aria-controls", navigation.id);
  expect(toggle).toHaveAttribute("aria-expanded", "false");

  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  const firstLink = within(navigation).getByRole("link", { name: "All products" });
  expect(firstLink).toHaveFocus();

  fireEvent.keyDown(firstLink, { key: "Escape" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(toggle).toHaveFocus();
});

test.each([
  ["/advanced-data-grid/showcase", "Advanced Data Grid", "Showcase", "Your data. A better point of view."],
  ["/dynamic-form/playground", "Dynamic Form", "Playground", "Your schema. Your experience."],
  ["/charts/components", "Charts", "Components", "One collection. Many perspectives."],
  ["/advanced-data-grid/documentation", "Advanced Data Grid", "Documentation", "Build with Advanced Data Grid."],
  ["/dynamic-form/documentation", "Dynamic Form", "Documentation", "Build with Dynamic Form."],
  ["/charts/documentation", "Charts", "Documentation", "Build with Charts."],
])("provides product context and an active section at %s", (path, name, section, heading) => {
  usePathname.mockReturnValue(path);
  renderWithApp(<p>Product contents</p>);
  expect(screen.getByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
  const group = within(screen.getByRole("group", { name }));
  expect(group.getByRole("link", { name: section })).toHaveAttribute("aria-current", "page");
  const sections = within(screen.getByRole("navigation", { name: "Product sections" }));
  expect(sections.getByRole("link", { name: section })).toHaveAttribute("aria-current", "page");
  expect(screen.getAllByRole("main")).toHaveLength(1);
  expect(screen.queryByRole("button", { name: "Configs" })).not.toBeInTheDocument();
});

test.each([
  [LegacyDemo, "/advanced-data-grid/showcase"],
  [LegacyShowcase, "/advanced-data-grid/playground"],
  [LegacyFeatures, "/advanced-data-grid/components"],
  [LegacyForms, "/dynamic-form/components"],
  [LegacyCharts, "/charts/components"],
  [LegacyPlayground, "/dynamic-form/playground"],
  [LegacyFormsPlayground, "/dynamic-form/playground"],
  [LegacyConfiguration, "/advanced-data-grid/documentation/configuration"],
  [LegacyApis, "/advanced-data-grid/documentation/api"],
  [LegacyArchitecture, "/advanced-data-grid/documentation/architecture"],
])("redirects an existing entry to its product destination", (Page, destination) => {
  Page();
  expect(redirect).toHaveBeenCalledWith(destination);
});

test("the header switches color mode and remembers it across remounts", () => {
  const first = renderWithApp(<p>Page contents</p>);
  const toggle = within(screen.getByRole("banner")).getByRole("switch", { name: "Dark mode" });
  expect(toggle).toBeChecked();
  expect(document.documentElement).toHaveAttribute("data-color-mode", "dark");
  fireEvent.click(toggle);
  expect(toggle).not.toBeChecked();
  expect(document.documentElement).toHaveAttribute("data-color-mode", "light");
  first.unmount();

  renderWithApp(<p>Page contents</p>);
  const restored = screen.getByRole("switch", { name: "Dark mode" });
  expect(restored).not.toBeChecked();
  expect(document.documentElement).toHaveAttribute("data-color-mode", "light");
  fireEvent.click(restored);
  expect(restored).toBeChecked();
  expect(document.documentElement).toHaveAttribute("data-color-mode", "dark");
});

test("the header defaults to dark independently of the system and retains an explicit light choice", () => {
  const media = new EventTarget();
  media.matches = false;
  vi.stubGlobal("matchMedia", () => media);
  renderWithApp(<p>Page contents</p>);
  const toggle = screen.getByRole("switch", { name: "Dark mode" });
  expect(toggle).toBeChecked();
  media.matches = true;
  fireEvent(media, new Event("change"));
  expect(toggle).toBeChecked();
  fireEvent.click(toggle);
  expect(toggle).not.toBeChecked();
  media.matches = false;
  fireEvent(media, new Event("change"));
  expect(toggle).not.toBeChecked();
  expect(document.documentElement).toHaveAttribute("data-color-mode", "light");
});

test("the switch still works when browser storage is unavailable", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const unavailable = () => { throw new Error("Storage unavailable"); };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(unavailable);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(unavailable);
  renderWithApp(<p>Page contents</p>);
  const toggle = screen.getByRole("switch", { name: "Dark mode" });
  expect(toggle).toBeChecked();
  fireEvent.click(toggle);
  expect(toggle).not.toBeChecked();
  expect(document.documentElement).toHaveAttribute("data-color-mode", "light");
  expect(warn).toHaveBeenCalledWith("Could not save the color mode.", expect.any(Error));
});

test("closes expanded navigation after following a link or clicking outside it", () => {
  renderWithApp(<p>Page contents</p>);
  const toggle = screen.getByRole("button", { name: "Navigation menu" });

  fireEvent.click(toggle);
  const link = within(screen.getByRole("group", { name: "Charts" })).getByRole("link", { name: "Documentation" });
  // jsdom cannot follow a link to another document.
  link.addEventListener("click", (event) => event.preventDefault(), { once: true });
  fireEvent.click(link);
  expect(toggle).toHaveAttribute("aria-expanded", "false");

  fireEvent.click(toggle);
  fireEvent.pointerDown(screen.getByRole("main"));
  expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("a standalone RecordsGrid keeps its configured filters and theme when shared Configs changes", async () => {
  vi.stubGlobal("fetch", vi.fn((url) => getSales(new Request(`http://localhost${url}`))));
  const config = { ...datasetConfigs.sales, appearance: { design: "inherit" },
    features: { ...datasetConfigs.sales.features, allowAdvancedFilters: true },
    pagination: { ...datasetConfigs.sales.pagination, defaultPageSize: 10, pageSizes: [10, 20, 50] } };
  renderWithApp(<RecordsGrid config={config} useSessionConfig={false} />);
  const table = await screen.findByRole("table", { name: "Sales report" });
  expect(screen.getByText("1-10 of 100 records")).toBeInTheDocument();
  expect(within(table).getByRole("checkbox", { name: "Select row ORD-1" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Configs" }));
  const panel = screen.getByRole("region", { name: "Live configuration" });
  fireEvent.click(within(panel).getByRole("checkbox", { name: "Allow advanced filters" }));
  fireEvent.change(within(panel).getByRole("combobox", { name: "Design" }), { target: { value: "dark" } });
  expect(screen.getByRole("button", { name: "Advanced filters" })).toBeVisible();
  expect(table.closest("[data-design]")).toHaveAttribute("data-design", "inherit");
  fireEvent.click(within(panel).getByRole("button", { name: "Close" }));

  expect(fetch).toHaveBeenCalledTimes(1);
});
