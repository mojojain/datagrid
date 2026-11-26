import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useGridDesign } from "./use-grid-design";

afterEach(() => vi.unstubAllGlobals());

test("persists standalone designs per grid and restores them across remounts", () => {
  const first = renderHook(() => useGridDesign("classic", "first"));
  const second = renderHook(() => useGridDesign("plum", "second"));
  act(() => first.result.current.change("amber"));
  expect(first.result.current.design).toBe("amber");
  expect(second.result.current.design).toBe("plum");
  first.unmount();
  const restored = renderHook(() => useGridDesign("classic", "first"));
  expect(restored.result.current.design).toBe("amber");
});

test("reports invalid stored designs and recovers when a valid design is selected", () => {
  sessionStorage.setItem("datagrid:design:default", "unsupported");
  const { result } = renderHook(() => useGridDesign("classic"));
  expect(result.current.design).toBe("classic");
  expect(result.current.error).toContain("saved grid design is invalid");
  act(() => result.current.change("graphite"));
  expect(result.current.design).toBe("graphite");
  expect(result.current.error).toBeNull();
  act(() => result.current.change("unsupported"));
  expect(result.current.design).toBe("graphite");
  expect(result.current.error).toContain("saved grid design is invalid");
});

test("controlled designs call the app and do not write standalone session preferences", () => {
  const change = vi.fn();
  const { result, rerender } = renderHook(({ design }) => useGridDesign(design, "controlled", change), {
    initialProps: { design: "classic" },
  });
  act(() => result.current.change("minimalist"));
  expect(change).toHaveBeenCalledWith("minimalist");
  expect(sessionStorage.getItem("datagrid:design:controlled")).toBeNull();
  rerender({ design: "minimalist" });
  expect(result.current.design).toBe("minimalist");
});

test("reports blocked design reads and writes explicitly", () => {
  const read = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Read denied"); });
  const view = renderHook(() => useGridDesign("classic", "blocked"));
  expect(view.result.current.design).toBe("classic");
  expect(view.result.current.error).toContain("Unable to save or restore");
  view.unmount();
  read.mockRestore();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Write denied"); });
  const { result } = renderHook(() => useGridDesign("classic", "blocked"));
  act(() => result.current.change("ocean"));
  expect(result.current.error).toBe("Write denied");
  expect(result.current.design).toBe("classic");
});

test("reports a non-Error failure from the integrating app", () => {
  const { result } = renderHook(() => useGridDesign("classic", "controlled", () => { throw "Denied"; }));
  act(() => result.current.change("plum"));
  expect(result.current.error).toContain("Unable to save or restore");
});
