import document from "./columns.json";
import gridConfig from "./grid.js";
import { recoverGridColumns } from "../data/grid-config.js";
import placeholders from "../locales/en.js";

const recovered = recoverGridColumns(document, gridConfig.columnSettings, undefined, gridConfig.rowId,
  { requireFields: true, jsonOnly: true });

export const defaultColumns = recovered.error
  ? [{ id: "name", field: "name", header: "Name" }] : recovered.columns;
export const savedColumnWarnings = recovered.error
  ? [placeholders.configuration.fallback("columns", recovered.error, defaultColumns)] : recovered.warnings;

export default defaultColumns;
