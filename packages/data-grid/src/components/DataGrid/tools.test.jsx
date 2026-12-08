import { Blob as NodeBlob } from "node:buffer";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import DataGrid from "../../integrations/charts.jsx";
import settings from "../../schema/grid.json";

const rows = [
  { id: 1, name: "Alpha", status: "Active" },
  { id: 2, name: "Beta", status: "Paused" },
  { id: 3, name: "Gamma", status: "Active" },
];
const columns = [
  { id: "name", field: "name", header: "Name", accessor: (row) => row.name, filter: "text" },
  { id: "status", field: "status", header: "Status", accessor: (row) => row.status },
];
const props = {
  rows: rows, columns, getRowId: (row) => row.id, initialPageSize: 1, pageSizeOptions: [1, 3],
  filteringOptions: { placement: "toolbar" }, columnSettingsKey: "test-tools",
};

function mockHeaderWidth(name) {
  const handle = screen.getByRole("separator", { name: `Resize ${name}` });
  vi.spyOn(handle.closest("th"), "getBoundingClientRect").mockImplementation(() => ({
    width: Number(handle.getAttribute("aria-valuenow")),
  }));
}

test("keeps independent minimum widths while allowing the table to fill its container", () => {
  render(<DataGrid {...props} />);
  mockHeaderWidth("Name");
  expect(screen.getByRole("table")).toHaveStyle({
    width: "100%", minWidth: `${settings.columnSettings.defaultWidth * columns.length + 44}px`,
  });
  for (let step = 0; step < 8; step += 1) {
    fireEvent.keyDown(screen.getByRole("separator", { name: "Resize Name" }), { key: "ArrowRight" });
  }
  expect(screen.getByRole("table")).toHaveStyle({
    minWidth: `${settings.columnSettings.defaultWidth * columns.length + 44 + 8 * settings.columnSettings.widthStep}px`,
  });
  expect(screen.getByRole("separator", { name: "Resize Status" }))
    .toHaveAttribute("aria-valuenow", String(settings.columnSettings.defaultWidth));
});
afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

