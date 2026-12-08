import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import PushPanel from "./PushPanel.jsx";

test("standalone panels respect busy saves and Escape dismissal", () => {
  const onClose = vi.fn();
  const view = render(<PushPanel title="Standalone" onClose={onClose} busy><p>Form content</p></PushPanel>);
  const panel = screen.getByRole("region", { name: "Standalone" });
  expect(panel).toHaveFocus();
  fireEvent.keyDown(panel, { key: "Escape" });
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Close" })).toBeDisabled();
  view.rerender(<PushPanel title="Standalone" onClose={onClose}><p>Form content</p></PushPanel>);
  fireEvent.keyDown(panel, { key: "Enter" });
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.keyDown(panel, { key: "Escape" });
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("restores focus to the connected trigger when a standalone panel closes", async () => {
  function Example() {
    const [open, setOpen] = useState(false);
    return <>
      <button onClick={() => setOpen(true)}>Open panel</button>
      {open && <PushPanel title="Focus panel" onClose={() => setOpen(false)}>Content</PushPanel>}
    </>;
  }
  render(<Example />);
  const trigger = screen.getByRole("button", { name: "Open panel" });
  trigger.focus();
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  await waitFor(() => expect(trigger).toHaveFocus());
});
