import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import DataGrid from "../../integrations/charts.jsx";
import "@/app/globals.css";

afterEach(cleanup);

function luminance(color) {
  const context = document.createElement("canvas").getContext("2d");
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const channels = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map((value) => {
    const channel = value / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  });
  return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
}

test.each(["light", "dark"])("stock movement text has readable contrast in %s mode", (mode) => {
  render(<div style={{ colorScheme: mode }}>
    <DataGrid columns={[{
      id: "price", field: "price", header: "Price", pinned: "left", type: "number",
      display: { type: "stock", changeField: "change" },
    }]} rows={[{ id: 1, price: 10, change: 2.5 }, { id: 2, price: 20, change: -1.5 }]} />
  </div>);
  for (const text of ["+2.5%", "-1.5%"]) {
    const change = screen.getByText(text).parentElement;
    const foreground = luminance(getComputedStyle(change).color);
    const background = luminance(getComputedStyle(change.closest("td")).backgroundColor);
    const contrast = (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  }
});
