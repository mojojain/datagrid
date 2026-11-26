import document from "./grid.json";
import { recoverGridColumns, recoverGridSettings, validateGridConfig } from "@/lib/grid-config";
import placeholders from "./placeholders";
import schema from "./grid.schema.json";

const saved = document ?? {};
const messages = placeholders.configuration;
const { settings, warnings } = recoverGridSettings(saved);
const rowId = typeof saved.rowId === "string" && saved.rowId.trim() ? saved.rowId : "id";
const recovered = recoverGridColumns(saved.columns, settings.columnSettings, undefined, rowId, { requireFields: true, jsonOnly: true });
// The built-in Default records always have id and name, even if the saved example is damaged.
const columns = recovered.error ? [{ id: "name", field: "name", header: "Name" }] : recovered.columns;
const gridSettings = Object.fromEntries(Object.entries(settings).filter(([key, value]) => {
  if (Object.hasOwn(schema.properties, key) && (key !== "$schema" || typeof value === "string")) return true;
  warnings.push(messages.fallback(key, messages.invalidSavedSetting));
  return false;
}));
for (const section of schema.required.filter((key) => key !== "columns" && key !== "rowId")) {
  const definition = schema.properties[section];
  const required = definition.required ?? definition.allOf[1].required;
  if (saved[section] === undefined) {
    warnings.push(messages.fallback(section, messages.missingValue, settings[section]));
  } else if (saved[section] && typeof saved[section] === "object" && !Array.isArray(saved[section])) {
    for (const key of required.filter((name) => !Object.hasOwn(saved[section], name))) {
      warnings.push(messages.fallback(`${section}.${key}`, messages.missingValue, settings[section][key]));
    }
  }
}
export const savedGridWarnings = [
  ...warnings,
  ...(rowId !== saved.rowId ? [messages.fallback("rowId", messages.nonemptyString, rowId)] : []),
  ...(recovered.error ? [messages.fallback("columns", recovered.error, columns)] : recovered.warnings),
];

export const gridConfig = validateGridConfig(savedGridWarnings.length
  ? { ...gridSettings, rowId, columns } : document);
export default gridConfig;
