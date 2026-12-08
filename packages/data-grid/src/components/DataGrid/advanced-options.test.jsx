import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import DataGrid from "../../integrations/charts.jsx";
import ApiGrid from "@/components/ApiGrid/ApiGrid";

test("keeps direction config-only while preserving fuzzy search, high contrast and configured RTL", () => {
  const rows = [{ id: 1, name: "Keyboard" }, { id: 2, name: "Monitor" }];
  const columns = [{ id: "name", field: "name", header: "Name" }];
  const view = render(<DataGrid rows={rows} columns={columns} />);
  expect(screen.queryByRole("combobox", { name: "Direction" })).not.toBeInTheDocument();
  expect(screen.queryByRole("option", { name: "Right to left" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Search mode" }), { target: { value: "fuzzy" } });
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "keybord" } });
  expect(screen.getByRole("cell", { name: "Keyboard" })).toBeInTheDocument();
  expect(screen.queryByRole("cell", { name: "Monitor" })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "Design" }), { target: { value: "contrast" } });
  view.rerender(<DataGrid rows={rows}  config={{ rowId: "id", appearance: { direction: "rtl" } }} columns={columns} />);
  expect(screen.getByRole("table").closest("[data-design]")).toHaveAttribute("data-design", "contrast");
  expect(screen.getByRole("table").closest("[dir]")).toHaveAttribute("dir", "rtl");
  view.rerender(<DataGrid rows={rows}  config={{ rowId: "id", appearance: { direction: "ltr" } }} columns={columns} />);
  expect(screen.getByRole("table").closest("[dir]")).toHaveAttribute("dir", "ltr");
});

test("sends aggregate and comparator specifications and renders authoritative backend totals", async () => {
  const query = vi.fn().mockResolvedValue({ rows: [{ id: 1, name: "One", score: 2 }], total: 3, aggregates: { score: 16 } });
  render(<ApiGrid columns={[
    { id: "name", field: "name", header: "Name", comparator: "length" },
    { id: "score", field: "score", header: "Score", type: "number", aggregate: "sum" },
  ]} config={{ rowId: "id", title: "Server totals", pagination: { defaultPageSize: 1, pageSizes: [1] } }} adapter={{ mode: "server", query }} />);
  const footer = await screen.findByRole("row", { name: "Filtered totals" });
  expect(within(footer).getByRole("cell", { name: "16" })).toBeInTheDocument();
  expect(query).toHaveBeenLastCalledWith(expect.objectContaining({
    aggregations: { score: "sum" }, comparators: { name: { name: "length" } },
  }), expect.any(AbortSignal));
});

test("RTL resize directions follow the physical drag and arrow-key direction", () => {
  render(<DataGrid appearanceOptions={{ direction: "rtl" }} columnSettingsKey="rtl-resize"
    columns={[{ id: "name", field: "name", header: "Name" }]} rows={[{ id: 1, name: "Ada" }]} />);
  const handle = screen.getByRole("separator", { name: "Resize Name" });
  vi.spyOn(handle.closest("th"), "getBoundingClientRect").mockReturnValue({ width: 250 });
  fireEvent.keyDown(handle, { key: "ArrowLeft" });
  expect(handle).toHaveAttribute("aria-valuenow", "260");
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  expect(handle).toHaveAttribute("aria-valuenow", "250");
  handle.setPointerCapture = vi.fn();
  fireEvent.pointerDown(handle, { button: 0, clientX: 100 });
  fireEvent.pointerMove(handle, { clientX: 80 });
  expect(handle).toHaveAttribute("aria-valuenow", "270");
  fireEvent.pointerUp(handle);
});

test("RTL filter popovers retain the grid direction when portaled outside the grid", () => {
  render(<DataGrid appearanceOptions={{ direction: "rtl" }} columns={[
    { id: "name", field: "name", header: "Name", filter: "text" },
  ]} rows={[{ id: 1, name: "Ada" }]} />);
  fireEvent.click(screen.getByRole("button", { name: "Filter options for Name" }));
  expect(screen.getByRole("dialog")).toHaveAttribute("dir", "rtl");
});
