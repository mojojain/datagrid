import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { usePathname } from "next/navigation";
import { renderWithApp } from "@/test-utils";
import Demo from "./DemoPage";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));
beforeEach(() => usePathname.mockReturnValue("/demo"));

function renderStockDemo() {
  const view = renderWithApp(<Demo />);
  fireEvent.click(screen.getByRole("tab", { name: "Stock Ticker" }));
  return view;
}

test("provides three domain-specific tabs with an employee grid initially active", () => {
  renderWithApp(<Demo />);
  const tabs = within(screen.getByRole("tablist", { name: "Demo datasets" })).getAllByRole("tab");
  expect(tabs.map((tab) => tab.textContent.replace(/\d+$/, "").trim())).toEqual([
    "Employee Management", "Project Management", "Stock Ticker",
  ]);
  expect(screen.queryByRole("tab", { name: "Order Management" })).not.toBeInTheDocument();
  expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("tabpanel", { name: "Employee Management" })).toHaveAttribute("id", tabs[0].getAttribute("aria-controls"));
  expect(screen.getByRole("table", { name: "Employee Management" })).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Ada Morgan" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Sort by Salary" })).toBeInTheDocument();
  expect(screen.queryByRole("table", { name: "Stock Ticker" })).not.toBeInTheDocument();
  expect(screen.queryByRole("combobox", { name: "Direction" })).not.toBeInTheDocument();
});

test("project and stock tabs expose their own records, columns and rich cells", () => {
  renderWithApp(<Demo />);
  fireEvent.click(screen.getByRole("tab", { name: "Project Management" }));
  expect(screen.getByRole("table", { name: "Project Management" })).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Customer Portal" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Sort by Budget" })).toBeInTheDocument();
  expect(screen.getAllByRole("progressbar", { name: "Progress" }).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("tab", { name: "Stock Ticker" }));
  expect(screen.getByRole("button", { name: "Sort by Market cap" })).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Analyst rating: 5 out of 5" })).toBeInTheDocument();
});

test("tab views retain independent query, columns, grouping and design and reset only the active grid", () => {
  renderWithApp(<Demo />);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Ada" } });
  fireEvent.click(screen.getByRole("button", { name: "Hide Salary column" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Group loaded rows by" }), { target: { value: "department" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Design" }), { target: { value: "light" } });
  fireEvent.click(screen.getByRole("tab", { name: "Stock Ticker" }));
  expect(screen.queryByRole("searchbox", { name: "Search all columns" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  expect(screen.getByRole("searchbox", { name: "Search all columns" })).toHaveValue("");
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Nova" } });
  fireEvent.click(screen.getByRole("button", { name: "Hide Market cap column" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Group loaded rows by" }), { target: { value: "sector" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Design" }), { target: { value: "dark" } });
  fireEvent.click(screen.getByRole("tab", { name: "Employee Management" }));
  expect(screen.getByRole("searchbox", { name: "Search all columns" })).toHaveValue("Ada");
  expect(screen.getByRole("combobox", { name: "Design" })).toHaveValue("light");
  expect(screen.getByRole("combobox", { name: "Group loaded rows by" })).toHaveValue("department");
  expect(screen.queryByRole("button", { name: "Sort by Salary" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reset demo" }));
  expect(screen.getByRole("button", { name: "Search and filters" })).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  expect(screen.getByRole("searchbox", { name: "Search all columns" })).toHaveValue("");
  expect(screen.getByRole("button", { name: "Sort by Salary" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "Stock Ticker" }));
  expect(screen.getByRole("searchbox", { name: "Search all columns" })).toHaveValue("Nova");
  expect(screen.getByRole("combobox", { name: "Design" })).toHaveValue("dark");
  expect(screen.getByRole("combobox", { name: "Group loaded rows by" })).toHaveValue("sector");
  expect(screen.queryByRole("button", { name: "Sort by Market cap" })).not.toBeInTheDocument();
});

test("the dedicated demo uses product navigation and the real DataGrid instead of workspace chrome", () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  renderStockDemo();
  expect(screen.getByRole("heading", { level: 1, name: "DataGrid, in action." })).toBeInTheDocument();
  expect(screen.getByRole("table", { name: "Stock Ticker" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Data Grid", exact: true })).toHaveAttribute("aria-current", "location");
  expect(screen.queryByRole("navigation", { name: "Navigation" })).not.toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Analyst rating: 5 out of 5" })).toBeInTheDocument();
  expect(screen.getByText("Fictional companies", { exact: false })).toBeInTheDocument();
  expect(fetch).not.toHaveBeenCalled();
});

test("column chips and inline row grouping use the native grid controls", () => {
  renderStockDemo();
  fireEvent.click(screen.getByRole("button", { name: "Hide Market cap column" }));
  expect(screen.queryByRole("button", { name: "Sort by Market cap" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Show Market cap column" })).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Group loaded rows by" }), { target: { value: "sector" } });
  expect(screen.getByRole("button", { name: "Sector: Technology (4)" })).toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "Group loaded rows by" })).toHaveValue("sector");
  fireEvent.change(screen.getByRole("combobox", { name: "Group loaded rows by" }), { target: { value: "exchange" } });
  expect(screen.queryByRole("button", { name: "Sector: Technology (4)" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Exchange: NASDAQ (6)" })).toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "Group loaded rows by" }), { target: { value: "" } });
  expect(screen.queryByRole("button", { name: "Exchange: NASDAQ (6)" })).not.toBeInTheDocument();
});

test("reset restores columns, pinning, query, grouping and design and keeps keyboard focus", () => {
  renderStockDemo();
  fireEvent.click(screen.getByRole("button", { name: "Hide Market cap column" }));
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Group loaded rows by" }), { target: { value: "sector" } });
  fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Nova" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Design" }), { target: { value: "light" } });
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Pin Exchange" }), { target: { value: "right" } });
  fireEvent.click(screen.getByRole("button", { name: "Close", exact: true }));
  const reset = screen.getByRole("button", { name: "Reset demo" });
  reset.focus();
  fireEvent.click(reset);
  expect(screen.getByRole("button", { name: "Reset demo" })).toHaveFocus();
  expect(screen.getByRole("button", { name: "Search and filters" })).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  expect(screen.getByRole("searchbox", { name: "Search all columns" })).toHaveValue("");
  expect(screen.getByRole("combobox", { name: "Group loaded rows by" })).toHaveValue("");
  expect(screen.getByRole("combobox", { name: "Design" })).toHaveValue("graphite");
  expect(screen.getByRole("button", { name: "Sort by Market cap" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Sort by Exchange" }).closest("th")).not.toHaveAttribute("data-pinned");
  expect(screen.getByRole("button", { name: "Sort by Symbol" }).closest("th")).toHaveAttribute("data-pinned", "left");
});

test("the chip controls never hide the final column and report storage write failures", () => {
  renderStockDemo();
  const strip = within(screen.getByRole("group", { name: "Visible demo columns" }));
  for (const button of strip.getAllByRole("button").slice(0, -1)) fireEvent.click(button);
  expect(strip.getByRole("button", { name: "Hide Sector column" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Reset demo" }));
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Blocked"); });
  fireEvent.click(screen.getByRole("button", { name: "Hide Market cap column" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Unable to access saved column settings.");
  expect(screen.getByRole("button", { name: "Sort by Market cap" })).toBeInTheDocument();
});
