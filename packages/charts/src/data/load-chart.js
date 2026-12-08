import { buildChartData, readChartOptions, validateChartData } from "./chart-data.js";
import { getMessages } from "../locales/index.js";

export async function loadChartDataset({ getData, columns, selectedIds, locale, config }, options, scope, signal) {
  const labels = getMessages(locale).charts;
  if (!["filtered", "selected"].includes(scope)) throw new RangeError(labels.invalidOptions);
  if (scope === "selected" && !selectedIds.length) throw new RangeError(labels.invalidSelection);
  const request = { ...options };
  delete request.ids;
  const spec = readChartOptions({ ...request,
    ...(scope === "selected" ? { ids: selectedIds } : {}),
  }, columns, locale, config);
  const response = await getData(spec, scope, signal);
  if (!response || !["rows", "aggregated"].includes(response.kind)) throw new Error(labels.invalidResponse);
  const data = response.kind === "rows" ? buildChartData(response.rows, columns, spec, locale, config)
    : response.kind === "aggregated" ? validateChartData(response.data, spec, columns, locale, config) : null;
  if (!data) throw new Error(labels.invalidResponse);
  if (!data.rowCount) throw new RangeError(labels.noRows);
  if (data.mode === "sets" && !data.groups.some((group) => group.mask > 0 && group.values[0] > 0)) {
    throw new RangeError(labels.noSetMembers);
  }
  if (!data.groups.some((group) => group.values.some((value) => value !== null))) throw new RangeError(labels.noValues);
  return { data, spec };
}
