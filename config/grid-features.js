import settings from "./grid.json";
import placeholders from "./placeholders";

/**
 * @typedef {object} GridFeatures
 * @property {boolean} allowEditing
 * @property {boolean} allowResize
 * @property {boolean} allowColumnReorder
 * @property {boolean} allowSelection
 * @property {boolean} allowExport
 * @property {boolean} allowAddRow
 * @property {boolean} allowAdvancedFilters
 */

/**
 * @param {Partial<GridFeatures>} [overrides]
 * @returns {GridFeatures}
 */
export function getGridFeatures(overrides = {}) {
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) {
    throw new Error(placeholders.errors.invalidFeatures);
  }
  const features = { ...settings.features, ...overrides };
  for (const [name, value] of Object.entries(features)) {
    if (!Object.hasOwn(settings.features, name) || typeof value !== "boolean") {
      throw new Error(placeholders.errors.invalidFeature(name));
    }
  }
  return features;
}
