import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { renderWithApp } from "@/test-utils";
import ConfigurationPage from "./configuration/page.js";
import RecordsGrid from "@/components/RecordsGrid/RecordsGrid";
import { datasetConfigs } from "@/configs/app";
import { GET as getSales } from "./api/sales/route.js";

vi.mock("next/navigation", () => ({ usePathname: () => "/configuration" }));
afterEach(() => vi.unstubAllGlobals());

test("links to retained demos and guides without links to deleted dataset pages", () => {
  renderWithApp(<ConfigurationPage />);
  const navigation = within(screen.getByRole("navigation", { name: "Navigation" }));
  for (const [label, route] of [["Live demo", "demo"], ["Grid showcase", "showcase"], ["Features", "features"],
    ["Documentation", "configuration"], ["APIs", "apis"], ["Architecture", "architecture"]]) {
    expect(navigation.getByRole("link", { name: label, exact: true })).toHaveAttribute("href", `/${route}`);
  }
  for (const label of ["Default", "Employees", "Sales", "Products", "Blogs"]) {
    expect(navigation.queryByRole("link", { name: label, exact: true })).not.toBeInTheDocument();
  }
  expect(screen.getByRole("link", { name: "Documentation" })).toHaveAttribute("href", "/configuration");
  expect(screen.getByRole("link", { name: "APIs", exact: true })).toHaveAttribute("href", "/apis");
  expect(screen.getByRole("link", { name: "Architecture", exact: true })).toHaveAttribute("href", "/architecture");
  expect(screen.getByRole("link", { name: "DataGrid home", exact: true })).toHaveAttribute("href", "/");
  expect(navigation.getByRole("link", { name: "Documentation", exact: true })).toHaveAttribute("aria-current", "page");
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
  const firstLink = within(navigation).getByRole("link", { name: "Live demo" });
  expect(firstLink).toHaveFocus();

  fireEvent.keyDown(firstLink, { key: "Escape" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(toggle).toHaveFocus();
});

test("the header switches color mode and remembers it across remounts", () => {
  const first = renderWithApp(<p>Page contents</p>);
  const toggle = within(screen.getByRole("banner")).getByRole("switch", { name: "Dark mode" });
  expect(toggle).not.toBeChecked();
  fireEvent.click(toggle);
  expect(toggle).toBeChecked();
  expect(document.documentElement).toHaveAttribute("data-color-mode", "dark");
  first.unmount();

  renderWithApp(<p>Page contents</p>);
  const restored = screen.getByRole("switch", { name: "Dark mode" });
  expect(restored).toBeChecked();
  expect(document.documentElement).toHaveAttribute("data-color-mode", "dark");
  fireEvent.click(restored);
  expect(restored).not.toBeChecked();
  expect(document.documentElement).toHaveAttribute("data-color-mode", "light");
});

test("the header follows the system until a color mode is chosen", () => {
  const media = new EventTarget();
  media.matches = true;
  vi.stubGlobal("matchMedia", () => media);
  renderWithApp(<p>Page contents</p>);
  const toggle = screen.getByRole("switch", { name: "Dark mode" });
  expect(toggle).toBeChecked();
  media.matches = false;
  fireEvent(media, new Event("change"));
  expect(toggle).not.toBeChecked();
  fireEvent.click(toggle);
  fireEvent(media, new Event("change"));
  expect(toggle).toBeChecked();
});

test("the switch still works when browser storage is unavailable", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const unavailable = () => { throw new Error("Storage unavailable"); };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(unavailable);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(unavailable);
  renderWithApp(<p>Page contents</p>);
  const toggle = screen.getByRole("switch", { name: "Dark mode" });
  fireEvent.click(toggle);
  expect(toggle).toBeChecked();
  expect(document.documentElement).toHaveAttribute("data-color-mode", "dark");
  expect(warn).toHaveBeenCalledWith("Could not save the color mode.", expect.any(Error));
});

test("closes expanded navigation after following a link or clicking outside it", () => {
  renderWithApp(<p>Page contents</p>);
  const toggle = screen.getByRole("button", { name: "Navigation menu" });

  fireEvent.click(toggle);
  const link = screen.getByRole("link", { name: "APIs", exact: true });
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
