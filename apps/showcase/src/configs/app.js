import Ajv from "ajv";
import document from "./app.json";
import appSchema from "./app.schema.json";
import gridSchema from "@datagrid/data-grid/schema.json";
import chartSchema from "@datagrid/charts/schema.json";
import gridSettings from "@datagrid/data-grid/config";
import defaultColumns from "@datagrid/data-grid/default-columns";
import placeholders from "./placeholders.js";
import { resolveGridConfig, validateGridColumns, validateGridConfig, validateSchema } from "@datagrid/data-grid/validation";

const ajv = new Ajv({ allErrors: true });
ajv.addSchema(chartSchema);
ajv.addSchema(gridSchema, "../../../../packages/data-grid/src/schema/grid.schema.json");
validateSchema(ajv.compile(appSchema), document, "app");
if (!Object.hasOwn(document.datasets, document.activeDataset)) {
  throw new Error(placeholders.configuration.invalid("activeDataset", placeholders.configuration.unknownActiveDataset));
}

export const datasetConfigs = Object.fromEntries(Object.entries(document.datasets).map(([name, dataset]) => [
  name, { rowId: gridSettings.rowId, columns: defaultColumns, ...dataset,
    labels: placeholders.templates[dataset.labelKey] },
]));

const datasets = Object.fromEntries(Object.entries(datasetConfigs).map(([name, dataset]) => {
  const config = resolveGridConfig(gridSettings, dataset);
  validateGridConfig(Object.fromEntries(Object.keys(gridSchema.properties)
    .filter((key) => config[key] !== undefined).map((key) => [key, config[key]])));
  validateGridColumns(config.columns, config.columnSettings);
  const labels = placeholders.templates[config.labelKey];
  if (!labels || config.columns.some((column) => !column.header && !labels.columns[column.id])) {
    throw new Error(placeholders.configuration.invalid(`datasets.${name}.labelKey`, placeholders.configuration.columnHeader));
  }
  return [name, config];
}));

export const activeDatasetName = document.activeDataset;
export default { ...document, datasets };