test("moves a column down to the dropped row and back up", () => {
  render(<DataGrid {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  const transfer = new Map();
  const dataTransfer = { setData: (key, value) => transfer.set(key, value), getData: (key) => transfer.get(key) };
  const name = screen.getByRole("button", { name: "Drag Name" });
  const status = screen.getByRole("button", { name: "Drag Status" });
  fireEvent.dragStart(name, { dataTransfer });
  fireEvent.dragOver(status, { dataTransfer });
  fireEvent.drop(status, { dataTransfer });
  fireEvent.dragEnd(name);
  expect(screen.getAllByRole("button", { name: /^Drag / })[0]).toHaveAccessibleName("Drag Status");
  fireEvent.dragStart(name, { dataTransfer });
  fireEvent.drop(status, { dataTransfer });
  expect(screen.getAllByRole("button", { name: /^Drag / })[0]).toHaveAccessibleName("Drag Name");
});

test("resizes directly from a header using keyboard controls and remembers the width", () => {
  const { unmount } = render(<DataGrid {...props} />);
  mockHeaderWidth("Name");
  fireEvent.keyDown(screen.getByRole("separator", { name: "Resize Name" }), { key: "ArrowRight" });
  expect(screen.getByRole("separator", { name: "Resize Name" })).toHaveAttribute("aria-valuenow", "260");
  expect(screen.getByRole("button", { name: "Sort by Name" }).closest("th")).not.toHaveAttribute("aria-sort");
  unmount();
  render(<DataGrid {...props} />);
  mockHeaderWidth("Name");
  const handle = screen.getByRole("separator", { name: "Resize Name" });
  expect(handle).toHaveAttribute("aria-valuenow", "260");
  fireEvent.keyDown(handle, { key: "Home" });
  fireEvent.keyDown(handle, { key: "ArrowLeft" });
  expect(handle).toHaveAttribute("aria-valuenow", "250");
  fireEvent.keyDown(handle, { key: "End" });
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  fireEvent.keyDown(handle, { key: "Enter" });
  expect(handle).toHaveAttribute("aria-valuenow", "600");
});

test("drags a header boundary without sorting and stops resizing on release or cancellation", () => {
  render(<DataGrid {...props} />);
  const handle = screen.getByRole("separator", { name: "Resize Name" });
  const header = screen.getByRole("button", { name: "Sort by Name" }).closest("th");
  vi.spyOn(header, "getBoundingClientRect").mockReturnValue({ width: 250 });
  handle.setPointerCapture = vi.fn();
  fireEvent.pointerDown(handle, { button: 2, clientX: 100 });
  fireEvent.pointerMove(handle, { clientX: 140 });
  expect(handle).toHaveAttribute("aria-valuenow", "250");
  fireEvent.pointerDown(handle, { button: 0, clientX: 100 });
  fireEvent.pointerMove(handle, { clientX: 140 });
  expect(handle).toHaveAttribute("aria-valuenow", "290");
  fireEvent.pointerUp(handle);
  fireEvent.pointerMove(handle, { clientX: 200 });
  expect(handle).toHaveAttribute("aria-valuenow", "290");
  fireEvent.pointerDown(handle, { button: 0, clientX: 100 });
  fireEvent.pointerCancel(handle);
  fireEvent.pointerMove(handle, { clientX: 200 });
  expect(handle).toHaveAttribute("aria-valuenow", "290");
  fireEvent.pointerDown(handle, { button: 0, clientX: 100 });
  fireEvent.lostPointerCapture(handle);
  fireEvent.pointerMove(handle, { clientX: 200 });
  expect(handle).toHaveAttribute("aria-valuenow", "290");
  expect(header).not.toHaveAttribute("aria-sort");
});

test("exports all filtered pages or selected rows through separate menu choices", async () => {
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = vi.fn(() => "blob:export");
    static revokeObjectURL = vi.fn();
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  render(<DataGrid {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Export" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "CSV", exact: true }));
  const first = await URL.createObjectURL.mock.calls[0][0].text();
  expect(first).toContain('"Name","Status"\r\n"Alpha","Active"\r\n"Beta","Paused"\r\n"Gamma","Active"');
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
  fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "Beta" } });
  fireEvent.click(screen.getByRole("button", { name: "Export" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "CSV", exact: true }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Export filtered rows" }));
  const filtered = await URL.createObjectURL.mock.calls[1][0].text();
  expect(filtered).toContain('"Beta","Paused"');
  expect(filtered).not.toContain('"Alpha"');
  fireEvent.click(screen.getByRole("button", { name: "Export" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "CSV", exact: true }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Export selected rows" }));
  const selected = await URL.createObjectURL.mock.calls[2][0].text();
  expect(selected).toContain('"Alpha","Active"');
  expect(selected).not.toContain('"Beta"');
});

test("supports keyboard navigation, Escape, and outside dismissal in the export menu", () => {
  render(<DataGrid {...props} />);
  const trigger = screen.getByRole("button", { name: "Export" });
  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  const csv = screen.getByRole("menuitem", { name: "CSV", exact: true });
  expect(csv).toHaveFocus();
  fireEvent.keyDown(csv, { key: "Escape" });
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("menuitem", { name: "CSV", exact: true }));
  const filtered = screen.getByRole("menuitem", { name: "Export filtered rows" });
  const selected = screen.getByRole("menuitem", { name: "Export selected rows" });
  expect(filtered).toHaveFocus();
  fireEvent.keyDown(filtered, { key: "ArrowDown" });
  expect(selected).toHaveFocus();
  fireEvent.keyDown(selected, { key: "ArrowUp" });
  expect(filtered).toHaveFocus();
  fireEvent.keyDown(filtered, { key: "End" });
  const last = screen.getByRole("menuitem", { name: "Back to formats" });
  expect(last).toHaveFocus();
  fireEvent.keyDown(last, { key: "Home" });
  fireEvent.keyDown(filtered, { key: "ArrowRight" });
  expect(filtered).toHaveFocus();
  fireEvent.keyDown(filtered, { key: "ArrowLeft" });
  expect(screen.getByRole("menuitem", { name: "CSV", exact: true })).toHaveFocus();
  fireEvent.pointerDown(screen.getByLabelText("Filter Name"));
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  fireEvent.click(trigger);
  fireEvent.blur(screen.getByRole("menuitem", { name: "CSV", exact: true }), {
    relatedTarget: screen.getByLabelText("Filter Name"),
  });
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

test("exports columns in their customized order and excludes hidden columns", async () => {
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = vi.fn(() => "blob:export");
    static revokeObjectURL = vi.fn();
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  render(<DataGrid {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  fireEvent.keyDown(screen.getByRole("button", { name: "Drag Status" }), { key: "ArrowUp" });
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  fireEvent.click(screen.getByRole("button", { name: "Export" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "CSV", exact: true }));
  expect(await URL.createObjectURL.mock.calls[0][0].text()).toContain('"Status","Name"\r\n"Active","Alpha"');
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Show Status" }));
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  fireEvent.click(screen.getByRole("button", { name: "Export" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "CSV", exact: true }));
  const csv = await URL.createObjectURL.mock.calls[1][0].text();
  expect(csv).toContain('"Name"\r\n"Alpha"');
  expect(csv).not.toContain("Status");
});

test("reports a failed CSV download and clears the error after a successful retry", () => {
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = vi.fn().mockImplementationOnce(() => { throw new Error("Blocked"); }).mockReturnValue("blob:export");
    static revokeObjectURL = vi.fn();
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  render(<DataGrid {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Export" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "CSV", exact: true }));
  expect(screen.getByRole("alert")).toHaveTextContent("Unable to export file");
  fireEvent.click(screen.getByRole("button", { name: "Export" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "CSV", exact: true }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("remembers hidden columns, drag order, and widths after remounting", () => {
  const { unmount } = render(<DataGrid {...props} />);
  mockHeaderWidth("Name");
  for (let step = 0; step < 8; step += 1) {
    fireEvent.keyDown(screen.getByRole("separator", { name: "Resize Name" }), { key: "ArrowRight" });
  }
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  const drawer = screen.getByRole("region", { name: "Column Settings" });
  const transfer = new Map();
  const dataTransfer = { setData: (key, value) => transfer.set(key, value), getData: (key) => transfer.get(key) };
  fireEvent.dragStart(within(drawer).getByRole("button", { name: "Drag Status" }), { dataTransfer });
  fireEvent.drop(within(drawer).getByRole("button", { name: "Drag Name" }), { dataTransfer });
  fireEvent.click(within(drawer).getByRole("checkbox", { name: "Show Status" }));
  fireEvent.click(within(drawer).getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("button", { name: "Sort by Status" })).not.toBeInTheDocument();
  unmount();
  render(<DataGrid {...props} />);
  expect(screen.queryByRole("button", { name: "Sort by Status" })).not.toBeInTheDocument();
  expect(screen.getByRole("separator", { name: "Resize Name" })).toHaveAttribute("aria-valuenow", "330");
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: /^Drag / })[0]).toHaveAccessibleName("Drag Status");
  fireEvent.click(screen.getByRole("checkbox", { name: "Show Status" }));
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.getAllByRole("columnheader")[1]).toHaveTextContent("Status");
});

test("supports keyboard reordering, prevents hiding every column, and resets saved settings", () => {
  render(<DataGrid {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  const handle = screen.getByRole("button", { name: "Drag Name" });
  fireEvent.keyDown(handle, { key: "ArrowDown" });
  expect(screen.getAllByRole("button", { name: /^Drag / })[0]).toHaveAccessibleName("Drag Status");
  fireEvent.keyDown(handle, { key: "ArrowUp" });
  fireEvent.keyDown(handle, { key: "ArrowUp" });
  fireEvent.keyDown(handle, { key: "Enter" });
  expect(screen.getAllByRole("button", { name: /^Drag / })[0]).toHaveAccessibleName("Drag Name");
  fireEvent.click(screen.getByRole("checkbox", { name: "Show Status" }));
  expect(screen.getByRole("checkbox", { name: "Show Name" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Reset columns" }));
  expect(screen.getByRole("checkbox", { name: "Show Status" })).toBeChecked();
});

test("reports corrupt saved preferences and restores defaults on reset", () => {
  localStorage.setItem(`${settings.columnSettings.storagePrefix}test-tools`, "{");
  render(<DataGrid {...props} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Saved column settings are invalid");
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  fireEvent.click(screen.getByRole("button", { name: "Reset columns" }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("reports blocked browser storage instead of silently claiming preferences were saved", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Blocked"); });
  render(<DataGrid {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  const drawer = screen.getByRole("region", { name: "Column Settings" });
  fireEvent.click(within(drawer).getByRole("checkbox", { name: "Show Status" }));
  expect(within(drawer).getByRole("alert")).toHaveTextContent("Unable to access saved column settings");
  expect(within(drawer).getByRole("checkbox", { name: "Show Status" })).toBeChecked();
});
