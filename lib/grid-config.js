import Ajv from "ajv";
import schema from "@/config/grid.schema.json";
import placeholders from "@/config/placeholders";
import builtIn from "@/config/grid-fallbacks.json";

export const gridOptionSections = ["appearance", "features", "table", "pagination", "editing", "selection", "filtering", "formatting"];
export const gridDesigns = schema.definitions.appearance.properties.design.enum;
const recoverableSections = [...gridOptionSections, "persistence", "columnSettings"];
const ajv = new Ajv({ allErrors: true });
ajv.addSchema(schema, "gridConfig");
const validateDocument = ajv.getSchema("gridConfig");
const validateTag = ajv.compile({ $ref: "gridConfig#/definitions/tag" });
const optionValidators = Object.fromEntries(gridOptionSections.map((section) => [
  section, ajv.compile({ $ref: `gridConfig#/definitions/${section}` }),
]));
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const nonBlank = (value) => typeof value === "string" && Boolean(value.trim());
const messages = placeholders.configuration;

// Translate schema errors without exposing raw validator output.
function schemaReason({ keyword, params }) {
  return messages.schemaReason[keyword]?.(params) ?? messages.invalidSchemaValue;
}

// Validate an individual override, without making incomplete programmatic configs invalid.
function checkOption(value, schemaPath) {
  const validate = ajv.getSchema(`gridConfig#/${schemaPath}`);
  return validate(value) ? null : schemaReason(validate.errors[0]);
}

// Repair nested option objects one key at a time instead of discarding valid siblings.
function recoverOptions(value, defaults, safe, schemaPath, path, warn) {
  if (value === undefined) return defaults;
  const definition = schemaPath.split("/").reduce((node, key) => node[key], schema);
  if (isObject(value) && definition.properties) {
    const result = { ...defaults };
    for (const [key, entry] of Object.entries(value)) {
      if (!Object.hasOwn(definition.properties, key)) {
        warn(`${path}.${key}`, messages.unsupportedSetting);
        continue;
      }
      result[key] = recoverOptions(entry, defaults[key], safe?.[key], `${schemaPath}/properties/${key}`, `${path}.${key}`, warn);
    }
    return result;
  }
  const reason = checkOption(value, schemaPath);
  if (!reason) return value;
  const fallback = safe ?? defaults;
  warn(path, reason, fallback);
  return fallback;
}

// Optional settings recover at runtime. Strict schema validation remains available for editors and server config.
export function recoverGridSettings(config, defaults = builtIn) {
  const warnings = [];
  const warn = (path, reason, fallback) => warnings.push(placeholders.configuration.fallback(path, reason, fallback));
  const settings = { ...config };
  for (const section of recoverableSections) {
    const baseline = defaults[section] ?? builtIn[section];
    const schemaPath = Object.hasOwn(schema.definitions, section) ? `definitions/${section}` : `properties/${section}`;
    const safe = section === "features" ? { ...baseline, allowEditing: false, allowAddRow: false, allowExport: false, syncUrl: false }
      : section === "selection" ? builtIn.selection : {};
    settings[section] = config[section] !== undefined && !isObject(config[section])
      ? recoverOptions(config[section], baseline, { ...baseline, ...safe }, schemaPath, section, warn)
      : recoverOptions(config[section], baseline, safe, schemaPath, section, warn);
  }
  const { pagination, columnSettings, formatting } = settings;
  if (!pagination.pageSizes.includes(pagination.defaultPageSize)) {
    const fallback = pagination.pageSizes.includes(defaults.pagination.defaultPageSize)
      ? defaults.pagination.defaultPageSize : pagination.pageSizes[0];
    warn("pagination.defaultPageSize", placeholders.configuration.pageSize, fallback);
    settings.pagination = { ...pagination, defaultPageSize: fallback };
  }
  if (columnSettings.minWidth > columnSettings.defaultWidth || columnSettings.defaultWidth > columnSettings.maxWidth) {
    const { minWidth, defaultWidth, maxWidth } = defaults.columnSettings;
    warn("columnSettings", placeholders.configuration.widthRange, { minWidth, defaultWidth, maxWidth });
    settings.columnSettings = { ...columnSettings, minWidth, defaultWidth, maxWidth };
  }
  for (const [key, check] of [
    ["locale", (value) => new Intl.Locale(value)],
    ["timeZone", (value) => new Intl.DateTimeFormat("en-US", { timeZone: value })],
  ]) {
    try {
      check(formatting[key]);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      const fallback = defaults.formatting[key];
      warn(`formatting.${key}`, key === "locale" ? messages.invalidLocale : messages.invalidTimeZone, fallback);
      settings.formatting = { ...settings.formatting, [key]: fallback };
    }
  }
  return { settings, warnings };
}

