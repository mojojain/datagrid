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

test("the product cards link only to their showcases and the developer credit is present", () => {
  vi.stubGlobal("fetch", vi.fn());
  renderWithApp(<Home />);
  expect(screen.getByRole("heading", { level: 1, name: /Better interfaces.*From data to decisions/ })).toBeInTheDocument();
  const navigation = within(screen.getByRole("navigation", { name: "Primary" }));
  const catalog = within(screen.getByRole("region", { name: "Great on their own. Better together." }));
  for (const [name, id, label] of [
    ["Advanced Data Grid", "advanced-data-grid", "Data Grid"],
    ["Dynamic Form", "dynamic-form", "Forms"],
    ["Charts", "charts", "Charts"],
  ]) {
    expect(navigation.getByRole("link", { name: label, exact: true })).toHaveAttribute("href", `/${id}/showcase`);
    const card = within(catalog.getByRole("heading", { level: 3, name, exact: true }).closest("article"));
    expect(card.getByRole("link", { name, exact: true })).toHaveAttribute("href", `/${id}/showcase`);
    expect(card.getAllByRole("link")).toHaveLength(1);
    expect(card.queryByRole("link", { name: "Explore showcase" })).not.toBeInTheDocument();
    expect(card.queryByRole("link", { name: "Open playground" })).not.toBeInTheDocument();
    expect(card.queryByRole("link", { name: "Browse components" })).not.toBeInTheDocument();
    expect(card.queryByRole("link", { name: "Documentation" })).not.toBeInTheDocument();
  }
  const credit = within(screen.getByRole("region", { name: "Manoj Jain" }));
  expect(credit.getByText("Developed by")).toBeInTheDocument();
  expect(credit.getByText("Senior UI Developer at Adobe")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Explore the products" })).toHaveAttribute("href", "#products");
  expect(screen.getAllByRole("main")).toHaveLength(1);
  expect(screen.queryByRole("navigation", { name: "Navigation" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Configs" })).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Demo API response")).not.toBeInTheDocument();
  expect(fetch).not.toHaveBeenCalled();
});

test("the product preview tabs select one panel and support keyboard navigation", () => {
  renderWithApp(<Home />);
  const tabs = within(screen.getByRole("tablist", { name: "Interactive product previews" }));
  const grid = tabs.getByRole("tab", { name: "Data Grid" });
  const forms = tabs.getByRole("tab", { name: "Forms" });
  const charts = tabs.getByRole("tab", { name: "Charts" });
  expect(grid).toHaveAttribute("aria-selected", "true");
  expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
  expect(screen.getByRole("tabpanel", { name: "Data Grid" })).toHaveAttribute("id", grid.getAttribute("aria-controls"));
  fireEvent.keyDown(grid, { key: "ArrowLeft" });
  expect(charts).toHaveFocus();
  expect(charts).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("tabpanel", { name: "Charts" })).toBeInTheDocument();
  fireEvent.keyDown(charts, { key: "ArrowRight" });
  expect(grid).toHaveFocus();
  fireEvent.click(forms);
  expect(screen.getByRole("tabpanel", { name: "Forms" })).toBeInTheDocument();
  expect(grid).toHaveAttribute("tabindex", "-1");
  fireEvent.keyDown(forms, { key: "End" });
  expect(charts).toHaveFocus();
  fireEvent.keyDown(charts, { key: "Home" });
  expect(grid).toHaveFocus();
  expect(screen.queryByRole("button", { name: "Previous product preview" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Next product preview" })).not.toBeInTheDocument();
});

test("preview tabs retain input and hide inactive panels", () => {
  renderWithApp(<Home />);
  const search = screen.getByRole("searchbox", { name: "Search preview companies" });
  fireEvent.change(search, { target: { value: "nova" } });
  const tabs = within(screen.getByRole("tablist", { name: "Interactive product previews" }));
  const panel = screen.getByRole("tabpanel", { name: "Data Grid" });
  fireEvent.click(tabs.getByRole("tab", { name: "Forms" }));
  expect(panel).toHaveAttribute("hidden");
  expect(screen.queryByRole("searchbox", { name: "Search preview companies" })).not.toBeInTheDocument();
  fireEvent.click(tabs.getByRole("tab", { name: "Data Grid" }));
  expect(panel).not.toHaveAttribute("hidden");
  expect(screen.getByRole("searchbox", { name: "Search preview companies" })).toHaveValue("nova");
  expect(screen.getByRole("cell", { name: "Nova Systems", exact: true })).toBeInTheDocument();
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
