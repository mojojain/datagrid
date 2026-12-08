import { Zip, ZipDeflate, strToU8 } from "fflate";

export const exportMimeTypes = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
};

const xml = (value) => {
  const text = String(value ?? "");
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(text)) throw new RangeError("Excel cannot contain XML control characters.");
  return text.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[character]);
};

function columnName(index) {
  let name = "";
  for (let value = index + 1; value; value = Math.floor((value - 1) / 26)) name = String.fromCharCode(65 + (value - 1) % 26) + name;
  return name;
}

function xlsxRow(values, index) {
  return `<row r="${index}">${values.map((value, column) => {
    const ref = `${columnName(column)}${index}`;
    if (typeof value === "number") {
      if (!Number.isFinite(value)) throw new RangeError("Excel requires finite numeric values.");
      return `<c r="${ref}"><v>${value}</v></c>`;
    }
    if (typeof value === "boolean") return `<c r="${ref}" t="b"><v>${value ? 1 : 0}</v></c>`;
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
  }).join("")}</row>`;
}

async function* xlsxChunks(rows, columns, options) {
  const chunks = [];
  let failure;
  const zip = new Zip((error, data) => { if (error) failure = error; else chunks.push(data); });
  const add = (name, content) => {
    const entry = new ZipDeflate(name, { level: 6 });
    zip.add(entry);
    entry.push(strToU8(content), true);
  };
  try {
    add("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
    add("_rels/.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    add("xl/workbook.xml", '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Records" sheetId="1" r:id="rId1"/></sheets></workbook>');
    add("xl/_rels/workbook.xml.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
    const sheet = new ZipDeflate("xl/worksheets/sheet1.xml", { level: 6 });
    zip.add(sheet);
    sheet.push(strToU8(`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" rightToLeft="${options.direction === "rtl" ? 1 : 0}"/></sheetViews><sheetData>${xlsxRow(columns.map((column) => column.header), 1)}`));
    let index = 1, batch = "";
    for (const row of rows) {
      if (++index > 1048576) throw new RangeError("Excel supports at most 1,048,575 records plus the heading row. Use CSV for larger exports.");
      batch += xlsxRow(columns.map((column) => column.accessor(row)), index);
      if (index % 256 === 0) {
        sheet.push(strToU8(batch)); batch = "";
        if (failure) throw failure;
        while (chunks.length) yield chunks.shift();
      }
    }
    sheet.push(strToU8(`${batch}</sheetData></worksheet>`), true);
    zip.end();
    if (failure) throw failure;
    while (chunks.length) yield chunks.shift();
  } finally { zip.terminate(); }
}

async function* pdfChunks(rows, columns, options) {
  const [{ PDFDocument, registerStdFonts }, { default: regular }, { default: bold }] = await Promise.all([
    import("pdfkit"), import("pdfkit/standard-fonts/Helvetica"), import("pdfkit/standard-fonts/HelveticaBold"),
  ]);
  registerStdFonts(regular, bold);
  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 30, compress: false });
  let unicodeFonts;
  if (options.fonts) {
    const { create } = await import("fontkit");
    unicodeFonts = Object.entries(options.fonts).map(([name, data]) => {
      doc.registerFont(name, data);
      return { name, font: create(data) };
    });
  }
  const chunks = [];
  let failure;
  doc.on("data", (chunk) => chunks.push(new Uint8Array(chunk)));
  doc.on("error", (error) => { failure = error; });
  const width = (doc.page.width - 60) / columns.length;
  const align = options.direction === "rtl" ? "right" : "left";
  function textRuns(value, heading) {
    const runs = [];
    for (const character of String(value ?? "")) {
      const point = character.codePointAt(0);
      let name = point <= 255 ? (heading ? "Helvetica-Bold" : "Helvetica")
        : unicodeFonts?.find(({ font }) => font.hasGlyphForCodePoint(point))?.name;
      if (!name) throw new RangeError(`PDF fonts do not support U+${point.toString(16).toUpperCase()}. Use Excel or CSV.`);
      if (character === " " && runs.length && runs.at(-1).name === "arabic") name = "arabic";
      if (runs.at(-1)?.name === name) runs.at(-1).text += character;
      else runs.push({ name, text: character });
    }
    return runs.length ? runs : [{ name: "Helvetica", text: "" }];
  }
  let y = 30;
  function draw(values, heading = false) {
    doc.fontSize(9);
    const cells = values.map((value) => textRuns(value, heading));
    const height = Math.max(18, ...cells.map((runs) => runs.reduce((total, run) =>
      total + doc.font(run.name).heightOfString(run.text, { width: width - 10 }), 0) + 10));
    if (height > doc.page.height - 110) throw new RangeError("A PDF row is too tall for one page. Use Excel or CSV for this record.");
    if (y + height > doc.page.height - 30) { doc.addPage(); y = 30; draw(columns.map((column) => column.header), true); }
    cells.forEach((runs, index) => {
      const x = 30 + index * width;
      if (heading) doc.rect(x, y, width, height).fill("#eeeeee");
      runs.forEach((run, runIndex) => {
        doc.font(run.name).fillColor("#000000").text(run.text, runIndex ? undefined : x + 5, runIndex ? undefined : y + 5,
          { width: width - 10, height: height - 8, align, continued: runIndex < runs.length - 1 });
      });
      doc.moveTo(x, y + height).lineTo(x + width, y + height).strokeColor("#bbbbbb").stroke();
    });
    y += height;
  }
  try {
    draw(columns.map((column) => column.header), true);
    let index = 0;
    for (const row of rows) {
      draw(columns.map((column) => column.accessor(row)));
      if (++index % 100 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (failure) throw failure;
        while (chunks.length) yield chunks.shift();
      }
    }
    const ended = new Promise((resolve, reject) => { doc.once("end", resolve); doc.once("error", reject); });
    doc.end();
    await ended;
    if (failure) throw failure;
    while (chunks.length) yield chunks.shift();
  } finally { if (typeof doc.destroy === "function") doc.destroy(); }
}

export function fileChunks(rows, columns, format, options = {}) {
  if (!columns.length || columns.length > 16384) throw new RangeError("Export requires between 1 and 16,384 columns.");
  if (format === "xlsx" && Array.isArray(rows) && rows.length > 1048575) throw new RangeError("Excel supports at most 1,048,575 records plus the heading row.");
  if (format === "xlsx") return xlsxChunks(rows, columns, options);
  if (format === "pdf") return pdfChunks(rows, columns, options);
  throw new RangeError("Unsupported export format.");
}

export async function fileBlob(rows, columns, format, options = {}) {
  if (format === "pdf" && options.loadFonts && !options.fonts) {
    const fonts = await Promise.all(["NotoSans-Regular.ttf", "NotoSansArabic-Regular.ttf"].map(async (name) => {
      const response = await fetch(`/fonts/${name}`);
      if (!response.ok) throw new Error("Unable to load PDF fonts.");
      return new Uint8Array(await response.arrayBuffer());
    }));
    options = { ...options, fonts: { latin: fonts[0], arabic: fonts[1] } };
  }
  const chunks = [];
  for await (const chunk of fileChunks(rows, columns, format, options)) chunks.push(chunk);
  return new Blob(chunks, { type: exportMimeTypes[format] });
}
