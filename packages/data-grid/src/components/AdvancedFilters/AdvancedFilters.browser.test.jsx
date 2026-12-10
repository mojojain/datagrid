import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import DataGrid from "../DataGrid/DataGrid.jsx";
import "@/app/globals.css";

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

function renderGrid() {
  render(<DataGrid title="People" columnSettingsKey="responsive-filters"
    columns={[{ id: "name", field: "name", header: "Name", filter: "text" }]}
    rows={[{ id: 1, name: "Ada" }, { id: 2, name: "Ben" }]} />);
}

test.each([320, 640])("at %dpx advanced filters fills the same space as Column Settings", async (width) => {
  await page.viewport(width, 844);
  renderGrid();
  await userEvent.click(screen.getByRole("button", { name: "Column Settings", exact: true }));
  const settings = screen.getByRole("region", { name: "Column Settings", exact: true });
  const expected = settings.getBoundingClientRect();
  await userEvent.click(within(settings).getByRole("button", { name: "Close", exact: true }));

  const trigger = screen.getByRole("button", { name: "Advanced filters", exact: true });
  await userEvent.click(trigger);
  const surface = screen.getByRole("heading", { name: "Advanced filters", exact: true })
    .closest("section, [role='dialog']");
  const actual = surface.getBoundingClientRect();
  expect(actual.width).toBeCloseTo(expected.width, 0);
  expect(actual.height).toBeCloseTo(expected.height, 0);
  expect(actual.left).toBeCloseTo(expected.left, 0);
  expect(actual.top).toBeCloseTo(expected.top, 0);
  expect(screen.queryByRole("table", { name: "People", exact: true })).not.toBeInTheDocument();

  await userEvent.click(within(surface).getByRole("button", { name: "Add condition" }));
  await userEvent.fill(within(surface).getByRole("textbox", { name: "Condition 1 value" }), "Ada");
  for (let index = 0; index < 6; index++) {
    await userEvent.click(within(surface).getByRole("button", { name: "Add condition" }));
  }
  surface.scrollTop = surface.scrollHeight;
  await expect.poll(() => surface.scrollTop).toBeGreaterThan(0);
  const close = within(surface).getByRole("button", { name: "Close", exact: true });
  expect(close.getBoundingClientRect().top).toBeGreaterThanOrEqual(surface.getBoundingClientRect().top);
  await userEvent.click(close);
  await expect.poll(() => document.activeElement === trigger).toBe(true);
  expect(screen.getByRole("cell", { name: "Ada", exact: true })).toBeVisible();
  expect(screen.queryByRole("cell", { name: "Ben", exact: true })).not.toBeInTheDocument();
  await userEvent.click(trigger);
  expect(screen.getByRole("textbox", { name: "Condition 1 value" })).toHaveValue("Ada");
});

test("desktop filters stay anchored and retain conditions when switching to and from mobile", async () => {
  await page.viewport(1000, 844);
  renderGrid();
  const trigger = screen.getByRole("button", { name: "Advanced filters", exact: true });
  await userEvent.click(trigger);
  const popup = screen.getByRole("dialog", { name: "Advanced filters", exact: true });
  expect(popup.getBoundingClientRect().width).toBeCloseTo(640, 0);
  expect(popup.getBoundingClientRect().top).toBeGreaterThanOrEqual(trigger.getBoundingClientRect().bottom);
  expect(popup.getBoundingClientRect().height).toBeLessThan(844);
  await userEvent.click(within(popup).getByRole("button", { name: "Add condition" }));
  await userEvent.fill(within(popup).getByRole("textbox", { name: "Condition 1 value" }), "Ada");

  await page.viewport(390, 844);
  await expect.poll(() => screen.queryByRole("region", { name: "Advanced filters", exact: true }) !== null).toBe(true);
  const panel = screen.getByRole("region", { name: "Advanced filters", exact: true });
  expect(within(panel).getByRole("textbox", { name: "Condition 1 value" })).toHaveValue("Ada");

  await page.viewport(1000, 844);
  await expect.poll(() => screen.queryByRole("dialog", { name: "Advanced filters", exact: true }) !== null).toBe(true);
  expect(screen.getByRole("textbox", { name: "Condition 1 value" })).toHaveValue("Ada");
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog", { name: "Advanced filters", exact: true })).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});
