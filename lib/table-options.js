import settings from "@/config/grid";
import { resolveGridOptions } from "./grid-config";

export function getTableOptions(overrides = {}) {
  return resolveGridOptions("table", overrides, settings.table);
}
