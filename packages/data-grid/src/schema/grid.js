import document from "./grid.json";
import { recoverGridSettings, validateGridConfig } from "../data/grid-config.js";
import placeholders from "../locales/en.js";
import schema from "./grid.schema.json";

const saved = document ?? {};
const messages = placeholders.configuration;
const { settings, warnings } = recoverGridSettings(saved);
const rowId = typeof saved.rowId === "string" && saved.rowId.trim() ? saved.rowId : "id";
const gridSettings = Object.fromEntries(Object.entries(settings).filter(([key, value]) => {
  if (Object.hasOwn(schema.properties, key) && (key !== "$schema" || typeof value === "string")) return true;
  warnings.push(messages.fallback(key, messages.invalidSavedSetting));
  return false;
}));
for (const section of schema.required.filter((key) => key !== "rowId")) {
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
];

export const gridConfig = validateGridConfig({ ...gridSettings, rowId });
export default gridConfig;
