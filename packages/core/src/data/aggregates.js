import { aggregateFunctions } from "./grid-functions.js";

export const builtInAggregates = ["sum", "avg", "min", "max", "count"];

export function aggregateRows(rows, columns) {
  const entries = columns.filter((column) => column.aggregate).map((column) => {
    const custom = typeof column.aggregate === "function" ? column.aggregate : aggregateFunctions[column.aggregate];
    if (!custom && !builtInAggregates.includes(column.aggregate)) throw new RangeError(`Unknown aggregation: ${column.aggregate}`);
    return { column, custom, values: [], count: 0, sum: 0, min: Infinity, max: -Infinity };
  });
  for (const row of rows) {
    for (const entry of entries) {
      const value = entry.column.accessor(row);
      if (value == null) continue;
      entry.count++;
      if (entry.custom) entry.values.push(value);
      else if (entry.column.aggregate !== "count") {
        if (!Number.isFinite(value)) throw new RangeError(`Aggregation ${entry.column.id} requires finite numbers.`);
        entry.sum += value;
        entry.min = Math.min(entry.min, value);
        entry.max = Math.max(entry.max, value);
      }
    }
  }
  return Object.fromEntries(entries.map((entry) => {
    const { column, count, sum, min, max, custom, values } = entry;
    const value = custom ? custom(values) : column.aggregate === "count" ? count
      : column.aggregate === "sum" ? sum : !count ? null
        : column.aggregate === "avg" ? sum / count : column.aggregate === "min" ? min : max;
    if (value !== null && !Number.isFinite(value)) throw new RangeError(`Aggregation ${column.id} must return a finite number or null.`);
    return [column.id, value];
  }));
}