// Column identity is required; optional display and editor settings can be omitted safely.
export function recoverGridColumns(columns, limits, getRowId, rowId, { requireFields = false, jsonOnly = false } = {}) {
  if (typeof getRowId !== "function" && !nonBlank(rowId)) return { error: placeholders.configuration.rowIdRequired };
  if (!Array.isArray(columns) || columns.length === 0) return { error: placeholders.configuration.columnsRequired };
  const warnings = [];
  const repaired = [];
  const ids = new Set();
  const fields = new Set();
  for (const [index, column] of columns.entries()) {
    const path = `columns[${index}]`;
    if (!isObject(column) || !nonBlank(column.id) || ids.has(column.id)) {
      return { error: placeholders.configuration.invalid(`${path}.id`, messages.uniqueColumnId) };
    }
    if ((requireFields || typeof column.accessor !== "function") && !nonBlank(column.field)) {
      return { error: placeholders.configuration.invalid(`${path}.field`, placeholders.configuration.columnField(column.id)) };
    }
    if (requireFields && fields.has(column.field)) {
      return { error: placeholders.configuration.invalid(`${path}.field`, placeholders.configuration.duplicateColumn) };
    }
    ids.add(column.id);
    fields.add(column.field);
    const next = { ...column };
    const omit = (key, reason) => {
      warnings.push(placeholders.configuration.fallback(`${path}.${key}`, reason));
      delete next[key];
    };
    if (jsonOnly) {
      for (const key of Object.keys(next)) {
        if (!Object.hasOwn(schema.definitions.column.properties, key)) omit(key, messages.unsupportedSetting);
      }
    }
    for (const key of ["header", "type", "filter", "format", "nullable", "min", "max", "sortable", "width", "options", "tag"]) {
      if (next[key] === undefined) continue;
      const reason = checkOption(next[key], `definitions/column/properties/${key}`);
      if (reason) omit(key, reason);
    }
    for (const key of ["field", "accessor", "render"]) {
      if (next[key] !== undefined && !(key === "field" ? nonBlank(next[key]) : typeof next[key] === "function")) {
        omit(key, messages.invalidColumnValue);
      }
    }
    if (next.values !== undefined && checkOption(next.values, "definitions/choices")) {
      omit("values", messages.legacyChoices);
    }
    if (next.editor !== undefined) {
      // Older programmatic columns may still provide choices inside the editor.
      const { options, ...editor } = isObject(next.editor) ? next.editor : {};
      if (jsonOnly && options !== undefined) warnings.push(placeholders.configuration.fallback(`${path}.editor.options`, messages.useColumnOptions));
      const optionError = options === undefined || jsonOnly ? null : checkOption(options, "definitions/choices");
      if (optionError) warnings.push(placeholders.configuration.fallback(`${path}.editor.options`, optionError));
      const editorOptions = jsonOnly || optionError ? undefined : options;
      if (checkOption(editor.type, "definitions/editor/properties/type") ||
          (editor.type === "select" && !(next.options ?? editorOptions ?? next.values)?.length)) {
        omit("editor", editor.type === "select" ? placeholders.configuration.selectOptions : messages.unsupportedEditor);
      } else {
        const fixed = recoverOptions(editor, {}, {}, "definitions/editor", `${path}.editor`,
          (name, reason, fallback) => warnings.push(placeholders.configuration.fallback(name, reason, fallback)));
        next.editor = editorOptions === undefined ? fixed : { ...fixed, options: editorOptions };
      }
    }
    if (next.format && next.format !== (next.type === "number" ? "currency" : next.type === "date" ? "date" : undefined)) {
      omit("format", placeholders.configuration.columnFormat);
    }
    if (next.width !== undefined && (next.width < limits.minWidth || next.width > limits.maxWidth)) {
      omit("width", placeholders.configuration.columnWidth);
    }
    if (next.min > next.max) {
      omit("min", placeholders.configuration.columnRange);
      omit("max", placeholders.configuration.columnRange);
    }
    repaired.push(next);
  }
  return { columns: warnings.length ? repaired : columns, warnings };
}

