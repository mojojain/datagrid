import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

process.env.GRID_DATABASE_PATH = ":memory:";

if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal ??= function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close ??= function () { this.removeAttribute("open"); };
}

vi.mock("next/server", async (importOriginal) => ({
  ...await importOriginal(),
  connection: vi.fn().mockResolvedValue(undefined),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  if (typeof localStorage !== "undefined") localStorage.clear();
  vi.useRealTimers();
});
