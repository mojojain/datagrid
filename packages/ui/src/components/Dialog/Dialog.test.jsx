import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import Dialog from "./Dialog.jsx";

test("modal dialogs dismiss only on a backdrop click outside their bounds", () => {
  const onClose = vi.fn();
  render(<Dialog title="Confirm" onClose={onClose}><button>Inside action</button></Dialog>);
  const dialog = screen.getByRole("dialog", { name: "Confirm" });
  vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue({ left: 10, right: 100, top: 10, bottom: 100 });
  fireEvent.click(screen.getByRole("button", { name: "Inside action" }));
  fireEvent.click(dialog, { clientX: 50, clientY: 50 });
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.click(dialog, { clientX: 5, clientY: 50 });
  fireEvent.click(dialog, { clientX: 105, clientY: 50 });
  fireEvent.click(dialog, { clientX: 50, clientY: 5 });
  fireEvent.click(dialog, { clientX: 50, clientY: 105 });
  expect(onClose).toHaveBeenCalledTimes(4);
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(onClose).toHaveBeenCalledTimes(5);
});

test("busy modal dialogs ignore backdrop and Escape dismissals until saving finishes", () => {
  const onClose = vi.fn();
  const view = render(<Dialog title="Saving" onClose={onClose} busy>Content</Dialog>);
  const dialog = screen.getByRole("dialog", { name: "Saving" });
  fireEvent.click(dialog, { clientX: -1 });
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Close" })).toBeDisabled();
  view.rerender(<Dialog title="Saving" onClose={onClose}>Content</Dialog>);
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(onClose).toHaveBeenCalledTimes(1);
});
