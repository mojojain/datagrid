import { aggregateRows, builtInAggregates } from "@datagrid/core/aggregates";
import { aggregateFunctions } from "@datagrid/core/functions";

export function aggregationChoices(column) {
  return [...new Set([
    "", "count",
    ...(column.type === "number"
      ? [...builtInAggregates.filter((name) => name !== "count"), ...Object.keys(aggregateFunctions)] : []),
    ...(typeof column.aggregate === "function" ? [null]
      : typeof column.aggregate === "string" && isAggregationSelection(column.aggregate) ? [column.aggregate] : []),
  ])];
}

export function defaultAggregation(column) {
  // Keep configured callbacks in the model instead of serializing functions into preferences.
  return typeof column.aggregate === "function" ? null : column.aggregate ?? "";
}

export function isAggregationSelection(value) {
  return value === null || typeof value === "string" &&
    (value === "" || builtInAggregates.includes(value) || Object.hasOwn(aggregateFunctions, value));
}

export function applyColumnAggregations(columns, selections) {
  return columns.map((column) => {
    const choice = Object.hasOwn(selections, column.id) ? selections[column.id] : defaultAggregation(column);
    return { ...column, aggregate: choice === null ? column.aggregate : choice || undefined };
  });
}

export function formatAggregateValue(value, column, numberFormatter) {
  return value == null ? "" : column.aggregate !== "count" && column.formatValue
    ? column.formatValue(value) : numberFormatter.format(value);
}

export function calculateColumnAggregates(rows, columns) {
  try {
    return { values: aggregateRows(rows, columns) };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { error: error.message };
  }
}
