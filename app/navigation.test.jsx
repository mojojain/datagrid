import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Home from "./page";
import { GET as sales } from "./api/sales/route";
import { GET as blogs } from "./api/blogs/route";
import { GET as employees } from "./api/employees/route";

afterEach(() => vi.unstubAllGlobals());

test("places demo controls in the header and opens each template's grid and JSON Structure views", async () => {
  vi.stubGlobal("fetch", vi.fn((url) => {
    const request = new Request(`http://localhost${url}`);
    if (url.startsWith("/api/sales")) return sales(request);
    if (url.startsWith("/api/blogs")) return blogs(request);
    return employees(request);
  }));
  render(<Home />);
  const header = screen.getByRole("banner");
  const scenario = within(header).getByRole("combobox", { name: "Demo API response" });
  expect(within(scenario).getByRole("option", { name: "10,000 records" })).toBeInTheDocument();
  expect(within(scenario).getByRole("option", { name: "1 million records" })).toBeInTheDocument();

  for (const [name, title, field] of [
    ["Employees", "Employees", "name"],
    ["Blogs", "Blog posts", "authorEmail"],
    ["Sales", "Sales report", "amount"],
  ]) {
    fireEvent.click(screen.getByRole("button", { name, exact: true }));
    await screen.findByRole("table", { name: title });
    fireEvent.click(screen.getByRole("button", { name: `${name} Structure` }));
    const json = JSON.parse(screen.getByLabelText("Grid configuration").textContent);
    expect(json.columns.some((column) => column.field === field)).toBe(true);
    expect(json.features.allowResize).toBeTypeOf("boolean");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: `${name} Data Grid` }));
    await screen.findByRole("table", { name: title });
  }
});

test("has a Data Grid header and switches all templates from the sidebar without URL parameters", async () => {
  vi.stubGlobal("fetch", vi.fn((url) => {
    if (url.startsWith("/api/sales")) return sales();
    if (url.startsWith("/api/blogs")) return blogs();
    return employees(new Request(`http://localhost${url}`));
  }));
  render(<Home />);
  expect(screen.getByRole("heading", { name: "Data Grid", level: 1 })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Blogs", exact: true }));
  await screen.findByRole("table", { name: "Blog posts" });
  expect(screen.getByRole("button", { name: "Add blog post" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Employees", exact: true }));
  await screen.findByRole("table", { name: "Employees" });
  expect(screen.getByRole("button", { name: "Add employee" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Sales", exact: true }));
  await screen.findByRole("table", { name: "Sales report" });
  expect(screen.getByRole("button", { name: "Add sale" })).toBeInTheDocument();
  const reportHeader = screen.getByRole("heading", { name: "Sales report", level: 2 }).closest("header");
  expect(reportHeader).not.toBeNull();
  expect(within(reportHeader).getAllByRole("button")).toHaveLength(3);
  expect(window.location.search).toBe("");
});
