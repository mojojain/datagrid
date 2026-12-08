import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import ConfigProvider from "@/components/ConfigProvider/ConfigProvider";
import JsonTree from "@/components/common/JsonTree/JsonTree";
import settings from "@datagrid/data-grid/defaults.json";
import GridStructure from "./GridStructure.jsx";

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());

function renderDocumentation() {
  return render(<ConfigProvider><GridStructure /></ConfigProvider>);
}

test("keeps the session configuration expandable with distinct key and value syntax styles", () => {
  renderDocumentation();
  const json = screen.getByRole("region", { name: "Configuration" });
  const features = within(json).getByText('"features"').closest("details");
  expect(features).not.toHaveAttribute("open");
  fireEvent.click(features.querySelector("summary"));
  expect(features).toHaveAttribute("open");
  const key = within(json).getByText('"allowEditing"');
  const value = within(features).getAllByText(/^(true|false)$/)[0];
  expect(key).toBeVisible();
  expect(value).toBeVisible();
  expect(value.className).not.toBe("");
  expect(value.className).not.toBe(key.className);
});

test("the documentation JSON viewer escapes quotes, newlines, and markup rather than rendering HTML", () => {
  const title = '<script>alert("example")</script>\nA&B';
  const { container } = render(<JsonTree value={{ title }} label="Example configuration" />);

  expect(screen.getByRole("region", { name: "Example configuration" })).toHaveTextContent(JSON.stringify(title));
  expect(container.querySelector("script")).toBeNull();
});

test("explains column fields, nested editor controls, and per-value tag colors in the column reference", () => {
  renderDocumentation();
  const table = screen.getByRole("table", { name: "Column options" });
  const row = (name) => within(table).getByRole("rowheader", { name }).closest("tr");

  expect(row("columns[].id")).toHaveTextContent("Required unique column identifier");
  expect(row("columns[].field")).toHaveTextContent("row.name");
  expect(row("columns[].options")).toHaveTextContent("not inside editor");
  expect(row("columns[].editor.type")).toHaveTextContent('"textarea"');
  expect(row("columns[].editor.step")).toHaveTextContent('"any" / number; greater than: 0');
  expect(row("columns[].tag.colors")).toHaveTextContent("Missing colors fall back to tag defaults");
  expect(row("columns[].width")).toHaveTextContent("Saved user widths take precedence");
  expect(screen.getByRole("link", { name: "Columns prop" })).toHaveAttribute("href", "#grid-columns");
});

test("copies the complete session configuration as formatted JSON", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  renderDocumentation();

  fireEvent.click(screen.getByRole("button", { name: "Copy configuration" }));

  expect(await screen.findByRole("status")).toHaveTextContent("Configuration copied.");
  expect(writeText).toHaveBeenCalledWith(JSON.stringify(settings, null, 2));
});

test("reports clipboard failures instead of claiming the configuration was copied", async () => {
  vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("Denied")) } });
  renderDocumentation();

  fireEvent.click(screen.getByRole("button", { name: "Copy configuration" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to copy configuration");
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
