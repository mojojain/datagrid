import { employeeManagementConfig } from "@/configs/employee-management";
import { normalizeBulkUpdate, validateRecordRows } from "@datagrid/data-grid/adapters";
import { validateChartData } from "@datagrid/charts/data";
import placeholders from "@/configs/placeholders";

export function createEmployeeManagementAdapter(size, simulation) {
  const url = `/api/management/employees?size=${size}`;
  const listeners = new Set();
  const labels = placeholders.employeeManagement;

  async function json(target, options) {
    const response = await fetch(target, options);
    if (!response.ok && !response.headers.get("content-type")?.includes("application/json")) {
      throw new Error(`${labels.apiError} (HTTP ${response.status})`);
    }
    let payload;
    try { payload = await response.json(); } catch (error) {
      throw new Error(response.ok ? labels.invalidResponse : `${labels.apiError} (HTTP ${response.status})`, { cause: error });
    }
    if (!response.ok) throw new Error(payload?.error ?? `${labels.apiError} (HTTP ${response.status})`);
    return { payload, token: response.headers.get("X-Grid-History") };
  }

  function record(token) {
    if (!token) throw new Error(labels.missingHistory);
    for (const listener of listeners) listener(token);
  }

  function validSummary(summary) {
    return summary && Number.isSafeInteger(summary.employeeCount) && summary.employeeCount >= 0 &&
      Number.isFinite(summary.totalSalary) &&
      (summary.averageSalary === null || Number.isFinite(summary.averageSalary));
  }

  return {
    mode: "server", supportsGrouping: true,
    async query(query, signal) {
      const { payload } = await json(`${url}&query=${encodeURIComponent(JSON.stringify(query))}`, { signal });
      if (!validSummary(payload.aggregates) || !Array.isArray(payload.groupAggregates) ||
          !payload.groupAggregates.every((group) => validSummary(group.aggregates))) throw new Error(labels.invalidResponse);
      return payload;
    },
    async update(change) {
      const { payload, token } = await json(url, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(change),
      });
      validateRecordRows([payload.record], employeeManagementConfig);
      if (payload.record.id !== change.id || !Object.is(payload.record[change.field], change.value)) throw new Error(labels.invalidResponse);
      record(token);
      return payload.record;
    },
    async bulkUpdate(ids, column, value, retry) {
      const simulatePartialFailures = retry?.simulatePartialFailures ?? simulation.current;
      const attempt = retry?.attempt ?? 1;
      const { payload, token } = await json(url, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, field: column.field, value,
          simulatePartialFailures, attempt }),
      });
      const result = normalizeBulkUpdate(payload, ids, column, value, employeeManagementConfig);
      if (result.retry?.attempt !== attempt + 1 || result.retry?.simulatePartialFailures !== simulatePartialFailures) {
        throw new Error(labels.invalidResponse);
      }
      if (result.records.length) record(token);
      return result;
    },
    subscribeHistory(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async replay(token, direction) {
      const { payload } = await json(url, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history: { token, direction } }),
      });
      if (payload.history !== true) throw new Error(labels.invalidResponse);
    },
    async chartData(query, options, signal) {
      const { payload } = await json(`${url}&query=${encodeURIComponent(JSON.stringify(query))}&chart=${encodeURIComponent(JSON.stringify(options))}`, { signal });
      return validateChartData(payload, options, employeeManagementConfig.columns,
        employeeManagementConfig.formatting?.locale, employeeManagementConfig.charts);
    },
    async exportRows(query, options) {
      const parameters = new URLSearchParams({ query: JSON.stringify(query), format: options.format,
        columns: JSON.stringify(options.columns), direction: options.direction });
      if (options.ids) parameters.set("ids", JSON.stringify(options.ids));
      const response = await fetch(`${url}&${parameters}`);
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.error ?? `${labels.apiError} (HTTP ${response.status})`);
      }
      const expected = { csv: "text/csv", xlsx: "spreadsheetml", pdf: "application/pdf" }[options.format];
      if (!expected || !response.headers.get("content-type")?.includes(expected)) throw new Error(labels.invalidResponse);
      return response.blob();
    },
  };
}
