import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import HomePage from "./HomePage.jsx";
import "@/app/globals.css";

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>,
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

test("the default website uses dark Employee Management surfaces and the lime primary accent", async () => {
  await page.viewport(1440, 900);
  render(<HomePage />);
  const landing = screen.getByRole("main").parentElement;
  const action = screen.getByRole("link", { name: "Explore the products" });
  expect(screen.getByRole("switch", { name: "Dark mode" })).toBeChecked();
  expect(getComputedStyle(document.documentElement).colorScheme).toBe("dark");
  expect(getComputedStyle(landing).backgroundColor).toBe("rgb(11, 18, 23)");
  const preview = screen.getByRole("region", { name: "Interactive grid preview" });
  expect(getComputedStyle(preview.parentElement).backgroundColor).toBe("rgb(16, 25, 31)");
  expect(getComputedStyle(action).backgroundColor).toBe("rgb(196, 241, 104)");
  expect(getComputedStyle(action).color).toBe("rgb(22, 34, 7)");
  const catalog = within(screen.getByRole("region", { name: "Great on their own. Better together." }));
  const colors = ["Advanced Data Grid", "Dynamic Form", "Charts"].map((name) => {
    const card = within(catalog.getByRole("heading", { name, exact: true }).closest("article"));
    return getComputedStyle(card.getByRole("link", { name: "Explore showcase" })).color;
  });
  expect(new Set(colors).size).toBe(3);
});

test("product tabs select a full-width preview and support keyboard focus", async () => {
  await page.viewport(390, 844);
  render(<HomePage />);
  const tabs = within(screen.getByRole("tablist", { name: "Interactive product previews" }));
  await userEvent.click(tabs.getByRole("tab", { name: "Charts" }));
  const charts = screen.getByRole("tabpanel", { name: "Charts" });
  expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
  expect(charts.getBoundingClientRect().width).toBeGreaterThanOrEqual(charts.parentElement.clientWidth - 1);
  expect(getComputedStyle(charts).filter).toBe("none");
  await userEvent.keyboard("{Home}");
  expect(tabs.getByRole("tab", { name: "Data Grid" })).toHaveFocus();
  expect(screen.getByRole("tabpanel", { name: "Data Grid" })).toBeVisible();
});

test.each([
  [320, "light"], [768, "light"], [1440, "light"],
  [320, "dark"], [768, "dark"], [1440, "dark"],
])("at %dpx in %s mode the homepage fits, and only the preview table scrolls horizontally", async (width, mode) => {
  await page.viewport(width, 900);
  render(<div style={{ colorScheme: mode, fontFamily: "Arial" }}><HomePage /></div>);
  const landing = screen.getByRole("main").parentElement;
  expect(landing.scrollWidth).toBeLessThanOrEqual(landing.clientWidth + 1);
  const tabs = within(screen.getByRole("tablist", { name: "Interactive product previews" }));
  expect(tabs.getAllByRole("tab")).toHaveLength(3);
  expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
  const panel = screen.getByRole("tabpanel", { name: "Data Grid" });
  expect(panel.getBoundingClientRect().width).toBeGreaterThanOrEqual(panel.parentElement.clientWidth - 1);
  expect(getComputedStyle(panel).filter).toBe("none");
  const preview = screen.getByRole("region", { name: "Preview table, scroll horizontally to explore all columns" });
  if (width === 320) {
    expect(preview.scrollWidth).toBeGreaterThan(preview.clientWidth);
    preview.scrollLeft = 100;
    await expect.poll(() => preview.scrollLeft).toBe(100);
    expect(landing.scrollLeft).toBe(0);
  }
  landing.scrollTop = 500;
  await expect.poll(() => landing.scrollTop).toBe(500);
  expect(screen.getByRole("banner").getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
  const heading = screen.getByRole("heading", { name: /Better interfaces.*From data to decisions/ });
  expect(heading.getBoundingClientRect().right).toBeLessThanOrEqual(landing.getBoundingClientRect().right);
  const credit = screen.getByRole("region", { name: "Manoj Jain" });
  expect(credit.scrollWidth).toBeLessThanOrEqual(credit.clientWidth + 1);
  const signature = within(credit).getByRole("heading", { name: "Manoj Jain" });
  expect(signature.getBoundingClientRect().right).toBeLessThanOrEqual(credit.getBoundingClientRect().right);
});

test("the mobile menu supports keyboard opening, focus management and Escape", async () => {
  await page.viewport(390, 844);
  render(<HomePage />);
  const toggle = screen.getByRole("button", { name: "Open navigation" });
  expect(screen.queryByRole("navigation", { name: "Primary" })).toBeNull();
  toggle.focus();
  await userEvent.keyboard("{Enter}");
  expect(screen.getByRole("navigation", { name: "Primary" })).toBeInTheDocument();
  await expect.poll(() => document.activeElement?.textContent).toBe("Data Grid");
  await userEvent.keyboard("{Escape}");
  expect(toggle).toHaveFocus();
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("navigation", { name: "Primary" })).toBeNull();
});
