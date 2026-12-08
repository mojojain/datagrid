import { getMessages } from "../locales/index.js";
import { getColumnOptions, isDetailColumn } from "../data/column-options.js";

const patterns = new Map();

export function compileColumnPattern(pattern) {
  if (typeof pattern !== "string" || !pattern.length || pattern.length > 1024) {
    throw new SyntaxError("Column patterns must contain between 1 and 1024 characters.");
  }
  if (!patterns.has(pattern)) {
    const compiled = new RegExp(pattern, "u");
    if (patterns.size >= 100) patterns.delete(patterns.keys().next().value);
    patterns.set(pattern, compiled);
  }
  return patterns.get(pattern);
}

function patternError(value, column, placeholders) {
  if (value === null || column.pattern === undefined) return null;
  if (typeof value !== "string" || column.type !== undefined && column.type !== "text") {
    return placeholders.edit.invalidPattern;
  }
  if (column.editor?.maxLength !== undefined && value.length > column.editor.maxLength) {
    return placeholders.edit.tooLong(column.editor.maxLength);
  }
  let pattern;
  try {
    pattern = compileColumnPattern(column.pattern);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return placeholders.edit.invalidPattern;
  }
  return pattern.test(value) ? null
    : column.patternMessage ?? placeholders.edit.patternMismatch(column.header ?? column.id);
}

export function parseEditValue(draft, column) {
  return draft.trim() === "" && column.nullable ? null
    : column.editor.type === "number" && draft.trim() !== "" ? Number(draft) : draft;
}

function isDate(value) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return false;
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) {
    return false;
  }
  const day = value.slice(0, 10);
  return new Date(day).toISOString().slice(0, 10) === day;
}

function isBaseFieldValid(value, column, placeholders) {
  if (value === null) return column.nullable === true;
  const choices = column.options ?? column.values;
  if (choices && !choices.includes(value)) return false;

  switch (column.type ?? "text") {
    case "number":
      return Number.isFinite(value) &&
        (column.chartSet !== true || value === 0 || value === 1) &&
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

export function isFieldValid(value, column, placeholders = getMessages()) {
  return isBaseFieldValid(value, column, placeholders) && !patternError(value, column, placeholders);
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
    config.columns.every((column) =>
      isDetailColumn(column) || !Object.hasOwn(row, column.field) && column.required !== true ||
      isFieldValid(row[column.field], column));
}

export function validateEdit(value, column, placeholders = getMessages()) {
  if (!isBaseFieldValid(value, column, placeholders)) {
    return placeholders.edit.invalidValue(column.header ?? column.id);
  }
  if (value === null) return null;
  const editor = column.editor ?? {};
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
  return patternError(value, column, placeholders);
}

export function validateNewValues(values, config, placeholders = getMessages(config.formatting?.locale)) {
  const fields = config.columns.filter((column) => !isDetailColumn(column) && column.field !== config.rowId);
  if (!values || typeof values !== "object" || Array.isArray(values) ||
      Object.keys(values).some((field) => !fields.some((column) => column.field === field))) {
    return placeholders.create.invalidValues;
  }
  for (const column of fields) {
    const header = column.header ?? column.id;
    const missing = !Object.hasOwn(values, column.field);
    if (missing && column.required !== true) continue;
    const value = values[column.field];
    if (column.required === true &&
        (value == null || typeof value === "string" && !value.trim())) {
      return placeholders.create.required(header);
    }
    const error = validateEdit(value, { ...column, header }, placeholders);
    if (error) return error;
  }
  return null;
}
