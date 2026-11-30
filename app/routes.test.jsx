import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { renderWithApp } from "@/test-utils";
import SalesPage from "./sales/page";
import { GET as getSales } from "./api/sales/route";

vi.mock("next/navigation", () => ({ usePathname: () => "/sales" }));
afterEach(() => vi.unstubAllGlobals());

test("links to each dataset and to the configuration, API, and architecture guides", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ sales: [] }) }));
  renderWithApp(<SalesPage />);
  await screen.findByRole("table", { name: "Sales report" });

  for (const [label, route] of [["Default", "default"], ["Employees", "employees"], ["Sales", "sales"], ["Products", "products"], ["Blogs", "blogs"]]) {
    expect(screen.getByRole("link", { name: label, exact: true })).toHaveAttribute("href", `/${route}`);
  }
  expect(screen.getByRole("link", { name: "Documentation" })).toHaveAttribute("href", "/configuration");
  expect(screen.getByRole("link", { name: "APIs", exact: true })).toHaveAttribute("href", "/apis");
  expect(screen.getByRole("link", { name: "Architecture", exact: true })).toHaveAttribute("href", "/architecture");
  expect(screen.getByRole("link", { name: "Sales", exact: true })).toHaveAttribute("aria-current", "page");
  expect(screen.queryByRole("link", { name: /Structure/ })).not.toBeInTheDocument();
});

test("opens navigation from the hamburger and closes it with Escape, returning focus", () => {
  renderWithApp(<p>Page contents</p>);
  const toggle = screen.getByRole("button", { name: "Navigation menu" });
  const navigation = screen.getByRole("navigation", { name: "Datasets" });
  expect(toggle).toHaveAttribute("aria-controls", navigation.id);
  expect(toggle).toHaveAttribute("aria-expanded", "false");

  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  const firstLink = within(navigation).getByRole("link", { name: "Default" });
  expect(firstLink).toHaveFocus();

  fireEvent.keyDown(firstLink, { key: "Escape" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(toggle).toHaveFocus();
});

test("closes expanded navigation after following a link or clicking outside it", () => {
  renderWithApp(<p>Page contents</p>);
  const toggle = screen.getByRole("button", { name: "Navigation menu" });

  fireEvent.click(toggle);
  const link = screen.getByRole("link", { name: "Sales", exact: true });
  // jsdom cannot follow a link to another document.
  link.addEventListener("click", (event) => event.preventDefault(), { once: true });
  fireEvent.click(link);
  expect(toggle).toHaveAttribute("aria-expanded", "false");

  fireEvent.click(toggle);
  fireEvent.pointerDown(screen.getByRole("main"));
  expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("Sales keeps its own filters and theme when shared Configs changes", async () => {
  vi.stubGlobal("fetch", vi.fn((url) => getSales(new Request(`http://localhost${url}`))));
  renderWithApp(<SalesPage />);
  const table = await screen.findByRole("table", { name: "Sales report" });
  expect(screen.getByText("1-10 of 100 records")).toBeInTheDocument();
  expect(within(table).getByRole("checkbox", { name: "Select row ORD-1" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Configs" }));
  const panel = screen.getByRole("region", { name: "Live configuration" });
  fireEvent.click(within(panel).getByRole("checkbox", { name: "Allow advanced filters" }));
  fireEvent.change(within(panel).getByRole("combobox", { name: "Design" }), { target: { value: "plum" } });
  expect(screen.getByRole("button", { name: "Advanced filters" })).toBeVisible();
  expect(table.closest("[data-design]")).toHaveAttribute("data-design", "classic");
  fireEvent.click(within(panel).getByRole("button", { name: "Close" }));

  fireEvent.change(screen.getByRole("combobox", { name: "Design" }), { target: { value: "graphite" } });
  expect(table.closest("[data-design]")).toHaveAttribute("data-design", "graphite");
  expect(fetch).toHaveBeenCalledTimes(1);
});
