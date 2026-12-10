"use client";

import ChartFigure from "./ChartFigure.jsx";
import { getChartChoices } from "./ChartTypePicker.jsx";
import { validateChartData } from "../data/chart-data.js";
import { useMessages } from "../locales/use-messages.js";

export default function Charts({ type, data, columns, config = {}, locale, ...props }) {
  const labels = useMessages(locale).charts;
  if (!data || Array.isArray(data) || !Array.isArray(data.series) || !Array.isArray(data.groups)) {
    throw new TypeError(labels.preparedDataRequired);
  }
  const keys = ["showTitle", "showDescription", "showLegend", "showDataTable", "showFrame", "showPreviewLabel", "dividers", "title"];
  if (!config || Array.isArray(config) || typeof config !== "object" || Object.keys(config).some((key) => !keys.includes(key))) {
    throw new RangeError(labels.invalidConfig);
  }
  const display = { ...config };
  for (const key of keys) if (props[key] !== undefined) display[key] = props[key];
  if (["showTitle", "showDescription", "showLegend", "showDataTable", "showFrame", "showPreviewLabel"]
      .some((key) => display[key] !== undefined && typeof display[key] !== "boolean") ||
      display.title !== undefined && (typeof display.title !== "string" || !display.title.trim()) ||
      display.dividers !== undefined && (type !== "quadrant" || !display.dividers ||
        Object.keys(display.dividers).some((key) => !["x", "y"].includes(key)) ||
        !Number.isFinite(display.dividers.x) || !Number.isFinite(display.dividers.y))) {
    throw new RangeError(labels.invalidConfig);
  }
  const sets = data.mode === "sets";
  const ids = sets ? data.setFields : [data.category, ...data.series.filter((id) => id !== "__count")];
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string" && id.trim())) throw new TypeError(labels.invalidResponse);
  const model = (columns ?? [...new Set(ids)].map((id) => ({
    id, field: id, type: data.series.includes(id) || sets ? "number" : "text",
    ...(sets ? { chartSet: true } : {}),
  }))).map((column) => ({ ...column, header: column.header ?? column.id }));
  const options = sets ? { mode: "sets", aggregation: "count", fields: data.setFields }
    : { category: data.category, fields: data.aggregation === "count" ? [] : data.series, aggregation: data.aggregation };
  validateChartData(data, options, model, locale);
  const choice = getChartChoices(data, model.find((column) => column.id === data.category), locale)
    .find((choice) => choice.type === type);
  if (!choice || choice.reason) throw new RangeError(choice?.reason ?? labels.noCompatible);
  return <ChartFigure {...props} {...display} type={type} data={data} columns={model} locale={locale} />;
}
