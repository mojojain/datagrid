import { fireEvent, screen, within } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { expect, test, vi } from "vitest";
import { renderWithApp } from "@/test-utils";
import ApisPage from "./advanced-data-grid/documentation/api/page.js";
import ArchitecturePage from "./advanced-data-grid/documentation/architecture/page.js";
import ConfigurationPage from "./advanced-data-grid/documentation/configuration/page.js";
import DocumentationLayout from "./advanced-data-grid/documentation/layout.js";
import GridDocumentation from "./advanced-data-grid/documentation/page.js";
import FormDocumentation from "./dynamic-form/documentation/page.js";
import ChartDocumentation from "./charts/documentation/page.js";
import ShowcasePage from "./advanced-data-grid/playground/page.js";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));

test.each([
  [GridDocumentation, "/advanced-data-grid/documentation", "Getting started", "Data Grid input behavior", "Render your first grid", "#quick-start"],
  [FormDocumentation, "/dynamic-form/documentation", "Dynamic Form guide", "Dynamic Form field properties", "Options, cascades and asynchronous checks", "#providers"],
  [ChartDocumentation, "/charts/documentation", "Charts guide", "Standalone chart display configuration", "Choose a compatible chart", "#compatibility"],
])("renders a product-specific guide with API reference content and section links", (Page, path, title, table, section, hash) => {
  usePathname.mockReturnValue(path);
  renderWithApp(<Page />);
  expect(screen.getByRole("heading", { name: title, exact: true })).toBeInTheDocument();
  expect(screen.getByRole("table", { name: table })).toBeInTheDocument();
  const contents = within(screen.getByRole("navigation", { name: "On this page" }));
  expect(contents.getByRole("link", { name: section })).toHaveAttribute("href", hash);
  expect(screen.queryByText("Resources")).not.toBeInTheDocument();
});

test("provides an active grid component catalog entry without dataset-only controls", () => {
  usePathname.mockReturnValue("/advanced-data-grid/components");
  renderWithApp(<p>Capability reference</p>);
  const group = within(screen.getByRole("group", { name: "Advanced Data Grid" }));
  expect(group.getByRole("link", { name: "Components" })).toHaveAttribute("href", "/advanced-data-grid/components");
  expect(group.getByRole("link", { name: "Components" })).toHaveAttribute("aria-current", "page");
  expect(screen.queryByLabelText("Demo API response")).not.toBeInTheDocument();
});

test("provides an active navigation entry for the grid feature showcase", () => {
  usePathname.mockReturnValue("/advanced-data-grid/playground");
  renderWithApp(<ShowcasePage />);
  const group = within(screen.getByRole("group", { name: "Advanced Data Grid" }));
  expect(group.getByRole("link", { name: "Playground" })).toHaveAttribute("href", "/advanced-data-grid/playground");
  expect(group.getByRole("link", { name: "Playground" })).toHaveAttribute("aria-current", "page");
  expect(screen.queryByLabelText("Demo API response")).not.toBeInTheDocument();
  const table = screen.getByRole("table", { name: "Market watch" });
  expect(within(table).getAllByRole("progressbar")).toHaveLength(10);
  expect(within(table).getByRole("img", { name: "Analyst rating: 5 out of 5" })).toBeInTheDocument();
  expect(within(table).getByText("+2.45%")).toBeInTheDocument();
  expect(within(table).getByRole("columnheader", { name: "Performance" })).toHaveAttribute("colspan", "3");
});

test("demonstrates expandable inventory details with sort-only child tables", () => {
  usePathname.mockReturnValue("/advanced-data-grid/playground");
  renderWithApp(<ShowcasePage />);
  const inventory = within(screen.getByRole("table", { name: "Inventory by warehouse" }));
  fireEvent.click(inventory.getByRole("button", { name: "Show details for row INV-100" }));
  const details = within(screen.getByRole("table", { name: "Warehouse stock for row INV-100" }));
  fireEvent.click(details.getByRole("button", { name: "Sort by Available" }));
  expect(details.getAllByRole("row")[1]).toHaveTextContent("Bristol");
  expect(details.queryByRole("checkbox")).not.toBeInTheDocument();
});

