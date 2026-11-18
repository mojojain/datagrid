import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import DataGrid from "./DataGrid";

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
      <section aria-label="First grid"><DataGrid rows={projects} columns={columns} getRowId={getRowId} /></section>
      <section aria-label="Second grid"><DataGrid rows={projects} columns={columns} getRowId={getRowId} /></section>
    </>,
  );
  const first = within(screen.getByRole("region", { name: "First grid" }));
  const second = within(screen.getByRole("region", { name: "Second grid" }));
  expect(first.getByLabelText("Filter Project").id).not.toBe(second.getByLabelText("Filter Project").id);

  fireEvent.change(first.getByLabelText("Filter Project"), { target: { value: "Alpha" } });
  expect(first.queryByRole("link", { name: "Beta" })).not.toBeInTheDocument();
  expect(second.getByRole("link", { name: "Beta" })).toBeInTheDocument();
});
