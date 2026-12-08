import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import FeaturesPage from "./FeaturesPage.jsx";
import shellStyles from "@/components/AppShell/AppShell.module.css";
import "@/app/globals.css";

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>,
}));

afterEach(cleanup);

function renderPage(mode = "light") {
  render(<div className={shellStyles.shell} style={{ colorScheme: mode, fontFamily: "Arial" }}>
    <header className={shellStyles.header}><h1>Data Grid</h1></header>
    <nav className={shellStyles.sidebar} aria-label="Datasets" />
    <div className={shellStyles.workspace}>
      <main className={shellStyles.main}><FeaturesPage /></main>
    </div>
  </div>);
}

test.each([
  [320, "light"], [768, "light"], [1440, "light"],
  [320, "dark"], [768, "dark"], [1440, "dark"],
])("at %dpx in %s mode, the complete catalog and badges fit without horizontal overflow", async (width, mode) => {
  await page.viewport(width, 900);
  renderPage(mode);
  const main = screen.getByRole("main");
  expect(main.scrollWidth).toBeLessThanOrEqual(main.clientWidth + 1);
  const rows = screen.getAllByRole("rowheader");
  for (const header of rows) {
    const row = header.closest("tr");
    const status = within(row).getByText(/^(Available|Partial|Not available)$/);
    const statusBox = status.getBoundingClientRect();
    const rowBox = row.getBoundingClientRect();
    expect(statusBox.left).toBeGreaterThanOrEqual(rowBox.left);
    expect(statusBox.right).toBeLessThanOrEqual(rowBox.right + 1);
  }
  const search = screen.getByRole("searchbox", { name: "Search capabilities" });
  expect(search.getBoundingClientRect().right).toBeLessThanOrEqual(main.getBoundingClientRect().right);
});

test("supports searching, selecting a support filter and resetting with only the keyboard", async () => {
  await page.viewport(1200, 900);
  renderPage();
  const count = screen.getAllByRole("rowheader").length;
  const search = screen.getByRole("searchbox", { name: "Search capabilities" });
  search.focus();
  await userEvent.keyboard("pivot");
  expect(screen.getAllByRole("rowheader")).toHaveLength(4);
  const unavailable = screen.getByRole("button", { name: "Not available", exact: true });
  unavailable.focus();
  await userEvent.keyboard("{Enter}");
  expect(unavailable).toHaveAttribute("aria-pressed", "true");
  const clear = screen.getByRole("button", { name: "Clear filters" });
  clear.focus();
  await userEvent.keyboard("{Enter}");
  expect(search).toHaveValue("");
  expect(screen.getAllByRole("rowheader")).toHaveLength(count);
});