function invalid(path, reason) {
  throw new Error(placeholders.configuration.invalid(path, reason));
}

export function validateSchema(validator, value, path) {
  if (validator(value)) return;
  const error = validator.errors[0];
  const property = error.params.additionalProperty ?? error.params.missingProperty;
  const location = `${path}${error.instancePath.replaceAll("/", ".")}${property ? `.${property}` : ""}`;
  invalid(location, schemaReason(error));
}

export function resolveGridOptions(section, overrides = {}, defaults = {}) {
  const resolved = { ...defaults, ...overrides };
  validateSchema(optionValidators[section], resolved, section);
  return resolved;
}

export function validateCellTag(options) {
  validateSchema(validateTag, options, "column.tag");
}

export function resolveGridConfig(settings, overrides = {}) {
  return {
    ...settings,
    ...overrides,
    ...Object.fromEntries(gridOptionSections.map((section) => [
      section, resolveGridOptions(section, overrides[section], settings[section]),
    ])),
  };
}

export function validateGridConfig(settings) {
  validateSchema(validateDocument, settings, "config");
  const limits = settings.columnSettings;
  if (limits.minWidth > limits.defaultWidth || limits.defaultWidth > limits.maxWidth) {
    invalid("columnSettings", placeholders.configuration.widthRange);
  }
  if (!settings.pagination.pageSizes.includes(settings.pagination.defaultPageSize)) {
    invalid("pagination.defaultPageSize", placeholders.configuration.pageSize);
  }
  const formatting = settings.formatting;
  try {
    new Intl.NumberFormat(formatting.locale, {
      style: "currency", currency: formatting.currency,
      maximumFractionDigits: formatting.maximumFractionDigits,
    });
    new Intl.DateTimeFormat(formatting.locale, { dateStyle: formatting.dateStyle, timeZone: formatting.timeZone });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    invalid("formatting", messages.invalidFormatting);
  }
  validateGridColumns(settings.columns, limits);
  return settings;
}

export function validateGridColumns(columns, limits, path = "columns") {
  const ids = new Set();
  const fields = new Set();
  columns.forEach((column, index) => {
    const location = `${path}[${index}]`;
    if (ids.has(column.id) || fields.has(column.field)) invalid(location, placeholders.configuration.duplicateColumn);
    ids.add(column.id);
    fields.add(column.field);
    if (column.editor?.type === "select" && !column.options?.length) {
      invalid(`${location}.options`, placeholders.configuration.selectOptions);
    }
    if (column.min !== undefined && column.max !== undefined && column.min > column.max) {
      invalid(location, placeholders.configuration.columnRange);
    }
    if (column.width !== undefined && (column.width < limits.minWidth || column.width > limits.maxWidth)) {
      invalid(`${location}.width`, placeholders.configuration.columnWidth);
    }
    if ((column.format === "currency" && column.type !== "number") ||
        (column.format === "date" && column.type !== "date")) {
      invalid(`${location}.format`, placeholders.configuration.columnFormat);
    }
  });
}
