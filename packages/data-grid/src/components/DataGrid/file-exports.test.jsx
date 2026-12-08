import { Blob as NodeBlob } from "node:buffer";
import { readFile } from "node:fs/promises";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { unzipSync, strFromU8 } from "fflate";
import { afterEach, expect, test, vi } from "vitest";
import DataGrid from "../../integrations/charts.jsx";

afterEach(() => vi.unstubAllGlobals());

test.each(["Excel", "PDF"])("exports real %s files containing all filtered pages, not only visible rows", async (format) => {
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("fetch", vi.fn(async (url) => new Response(await readFile(`apps/showcase/public${url}`))));
  const createObjectURL = vi.fn(() => "blob:export");
  vi.stubGlobal("URL", class extends URL { static createObjectURL = createObjectURL; static revokeObjectURL = vi.fn(); });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  render(<DataGrid rows={[{ id: 1, name: "First", score: 2 }, { id: 2, name: "Last record", score: 4 }]}
    columns={[{ id: "name", field: "name", header: "Name" }, { id: "score", field: "score", header: "Score", type: "number" }]}
    initialPageSize={1} pageSizeOptions={[1]} columnSettingsKey={`file-${format}`} />);
  fireEvent.click(screen.getByRole("button", { name: "Export" }));
  fireEvent.click(screen.getByRole("menuitem", { name: format, exact: true }));
  await waitFor(() => expect(createObjectURL).toHaveBeenCalledOnce(), { timeout: 10000 });
  const blob = createObjectURL.mock.calls[0][0];
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (format === "Excel") {
    expect(blob.type).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    const files = unzipSync(bytes);
    const xml = strFromU8(files["xl/worksheets/sheet1.xml"]);
    expect(xml.match(/<row /g)).toHaveLength(3);
    expect(xml).toContain("Last record");
    expect(xml).toContain("<v>4</v>");
  } else {
    expect(blob.type).toBe("application/pdf");
    const pdf = new TextDecoder().decode(bytes);
    expect(pdf).toContain("%PDF-");
    expect(pdf).toContain("4c617374207265636f7264");
    expect(pdf).toContain("%%EOF");
  }
});
