import { aggregateFunctions, sortComparators } from "./grid-functions.js";
import { builtInAggregates } from "./aggregates.js";
import { isDetailColumn } from "./column-options.js";

const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function processingColumns(query, columns) {
  const dataColumns = columns.filter((column) => !isDetailColumn(column));
  const { searchMode = "substring", aggregations = {}, comparators = {} } = query;
  if (!["substring", "fuzzy"].includes(searchMode) || !object(aggregations) || !object(comparators)) {
    throw new RangeError("Invalid search mode, aggregations or comparators.");
  }
  for (const [id, operation] of Object.entries(aggregations)) {
    const column = dataColumns.find((column) => column.id === id);
    if (!column || typeof operation !== "string" ||
        !(builtInAggregates.includes(operation) || Object.hasOwn(aggregateFunctions, operation)) ||
        operation !== "count" && column.type !== "number") throw new RangeError("Invalid aggregation column or operation.");
  }
  for (const [id, option] of Object.entries(comparators)) {
    if (!dataColumns.some((column) => column.id === id) || !object(option) ||
        !Object.hasOwn(sortComparators, option.name) ||
        option.name === "priority" && (!Array.isArray(option.sortValues) || !option.sortValues.length ||
          !option.sortValues.every((value) => typeof value === "string") ||
          new Set(option.sortValues).size !== option.sortValues.length)) throw new RangeError("Invalid sort comparator.");
  }
  return dataColumns.map((column) => ({
    ...column,
    ...(aggregations[column.id] ? { aggregate: aggregations[column.id] } : {}),
    ...(comparators[column.id] ? { comparator: comparators[column.id].name, sortValues: comparators[column.id].sortValues } : {}),
    accessor: column.accessor ?? ((row) => row[column.field]),
  }));
}
