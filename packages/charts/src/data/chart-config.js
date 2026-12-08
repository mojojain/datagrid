import Ajv from "ajv";
import schema from "../schema/charts.schema.json";
import defaults from "../schema/defaults.json";
import { getMessages } from "../locales/index.js";
import { readChartDefinition, readChartSettings } from "./chart-data.js";

const ajv = new Ajv({ allErrors: true });
ajv.addSchema(schema);
const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function recoverChartSettings(value, baseline = defaults, locale) {
  const labels = getMessages(locale).charts;
  const warnings = [];
  function recover(node, input, fallback, path, schemaPath) {
    if (input === undefined) return fallback;
    if (object(input) && node.properties) {
      const result = { ...fallback };
      for (const [key, entry] of Object.entries(input)) {
        if (!Object.hasOwn(node.properties, key)) {
          warnings.push(labels.settingWarning(`${path}.${key}`));
          continue;
        }
        result[key] = recover(node.properties[key], entry, fallback?.[key], `${path}.${key}`, `${schemaPath}/properties/${key}`);
      }
      return result;
    }
    const validate = ajv.getSchema(`urn:datagrid:charts#${schemaPath}`);
    if (validate(input)) return input;
    warnings.push(labels.settingWarning(path));
    return fallback;
  }
  const source = object(value) ? { ...value } : value;
  const rawItems = object(source) ? source.items : undefined;
  if (object(source)) delete source.items;
  const result = recover(schema, source, readChartSettings(baseline, locale), "charts", "");
  if (rawItems !== undefined) {
    if (!Array.isArray(rawItems)) warnings.push(labels.settingWarning("charts.items"));
    else {
      result.items = [];
      const ids = new Set();
      rawItems.forEach((item, index) => {
        try {
          const definition = readChartDefinition(item, locale);
          if (ids.has(definition.id)) throw new RangeError(labels.invalidDefinition);
          ids.add(definition.id);
          result.items.push(definition);
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          warnings.push(labels.settingWarning(`charts.items[${index}]`));
        }
      });
    }
  }
  for (const [key, allowed] of [["defaultType", "allowedTypes"], ["defaultAggregation", "allowedAggregations"]]) {
    if (result[key] !== "auto" && !result[allowed].includes(result[key])) {
      warnings.push(labels.settingWarning(`charts.${key}`));
      result[key] = "auto";
    }
  }
  return { settings: readChartSettings(result, locale), warnings };
}
