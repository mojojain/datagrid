import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import DemoPage from "./DemoPage.jsx";
import "@/app/globals.css";

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>,
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

test("tab keyboard navigation activates the matching panel and excludes hidden grids from focus order", async () => {
  await page.viewport(1200, 1000);
  render(<DemoPage />);
  const employee = screen.getByRole("tab", { name: "Employee Management" });
  employee.focus();
  await userEvent.keyboard("{ArrowRight}");
  const project = screen.getByRole("tab", { name: "Project Management" });
  expect(project).toHaveFocus();
  expect(project).toHaveAttribute("aria-selected", "true");
  expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
  expect(screen.getByRole("table", { name: "Project Management" })).toBeInTheDocument();
  await userEvent.keyboard("{Tab}");
  expect(screen.getByRole("button", { name: "Reset demo" })).toHaveFocus();
  project.focus();
  await userEvent.keyboard("{End}");
  expect(screen.getByRole("tab", { name: "Stock Ticker" })).toHaveFocus();
  await userEvent.keyboard("{ArrowRight}");
  expect(employee).toHaveFocus();
  await userEvent.keyboard("{ArrowLeft}");
  expect(screen.getByRole("tab", { name: "Stock Ticker" })).toHaveFocus();
  await userEvent.keyboard("{Home}");
  expect(employee).toHaveFocus();
  expect(employee).toHaveAttribute("aria-selected", "true");
});

test("each grid remains reachable and contained on a phone without an RTL selector", async () => {
  await page.viewport(320, 900);
  render(<DemoPage />);
  const root = screen.getByRole("main").parentElement;
  for (const name of ["Employee Management", "Project Management", "Stock Ticker"]) {
    fireEvent.click(screen.getByRole("tab", { name }));
    expect(screen.getByRole("tabpanel", { name })).toBeInTheDocument();
    expect(screen.getByRole("table", { name })).toBeInTheDocument();
    expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth + 1);
    expect(screen.queryByRole("combobox", { name: "Direction" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
    expect(screen.getByRole("searchbox", { name: "Search all columns" })).toBeVisible();
    expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth + 1);
  }
});

test.each([
  [320, "light"], [768, "light"], [1440, "light"],
  [320, "dark"], [768, "dark"], [1440, "dark"],
])("the %dpx %s demo contains horizontal scrolling inside the grid and column strip", async (width, mode) => {
  await page.viewport(width, 1000);
  render(<div style={{ colorScheme: mode, fontFamily: "Arial" }}><DemoPage /></div>);
  fireEvent.click(screen.getByRole("tab", { name: "Stock Ticker" }));
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  const root = screen.getByRole("main").parentElement;
  expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth + 1);
  const table = screen.getByRole("table", { name: "Stock Ticker" });
  const scroller = table.parentElement;
  expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
  const symbol = screen.getByRole("button", { name: "Sort by Symbol", exact: true }).closest("th");
  const before = symbol.getBoundingClientRect().x;
  scroller.scrollLeft = 250;
  await expect.poll(() => scroller.scrollLeft).toBe(250);
  expect(symbol.getBoundingClientRect().x).toBeCloseTo(before, 0);
  const strip = screen.getByRole("group", { name: "Visible demo columns" });
  if (strip.scrollWidth > strip.clientWidth) {
    const offset = Math.min(200, strip.scrollWidth - strip.clientWidth);
    strip.scrollLeft = offset;
    await expect.poll(() => strip.scrollLeft).toBe(offset);
  }
  const frame = screen.getByRole("region", { name: "Stock Ticker demo" });
  for (const name of ["Design", "Search mode", "Group loaded rows by"]) {
    const select = within(frame).getByRole("combobox", { name, exact: true });
    expect(select.getBoundingClientRect().right, select.labels?.[0]?.textContent)
      .toBeLessThanOrEqual(root.getBoundingClientRect().right + 1);
  }
});

test("native grouping and keyboard reset keep focus on the new reset control", async () => {
  await page.viewport(1200, 1000);
  render(<DemoPage />);
  fireEvent.click(screen.getByRole("tab", { name: "Stock Ticker" }));
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  const group = screen.getByRole("combobox", { name: "Group loaded rows by" });
  group.focus();
  await userEvent.selectOptions(group, "sector");
  expect(screen.getByRole("button", { name: "Sector: Technology (4)" })).toBeInTheDocument();
  const reset = screen.getByRole("button", { name: "Reset demo" });
  reset.focus();
  await userEvent.keyboard("{Enter}");
  expect(screen.getByRole("button", { name: "Reset demo" })).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  expect(screen.getByRole("combobox", { name: "Group loaded rows by" })).toHaveValue("");
  fireEvent.click(screen.getByRole("button", { name: "Hide Price column" }));
  expect(screen.queryByRole("button", { name: "Sort by Price" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Show Price column" }));
  expect(screen.getByRole("button", { name: "Sort by Price" })).toBeInTheDocument();
});
