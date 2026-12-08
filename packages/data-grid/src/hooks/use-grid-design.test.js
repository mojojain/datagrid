import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useGridDesign } from "./use-grid-design.js";

afterEach(() => vi.unstubAllGlobals());

test("persists standalone designs per grid and restores them across remounts", () => {
  const first = renderHook(() => useGridDesign("inherit", "first"));
  const second = renderHook(() => useGridDesign("dark", "second"));
  act(() => first.result.current.change("light"));
  expect(first.result.current.design).toBe("light");
  expect(second.result.current.design).toBe("dark");
  first.unmount();
  const restored = renderHook(() => useGridDesign("inherit", "first"));
  expect(restored.result.current.design).toBe("light");
});

test.each(["unsupported", "classic", "ocean", "forest", "plum", "amber"])("reports invalid or retired stored design %s and recovers after a valid selection", (design) => {
  sessionStorage.setItem("datagrid:design:default", design);
  const { result } = renderHook(() => useGridDesign("inherit"));
  expect(result.current.design).toBe("inherit");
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
    initialProps: { design: "inherit" },
  });
  act(() => result.current.change("minimalist"));
  expect(change).toHaveBeenCalledWith("minimalist");
  expect(sessionStorage.getItem("datagrid:design:controlled")).toBeNull();
  rerender({ design: "minimalist" });
  expect(result.current.design).toBe("minimalist");
});

test("reports blocked design reads and writes explicitly", () => {
  const read = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Read denied"); });
  const view = renderHook(() => useGridDesign("inherit", "blocked"));
  expect(view.result.current.design).toBe("inherit");
  expect(view.result.current.error).toContain("Unable to save or restore");
  view.unmount();
  read.mockRestore();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Write denied"); });
  const { result } = renderHook(() => useGridDesign("inherit", "blocked"));
  act(() => result.current.change("dark"));
  expect(result.current.error).toBe("Write denied");
  expect(result.current.design).toBe("inherit");
});

test("reports a non-Error failure from the integrating app", () => {
  const { result } = renderHook(() => useGridDesign("inherit", "controlled", () => { throw "Denied"; }));
  act(() => result.current.change("dark"));
  expect(result.current.error).toContain("Unable to save or restore");
});
