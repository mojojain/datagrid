import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import AnchoredPopover from "./AnchoredPopover.jsx";

afterEach(() => vi.unstubAllGlobals());

test("focuses its first control and dismisses on outside interaction or Escape, not inside clicks", () => {
  const triggerRef = createRef();
  const onClose = vi.fn();
  render(<>
    <button ref={triggerRef}>Open filters</button>
    <button>Outside</button>
    <AnchoredPopover id="popover" label="Filters" triggerRef={triggerRef} onClose={onClose}>
      <input aria-label="Filter value" />
    </AnchoredPopover>
  </>);
  const input = screen.getByRole("textbox", { name: "Filter value" });
  expect(input).toHaveFocus();
  fireEvent.pointerDown(input);
  fireEvent.pointerDown(triggerRef.current);
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
  expect(onClose).toHaveBeenCalledTimes(1);
  fireEvent.keyDown(input, { key: "Escape" });
  expect(onClose).toHaveBeenCalledTimes(2);
  expect(triggerRef.current).toHaveFocus();
  fireEvent.blur(input, { relatedTarget: triggerRef.current });
  expect(onClose).toHaveBeenCalledTimes(2);
  fireEvent.blur(input, { relatedTarget: screen.getByRole("button", { name: "Outside" }) });
  expect(onClose).toHaveBeenCalledTimes(3);
});

test("positions a tall popup above a low trigger and disconnects its resize observer", () => {
  const disconnect = vi.fn();
  const observe = vi.fn();
  let resize;
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback) { resize = callback; }
    observe(element) { observe(element); }
    disconnect() { disconnect(); }
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    top: 700, bottom: 730, left: 20, right: 60, width: 200, height: 100,
  });
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(200);
  const triggerRef = createRef();
  const view = render(<>
    <button ref={triggerRef}>Trigger</button>
    <AnchoredPopover id="positioned" label="Positioned" triggerRef={triggerRef} onClose={vi.fn()} align="end">
      <button>Popup action</button>
    </AnchoredPopover>
  </>);
  const popup = screen.getByRole("dialog", { name: "Positioned" });
  expect(popup).toHaveStyle({ top: "592px", left: "8px" });
  expect(screen.getByRole("button", { name: "Popup action" })).toHaveFocus();
  resize();
  fireEvent(window, new Event("resize"));
  expect(observe).toHaveBeenCalledWith(popup);
  view.unmount();
  expect(disconnect).toHaveBeenCalledTimes(1);
});
