import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import DataGrid from "../../integrations/charts.jsx";

test("exposes history controls and shortcuts without intercepting text-input undo", () => {
  const undo = vi.fn(), redo = vi.fn();
  render(<DataGrid rows={[{ id: 1, name: "Ada" }]} columns={[{ id: "name", field: "name" }]}
    history={{ canUndo: true, canRedo: true, undo, redo, busy: false, error: null }} />);
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  fireEvent.click(screen.getByRole("button", { name: "Redo" }));
  expect(undo).toHaveBeenCalledOnce();
  expect(redo).toHaveBeenCalledOnce();
  fireEvent.keyDown(screen.getByRole("table"), { key: "z", ctrlKey: true });
  expect(undo).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
  fireEvent.keyDown(screen.getByRole("searchbox"), { key: "z", ctrlKey: true });
  expect(undo).toHaveBeenCalledTimes(2);
});
