import settings from "../schema/grid.js";
import { resolveGridOptions } from "./grid-config.js";

export function getTableOptions(overrides = {}) {
  return resolveGridOptions("table", overrides, settings.table);
}
