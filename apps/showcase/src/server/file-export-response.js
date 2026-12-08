import { exportMimeTypes, fileChunks } from "@datagrid/data-grid/file-export";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { publicDirectory } from "./data-directory.js";

export function fileExportResponse(rows, columns, format, filename, options = {}) {
  const iterator = (async function* () {
    if (format === "pdf") {
      const fonts = await Promise.all(["NotoSans-Regular.ttf", "NotoSansArabic-Regular.ttf"].map((name) =>
        readFile(join(publicDirectory, "fonts", name))));
      options = { ...options, fonts: { latin: new Uint8Array(fonts[0]), arabic: new Uint8Array(fonts[1]) } };
    }
    yield* fileChunks(rows, columns, format, options);
  })();
  const stream = new ReadableStream({
    async pull(controller) {
      try {
        const { value, done } = await iterator.next();
        if (done) controller.close();
        else controller.enqueue(value);
      } catch (error) {
        console.error("File export failed.", error);
        controller.error(error);
      }
    },
    async cancel() { await iterator.return?.(); },
  });
  return new Response(stream, { headers: {
    "Content-Type": exportMimeTypes[format],
    "Content-Disposition": `attachment; filename="${filename}.${format}"`,
    "Cache-Control": "no-store",
  } });
}
