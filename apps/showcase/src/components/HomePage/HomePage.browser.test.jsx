import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import HomePage from "./HomePage.jsx";
import "@/app/globals.css";

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>,
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

test.each([
  [320, "light"], [768, "light"], [1440, "light"],
  [320, "dark"], [768, "dark"], [1440, "dark"],
])("at %dpx in %s mode the homepage fits, and only the preview table scrolls horizontally", async (width, mode) => {
  await page.viewport(width, 900);
  render(<div style={{ colorScheme: mode, fontFamily: "Arial" }}><HomePage /></div>);
  const landing = screen.getByRole("main").parentElement;
  expect(landing.scrollWidth).toBeLessThanOrEqual(landing.clientWidth + 1);
  const preview = screen.getByRole("region", { name: "Preview table, scroll horizontally to explore all columns" });
  if (width === 320) {
    expect(preview.scrollWidth).toBeGreaterThan(preview.clientWidth);
    preview.scrollLeft = 100;
    await expect.poll(() => preview.scrollLeft).toBe(100);
    expect(landing.scrollLeft).toBe(0);
  }
  landing.scrollTop = 500;
  await expect.poll(() => landing.scrollTop).toBe(500);
  expect(screen.getByRole("banner").getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
  const heading = screen.getByRole("heading", { name: /Complex data.*Clear possibilities/ });
  expect(heading.getBoundingClientRect().right).toBeLessThanOrEqual(landing.getBoundingClientRect().right);
});

test("the mobile menu supports keyboard opening, focus management and Escape", async () => {
  await page.viewport(390, 844);
  render(<HomePage />);
  const toggle = screen.getByRole("button", { name: "Open navigation" });
  expect(screen.queryByRole("navigation", { name: "Primary" })).toBeNull();
  toggle.focus();
  await userEvent.keyboard("{Enter}");
  expect(screen.getByRole("navigation", { name: "Primary" })).toBeInTheDocument();
  await expect.poll(() => document.activeElement?.textContent).toBe("Features");
  await userEvent.keyboard("{Escape}");
  expect(toggle).toHaveFocus();
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("navigation", { name: "Primary" })).toBeNull();
});
