import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import DataGrid from "../../integrations/charts.jsx";
import "@/app/globals.css";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

function luminance(color) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const channels = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map((value) => {
    const channel = value / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  });
  return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
}

test.each([
  ["inherit", "light", "light"], ["inherit", "dark", "dark"],
  ["light", "dark", "light"], ["dark", "light", "dark"],
  ["graphite", "light", "dark"], ["contrast", "light", "dark"],
  ["minimalist", "light", "light"], ["minimalist", "dark", "dark"],
])("%s uses %s app context while honoring its %s surface mode", async (design, appMode, surfaceMode) => {
  await page.viewport(1200, 900);
  render(<div style={{ colorScheme: appMode }}>
    <DataGrid rows={[{ id: 1, name: "Readable text" }]} columns={[{ id: "name", field: "name" }]}
      appearanceOptions={{ design }} onDesignChange={vi.fn()} />
  </div>);
  const root = screen.getByRole("table").closest("[data-design]");
  expect(root).toHaveAttribute("data-design", design);
  const style = getComputedStyle(root);
  if (design === "dark") expect(style.backgroundColor).toBe("rgb(0, 0, 0)");
  const foreground = luminance(style.color);
  const background = luminance(style.backgroundColor);
  expect((Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05)).toBeGreaterThanOrEqual(4.5);
  if (surfaceMode === "light") expect(background).toBeGreaterThan(.8);
  else expect(background).toBeLessThan(.08);
});
