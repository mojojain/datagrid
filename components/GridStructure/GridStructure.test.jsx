import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import settings from "@/config/grid.json";
import GridStructure from "./GridStructure";

test("distinguishes JSON keys and value types with syntax colors while preserving readable JSON", () => {
  const config = settings.templates.employees;
  render(<GridStructure config={config} scenario="success" />);
  const json = screen.getByLabelText("Grid configuration");
  const key = within(json).getByText('"allowEditing"');
  const values = [
    within(json).getAllByText(JSON.stringify(config.labelKey))[0],
    within(json).getAllByText(/^(true|false)$/)[0],
    within(json).getAllByText(/^\d+$/)[0],
  ];

  expect(key).toBeVisible();
  expect(key.style.color).not.toBe("");
  for (const value of values) {
    expect(value.style.color).not.toBe("");
    expect(value.style.color).not.toBe(key.style.color);
  }
  expect(JSON.parse(json.textContent).columns).toEqual(config.columns);
  expect(json.textContent).toContain("\n  ");
});

test("preserves quotes, newlines, and markup as JSON text rather than HTML", () => {
  const title = '<script>alert("example")</script>\nA&B';
  const config = { ...settings.templates.employees, title };
  const { container } = render(<GridStructure config={config} scenario="10000" />);

  expect(JSON.parse(screen.getByLabelText("Grid configuration").textContent).title).toBe(title);
  expect(container.querySelector("script")).toBeNull();
});
