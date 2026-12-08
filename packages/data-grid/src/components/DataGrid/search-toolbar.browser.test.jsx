import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import DataGrid from "../../integrations/charts.jsx";
import "@/app/globals.css";

afterEach(cleanup);

test.each([320, 1600])("the expanded shared toolbar stays inline when space permits and contained at %dpx", async (width) => {
  await page.viewport(width, 900);
  render(<DataGrid rows={[{ id: 1, name: "Ada" }]} columns={[{ id: "name", field: "name", header: "Name" }]}
    title="Records" features={{ allowGrouping: true }} columnSettingsKey={`inline-${width}`} toolbarActions={<button>Reset</button>} />);
  const toggle = screen.getByRole("button", { name: "Search and filters" });
  fireEvent.click(toggle);
  const header = toggle.closest("header");
  const search = screen.getByRole("searchbox", { name: "Search all columns" });
  expect(header).toContainElement(search);
  expect(header.scrollWidth).toBeLessThanOrEqual(header.clientWidth + 1);
  if (width === 1600) {
    expect(Math.abs(search.getBoundingClientRect().top - toggle.getBoundingClientRect().top)).toBeLessThanOrEqual(1);
  }
  for (const control of [search, screen.getByRole("combobox", { name: "Group loaded rows by" }), screen.getByRole("button", { name: "Advanced filters" })]) {
    expect(control.getBoundingClientRect().right).toBeLessThanOrEqual(header.getBoundingClientRect().right);
  }
});
