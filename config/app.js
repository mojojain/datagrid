import Ajv from "ajv";
import document from "./app.json";
import appSchema from "./app.schema.json";
import gridSchema from "./grid.schema.json";
import gridSettings from "./grid";
import placeholders from "./placeholders";
import { resolveGridConfig, validateGridConfig, validateSchema } from "@/lib/grid-config";

const ajv = new Ajv({ allErrors: true });
ajv.addSchema(gridSchema, "grid.schema.json");
validateSchema(ajv.compile(appSchema), document, "app");
if (!Object.hasOwn(document.datasets, document.activeDataset)) {
  throw new Error(placeholders.configuration.invalid("activeDataset", placeholders.configuration.unknownActiveDataset));
}

export const datasetConfigs = Object.fromEntries(Object.entries(document.datasets).map(([name, dataset]) => [
  name, { rowId: gridSettings.rowId, columns: gridSettings.columns, ...dataset },
]));

const datasets = Object.fromEntries(Object.entries(datasetConfigs).map(([name, dataset]) => {
  const config = resolveGridConfig(gridSettings, dataset);
  validateGridConfig(Object.fromEntries(Object.keys(gridSchema.properties)
    .filter((key) => config[key] !== undefined).map((key) => [key, config[key]])));
  const labels = placeholders.templates[config.labelKey];
  if (!labels || config.columns.some((column) => !column.header && !labels.columns[column.id])) {
    throw new Error(placeholders.configuration.invalid(`datasets.${name}.labelKey`, placeholders.configuration.columnHeader));
  }
  return [name, config];
}));

export const activeDatasetName = document.activeDataset;
export default { ...document, datasets };
