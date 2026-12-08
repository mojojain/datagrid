import settings from "./grid.js";
import { resolveGridOptions } from "../data/grid-config.js";

/**
 * @typedef {object} GridFeatures
 * @property {boolean} allowEditing
 * @property {boolean} allowResize
 * @property {boolean} allowColumnReorder
 * @property {boolean} allowSelection
 * @property {boolean} allowExport
 * @property {boolean} allowCharts
 * @property {boolean} allowAddRow
 * @property {boolean} allowAdvancedFilters
 * @property {boolean} syncUrl
 * @property {boolean} [allowGrouping]
 */

/**
 * @param {Partial<GridFeatures>} [overrides]
 * @returns {GridFeatures}
 */
export function getGridFeatures(overrides = {}) {
  return resolveGridOptions("features", overrides, settings.features);
}
