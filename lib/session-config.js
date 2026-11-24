import defaults from "@/config/grid.json";
import placeholders from "@/config/placeholders";
import { getGridFeatures } from "@/config/grid-features";
import { getPaginationOptions } from "@/lib/pagination";
import { getTableOptions } from "@/lib/table-options";

const editable = ["features", "table", "pagination", "editing", "selection", "filtering"];
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const positiveInteger = (value) => Number.isSafeInteger(value) && value > 0;

function fail(path) {
  throw new Error(placeholders.configs.invalid(path));
}

function object(value, path) {
  if (!isObject(value)) fail(path);
}

function keys(value, allowed, path) {
  object(value, path);
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) fail(`${path}.${key}`);
  }
}

function equal(left, right) {
  if (Object.is(left, right)) return true;
  if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;
  const names = Object.keys(left);
  return names.length === Object.keys(right).length &&
    names.every((name) => Object.hasOwn(right, name) && equal(left[name], right[name]));
}

function omit(value, names) {
  return Object.fromEntries(Object.entries(value).filter(([name]) => !names.includes(name)));
}

export function resolveTemplate(settings, name) {
  const template = settings.templates[name];
  return {
    ...template,
    ...Object.fromEntries(editable.map((key) => [key, { ...settings[key], ...template[key] }])),
  };
}

function validateOptions(config, path) {
  getGridFeatures(config.features);
  getTableOptions(config.table);
  keys(config.pagination, ["mode", "lazyLoadTrigger", "showNavigationIcons", "defaultPageSize", "pageSizes"], `${path}.pagination`);
  getPaginationOptions(config.pagination);
  keys(config.editing, ["actionDisplay", "actionPosition"], `${path}.editing`);
  if (!["icons", "text"].includes(config.editing.actionDisplay) ||
      !["left", "right"].includes(config.editing.actionPosition)) fail(`${path}.editing`);
  keys(config.selection, ["enabled", "bulkEdit", "delete"], `${path}.selection`);
  if (Object.values(config.selection).some((value) => typeof value !== "boolean")) fail(`${path}.selection`);
  if (!["header", "toolbar"].includes(config.filtering.placement)) fail(`${path}.filtering.placement`);
  if (!equal(omit(config.filtering, ["placement"]), omit(defaults.filtering, ["placement"]))) {
    fail(`${path}.filtering`);
  }
}

export function validateSessionConfig(candidate) {
  object(candidate, "config");
  keys(candidate, Object.keys(defaults), "config");
  const fixed = [...editable, "templates"];
  if (!equal(omit(candidate, fixed), omit(defaults, fixed))) fail(placeholders.configs.serverSettings);
  for (const key of editable) object(candidate[key], key);
  validateOptions(candidate, "config");
  keys(candidate.templates, Object.keys(defaults.templates), "templates");
  for (const [name, baseline] of Object.entries(defaults.templates)) {
    const template = candidate.templates[name];
    object(template, `templates.${name}`);
    const customizable = [...editable, "title", "formatting", "columns"];
    if (!equal(omit(template, customizable), omit(baseline, customizable))) fail(`templates.${name}`);
    for (const key of editable) {
      if (template[key] !== undefined) object(template[key], `templates.${name}.${key}`);
    }
    const config = resolveTemplate(candidate, name);
    validateOptions(config, `templates.${name}`);
    const paging = config.pagination;
    if (!Array.isArray(paging.pageSizes) || !paging.pageSizes.length ||
        !paging.pageSizes.every((size) => positiveInteger(size) && baseline.pagination.pageSizes.includes(size)) ||
        new Set(paging.pageSizes).size !== paging.pageSizes.length ||
        !paging.pageSizes.includes(paging.defaultPageSize)) fail(`templates.${name}.pagination`);
    if (template.title !== undefined && (typeof template.title !== "string" || !template.title.trim())) {
      fail(`templates.${name}.title`);
    }
    keys(template.formatting, Object.keys(baseline.formatting), `templates.${name}.formatting`);
    if (Object.keys(baseline.formatting).some((key) => template.formatting[key] === undefined)) {
      fail(`templates.${name}.formatting`);
    }
    new Intl.NumberFormat(template.formatting.locale, {
      style: "currency", currency: template.formatting.currency,
      maximumFractionDigits: template.formatting.maximumFractionDigits,
    });
    new Intl.DateTimeFormat(template.formatting.locale, {
      dateStyle: template.formatting.dateStyle, timeZone: template.formatting.timeZone,
    });
    if (!Array.isArray(template.columns) || template.columns.length !== baseline.columns.length) {
      fail(`templates.${name}.columns`);
    }
    template.columns.forEach((column, index) => {
      const path = `templates.${name}.columns[${index}]`;
      object(column, path);
      if (!equal(omit(column, ["header", "sortable", "width"]), omit(baseline.columns[index], ["header", "sortable", "width"]))) {
        fail(path);
      }
      if (column.header !== undefined && (typeof column.header !== "string" || !column.header.trim())) fail(path);
      if (column.sortable !== undefined && typeof column.sortable !== "boolean") fail(path);
      if (column.width !== undefined && (!positiveInteger(column.width) ||
          column.width < defaults.columnSettings.minWidth || column.width > defaults.columnSettings.maxWidth)) fail(path);
    });
  }
  return candidate;
}
