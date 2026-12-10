import gridConfig from "../schema/grid.js";
import { getOptionLabel, isDetailColumn } from "@datagrid/core/column-options";

export function inferColumns(rows) {
  const fields = new Map();
  for (const row of rows) {
    for (const [field, value] of Object.entries(row)) {
      const details = fields.get(field) ?? { hasValue: false, numeric: true };
      if (value != null) {
        details.hasValue = true;
        details.numeric = details.numeric && typeof value === "number" && Number.isFinite(value);
      }
      fields.set(field, details);
    }
  }
  return [...fields].map(([field, { hasValue, numeric }]) => ({
    id: field,
    field,
    header: field.charAt(0).toUpperCase() + field.slice(1),
    type: hasValue && numeric ? "number" : "text",
    accessor: (row) => {
      const value = Object.hasOwn(row, field) ? row[field] : null;
      if (value == null || typeof value === "string" || typeof value === "number") return value;
      return typeof value === "object" ? JSON.stringify(value) : String(value);
    },
  }));
}

// Configuration recovery validates definitions before they reach either table.
export function createColumns(columns, formatting) {
  const { locale, currency, maximumFractionDigits, dateStyle, timeZone } = {
    ...gridConfig.formatting, ...formatting,
  };
  const currencyFormatter = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits });
  const dateFormatter = new Intl.DateTimeFormat(locale, { dateStyle, timeZone });
  const formatters = {
    currency: (value) => currencyFormatter.format(value),
    date: (value) => dateFormatter.format(new Date(value)),
  };
  return columns.filter((column) => !isDetailColumn(column)).map((column) => {
    return {
      ...column,
      header: column.header ?? column.id,
      accessor: column.accessor ?? ((row) => row[column.field]),
      formatValue: formatters[column.format] ??
        (column.optionLabels ? (value) => getOptionLabel(column, value) : undefined),
    };
  });
}
