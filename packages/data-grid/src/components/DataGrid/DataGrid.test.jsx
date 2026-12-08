
import { splitGridBinding } from "@datagrid/data-grid/validation";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import DataGrid from "../../integrations/charts.jsx";
import settings from "../../schema/grid.json";

const projects = [
  { key: "alpha", project: "Alpha", owner: "Ada" },
  { key: "beta", project: "Beta", owner: "Ben" },
  { key: "gamma", project: "Gamma", owner: null },
];
const columns = [
  {
    id: "project",
    header: "Project",
    accessor: (row) => row.project,
    filter: "text",
    render: (value, row) => <a href={`/projects/${row.key}`}>{value}</a>,
  },
  { id: "owner", header: "Owner", accessor: (row) => row.owner, sortable: false, filter: "select" },
];
const getRowId = (row) => row.key;

test("reuses the grid with a different schema, custom cells, and page size", () => {
  render(<DataGrid rows={projects} columns={columns} getRowId={getRowId} title="Projects" initialPageSize={2} />);

  expect(screen.getByRole("table", { name: "Projects" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Alpha" })).toHaveAttribute("href", "/projects/alpha");
  expect(screen.getByText("1-2 of 3 records")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Sort by Owner" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByText("Not provided")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Gamma" })).toBeInTheDocument();
});

test("persists the clamped page when rows shrink and later grow", () => {
  const props = { columns, getRowId, title: "Projects", initialPageSize: 2 };
  const { rerender } = render(<DataGrid {...props} rows={projects} />);
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();

  rerender(<DataGrid {...props} rows={projects.slice(0, 1)} />);
  expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
  rerender(<DataGrid {...props} rows={projects} />);
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Alpha" })).toBeInTheDocument();
});

test("uses separate control IDs and independent state for multiple grids", () => {
  render(
    <>
      <section aria-label="First grid"><DataGrid rows={projects} columns={columns} getRowId={getRowId} filteringOptions={{ placement: "toolbar" }} /></section>
      <section aria-label="Second grid"><DataGrid rows={projects} columns={columns} getRowId={getRowId} filteringOptions={{ placement: "toolbar" }} /></section>
    </>,
  );
  const first = within(screen.getByRole("region", { name: "First grid" }));
  const second = within(screen.getByRole("region", { name: "Second grid" }));
  expect(first.getByLabelText("Filter Project").id).not.toBe(second.getByLabelText("Filter Project").id);

  fireEvent.change(first.getByLabelText("Filter Project"), { target: { value: "Alpha" } });
  expect(first.queryByRole("link", { name: "Beta" })).not.toBeInTheDocument();
  expect(second.getByRole("link", { name: "Beta" })).toBeInTheDocument();
});

const editableColumns = [
  { id: "project", field: "project", header: "Project", accessor: (row) => row.project, editor: { type: "text" } },
  { id: "email", field: "email", header: "Email", accessor: (row) => row.email, editor: { type: "email" } },
  { id: "owner", field: "owner", header: "Owner", accessor: (row) => row.owner, editor: { type: "select", options: ["Ada", "Ben"] } },
  { id: "budget", field: "budget", header: "Budget", accessor: (row) => row.budget, type: "number", min: 0, editor: { type: "number" } },
];
const editableRows = [{ key: "alpha", project: "Alpha", email: "ada@example.com", owner: "Ada", budget: 10 }];

test("allowEditing disables inline and bulk edits without disabling selection or deletion", () => {
  const previous = settings.features;
  settings.features = { ...previous, allowEditing: false };
  try {
    const onCellSave = vi.fn();
    const onBulkEdit = vi.fn();
    render(<DataGrid rows={editableRows} columns={editableColumns} getRowId={getRowId}
      onCellSave={onCellSave} onBulkEdit={onBulkEdit} onDelete={vi.fn()} />);

    expect(screen.getByRole("cell", { name: "Alpha" })).toBeInTheDocument();
    expect(screen.queryAllByRole("button", { name: /^Edit / })).toHaveLength(0);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select row alpha" }));
    expect(screen.queryByRole("button", { name: "Bulk edit" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    expect(onCellSave).not.toHaveBeenCalled();
    expect(onBulkEdit).not.toHaveBeenCalled();
  } finally {
    settings.features = previous;
  }
});

test("allowEditing overrides close active inline and bulk editors when disabled", () => {
  const props = {
    rows: editableRows, columns: editableColumns, getRowId,
    onCellSave: vi.fn(), onBulkEdit: vi.fn(),
  };
  const { rerender } = render(<DataGrid {...props} features={{ allowEditing: true }} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row alpha" }));
  fireEvent.click(screen.getByRole("button", { name: "Bulk edit" }));
  expect(screen.getByRole("form", { name: "Bulk edit selected rows" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Edit Project" }));
  fireEvent.change(screen.getByLabelText("Edit Project"), { target: { value: "Unsaved" } });

  rerender(<DataGrid {...props} features={{ allowEditing: false }} />);
  expect(screen.queryByRole("form", { name: "Bulk edit selected rows" })).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Edit Project")).not.toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Alpha" })).toBeInTheDocument();
  expect(props.onCellSave).not.toHaveBeenCalled();
  expect(props.onBulkEdit).not.toHaveBeenCalled();

  rerender(<DataGrid {...props} features={{ allowEditing: true }} />);
  expect(screen.getByRole("button", { name: "Edit Project" })).toBeInTheDocument();
});

test("saves an edited text cell and can cancel a draft without saving", async () => {
  const onCellSave = vi.fn().mockResolvedValue(undefined);
  render(<DataGrid rows={editableRows} columns={editableColumns} getRowId={getRowId} onCellSave={onCellSave} />);

  expect(screen.getByRole("button", { name: "Edit Project" })).toHaveAccessibleDescription("Alpha");
  fireEvent.click(screen.getByRole("button", { name: "Edit Project" }));
  fireEvent.change(screen.getByLabelText("Edit Project"), { target: { value: "Updated" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByRole("button", { name: "Edit Project" });
  expect(onCellSave).toHaveBeenCalledWith(editableRows[0], editableColumns[0], "Updated");

  fireEvent.click(screen.getByRole("button", { name: "Edit Project" }));
  fireEvent.change(screen.getByLabelText("Edit Project"), { target: { value: "Discarded" } });
  fireEvent.keyDown(screen.getByLabelText("Edit Project"), { key: "Escape" });
  expect(screen.queryByLabelText("Edit Project", { selector: "input" })).not.toBeInTheDocument();
  expect(onCellSave).toHaveBeenCalledTimes(1);
});

test("validates email and numeric editors before calling the save API", () => {
  const onCellSave = vi.fn();
  render(<DataGrid rows={editableRows} columns={editableColumns} getRowId={getRowId} onCellSave={onCellSave} />);
  fireEvent.click(screen.getByRole("button", { name: "Edit Email" }));
  fireEvent.change(screen.getByLabelText("Edit Email"), { target: { value: "invalid" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email address.");
  expect(onCellSave).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

  fireEvent.click(screen.getByRole("button", { name: "Edit Budget" }));
  fireEvent.change(screen.getByLabelText("Edit Budget"), { target: { value: "-1" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid value for Budget.");
  expect(onCellSave).not.toHaveBeenCalled();
});

test("uses dropdown options and retains a failed save for retry", async () => {
  let resolveSave;
  const onCellSave = vi.fn()
    .mockRejectedValueOnce(new Error("Save unavailable"))
    .mockImplementationOnce(() => new Promise((resolve) => { resolveSave = resolve; }));
  render(<DataGrid rows={editableRows} columns={editableColumns} getRowId={getRowId} onCellSave={onCellSave} />);
  fireEvent.click(screen.getByRole("button", { name: "Edit Owner" }));
  fireEvent.change(screen.getByLabelText("Edit Owner"), { target: { value: "Ben" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Save unavailable");
  expect(screen.getByLabelText("Edit Owner")).toHaveValue("Ben");

  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  await act(async () => resolveSave());
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(onCellSave).toHaveBeenLastCalledWith(editableRows[0], editableColumns[2], "Ben");
});

test.each([
  [{ type: "email" }, "text", "ada@example.com", "ben@example.com", "ben@example.com"],
  [{ type: "number", step: 0.01 }, "number", 10, "12.5", 12.5],
  [{ type: "date" }, "date", "2024-01-01", "2025-02-02", "2025-02-02"],
  [{ type: "url" }, "text", "https://example.com", "https://example.org", "https://example.org"],
  [{ type: "textarea" }, "text", "Old text", "New\ntext", "New\ntext"],
  [{ type: "text" }, "text", null, "", null],
])("saves correctly typed values from a %j editor", async (editor, type, value, draft, expected) => {
  const onCellSave = vi.fn().mockResolvedValue(undefined);
  const row = { key: "row", value };
  const column = { id: "value", field: "value", header: "Value", accessor: (item) => item.value, nullable: true, type, editor };
  render(<DataGrid rows={[row]} columns={[column]} getRowId={getRowId} onCellSave={onCellSave} />);
  fireEvent.click(screen.getByRole("button", { name: "Edit Value" }));
  const input = screen.getByLabelText("Edit Value");
  expect(input).toHaveFocus();
  fireEvent.change(input, { target: { value: draft } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByRole("button", { name: "Edit Value" });
  if (value === expected) expect(onCellSave).not.toHaveBeenCalled();
  else expect(onCellSave).toHaveBeenCalledWith(row, column, expected);
});

test("clears a nullable number to null and rejects invalid URLs", async () => {
  const onCellSave = vi.fn().mockResolvedValue(undefined);
  const row = { key: "row", budget: 10, website: "https://example.com" };
  const columns = [
    { ...editableColumns[3], nullable: true },
    { id: "website", field: "website", header: "Website", accessor: (item) => item.website, editor: { type: "url" } },
  ];
  render(<DataGrid rows={[row]} columns={columns} getRowId={getRowId} onCellSave={onCellSave} />);
  fireEvent.click(screen.getByRole("button", { name: "Edit Budget" }));
  fireEvent.change(screen.getByLabelText("Edit Budget"), { target: { value: "" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByRole("button", { name: "Edit Budget" });
  expect(onCellSave).toHaveBeenCalledWith(row, columns[0], null);
  fireEvent.click(screen.getByRole("button", { name: "Edit Website" }));
  fireEvent.change(screen.getByLabelText("Edit Website"), { target: { value: "javascript:alert(1)" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid HTTP or HTTPS URL.");
  expect(onCellSave).toHaveBeenCalledTimes(1);
});

test("does not offer configured editors without a save callback", () => {
  render(<DataGrid rows={editableRows} columns={editableColumns} getRowId={getRowId} />);
  expect(screen.getByText("Alpha")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^Edit / })).not.toBeInTheDocument();
});

test("shows icon-only edit actions with accessible names by default", () => {
  render(<DataGrid rows={editableRows} columns={editableColumns} getRowId={getRowId} onCellSave={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Edit Project" }));
  expect(screen.getByRole("button", { name: "Save" })).toHaveTextContent(/^$/);
  expect(screen.getByRole("button", { name: "Cancel" })).toHaveTextContent(/^$/);
  expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("title", "Save");
});

test("allows text edit actions without losing the current draft when options change", () => {
  const props = { rows: editableRows, columns: editableColumns, getRowId, onCellSave: vi.fn() };
  const { rerender } = render(<DataGrid {...props} editingOptions={{ actionDisplay: "text", actionPosition: "left" }} />);
  fireEvent.click(screen.getByRole("button", { name: "Edit Project" }));
  fireEvent.change(screen.getByLabelText("Edit Project"), { target: { value: "Draft" } });
  expect(screen.getByRole("button", { name: "Save" })).toHaveTextContent("Save");
  expect(screen.getByRole("button", { name: "Cancel" })).toHaveTextContent("Cancel");

  rerender(<DataGrid {...props} editingOptions={{ actionDisplay: "icons", actionPosition: "right" }} />);
  expect(screen.getByRole("button", { name: "Save" })).toHaveTextContent(/^$/);
  expect(screen.getByLabelText("Edit Project")).toHaveValue("Draft");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(props.onCellSave).not.toHaveBeenCalled();
});

test("warns about invalid config fields and keeps valid fields and rows", () => {
  const config = {
    rowId: "key",
    columns: [{ ...editableColumns[0], width: "wide", tag: { background: "not-a-color" } }],
    features: { allowEditing: "false", allowSelection: false },
    appearance: { design: "unknown", showDesignSwitcher: false },
    pagination: { defaultPageSize: 1, pageSizes: [1, 2], mode: "invalid" },
    filtering: { operators: { text: [] } },
    formatting: { timeZone: "Not/AZone" },
  };
  render(<DataGrid {...splitGridBinding(config)} rows={editableRows} onCellSave={vi.fn()} columnSettingsKey="fallbacks" />);
  const warning = screen.getByRole("alert");
  for (const path of ["features.allowEditing", "appearance.design", "pagination.mode", "filtering.operators.text",
    "formatting.timeZone", "columns[0].width", "columns[0].tag"]) {
    expect(warning).toHaveTextContent(path);
  }
  expect(warning).toHaveTextContent("features.allowEditing: must be true or false. Using false.");
  expect(warning).toHaveTextContent('formatting.timeZone: must be a supported time zone. Using "UTC".');
  expect(screen.getByRole("cell", { name: "Alpha" })).toBeVisible();
  expect(screen.getByRole("combobox", { name: "Rows per page" })).toHaveValue("1");
  expect(screen.queryByRole("combobox", { name: "Design" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Edit Project" })).not.toBeInTheDocument();
});

test.each([
  { actionDisplay: "unknown" },
  { actionPosition: "bottom" },
])("reports invalid edit-action configuration and uses its default: %j", (editingOptions) => {
  render(<DataGrid rows={editableRows} columns={editableColumns} getRowId={getRowId}
    onCellSave={vi.fn()} editingOptions={editingOptions} />);
  expect(screen.getByRole("alert")).toHaveTextContent(new RegExp(`editing\\.${Object.keys(editingOptions)[0]}`));
  fireEvent.click(screen.getByRole("button", { name: "Edit Project" }));
  expect(screen.getByRole("button", { name: "Save" })).toBeVisible();
});

test("shows an inline error when a caller does not supply a usable row identity", () => {
  render(<><h2>Outside the grid</h2><DataGrid rows={editableRows} columns={editableColumns} config={{ rowId: true }} /></>);
  expect(screen.getByRole("heading", { name: "Outside the grid" })).toBeVisible();
  expect(screen.getByRole("alert")).toHaveTextContent(/rowId/);
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test("keeps a column read-only when its legacy dropdown choices are invalid", () => {
  const owner = { ...editableColumns[2], filter: "select", editor: { type: "select", options: "Ada" } };
  render(<DataGrid rows={editableRows} columns={[owner]} getRowId={getRowId} onCellSave={vi.fn()} />);
  expect(screen.getByRole("alert")).toHaveTextContent("columns[0].editor.options");
  expect(screen.getByRole("cell", { name: "Ada" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Edit Owner" })).not.toBeInTheDocument();
});