test("documents the Products contract without listing built-in demo endpoints", () => {
  usePathname.mockReturnValue("/advanced-data-grid/documentation/api");
  renderWithApp(<DocumentationLayout><ApisPage /></DocumentationLayout>);
  const navigation = within(screen.getByRole("navigation", { name: "Data Grid documentation" }));
  expect(navigation.getByRole("link", { name: "API reference" })).toHaveAttribute("aria-current", "page");
  const query = screen.getByRole("heading", { name: /Query rows: POST \/api\/products\/query/ }).closest("article");
  const samples = within(query).getAllByRole("figure");
  expect(JSON.parse(samples[0].querySelector("pre").textContent)).toMatchObject({
    page: 1, pageSize: 5, filters: { category: "Electronics" },
  });
  expect(JSON.parse(samples[1].querySelector("pre").textContent)).toMatchObject({
    rows: [{ sku: "SKU-50" }], total: 1,
  });
  expect(screen.getByRole("heading", { name: /Update one product: PATCH/ })).toBeVisible();
  expect(screen.getByRole("heading", { name: /Delete products: DELETE/ })).toBeVisible();
  expect(screen.queryByRole("heading", { name: "Built-in demo endpoints" })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Built-in demo endpoints" })).not.toBeInTheDocument();
  expect(screen.queryByText(/\/api\/sales/)).not.toBeInTheDocument();
});

test("explains the key config files and shows how the grid works after the folder tree", () => {
  usePathname.mockReturnValue("/advanced-data-grid/documentation/architecture");
  renderWithApp(<DocumentationLayout><ArchitecturePage /></DocumentationLayout>);
  const navigation = within(screen.getByRole("navigation", { name: "Data Grid documentation" }));
  expect(navigation.getByRole("link", { name: "Architecture" })).toHaveAttribute("aria-current", "page");
  const contents = within(screen.getByRole("navigation", { name: "On this page" }));
  expect(contents.getByRole("link", { name: "Folder structure" })).toHaveAttribute("href", "#folder-structure");
  expect(contents.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
    "#folder-structure", "#datagrid-flow",
  ]);
  expect(within(screen.getByRole("main")).getAllByRole("figure").map((figure) => figure.getAttribute("aria-labelledby"))).toEqual([
    "folder-tree-caption", "datagrid-flow-caption",
  ]);
  const tree = screen.getByRole("figure", { name: "Repository layout (selected files)" });
  expect(tree).toHaveTextContent("apps/");
  expect(tree).toHaveTextContent("packages/");
  expect(tree).toHaveTextContent("dynamic-form/");
  expect(tree).toHaveTextContent(/app\/.*Next\.js pages/);
  expect(tree).toHaveTextContent(/app\.js.*resolves dataset configs/);
  expect(tree).toHaveTextContent(/grid\.json.*Default grid options/);
  expect(tree).toHaveTextContent(/grid\.schema\.json.*validation/);
  expect(tree).toHaveTextContent(/demo-api\.json.*permissions/);
  expect(tree).toHaveTextContent(/grid-state\.js.*Reducer/);
  expect(tree).toHaveTextContent(/record-store\.js.*SQLite/);
  const diagram = within(screen.getByRole("figure", { name: "From configuration to visible rows" }));
  expect(diagram.getByRole("img", { name: /DataGrid reads in client or server mode/i })).toBeVisible();
  expect(diagram.getByText(/Client mode filters, sorts, and paginates locally/i)).toBeVisible();
});

test("links the configuration reference to the integration guides", () => {
  usePathname.mockReturnValue("/advanced-data-grid/documentation/configuration");
  renderWithApp(<ConfigurationPage />);
  const integration = screen.getByRole("heading", { name: "Using the grid with your data" }).closest("section");
  expect(within(integration).getByRole("link", { name: "APIs" })).toHaveAttribute("href", "/advanced-data-grid/documentation/api");
  expect(within(integration).getByRole("link", { name: "Architecture" })).toHaveAttribute("href", "/advanced-data-grid/documentation/architecture");
  expect(integration).toHaveTextContent(/features\.syncUrl/);
});
