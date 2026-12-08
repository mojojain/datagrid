import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import DataGrid from "../../integrations/charts.jsx";
import "@/app/globals.css";

afterEach(cleanup);

test("pin selectors leave enough room for the full selected label in the column panel", async () => {
  await page.viewport(1000, 800);
  render(<div style={{ width: 900, fontFamily: "Arial", fontSize: 16 }}>
    <DataGrid columns={[{ id: "name", field: "name", header: "Long company name" }]}
      rows={[{ id: 1, name: "Acme" }]} columnSettingsKey="pin-label-layout" />
  </div>);
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  const select = screen.getByRole("combobox", { name: "Pin Long company name" });
  const style = getComputedStyle(select);
  const context = document.createElement("canvas").getContext("2d");
  context.font = style.font;
  const textWidth = context.measureText(select.selectedOptions[0].textContent).width;
  expect(select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)).toBeGreaterThanOrEqual(textWidth);
});

test("left/right pins and both header rows stay aligned after horizontal and vertical scrolling", async () => {
  await page.viewport(1000, 800);
  const columns = Array.from({ length: 7 }, (_, index) => ({
    id: `c${index}`, field: `c${index}`, header: `Column ${index}`, width: 250, group: "Values",
    ...(index < 2 ? { pinned: "left" } : index > 4 ? { pinned: "right" } : {}),
  }));
  render(<div style={{ width: 900 }}>
    <DataGrid columns={columns} features={{ allowSelection: false }}
      rows={Array.from({ length: 20 }, (_, id) => ({
        id, ...Object.fromEntries(columns.map((column) => [column.field, `${column.id}-${id}`])),
      }))} initialPageSize={20} />
  </div>);
  const table = screen.getByRole("table").parentElement;
  const left = screen.getByRole("cell", { name: "c0-0", exact: true });
  const secondLeft = screen.getByRole("cell", { name: "c1-0", exact: true });
  const right = screen.getByRole("cell", { name: "c6-0", exact: true });
  const secondRight = screen.getByRole("cell", { name: "c5-0", exact: true });
  const header = screen.getByRole("columnheader", { name: "Column 0", exact: true });
  const groups = screen.getAllByRole("columnheader", { name: "Values", exact: true });
  const start = [left, secondLeft, right, secondRight].map((cell) => cell.getBoundingClientRect().x);
  const headerTop = header.getBoundingClientRect().top;
  table.scrollLeft = 400;
  await expect.poll(() => table.scrollLeft).toBe(400);
  [left, secondLeft, right, secondRight].forEach((cell, index) => {
    expect(cell.getBoundingClientRect().x).toBeCloseTo(start[index], 0);
  });
  expect(secondLeft.getBoundingClientRect().left).toBeCloseTo(left.getBoundingClientRect().right, 0);
  expect(secondRight.getBoundingClientRect().right).toBeCloseTo(right.getBoundingClientRect().left, 0);
  table.scrollTop = 200;
  await expect.poll(() => table.scrollTop).toBe(200);
  expect(header.getBoundingClientRect().top).toBeCloseTo(headerTop, 0);
  expect(header.getBoundingClientRect().top).toBeGreaterThanOrEqual(groups[0].getBoundingClientRect().bottom - 1);
});
