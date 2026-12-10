import { getMessages } from "../locales/index.js";
import { isDetailColumn } from "@datagrid/core/column-options";
import defaults from "../schema/defaults.json";

export const chartCategoryLimit = 50;
export const chartSeriesLimit = 12;
export const chartTypes = ["bar", "horizontalBar", "stackedBar", "line", "area", "scatter", "bubble", "pie", "donut", "radar", "heatmap", "waterfall", "venn", "quadrant", "nightingale", "slope"];
export const chartAggregations = ["sum", "avg", "count"];

const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function readChartDefinition(value, locale) {
  const labels = getMessages(locale).charts;
  const text = (value) => typeof value === "string" && Boolean(value.trim());
  if (!object(value) || Object.keys(value).some((key) => ![
    "id", "title", "type", "scope", "mode", "category", "fields", "aggregation",
    "showTitle", "showDescription", "showLegend", "showDataTable", "showFrame", "dividers",
  ].includes(key)) || !text(value.id) || !chartTypes.includes(value.type) ||
      value.title !== undefined && !text(value.title) ||
      !Array.isArray(value.fields) || value.fields.length > chartSeriesLimit ||
      !value.fields.every(text) || new Set(value.fields).size !== value.fields.length ||
      !chartAggregations.includes(value.aggregation) ||
      value.showTitle !== undefined && typeof value.showTitle !== "boolean" ||
      value.showDescription !== undefined && typeof value.showDescription !== "boolean" ||
      value.showLegend !== undefined && typeof value.showLegend !== "boolean" ||
      value.showFrame !== undefined && typeof value.showFrame !== "boolean" ||
      value.showDataTable !== undefined && typeof value.showDataTable !== "boolean") {
    throw new RangeError(labels.invalidDefinition);
  }
  const definition = { scope: "filtered", mode: value.type === "venn" ? "sets" : "aggregate", ...value,
    fields: [...value.fields] };
  if (!["filtered", "selected"].includes(definition.scope) || !["sets", "aggregate"].includes(definition.mode) ||
      definition.mode === "sets" && (definition.type !== "venn" || definition.aggregation !== "count" ||
        definition.fields.length < 2 || definition.fields.length > 3 || definition.category !== undefined) ||
      definition.mode === "aggregate" && (definition.type === "venn" || !text(definition.category) ||
        definition.aggregation !== "count" && !definition.fields.length) ||
      definition.dividers !== undefined && (definition.type !== "quadrant" || !object(definition.dividers) ||
        Object.keys(definition.dividers).some((key) => !["x", "y"].includes(key)) ||
        !Number.isFinite(definition.dividers.x) || !Number.isFinite(definition.dividers.y))) {
    throw new RangeError(labels.invalidDefinition);
  }
  return definition;
}

