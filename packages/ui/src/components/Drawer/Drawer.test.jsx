import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import Drawer from "./Drawer.jsx";

test("closes on Escape unless a save is in progress", () => {
  const onClose = vi.fn();
  const { rerender } = render(<Drawer title="Test drawer" onClose={onClose} busy><p>Content</p></Drawer>);
  const dialog = screen.getByRole("dialog", { name: "Test drawer" });
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Close" })).toBeDisabled();
  rerender(<Drawer title="Test drawer" onClose={onClose}><p>Content</p></Drawer>);
  fireEvent.keyDown(dialog, { key: "Enter" });
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(onClose).toHaveBeenCalledTimes(1);
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(onClose).toHaveBeenCalledTimes(2);
});
