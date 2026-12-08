
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";
import AddRecordDrawer from "@datagrid/dynamic-form/drawer";
import DemoApiSelect from "@/components/DemoApiSelect/DemoApiSelect";
import shellStyles from "@/components/AppShell/AppShell.module.css";
import config from "../../schema/grid.js";
import defaultColumns from "../../schema/default-columns.js";
import "@/app/globals.css";
import DataGrid from "../../integrations/charts.jsx";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
});

function renderGrid({ showDemo = false } = {}) {
  render(
    <div className={shellStyles.shell}>
      <header className={shellStyles.header} aria-label="Application">
        <h1>Data Grid</h1>
        {showDemo && <DemoApiSelect value="success" onChange={vi.fn()} />}
      </header>
      <nav className={shellStyles.sidebar} aria-label="Templates" />
      <div className={shellStyles.workspace}>
        <main className={shellStyles.main}>
          <DataGrid config={config} columns={defaultColumns}
            rows={Array.from({ length: 100 }, (_, index) => ({ id: index + 1, name: `Record ${index + 1}` }))}
            columnSettingsKey="scrolling-test"
            addLabel="Add record"
            renderAddForm={({ onClose }) => (
              <AddRecordDrawer config={{ rowId: config.rowId, columns: defaultColumns }} columns={defaultColumns}
                onCreate={vi.fn()} onClose={onClose} />
            )} />
        </main>
      </div>
    </div>,
  );
  const table = screen.getByRole("table").parentElement;
  return {
    main: screen.getByRole("main"),
    table,
    openPanel(name = "Add record") {
      const trigger = screen.getByRole("button", { name, exact: true });
      trigger.focus({ preventScroll: true });
      fireEvent.click(trigger);
      return screen.getByRole("region", { name, exact: true });
    },
  };
}

test("native select arrows share the Advanced filters right inset", async () => {
  await page.viewport(1440, 900);
  renderGrid({ showDemo: true });
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  const filters = screen.getByRole("button", { name: "Advanced filters" });
  const rightInset = (control, arrow) => (
    control.getBoundingClientRect().right - arrow.getBoundingClientRect().right
    - parseFloat(getComputedStyle(control).borderRightWidth)
  );
  const expectedInset = rightInset(filters, filters.firstElementChild);
  for (const name of ["Design", "Demo API response", "Rows per page"]) {
    const select = screen.getByRole("combobox", { name, exact: true });
    expect(getComputedStyle(select).appearance).toBe("none");
    const arrow = select.nextElementSibling;
    expect(arrow).not.toBeNull();
    expect(rightInset(select, arrow)).toBeCloseTo(expectedInset);
    expect(parseFloat(getComputedStyle(select).paddingRight)).toBeGreaterThan(expectedInset + arrow.getBoundingClientRect().width);
  }
});

test("rows fade in as they enter the table viewport", async () => {
  await page.viewport(1200, 640);
  await commands.emulateReducedMotion("no-preference");
  const { table } = renderGrid();
  const row = screen.getByRole("row", { name: /\bRecord 10\b/ });
  const opacity = () => Number(getComputedStyle(row).opacity);
  expect(row.getBoundingClientRect().top).toBeGreaterThan(table.getBoundingClientRect().bottom);
  await expect.poll(opacity).toBeLessThan(1);
  const box = table.getBoundingClientRect();
  await commands.wheel(box.left + 100, box.top + 100, 800);
  await expect.poll(opacity).toBe(1);
});

test("rows stay fully opaque with reduced motion enabled", async () => {
  await page.viewport(1200, 640);
  await commands.emulateReducedMotion("reduce");
  try {
    const { table } = renderGrid();
    const row = screen.getByRole("row", { name: /\bRecord 10\b/ });
    expect(row.getBoundingClientRect().top).toBeGreaterThan(table.getBoundingClientRect().bottom);
    expect(getComputedStyle(row).opacity).toBe("1");
    const box = table.getBoundingClientRect();
    await commands.wheel(box.left + 100, box.top + 100, 800);
    await expect.poll(() => table.scrollTop).toBeGreaterThan(0);
    expect(getComputedStyle(row).opacity).toBe("1");
  } finally {
    await commands.emulateReducedMotion("no-preference");
  }
});

test.each([
  [768, "Add record"],
  [1440, "Column Settings"],
])("at %dpx, %s reduces grid contrast until the panel closes", async (width, name) => {
  await page.viewport(width, 800);
  const { table, openPanel } = renderGrid();
  const grid = table.parentElement;
  expect(getComputedStyle(grid).filter).toBe("none");
  const panel = openPanel(name);
  expect(getComputedStyle(grid).filter).toBe("contrast(0.5)");
  expect(getComputedStyle(panel).filter).toBe("none");
  expect(getComputedStyle(table).overflow).toBe("hidden");
  fireEvent.click(within(panel).getByRole("button", { name: "Close" }));
  expect(getComputedStyle(grid).filter).toBe("none");
  expect(getComputedStyle(table).overflow).toBe("auto");
});

