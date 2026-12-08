import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import DataGrid from "../../integrations/charts.jsx";
import "@/app/globals.css";

afterEach(cleanup);

test("RTL pins stay on their physical edges and utilities stay on the right while scrolling", async () => {
  await page.viewport(1200, 900);
  const columns = Array.from({ length: 7 }, (_, index) => ({
    id: `c${index}`, field: `c${index}`, header: `Column ${index}`,
    ...(index === 0 ? { pinned: "left" } : index === 6 ? { pinned: "right" } : {}),
  }));
  render(<div style={{ width: 900 }}>
    <DataGrid appearanceOptions={{ direction: "rtl", design: "contrast" }} columns={columns}
      rows={[{ id: 1, ...Object.fromEntries(columns.map((column) => [column.field, `${column.id}-value`])) }]} />
  </div>);
  const left = screen.getByRole("cell", { name: "c0-value" });
  const right = screen.getByRole("cell", { name: "c6-value" });
  const selection = screen.getByRole("checkbox", { name: "Select row 1" }).closest("td");
  expect(left.getBoundingClientRect().left).toBeLessThan(right.getBoundingClientRect().left);
  const luminance = (color) => {
    const values = color.match(/[\d.]+/g).slice(0, 3).map((value) => {
      const channel = Number(value) / 255;
      return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
    });
    return values[0] * .2126 + values[1] * .7152 + values[2] * .0722;
  };
  const style = getComputedStyle(left);
  const foreground = luminance(style.color), background = luminance(style.backgroundColor);
  expect((Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05)).toBeGreaterThanOrEqual(7);
  expect(selection.getBoundingClientRect().left).toBeGreaterThanOrEqual(right.getBoundingClientRect().right - 1);
  const positions = [left, right, selection].map((cell) => cell.getBoundingClientRect().x);
  const scroller = screen.getByRole("table").parentElement;
  scroller.scrollLeft = -300;
  await expect.poll(() => scroller.scrollLeft).toBe(-300);
  [left, right, selection].forEach((cell, index) => expect(cell.getBoundingClientRect().x).toBeCloseTo(positions[index], 0));
});
