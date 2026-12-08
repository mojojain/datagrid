function csvCell(value) {
  let text = value == null ? "" : String(value);
  if (typeof value === "string" && /^\s*[=+\-@]/.test(value)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function createCsvLine(values) {
  return values.map(csvCell).join(",");
}

export function createCsv(rows, columns) {
  return [
    createCsvLine(columns.map((column) => column.header)),
    ...rows.map((row) => createCsvLine(columns.map((column) => column.accessor(row)))),
  ].join("\r\n");
}

export function downloadCsv(rows, columns, filename) {
  const blob = new Blob(["\uFEFF", createCsv(rows, columns)], { type: "text/csv;charset=utf-8" });
  downloadBlob(blob, filename);
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  try {
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}