test("at 768px, only the panel scrolls until it is closed", async () => {
  await page.viewport(768, 700);
  const { main, table, openPanel } = renderGrid();
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  main.scrollTop = 16;
  table.scrollLeft = 80;
  const initialBox = table.getBoundingClientRect();
  await commands.wheel(initialBox.left + 100, initialBox.top + 80, 80);
  await expect.poll(() => table.scrollTop).toBeGreaterThan(0);
  const before = { main: main.scrollTop, top: table.scrollTop, left: table.scrollLeft };
  expect(before.main).toBeGreaterThan(0);
  expect(before.left).toBeGreaterThan(0);

  const panel = openPanel();
  const box = table.getBoundingClientRect();
  const workspace = main.getBoundingClientRect();
  await commands.wheel(box.left + 100, box.top + 80, 120);
  await commands.wheel(box.left + 100, box.top + 80, 0, 120);
  await commands.wheel(workspace.left + 8, workspace.top + 100, 200);

  const field = within(panel).getByLabelText("Name");
  const initialFieldTop = field.getBoundingClientRect().top;
  const panelBox = panel.getBoundingClientRect();
  await commands.wheel(panelBox.left + 100, panelBox.top + 120, 180);
  await expect.poll(() => field.getBoundingClientRect().top).toBeLessThan(initialFieldTop);
  expect(main.scrollTop).toBe(before.main);
  expect(table.scrollTop).toBe(before.top);
  expect(table.scrollLeft).toBe(before.left);

  fireEvent.click(within(panel).getByRole("button", { name: "Close" }));
  expect(main.scrollTop).toBe(before.main);
  expect(table.scrollTop).toBe(before.top);
  expect(table.scrollLeft).toBe(before.left);
  const closedBox = table.getBoundingClientRect();
  await commands.wheel(closedBox.left + 100, closedBox.top + 80, 100);
  await expect.poll(() => table.scrollTop).toBeGreaterThan(before.top);
  await commands.wheel(workspace.left + 8, workspace.top + 100, -200);
  await expect.poll(() => main.scrollTop).toBeLessThan(before.main);
});

test.each([800, 240])("at 768 x %d, the panel fills the available workspace", async (height) => {
  await page.viewport(768, height);
  const { main, openPanel } = renderGrid();
  const panel = openPanel();
  const workspace = main.getBoundingClientRect();
  const { paddingTop, paddingBottom } = getComputedStyle(main);
  const panelBox = panel.getBoundingClientRect();
  expect(Math.abs(panelBox.top - (workspace.top + parseFloat(paddingTop)))).toBeLessThanOrEqual(1);
  expect(Math.abs(panelBox.bottom - (workspace.bottom - parseFloat(paddingBottom)))).toBeLessThanOrEqual(1);
  const create = within(panel).getByRole("button", { name: "Create" });
  expect(create.getBoundingClientRect().bottom).toBeGreaterThan(panelBox.bottom);
  await commands.wheel(panelBox.left + 100, panelBox.top + 90, 1500);
  await expect.poll(() => create.getBoundingClientRect().bottom)
    .toBeLessThanOrEqual(panelBox.bottom);
  expect(within(panel).getByRole("button", { name: "Close" }).getBoundingClientRect().top)
    .toBeGreaterThanOrEqual(panelBox.top);
});

test("the open panel receives keyboard scrolling and Escape restores trigger focus", async () => {
  await page.viewport(768, 800);
  const { main, table, openPanel } = renderGrid();
  const panel = openPanel();
  const create = within(panel).getByRole("button", { name: "Create" });
  const initialTop = create.getBoundingClientRect().top;
  await expect.poll(() => document.activeElement).toBe(panel);
  await userEvent.keyboard("{PageDown}");
  await expect.poll(() => create.getBoundingClientRect().top).toBeLessThan(initialTop);
  expect(main.scrollTop).toBe(0);
  expect(table.scrollTop).toBe(0);
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("button", { name: "Add record", exact: true })).toHaveFocus();
  expect(screen.queryByRole("region", { name: "Add record", exact: true })).toBeNull();
});

test("narrow grids show the full-width panel and preserve its draft on resize", async () => {
  await page.viewport(600, 800);
  const { main, table, openPanel } = renderGrid();
  const panel = openPanel();
  await expect.poll(() => table.getBoundingClientRect().width).toBe(0);
  expect(panel.getBoundingClientRect().width).toBeGreaterThan(main.clientWidth - 40);
  fireEvent.change(within(panel).getByLabelText("Name"), { target: { value: "Draft record" } });
  await page.viewport(768, 800);
  await expect.poll(() => table.getBoundingClientRect().width).toBeGreaterThan(0);
  expect(within(panel).getByLabelText("Name").value).toBe("Draft record");
  fireEvent.click(within(panel).getByRole("button", { name: "Close" }));
  await expect.element(page.getByRole("table")).toBeVisible();
  expect(screen.queryByRole("region", { name: "Add record", exact: true })).toBeNull();
});