export function readChartSettings(value = {}, locale) {
  const labels = getMessages(locale).charts;
  if (!object(value) || Object.keys(value).some((key) => ![
    "allowedTypes", "allowedAggregations", "defaultScope", "defaultType", "defaultAggregation",
    "showTitle", "showDescription", "showLegend", "showDataTable", "showFrame", "limits", "items", "persistence",
  ].includes(key))) throw new RangeError(labels.invalidConfig);
  if (value.limits !== undefined && (!object(value.limits) ||
      Object.keys(value.limits).some((key) => !["maxCategories", "maxSeries"].includes(key)))) {
    throw new RangeError(labels.invalidConfig);
  }
  if (value.persistence !== undefined && (!object(value.persistence) ||
      Object.keys(value.persistence).some((key) => !["enabled", "key"].includes(key)))) {
    throw new RangeError(labels.invalidConfig);
  }
  const settings = {
    ...defaults, ...value,
    limits: { ...defaults.limits, ...value.limits },
    persistence: { ...defaults.persistence, ...value.persistence },
  };
  const choices = (values, supported) => Array.isArray(values) && values.length > 0 &&
    new Set(values).size === values.length && values.every((entry) => supported.includes(entry));
  if (!choices(settings.allowedTypes, chartTypes) || !choices(settings.allowedAggregations, chartAggregations) ||
      !["auto", "selected", "filtered"].includes(settings.defaultScope) ||
      settings.defaultType !== "auto" && !settings.allowedTypes.includes(settings.defaultType) ||
      settings.defaultAggregation !== "auto" && !settings.allowedAggregations.includes(settings.defaultAggregation) ||
      typeof settings.showTitle !== "boolean" || typeof settings.showDescription !== "boolean" ||
      typeof settings.showLegend !== "boolean" || typeof settings.showDataTable !== "boolean" ||
      typeof settings.showFrame !== "boolean" ||
      !Number.isSafeInteger(settings.limits.maxCategories) || settings.limits.maxCategories < 1 ||
      settings.limits.maxCategories > chartCategoryLimit ||
      !Number.isSafeInteger(settings.limits.maxSeries) || settings.limits.maxSeries < 1 ||
      settings.limits.maxSeries > chartSeriesLimit ||
      !Array.isArray(settings.items) || typeof settings.persistence.enabled !== "boolean" ||
      settings.persistence.key !== null && (typeof settings.persistence.key !== "string" || !settings.persistence.key.trim())) {
    throw new RangeError(labels.invalidConfig);
  }
  const items = settings.items.map((item) => readChartDefinition(item, locale));
  if (new Set(items.map((item) => item.id)).size !== items.length) throw new RangeError(labels.invalidDefinition);
  return { ...settings, allowedTypes: [...settings.allowedTypes], allowedAggregations: [...settings.allowedAggregations], items };
}

export async function readChartResponse(response, options, columns, locale, settings) {
  const labels = getMessages(locale).charts;
  let payload;
  try { payload = await response.json(); } catch (error) {
    throw new Error(labels.invalidResponse, { cause: error });
  }
  if (!response.ok) throw new Error(payload?.error ?? `${labels.error} (HTTP ${response.status})`);
  return validateChartData(payload, options, columns, locale, settings);
}

export function getChartColumns(columns) {
  return columns.filter((column) => !isDetailColumn(column) &&
    column.chartable !== false && column.display?.type !== "barChart");
}

export function chartSetLabel(mask, fields, columns, locale) {
  const labels = getMessages(locale).charts;
  if (!mask) return labels.noSets;
  const names = fields.filter((id, index) => mask & (1 << index))
    .map((id) => columns.find((column) => column.id === id).header ?? id);
  return labels.exactSets(names.join(" + "));
}

