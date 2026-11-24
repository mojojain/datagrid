import { render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import SalesLayout from "./sales/layout";
import SalesPage from "./sales/page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/sales",
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test("uses route links for templates and their Structure child pages", () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ sales: [] }),
  }));
  render(<SalesLayout><SalesPage /></SalesLayout>);

  expect(screen.getByRole("link", { name: "Employees", exact: true })).toHaveAttribute("href", "/employees");
  expect(screen.getByRole("link", { name: "Sales", exact: true })).toHaveAttribute("href", "/sales");
  expect(screen.getByRole("link", { name: "Blogs", exact: true })).toHaveAttribute("href", "/blogs");
  expect(screen.getByRole("link", { name: "Sales Structure" })).toHaveAttribute("href", "/sales/structure");
});

