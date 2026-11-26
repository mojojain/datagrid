import { screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { renderWithApp } from "@/test-utils";
import { GET } from "./api/default/route";
import Home from "./page";

afterEach(() => vi.unstubAllGlobals());

test("renders the configured Default showcase directly without a redirect", async () => {
  vi.stubGlobal("fetch", vi.fn((url) => GET(new Request(`http://localhost${url}`))));
  renderWithApp(<Home />);

  const table = await screen.findByRole("table", { name: "Default grid" });
  expect(within(table).getByRole("columnheader", { name: /Score/ })).toBeInTheDocument();
  expect(within(table).getByRole("columnheader", { name: /Reference/ })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Add record" })).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: "Edit Name" }).length).toBeGreaterThan(0);
  expect(screen.getByRole("link", { name: "Default", exact: true })).toHaveAttribute("aria-current", "page");
  expect(fetch).toHaveBeenCalledWith("/api/default", { signal: expect.any(AbortSignal) });
});
