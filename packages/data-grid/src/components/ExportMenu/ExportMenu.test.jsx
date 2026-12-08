import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import ExportMenu from "./ExportMenu.jsx";

test("the icon-only action asks for CSV, Excel or PDF before exporting filtered rows", () => {
  const onExport = vi.fn();
  render(<ExportMenu selectedCount={0} onExport={onExport} />);
  const trigger = screen.getByRole("button", { name: "Export", exact: true });
  expect(trigger).toHaveTextContent(/^$/);
  expect(trigger).toHaveAttribute("title", "Export");
  expect(trigger.querySelector("svg")).not.toBeNull();
  fireEvent.click(trigger);
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent.replace(/\.[a-z]+/g, "").trim())).toEqual(["CSV", "Excel", "PDF"]);
  expect(onExport).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("menuitem", { name: "Excel", exact: true }));
  expect(onExport).toHaveBeenCalledWith("filtered", "xlsx");
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});

test("format selection preserves filtered versus selected scope and supports going back", () => {
  const onExport = vi.fn();
  render(<ExportMenu selectedCount={2} onExport={onExport} />);
  const trigger = screen.getByRole("button", { name: "Export", exact: true });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("menuitem", { name: "PDF", exact: true }));
  expect(onExport).not.toHaveBeenCalled();
  expect(screen.getByRole("menuitem", { name: "Export filtered rows" })).toHaveFocus();
  fireEvent.click(screen.getByRole("menuitem", { name: "Back to formats" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Excel", exact: true }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Export selected rows" }));
  expect(onExport).toHaveBeenCalledWith("selected", "xlsx");
  expect(trigger).toHaveFocus();
});

test("keyboard and outside dismissal work through both export steps", () => {
  render(<><ExportMenu selectedCount={1} onExport={vi.fn()} /><input aria-label="Outside" /></>);
  const trigger = screen.getByRole("button", { name: "Export", exact: true });
  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  const csv = screen.getByRole("menuitem", { name: "CSV", exact: true });
  expect(csv).toHaveFocus();
  fireEvent.keyDown(csv, { key: "End" });
  const pdf = screen.getByRole("menuitem", { name: "PDF", exact: true });
  expect(pdf).toHaveFocus();
  fireEvent.click(pdf);
  fireEvent.keyDown(screen.getByRole("menuitem", { name: "Export filtered rows" }), { key: "Escape" });
  expect(trigger).toHaveFocus();
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  fireEvent.click(trigger);
  fireEvent.pointerDown(screen.getByRole("textbox"));
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  fireEvent.click(trigger);
  expect(screen.getByRole("menuitem", { name: "CSV", exact: true })).toBeInTheDocument();
});
