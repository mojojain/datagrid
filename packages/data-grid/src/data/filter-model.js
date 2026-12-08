import settings from "../schema/grid.js";
import { getColumnOptions } from "@datagrid/core/column-options";
import placeholders from "../locales/en.js";

export function filterType(column) {
  if (column.type === "number" || column.type === "date") return column.type;
  return column.editor?.type === "select" || column.filter === "select" ? "select" : "text";
}

export function filterOperators(column, operators = settings.filtering.operators) {
  return operators[filterType(column)];
}

export function filterOperatorLabel(column, operator, labels = placeholders.filtering) {
  return (filterType(column) === "date" && labels.dateOperators[operator]) ||
    labels.operators[operator];
}

export function needsFilterValue(operator) {
  return operator !== "isEmpty" && operator !== "isNotEmpty";
}

export function validCondition(condition, column, operators) {
  if (!column || !filterOperators(column, operators).includes(condition.operator) || typeof condition.value !== "string") return false;
  if (!needsFilterValue(condition.operator) || !condition.value.trim()) return true;
  const type = filterType(column);
  if (type === "number") return Number.isFinite(Number(condition.value));
  if (type === "date") {
    const date = new Date(`${condition.value}T00:00:00Z`);
    return /^\d{4}-\d{2}-\d{2}$/.test(condition.value) && !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === condition.value;
  }
  const choices = getColumnOptions(column);
  return type !== "select" || !choices || choices.includes(condition.value);
}

function compare(value, query, operator) {
  switch (operator) {
    case "contains": return value.includes(query);
    case "startsWith": return value.startsWith(query);
    case "endsWith": return value.endsWith(query);
    case "equals": return value === query;
    case "notEquals": return value !== query;
    case "greaterThan": return value > query;
    case "greaterOrEqual": return value >= query;
    case "lessThan": return value < query;
    case "lessOrEqual": return value <= query;
    default: throw new Error(placeholders.filtering.invalid);
  }
}

export function filterByConditions(rows, columns, conditions, match, timeZone, operators) {
  if (match !== "and" && match !== "or") throw new Error(placeholders.filtering.invalid);
  const predicates = conditions.map((condition) => {
    const column = columns.find((column) => column.id === condition.columnId);
    if (!validCondition(condition, column, operators)) throw new Error(placeholders.filtering.invalid);
    if (!needsFilterValue(condition.operator)) {
      return (row) => {
        const empty = column.accessor(row) == null || String(column.accessor(row)).trim() === "";
        return condition.operator === "isEmpty" ? empty : !empty;
      };
    }
    if (!condition.value.trim()) return null;
    const type = filterType(column);
    const query = type === "number" ? Number(condition.value) : condition.value.trim().toLowerCase();
    const formatter = type === "date"
      ? new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
      : null;
    return (row) => {
      const raw = column.accessor(row);
      if (raw == null) return false;
      let value;
      if (formatter) {
        const parts = Object.fromEntries(formatter.formatToParts(new Date(raw)).map((part) => [part.type, part.value]));
        value = `${parts.year}-${parts.month}-${parts.day}`;
      } else {
        value = type === "number" ? Number(raw) : String(raw).trim().toLowerCase();
      }
      return compare(value, query, condition.operator);
    };
  }).filter(Boolean);
  if (!predicates.length) return rows;
  return rows.filter((row) => match === "and"
    ? predicates.every((predicate) => predicate(row))
    : predicates.some((predicate) => predicate(row)));
}