export function readChartOptions(value, columns, locale, settings) {
  const labels = getMessages(locale).charts;
  const config = readChartSettings(settings, locale);
  const eligible = getChartColumns(columns);
  if (!object(value) || !Array.isArray(value.fields) ||
      value.mode !== undefined && !["aggregate", "sets"].includes(value.mode)) {
    throw new RangeError(labels.invalidOptions);
  }
  const requestedLimits = value.limits;
  if (requestedLimits !== undefined && (!object(requestedLimits) ||
      Object.keys(requestedLimits).some((key) => !["maxCategories", "maxSeries"].includes(key)) ||
      Object.entries(requestedLimits).some(([key, limit]) => !Number.isSafeInteger(limit) ||
        limit < 1 || limit > (key === "maxCategories" ? chartCategoryLimit : chartSeriesLimit)))) {
    throw new RangeError(labels.invalidOptions);
  }
  const limits = {
    maxCategories: Math.min(config.limits.maxCategories, requestedLimits?.maxCategories ?? chartCategoryLimit),
    maxSeries: Math.min(config.limits.maxSeries, requestedLimits?.maxSeries ?? chartSeriesLimit),
  };
  if (value.ids !== undefined && (!Array.isArray(value.ids) || !value.ids.length ||
      new Set(value.ids).size !== value.ids.length || ![...value.ids].every((id) =>
        typeof id === "string" && id.trim() || typeof id === "number" && Number.isFinite(id)))) {
    throw new RangeError(labels.invalidSelection);
  }
  const extra = {
    ...(value.ids === undefined ? {} : { ids: value.ids }),
    ...(requestedLimits !== undefined || limits.maxCategories !== chartCategoryLimit || limits.maxSeries !== chartSeriesLimit
      ? { limits } : {}),
  };
  if (value.mode === "sets") {
    const fields = [...value.fields];
    if (!config.allowedTypes.includes("venn") || !config.allowedAggregations.includes("count") ||
        value.aggregation !== undefined && value.aggregation !== "count" ||
        fields.length < 2 || fields.length > 3 || fields.length > limits.maxSeries ||
        new Set(fields).size !== fields.length ||
        !fields.every((id) => eligible.some((column) => column.id === id && column.type === "number" && column.chartSet === true))) {
      throw new RangeError(labels.needsSetFields);
    }
    if (2 ** fields.length > limits.maxCategories) throw new RangeError(labels.tooManyCategories(limits.maxCategories));
    return { mode: "sets", aggregation: "count", fields, ...extra };
  }
  if (!eligible.some((column) => column.id === value.category) ||
      !config.allowedAggregations.includes(value.aggregation)) throw new RangeError(labels.invalidOptions);
  const fields = value.aggregation === "count" ? [] : [...value.fields];
  if (new Set(fields).size !== fields.length || fields.length > limits.maxSeries ||
      !fields.every((id) => eligible.some((column) => column.id === id && column.type === "number")) ||
      (value.aggregation !== "count" && !fields.length)) {
    throw new RangeError(labels.invalidFields(limits.maxSeries));
  }
  return { category: value.category, fields, aggregation: value.aggregation, ...extra };
}

function buildSetData(rows, columns, spec, locale) {
  const labels = getMessages(locale).charts;
  const sets = spec.fields.map((id) => columns.find((column) => column.id === id));
  const counts = Array(2 ** sets.length).fill(0);
  let rowCount = 0;
  for (const row of rows) {
    let mask = 0;
    sets.forEach((column, index) => {
      const value = column.accessor ? column.accessor(row) : row[column.field];
      if (value !== 0 && value !== 1) throw new RangeError(labels.invalidSetValue(column.header ?? column.id));
      if (value === 1) mask |= 1 << index;
    });
    counts[mask]++;
    rowCount++;
    if (!Number.isSafeInteger(rowCount)) throw new RangeError(labels.overflow);
  }
  return {
    mode: "sets", category: "__sets", aggregation: "count", series: ["__count"],
    setFields: spec.fields, rowCount,
    groups: counts.map((count, mask) => ({
      mask, label: chartSetLabel(mask, spec.fields, columns, locale), values: [count],
    })),
  };
}

