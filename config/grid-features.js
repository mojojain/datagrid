import settings from "./grid";
import { resolveGridOptions } from "@/lib/grid-config";

/**
 * @typedef {object} GridFeatures
 * @property {boolean} allowEditing
 * @property {boolean} allowResize
 * @property {boolean} allowColumnReorder
 * @property {boolean} allowSelection
 * @property {boolean} allowExport
 * @property {boolean} allowAddRow
 * @property {boolean} allowAdvancedFilters
 * @property {boolean} syncUrl
 */

/**
 * @param {Partial<GridFeatures>} [overrides]
 * @returns {GridFeatures}
 */
export function getGridFeatures(overrides = {}) {
  return resolveGridOptions("features", overrides, settings.features);
}
