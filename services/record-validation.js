import placeholders from "@/config/placeholders";
import { getColumnOptions } from "@/lib/column-options";

function isDate(value) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return false;
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) {
    return false;
  }
  const day = value.slice(0, 10);
  return new Date(day).toISOString().slice(0, 10) === day;
}

export function isFieldValid(value, column) {
  if (value === null) return column.nullable === true;
  const choices = column.options ?? column.values;
  if (choices && !choices.includes(value)) return false;

  switch (column.type ?? "text") {
    case "number":
      return Number.isFinite(value) &&
        (column.min === undefined || value >= column.min) &&
        (column.max === undefined || value <= column.max);
    case "date":
      return isDate(value);
    case "text":
      return typeof value === "string" && value.trim().length > 0;
    default:
      throw new Error(placeholders.errors.unknownColumnType(column.type));
  }
}

export function isRowIdValid(id, config) {
  const validNumber = Number.isSafeInteger(id) && id > 0;
  const validString = typeof id === "string" && id.trim().length > 0;
  return config.rowIdType === "number" ? validNumber
    : config.rowIdType === "string" ? validString
    : validNumber || validString;

}

export function isRecordValid(row, config) {
  if (row === null || typeof row !== "object" || Array.isArray(row)) return false;
  return isRowIdValid(row[config.rowId], config) &&
    config.columns.every((column) => isFieldValid(row[column.field], column));
}

export function validateEdit(value, column) {
  if (!isFieldValid(value, column)) {
    return placeholders.edit.invalidValue(column.header ?? column.id);
  }
  if (value === null) return null;
  const editor = column.editor;
  if (editor.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return placeholders.edit.invalidEmail;
  }
  if (editor.type === "url") {
    if (!URL.canParse(value) || !["http:", "https:"].includes(new URL(value).protocol)) {
      return placeholders.edit.invalidUrl;
    }
  }
  if (editor.type === "select" && !getColumnOptions(column)?.includes(value)) {
    return placeholders.edit.invalidOption;
  }
  if (editor.maxLength !== undefined && String(value).length > editor.maxLength) {
    return placeholders.edit.tooLong(editor.maxLength);
  }
  return null;
}

export function validateNewValues(values, config) {
  const fields = config.columns.filter((column) => column.field !== config.rowId);
  if (!values || typeof values !== "object" || Array.isArray(values) ||
      Object.keys(values).some((field) => !fields.some((column) => column.field === field))) {
    return placeholders.create.invalidValues;
  }
  for (const column of fields) {
    const header = column.header ?? placeholders.templates[config.labelKey].columns[column.id];
    const error = column.editor
      ? validateEdit(values[column.field], { ...column, header })
      : (isFieldValid(values[column.field], column) ? null : placeholders.edit.invalidValue(header));
    if (error) return error;
  }
  return null;
}
