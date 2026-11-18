import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

vi.mock("next/navigation", async () => {
  const { useMemo, useSyncExternalStore } = await import("react");
  const subscribe = (listener) => {
    window.addEventListener("popstate", listener);
    return () => window.removeEventListener("popstate", listener);
  };

  return {
    useSearchParams() {
      const query = useSyncExternalStore(
        subscribe,
        () => window.location.search,
        () => "",
      );
      return useMemo(() => new URLSearchParams(query), [query]);
    },
  };
});

beforeEach(() => {
  if (typeof window === "undefined") return;
  window.history.replaceState(null, "", "/");

  // Next.js notifies useSearchParams when native history methods are called.
  for (const method of ["pushState", "replaceState"]) {
    const original = window.history[method].bind(window.history);
    vi.spyOn(window.history, method).mockImplementation((...args) => {
      original(...args);
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
  }
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});
