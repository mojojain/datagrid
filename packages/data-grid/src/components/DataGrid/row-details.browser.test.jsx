import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import DataGrid from "../../integrations/charts.jsx";
import "@/app/globals.css";

afterEach(cleanup);

test("keyboard expansion keeps details inside the scroller and separate from the sticky parent header", async () => {
  await page.viewport(1000, 800);
  const columns = Array.from({ length: 7 }, (_, index) => ({
    id: `c${index}`, field: `c${index}`, header: `Column ${index}`,
    ...(index === 0 ? { pinned: "left" } : {}),
  }));
  const children = Array.from({ length: 20 }, (_, id) => ({
    id, ...Object.fromEntries(columns.map((column) => [column.field, `${column.id}-${id}`])),
  }));
  render(<div style={{ width: 700 }}>
    <DataGrid columns={columns} config={{ rowId: "id", rowDetails: { field: "items", rowId: "id", columns } }}
      rows={children.map((record) => ({ ...record, items: children }))} title="Inventory" />
  </div>);
  const toggle = screen.getByRole("button", { name: "Show details for row 0" });
  toggle.focus();
  await userEvent.keyboard("{Enter}");
  const child = screen.getByRole("table", { name: "Details for row 0" });
  const panel = screen.getByRole("region", { name: "Details for row 0", exact: true });
  const parentScroller = screen.getByRole("table", { name: "Inventory", exact: true }).parentElement;
  const parentHeader = parentScroller.querySelector("thead");
  const parentTop = parentHeader.getBoundingClientRect().top;
  const childTop = child.querySelector("thead").getBoundingClientRect().top;
  parentScroller.scrollLeft = 300;
  parentScroller.scrollTop = 100;
  await expect.poll(() => parentScroller.scrollLeft).toBe(300);
  await expect.poll(() => parentScroller.scrollTop).toBe(100);
  expect(panel.getBoundingClientRect().left).toBeGreaterThanOrEqual(parentScroller.getBoundingClientRect().left - 1);
  expect(panel.getBoundingClientRect().right).toBeLessThanOrEqual(parentScroller.getBoundingClientRect().right + 1);
  expect(parentHeader.getBoundingClientRect().top).toBeCloseTo(parentTop, 0);
  expect(child.querySelector("thead").getBoundingClientRect().top).toBeCloseTo(childTop - 100, 0);
  const childScroller = child.parentElement;
  childScroller.scrollLeft = 100;
  await expect.poll(() => childScroller.scrollLeft).toBeGreaterThan(0);
  expect(parentScroller.scrollLeft).toBe(300);
  expect(within(child).getByRole("button", { name: "Sort by Column 1" })).toBeInTheDocument();
});
