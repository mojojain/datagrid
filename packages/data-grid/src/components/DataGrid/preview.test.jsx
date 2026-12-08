import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import DataGrid from "@datagrid/data-grid";

const warning = "No data was provided. Pass your records using the rows prop.";
const typeNames = [
  "Text", "Email", "Number", "Currency", "Date", "URL", "Textarea",
  "Select", "Tag", "Icon", "Stock", "Progress", "Bar chart", "Rating",
];

test("embeds a warning and twenty visible sample rows covering every supported column type", () => {
  render(<DataGrid />);
  expect(screen.getByRole("alert")).toHaveTextContent(warning);
  const table = within(screen.getByRole("table", { name: "Sample data preview" }));
  expect(table.getAllByRole("columnheader").map((header) => header.textContent.trim())).toEqual(typeNames);
  expect(table.getAllByRole("row")).toHaveLength(21);
  expect(table.getAllByRole("progressbar", { name: "Progress" })).toHaveLength(20);
  expect(table.queryByText("Invalid display value")).not.toBeInTheDocument();
  expect(table.queryByText("Not provided")).not.toBeInTheDocument();
  expect(screen.getByText("1-20 of 20 records")).toBeVisible();
});

test.each([{}, { pagination: { mode: "lazy" } }])(
  "keeps the configured table and shows its missing-data warning inside a full-width body cell: %j",
  (config) => {
    render(<DataGrid config={config} />);
    const table = screen.getByRole("table", { name: "Records" });
    const cell = within(table).getByRole("cell", { name: warning });
    expect(within(cell).getByRole("alert")).toHaveTextContent(warning);
    expect(cell).toHaveAttribute("colspan", String(within(table).getAllByRole("columnheader").length));
    expect(within(table).getAllByRole("row")).toHaveLength(2);
    expect(screen.queryByRole("table", { name: "Sample data preview" })).not.toBeInTheDocument();
  },
);

test.each([undefined, { pagination: { mode: "lazy" } }])(
  "preserves an explicitly empty dataset with config %j",
  (config) => {
    render(<DataGrid config={config} rows={[]} />);
    expect(screen.getByRole("table", { name: "Records" })).toBeVisible();
    expect(screen.getByText("No records available.")).toBeVisible();
    expect(screen.queryByRole("table", { name: "Sample data preview" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  },
);

test("never replaces supplied records with sample data when config is omitted", () => {
  render(<DataGrid rows={[{ id: 77, name: "Your record" }]} />);
  expect(screen.getByRole("cell", { name: "Your record" })).toBeVisible();
  expect(screen.getByText("1-1 of 1 records")).toBeVisible();
  expect(screen.queryByRole("table", { name: "Sample data preview" })).not.toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("keeps the preview read-only and isolated from consumer callbacks and URL state", () => {
  const save = vi.fn();
  const remove = vi.fn();
  const add = vi.fn();
  const replay = vi.fn();
  window.history.replaceState(null, "", "/test?keep=this");
  render(<DataGrid onCellSave={save} onDelete={remove} onAdd={add}
    history={{ canUndo: true, canRedo: true, undo: replay, redo: replay }}
    features={{ allowEditing: true, allowAddRow: true, allowSelection: true, syncUrl: true }} />);
  expect(screen.getByRole("table", { name: "Sample data preview" })).toBeVisible();
  expect(screen.queryByRole("button", { name: /^Edit / })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Delete", exact: true })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Undo", exact: true })).not.toBeInTheDocument();
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Sort by Text", exact: true }));
  for (const callback of [save, remove, add, replay]) expect(callback).not.toHaveBeenCalled();
  expect(window.location.search).toBe("?keep=this");
});

test("switches from the sample preview to real data without retaining preview query state", () => {
  const view = render(<DataGrid />);
  fireEvent.click(screen.getByRole("button", { name: "Search", exact: true }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), {
    target: { value: "No sample should match this" },
  });
  expect(screen.getByText("No matching records.")).toBeVisible();
  view.rerender(<DataGrid rows={[{ id: 77, name: "Your record" }]} />);
  expect(screen.getByRole("cell", { name: "Your record" })).toBeVisible();
  expect(screen.queryByRole("table", { name: "Sample data preview" })).not.toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
