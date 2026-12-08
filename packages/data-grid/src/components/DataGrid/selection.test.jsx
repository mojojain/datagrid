import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import DataGrid from "../../integrations/charts.jsx";

const rows = [
  { id: 1, name: "Alpha", status: "Active" },
  { id: 2, name: "Beta", status: "Paused" },
  { id: 3, name: "Gamma", status: "Active" },
  { id: 4, name: "Delta", status: "Paused" },
];
const columns = [
  { id: "name", field: "name", header: "Name", accessor: (row) => row.name, filter: "text", editor: { type: "text" } },
  { id: "status", field: "status", header: "Status", accessor: (row) => row.status, editor: { type: "select", options: ["Active", "Paused"] } },
];
const props = {
  rows: rows, columns, getRowId: (row) => row.id,
  initialPageSize: 2, pageSizeOptions: [2, 4], filteringOptions: { placement: "toolbar" },
};

test("keeps selection across pages, sorting, and filters and selects only the current page with the header", () => {
  render(<DataGrid {...props} />);
  expect(screen.queryByRole("region", { name: "Selection actions" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
  expect(screen.getByText("1 selected")).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Select all rows on this page" })).toBePartiallyChecked();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows on this page" }));
  expect(screen.getByText("3 selected")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows on this page" }));
  expect(screen.getByText("1 selected")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "Beta" } });
  expect(screen.getByText("1 selected")).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Select row 2" })).not.toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
  fireEvent.click(screen.getByRole("button", { name: "Sort by Name" }));
  expect(screen.getByRole("checkbox", { name: "Select row 1" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
  expect(screen.queryByText("1 selected")).not.toBeInTheDocument();
});

test("bulk edits configured dropdowns in one call and keeps selection and drafts on failure", async () => {
  const onBulkEdit = vi.fn().mockRejectedValueOnce(new Error("Update unavailable")).mockResolvedValueOnce(undefined);
  render(<DataGrid {...props} onBulkEdit={onBulkEdit} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows on this page" }));
  fireEvent.click(screen.getByRole("button", { name: "Bulk edit" }));
  const form = screen.getByRole("form", { name: "Bulk edit selected rows" });
  expect(within(screen.getByLabelText("Bulk edit column")).queryByRole("option", { name: "Name" })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Bulk edit value"), { target: { value: "Paused" } });
  fireEvent.click(within(form).getByRole("button", { name: "Apply" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Update unavailable");
  expect(screen.getByLabelText("Bulk edit value")).toHaveValue("Paused");
  expect(screen.getByText("2 selected")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  await waitFor(() => expect(screen.queryByRole("form", { name: "Bulk edit selected rows" })).not.toBeInTheDocument());
  expect(onBulkEdit).toHaveBeenLastCalledWith([1, 2], columns[1], "Paused");
  expect(onBulkEdit).toHaveBeenCalledTimes(2);
});

test("requires confirmation for deletion, cancels safely, and prunes removed selection", async () => {
  const onDelete = vi.fn().mockResolvedValue(undefined);
  const { rerender } = render(<DataGrid {...props} onDelete={onDelete} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(screen.getByText("Delete 1 selected row? This cannot be undone.")).toBeInTheDocument();
  expect(onDelete).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onDelete).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  await waitFor(() => expect(onDelete).toHaveBeenCalledWith([1]));
  rerender(<DataGrid {...props} rows={rows.slice(1)} onDelete={onDelete} />);
  expect(screen.queryByRole("region", { name: "Selection actions" })).not.toBeInTheDocument();
});

test("offers no bulk edit for text-only columns and disables selection for an empty page", () => {
  const { rerender } = render(<DataGrid {...props} columns={[columns[0]]} onBulkEdit={vi.fn()} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
  expect(screen.queryByRole("button", { name: "Bulk edit" })).not.toBeInTheDocument();
  rerender(<DataGrid {...props} rows={[]} />);
  expect(screen.getByRole("checkbox", { name: "Select all rows on this page" })).toBeDisabled();
  expect(screen.getByText("No records available.").closest("td")).toHaveAttribute("colspan", "3");
});

test("keeps the selection after a failed delete and prevents duplicate in-flight requests", async () => {
  const pending = Promise.withResolvers();
  const onDelete = vi.fn().mockReturnValueOnce(pending.promise).mockResolvedValueOnce(undefined);
  render(<DataGrid {...props} onDelete={onDelete} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows on this page" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  expect(screen.getByRole("button", { name: "Deleting..." })).toBeDisabled();
  expect(screen.getByRole("checkbox", { name: "Select row 1" })).toBeDisabled();
  expect(onDelete).toHaveBeenCalledTimes(1);
  pending.reject(new Error("Delete unavailable"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Delete unavailable");
  expect(screen.getByText("2 selected")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  await waitFor(() => expect(screen.queryByRole("group", { name: "Delete confirmation" })).not.toBeInTheDocument());
  expect(onDelete).toHaveBeenCalledTimes(2);
});

test("resets the bulk value when changing dropdown columns and can cancel without saving", () => {
  const onBulkEdit = vi.fn();
  const dropdownColumns = [
    { ...columns[0], editor: { type: "select", options: ["Alpha", "Beta"] } },
    columns[1],
  ];
  render(<DataGrid {...props} columns={dropdownColumns} onBulkEdit={onBulkEdit} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
  fireEvent.click(screen.getByRole("button", { name: "Bulk edit" }));
  fireEvent.change(screen.getByLabelText("Bulk edit value"), { target: { value: "Alpha" } });
  fireEvent.change(screen.getByLabelText("Bulk edit column"), { target: { value: "status" } });
  expect(screen.getByLabelText("Bulk edit value")).toHaveValue("");
  expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onBulkEdit).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
  expect(screen.queryByRole("region", { name: "Selection actions" })).not.toBeInTheDocument();
});

test("clamps the page after deleting the last page and supports disabling selection or its actions", () => {
  const onBulkEdit = vi.fn();
  const onDelete = vi.fn();
  const { rerender } = render(<DataGrid {...props} onDelete={onDelete} />);
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows on this page" }));
  rerender(<DataGrid {...props} rows={rows.slice(0, 2)} onDelete={onDelete} />);
  expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Selection actions" })).not.toBeInTheDocument();

  rerender(<DataGrid {...props} onBulkEdit={onBulkEdit} onDelete={onDelete} selectionOptions={{
    bulkEdit: false, delete: false,
  }} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
  expect(screen.getByText("1 selected")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Bulk edit" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  rerender(<DataGrid {...props} features={{ allowSelection: false }} />);
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
});
