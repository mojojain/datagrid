import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import ConfigProvider, { useConfig } from "@/components/ConfigProvider/ConfigProvider";
import { renderWithApp } from "@/test-utils";
import defaults from "@datagrid/data-grid/defaults.json";
import ConfigEditor from "./ConfigEditor.jsx";

afterEach(() => vi.unstubAllGlobals());

function Preview() {
  const { settings, error, update } = useConfig();
  return (
    <>
      <pre aria-label="Active settings">{JSON.stringify(settings)}</pre>
      {error && <p role="alert">{error}</p>}
      <button onClick={() => update({
        ...settings, appearance: { ...settings.appearance, design: "dark" },
      })}>Change design externally</button>
      <ConfigEditor onClose={vi.fn()} />
    </>
  );
}

function openEditor() {
  return render(<ConfigProvider><Preview /></ConfigProvider>);
}

function activeSettings() {
  return JSON.parse(screen.getByLabelText("Active settings").textContent);
}

test("opens one app-owned Configs panel and closes it without changing navigation", () => {
  renderWithApp(<p>Current page</p>);
  fireEvent.click(screen.getByRole("button", { name: "Configs" }));
  const panel = screen.getByRole("region", { name: "Live configuration" });
  expect(within(panel).getByLabelText("Full configuration JSON")).toBeInTheDocument();
  fireEvent.click(within(panel).getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("region", { name: "Live configuration" })).not.toBeInTheDocument();
  expect(screen.getByText("Current page")).toBeInTheDocument();
});

test("applies control edits, keeps the JSON synchronized, and restores them in the same tab", () => {
  const view = openEditor();
  fireEvent.change(screen.getByLabelText("Design"), { target: { value: "minimalist" } });
  for (const label of ["Show design selector", "Show cell editing controls", "Compact spacing", "Allow bulk editing", "Show Previous/Next icons"]) {
    fireEvent.click(screen.getByLabelText(label));
  }
  fireEvent.change(screen.getByLabelText("Navigation mode"), { target: { value: "lazy" } });
  fireEvent.change(screen.getByLabelText("Lazy-loading trigger"), { target: { value: "button" } });
  const changed = activeSettings();
  expect(changed.appearance).toEqual({ design: "minimalist", showDesignSwitcher: false });
  expect(changed.features.allowEditing).toBe(false);
  expect(changed.table.compact).toBe(true);
  expect(changed.selection.bulkEdit).toBe(false);
  expect(changed.pagination).toMatchObject({ mode: "lazy", lazyLoadTrigger: "button", showNavigationIcons: false });
  expect(JSON.parse(screen.getByLabelText("Full configuration JSON").value)).toEqual(changed);
  view.unmount();
  openEditor();
  expect(activeSettings()).toEqual(changed);
});

test("keeps the last valid settings and disables controls until invalid JSON is restored", () => {
  openEditor();
  const editor = screen.getByLabelText("Full configuration JSON");
  fireEvent.change(editor, { target: { value: "{" } });
  expect(screen.getByRole("alert")).toBeInTheDocument();
  expect(screen.getByLabelText("Design")).toBeDisabled();
  expect(activeSettings()).toEqual(defaults);
  fireEvent.click(screen.getByRole("button", { name: "Change design externally" }));
  expect(editor).toHaveValue("{");
  fireEvent.click(screen.getByRole("button", { name: "Restore valid JSON" }));
  expect(JSON.parse(editor.value).appearance.design).toBe("dark");
  expect(screen.getByLabelText("Design")).toBeEnabled();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("rejects column models in behavior config but accepts editable JSON and external updates", () => {
  openEditor();
  const editor = screen.getByLabelText("Full configuration JSON");
  const next = structuredClone(defaults);
  next.columns = [{ id: "name", field: "name", header: "Changed schema" }];
  fireEvent.change(editor, { target: { value: JSON.stringify(next) } });
  expect(screen.getByRole("alert")).toHaveTextContent("config.columns");
  expect(activeSettings()).not.toHaveProperty("columns");
  fireEvent.click(screen.getByRole("button", { name: "Restore valid JSON" }));
  fireEvent.click(screen.getByRole("button", { name: "Change design externally" }));
  expect(JSON.parse(editor.value).appearance.design).toBe("dark");
  delete next.columns;
  next.table.compact = true;
  fireEvent.change(editor, { target: { value: JSON.stringify(next) } });
  expect(activeSettings().table.compact).toBe(true);
});

test("copies valid settings and reports clipboard failures", async () => {
  const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("Denied"));
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  openEditor();
  fireEvent.click(screen.getByRole("button", { name: "Copy configuration" }));
  expect(await screen.findByText("Configuration copied.")).toBeInTheDocument();
  expect(writeText).toHaveBeenCalledWith(JSON.stringify(defaults, null, 2));
  fireEvent.click(screen.getByRole("button", { name: "Copy configuration" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to copy configuration");
});

test("reports blocked writes and reset failures, then resets session settings after recovery", () => {
  openEditor();
  const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Write blocked"); });
  fireEvent.click(screen.getByLabelText("Compact spacing"));
  expect(screen.getByRole("alert")).toHaveTextContent("Write blocked");
  expect(activeSettings().table.compact).toBe(false);
  write.mockRestore();
  fireEvent.click(screen.getByRole("button", { name: "Restore valid JSON" }));
  fireEvent.click(screen.getByLabelText("Compact spacing"));
  const remove = vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("Reset blocked"); });
  fireEvent.click(screen.getByRole("button", { name: "Reset session" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Unable to reset session configuration");
  expect(activeSettings().table.compact).toBe(true);
  remove.mockRestore();
  fireEvent.click(screen.getByRole("button", { name: "Reset session" }));
  expect(activeSettings()).toEqual(defaults);
  expect(screen.getByText("Session configuration reset to the saved defaults.")).toBeInTheDocument();
});

test.each(["{", JSON.stringify({ ...defaults, rowId: "different" })])("reports invalid stored settings instead of silently restoring them", (saved) => {
  sessionStorage.setItem("datagrid:session-config:v1", saved);
  openEditor();
  expect(screen.getByRole("alert")).toHaveTextContent("Unable to restore session configuration");
  expect(activeSettings()).toEqual(defaults);
});

test("reports blocked reads and requires a configuration provider", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Read blocked"); });
  openEditor();
  expect(screen.getByRole("alert")).toHaveTextContent("Read blocked");
  expect(() => render(<ConfigEditor onClose={vi.fn()} />)).toThrow("Configuration must be used inside ConfigProvider.");
});
