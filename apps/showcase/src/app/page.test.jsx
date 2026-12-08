import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { usePathname } from "next/navigation";
import { renderWithApp } from "@/test-utils";
import { GET } from "./api/default/route.js";
import Home from "./page.js";
import RecordsGrid from "@/components/RecordsGrid/RecordsGrid";
import { datasetConfigs } from "@/configs/app";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));
beforeEach(() => usePathname.mockReturnValue("/"));
afterEach(() => vi.unstubAllGlobals());

test("the index is a standalone product homepage with working routes and no demo API requests", () => {
  vi.stubGlobal("fetch", vi.fn());
  renderWithApp(<Home />);
  expect(screen.getByRole("heading", { level: 1, name: /Complex data.*Clear possibilities/ })).toBeInTheDocument();
  const navigation = within(screen.getByRole("navigation", { name: "Primary" }));
  expect(navigation.getByRole("link", { name: "Features", exact: true })).toHaveAttribute("href", "/features");
  expect(navigation.getByRole("link", { name: "Documentation", exact: true })).toHaveAttribute("href", "/configuration");
  expect(screen.getByRole("link", { name: "Explore live demos", exact: true })).toHaveAttribute("href", "/demo");
  expect(navigation.getByRole("link", { name: "Live demos", exact: true })).toHaveAttribute("href", "/demo");
  expect(screen.getByRole("link", { name: "Start building", exact: true })).toHaveAttribute("href", "/configuration");
  expect(screen.getAllByRole("main")).toHaveLength(1);
  expect(screen.queryByRole("navigation", { name: "Navigation" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Configs" })).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Demo API response")).not.toBeInTheDocument();
  expect(fetch).not.toHaveBeenCalled();
});

test("the homepage preview searches, filters and sorts real sample values", () => {
  renderWithApp(<Home />);
  const preview = within(screen.getByRole("region", { name: "Interactive grid preview" }));
  const search = preview.getByRole("searchbox", { name: "Search preview companies" });
  fireEvent.change(search, { target: { value: "nova" } });
  expect(preview.getByRole("cell", { name: "Nova Systems", exact: true })).toBeInTheDocument();
  expect(preview.queryByRole("cell", { name: "Helio Energy", exact: true })).not.toBeInTheDocument();
  fireEvent.change(search, { target: { value: "" } });
  fireEvent.change(preview.getByRole("combobox", { name: "Filter preview sector" }), { target: { value: "Technology" } });
  expect(preview.queryByRole("cell", { name: "Helio Energy", exact: true })).not.toBeInTheDocument();
  fireEvent.change(preview.getByRole("combobox", { name: "Filter preview sector" }), { target: { value: "" } });
  fireEvent.click(preview.getByRole("button", { name: "Sort preview by Price" }));
  expect(preview.getAllByRole("row")[1]).toHaveTextContent("Tidal Resources");
  fireEvent.click(preview.getByRole("button", { name: "Sort preview by Price" }));
  expect(preview.getAllByRole("row")[1]).toHaveTextContent("Orbit Cloud");
  fireEvent.change(search, { target: { value: "no-company-has-this-name" } });
  expect(preview.getByText("No companies match your search.")).toBeInTheDocument();
  fireEvent.click(preview.getByRole("button", { name: "Reset preview" }));
  expect(preview.getByRole("cell", { name: "Nova Systems", exact: true })).toBeInTheDocument();
});

test.each([false, true])("copying the integration example reports its actual outcome (failure: %s)", async (fail) => {
  const writeText = fail ? vi.fn().mockRejectedValue(new Error("Blocked")) : vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  renderWithApp(<Home />);
  fireEvent.click(screen.getByRole("button", { name: "Copy example" }));
  if (fail) expect(await screen.findByRole("alert")).toHaveTextContent("Unable to copy");
  else {
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    expect(writeText.mock.calls[0][0]).toContain('import DataGrid from "@datagrid/data-grid"');
    expect(await screen.findByText("Copied to clipboard.")).toBeInTheDocument();
  }
});

test("the mobile navigation closes with Escape and returns focus", () => {
  renderWithApp(<Home />);
  const toggle = screen.getByRole("button", { name: "Open navigation" });
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  fireEvent.keyDown(screen.getByRole("navigation", { name: "Primary" }), { key: "Escape" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(toggle).toHaveFocus();
});

test("keeps the Default configuration usable by the reusable grid after route removal", async () => {
  usePathname.mockReturnValue("/configuration");
  vi.stubGlobal("fetch", vi.fn((url) => GET(new Request(`http://localhost${url}`))));
  renderWithApp(<RecordsGrid config={datasetConfigs.default} />);

  const table = await screen.findByRole("table", { name: "Default grid" });
  expect(within(table).getByRole("columnheader", { name: /Score/ })).toBeInTheDocument();
  expect(within(table).getByRole("columnheader", { name: /Reference/ })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Add record" })).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: "Edit Name" }).length).toBeGreaterThan(0);
  expect(screen.queryByRole("link", { name: "Default", exact: true })).not.toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith("/api/default", { signal: expect.any(AbortSignal) });
});
