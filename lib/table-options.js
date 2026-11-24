import settings from "@/config/grid.json";
import placeholders from "@/config/placeholders";

const names = ["striped", "bordered", "compact", "hover", "sticky"];

export function getTableOptions(overrides = {}) {
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) {
    throw new Error(placeholders.grid.invalidTableOptions);
  }
  const options = { ...settings.table, ...overrides };
  for (const name of names) {
    if (typeof options[name] !== "boolean") {
      throw new Error(placeholders.grid.invalidTableOption(name));
    }
  }
  for (const name of Object.keys(options)) {
    if (!names.includes(name)) throw new Error(placeholders.grid.invalidTableOption(name));
  }
  return options;
}
