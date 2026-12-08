// @vitest-environment node
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";
import { expect, test, vi } from "vitest";
import { fileBlob, fileChunks } from "@datagrid/data-grid/file-export";
import { fileExportResponse } from "./file-export-response.js";
import { join } from "node:path";
import { publicDirectory } from "./data-directory.js";

const columns = [{ id: "value", header: "Value", accessor: (row) => row.value }];

test("XLSX preserves text as text, XML escapes, booleans, nulls and columns beyond Z in RTL", async () => {
  const many = Array.from({ length: 28 }, (_, index) => ({ id: String(index), header: `Column ${index}`, accessor: (row) => row.value }));
  const blob = await fileBlob([{ value: '=1<&>"\'' }, { value: true }, { value: false }, { value: null }], many, "xlsx", { direction: "rtl" });
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  const xml = strFromU8(files["xl/worksheets/sheet1.xml"]);
  expect(xml).toContain('rightToLeft="1"');
  expect(xml).toContain('r="AB2" t="inlineStr"');
  expect(xml).toContain("=1&lt;&amp;&gt;&quot;&apos;");
  expect(xml).toContain('t="b"><v>1</v>');
  expect(xml).toContain('t="b"><v>0</v>');
});

test("streams multi-batch XLSX and multi-page PDF files without dropping the final record", async () => {
  const rows = Array.from({ length: 300 }, (_, index) => ({ value: `Record ${index}` }));
  const excel = await fileBlob(rows, columns, "xlsx");
  const xml = strFromU8(unzipSync(new Uint8Array(await excel.arrayBuffer()))["xl/worksheets/sheet1.xml"]);
  expect(xml.match(/<row /g)).toHaveLength(301);
  expect(xml).toContain("Record 299");
  const pdf = new TextDecoder().decode(await (await fileBlob(rows, columns, "pdf", { direction: "rtl" })).arrayBuffer());
  expect(pdf.match(/\/Type \/Page\b/g).length).toBeGreaterThan(1);
  expect(pdf).toContain("5265636f726420323939");
});

test.each([Infinity, "\u0001"])("rejects values that cannot be represented in a valid XLSX file: %j", async (value) => {
  await expect(fileBlob([{ value }], columns, "xlsx")).rejects.toThrow();
});

test("rejects unsupported formats, invalid column counts and the exact native Excel row-limit overflow", async () => {
  expect(() => fileChunks([], [], "xlsx")).toThrow("columns");
  expect(() => fileChunks([], columns, "other")).toThrow("Unsupported");
  const oversized = [];
  oversized.length = 1048576;
  expect(() => fileChunks(oversized, columns, "xlsx")).toThrow("1,048,575");
  await expect(fileBlob([{ value: "long ".repeat(100000) }], columns, "pdf")).rejects.toThrow("too tall");
});

test("server streams surface generation errors and cancellation stops reading rows", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const broken = fileExportResponse([{ value: NaN }], columns, "xlsx", "broken");
  await expect(broken.arrayBuffer()).rejects.toThrow("finite");
  expect(log).toHaveBeenCalled();
  let closed = false;
  function* rows() { try { for (let index = 0; index < 10000; index++) yield { value: index }; } finally { closed = true; } }
  const response = fileExportResponse(rows(), columns, "xlsx", "cancel");
  const reader = response.body.getReader();
  await reader.read();
  await reader.cancel();
  expect(closed).toBe(true);
});

test("embeds Arabic glyph mappings instead of silently substituting unsupported characters", async () => {
  const fonts = {
    latin: new Uint8Array(await readFile(join(publicDirectory, "fonts/NotoSans-Regular.ttf"))),
    arabic: new Uint8Array(await readFile(join(publicDirectory, "fonts/NotoSansArabic-Regular.ttf"))),
  };
  const pdf = new TextDecoder().decode(await (await fileBlob([{ value: "\u0645\u0631\u062d\u0628\u0627" }], columns, "pdf", { direction: "rtl", fonts })).arrayBuffer());
  expect(pdf).toContain("/ToUnicode");
  expect(pdf).toContain("0645");
});
