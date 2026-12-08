
import { splitGridBinding } from "@datagrid/data-grid/validation";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import DataGrid from "../../integrations/charts.jsx";

const rows = Array.from({ length: 10 }, (_, index) => ({ id: index + 1, name: `Record ${index + 1}` }));
const config = {
  rowId: "id",
  columns: [{ id: "name", field: "name", header: "Name", filter: "text" }],
  pagination: { defaultPageSize: 1, pageSizes: [1, 5] },
};
afterEach(() => vi.unstubAllGlobals());

test("navigates numbered pages and validates Go to page without moving on invalid input", () => {
  render(<DataGrid rows={rows} {...splitGridBinding(config)} />);
  const input = screen.getByRole("spinbutton", { name: "Go to page" });
  for (const value of ["", "0", "11", "1.5"]) {
    fireEvent.change(input, { target: { value } });
    fireEvent.click(screen.getByRole("button", { name: "Go", exact: true }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a whole page number between 1 and 10.");
    expect(screen.getByRole("button", { name: "Go to page 1" })).toHaveAttribute("aria-current", "page");
  }
  fireEvent.change(input, { target: { value: "6" } });
  fireEvent.submit(screen.getByRole("form", { name: "Go to page" }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Record 6" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Go to page 6" })).toHaveAttribute("aria-current", "page");
  fireEvent.click(screen.getByRole("button", { name: "Go to page 10" }));
  expect(screen.getByRole("cell", { name: "Record 10" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  expect(screen.getByRole("spinbutton", { name: "Go to page" })).toHaveValue(10);
});

test("hides only arrow controls when navigation icons are disabled", () => {
  render(<DataGrid rows={rows} {...splitGridBinding(config)} paginationOptions={{ showNavigationIcons: false }} />);
  expect(screen.queryByRole("button", { name: "Next page" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Previous page" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Go to page 3" }));
  expect(screen.getByRole("cell", { name: "Record 3" })).toBeInTheDocument();
});

test("none mode displays all filtered rows without pagination controls", () => {
  render(<DataGrid rows={rows} {...splitGridBinding(config)} paginationOptions={{ mode: "none" }} />);
  expect(screen.getAllByRole("row")).toHaveLength(11);
  expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Record 10" } });
  expect(screen.getAllByRole("row")).toHaveLength(2);
  expect(screen.getByRole("cell", { name: "Record 10" })).toBeInTheDocument();
});

test("lazy button mode appends batches and resets the batch when searching", () => {
  render(<DataGrid rows={rows.slice(0, 3)} {...splitGridBinding(config)} paginationOptions={{ mode: "lazy", lazyLoadTrigger: "button" }} />);
  fireEvent.click(screen.getByRole("button", { name: "Load more" }));
  expect(screen.getByText("1-2 of 3 records")).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Record 1" })).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Record 2" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Load more" }));
  expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Record 3" } });
  expect(screen.getByText("1-1 of 1 records")).toBeInTheDocument();
});

test("lazy scroll mode requests one batch per intersection and disconnects on unmount", () => {
  let notify;
  const disconnect = vi.fn();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback) { notify = callback; }
    observe() {}
    disconnect() { disconnect(); }
  });
  const view = render(<DataGrid rows={rows} {...splitGridBinding(config)} paginationOptions={{ mode: "lazy", lazyLoadTrigger: "scroll" }} />);
  const firstObserver = notify;
  act(() => firstObserver([{ isIntersecting: false }]));
  expect(screen.getByText("1-1 of 10 records")).toBeInTheDocument();
  act(() => {
    firstObserver([{ isIntersecting: true }]);
    firstObserver([{ isIntersecting: true }]);
  });
  expect(screen.getByText("1-2 of 10 records")).toBeInTheDocument();
  view.unmount();
  expect(disconnect).toHaveBeenCalled();
});

test("raw tagged values still sort and filter without a remove action", () => {
  const columns = [{
    id: "name", field: "name", header: "Name", filter: "select", options: ["Alpha", "Beta"],
    tag: { background: "white", color: "black", colors: { Alpha: { background: "#abcdef" } } },
  }];
  render(<DataGrid rows={[{ id: 1, name: "Beta" }, { id: 2, name: "Alpha" }]} columns={columns} config={{ rowId: "id" }}
    filteringOptions={{ placement: "toolbar" }} />);
  const tag = within(screen.getByRole("cell", { name: "Alpha" })).getByText("Alpha");
  expect(tag).toHaveStyle({ "--cell-tag-background": "#abcdef", "--cell-tag-color": "black" });
  expect(within(tag).queryByRole("button")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Sort by Name" }));
  expect(screen.getAllByRole("row")[1]).toHaveTextContent("Alpha");
  fireEvent.change(screen.getByRole("combobox", { name: "Filter Name" }), { target: { value: "Beta" } });
  expect(screen.getByRole("cell", { name: "Beta" })).toBeInTheDocument();
  expect(screen.queryByRole("cell", { name: "Alpha" })).not.toBeInTheDocument();
});

test("removes search, basic, and advanced tags independently and closes filter popovers", () => {
  render(<DataGrid rows={rows} {...splitGridBinding(config)} initialPageSize={10} filteringOptions={{ placement: "toolbar" }} />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Record 1" } });
  fireEvent.change(screen.getByRole("searchbox", { name: "Filter Name" }), { target: { value: "Record 10" } });
  expect(screen.getByText("1-1 of 1 records")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove filter: Search: Record 1" }));
  expect(screen.getByRole("searchbox", { name: "Search all columns" })).toHaveValue("");
  fireEvent.click(screen.getByRole("button", { name: "Remove filter: Name: Contains Record 10" }));
  expect(screen.getByText("1-10 of 10 records")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  fireEvent.change(screen.getByLabelText("Condition 1 value"), { target: { value: "Record 1" } });
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog", { name: "Advanced filters" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove filter: Name: Contains Record 1" }));
  expect(screen.getByText("1-10 of 10 records")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
  fireEvent.pointerDown(screen.getByRole("searchbox", { name: "Search all columns" }));
  expect(screen.queryByRole("dialog", { name: "Advanced filters" })).not.toBeInTheDocument();
});