export function buildChartData(rows, columns, options, locale, settings) {
  const placeholders = getMessages(locale);
  const labels = placeholders.charts;
  const spec = readChartOptions(options, columns, locale, settings);
  if (spec.mode === "sets") return buildSetData(rows, columns, spec, locale);
  const categoryLimit = spec.limits?.maxCategories ?? chartCategoryLimit;
  const category = columns.find((column) => column.id === spec.category);
  const measures = spec.fields.map((id) => columns.find((column) => column.id === id));
  const groups = new Map();
  let rowCount = 0;
  for (const row of rows) {
    const raw = category.accessor ? category.accessor(row) : row[category.field];
    if (raw != null && !["string", "number", "boolean"].includes(typeof raw) ||
        typeof raw === "number" && !Number.isFinite(raw)) throw new RangeError(labels.invalidCategory);
    const key = JSON.stringify(raw == null ? ["empty"] : [typeof raw, raw]);
    let group = groups.get(key);
    if (!group) {
      if (groups.size === categoryLimit) throw new RangeError(labels.tooManyCategories(categoryLimit));
      group = { label: raw == null ? placeholders.grid.notProvided : String(raw),
        sums: measures.map(() => 0), counts: measures.map(() => 0), rows: 0 };
      groups.set(key, group);
    }
    group.rows++;
    rowCount++;
    measures.forEach((column, index) => {
      const value = column.accessor ? column.accessor(row) : row[column.field];
      if (value == null) return;
      if (typeof value !== "number" || !Number.isFinite(value)) throw new RangeError(labels.invalidNumber(column.header ?? column.id));
      const count = group.counts[index] + 1;
      group.sums[index] = spec.aggregation === "avg"
        ? group.sums[index] * ((count - 1) / count) + value / count : group.sums[index] + value;
      if (!Number.isFinite(group.sums[index])) throw new RangeError(labels.overflow);
      group.counts[index] = count;
    });
  }
  return {
    category: spec.category, aggregation: spec.aggregation,
    series: spec.aggregation === "count" ? ["__count"] : spec.fields,
    rowCount,
    groups: [...groups.values()].map((group) => ({
      label: group.label,
      values: spec.aggregation === "count" ? [group.rows] : group.sums.map((sum, index) =>
        group.counts[index] ? sum : null),
    })).sort((left, right) => left.label.localeCompare(right.label, locale, { numeric: true })),
  };
}

export function validateChartData(data, options, columns, locale, settings) {
  const labels = getMessages(locale).charts;
  const spec = readChartOptions(options, columns, locale, settings);
  if (spec.mode === "sets") {
    const expected = 2 ** spec.fields.length;
    if (!object(data) || data.mode !== "sets" || data.category !== "__sets" || data.aggregation !== "count" ||
        !Number.isSafeInteger(data.rowCount) || data.rowCount < 0 ||
        spec.ids && data.rowCount !== spec.ids.length ||
        !Array.isArray(data.series) || data.series.length !== 1 || data.series[0] !== "__count" ||
        !Array.isArray(data.setFields) || data.setFields.length !== spec.fields.length ||
        !data.setFields.every((id, index) => id === spec.fields[index]) ||
        !Array.isArray(data.groups) || data.groups.length !== expected ||
        new Set(data.groups.map((group) => group?.mask)).size !== expected ||
        !data.groups.every((group) => object(group) && Number.isInteger(group.mask) &&
          group.mask >= 0 && group.mask < expected && typeof group.label === "string" &&
          Array.isArray(group.values) && group.values.length === 1 &&
          Number.isSafeInteger(group.values[0]) && group.values[0] >= 0) ||
        data.groups.reduce((sum, group) => sum + group.values[0], 0) !== data.rowCount) {
      throw new Error(labels.invalidResponse);
    }
    return data;
  }
  const series = spec.aggregation === "count" ? ["__count"] : spec.fields;
  if (!object(data) || data.mode !== undefined && data.mode !== "aggregate" ||
      data.category !== spec.category || data.aggregation !== spec.aggregation ||
      !Number.isSafeInteger(data.rowCount) || data.rowCount < 0 ||
      (spec.ids && data.rowCount !== spec.ids.length) ||
      !Array.isArray(data.series) || data.series.length !== series.length ||
      !data.series.every((id, index) => id === series[index]) ||
      !Array.isArray(data.groups) || data.groups.length > (spec.limits?.maxCategories ?? chartCategoryLimit) ||
      data.groups.length > data.rowCount || (data.rowCount === 0) !== (data.groups.length === 0) ||
      !data.groups.every((group) => object(group) && typeof group.label === "string" &&
        Array.isArray(group.values) && group.values.length === series.length &&
        group.values.every((value) => value === null || Number.isFinite(value)))) {
    throw new Error(labels.invalidResponse);
  }
  if (spec.aggregation === "count" && (data.groups.some((group) =>
    !Number.isSafeInteger(group.values[0]) || group.values[0] < 1) ||
      data.groups.reduce((total, group) => total + group.values[0], 0) !== data.rowCount)) {
    throw new Error(labels.invalidResponse);
  }
  return data;
}
