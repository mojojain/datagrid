import { needsFilterValue } from "../data/filter-model.js";
import { createGridState } from "./grid-state.js";
import { serializeGridPreferences } from "./grid-preferences.js";

// Keep only this grid's parameters, including the previous share-link format.
export function getGridUrlParams(params, prefix, legacyKey) {
  const keys = ["page", "pageSize", "search", "searchMode", "sort", "match"].map((key) => `${prefix}${key}`);
  return new URLSearchParams([...params].filter(([key]) =>
    key === legacyKey || keys.includes(key) || key.startsWith(`${prefix}filter.`) || key.startsWith(`${prefix}rule.`)));
}

// Convert a shared URL to the existing preferences format for validation.
export function readGridUrl(snapshot, prefix, legacyKey, initialPageSize, defaultMatch, version) {
  const params = new URLSearchParams(snapshot);
  const legacy = params.get(legacyKey);
  params.delete(legacyKey);
  if (!params.size) return legacy ?? "";

  const state = createGridState(initialPageSize, defaultMatch);
  for (const key of ["page", "pageSize"]) {
    const value = params.get(`${prefix}${key}`);
    if (value !== null) state[key] = /^\d+$/.test(value) ? Number(value) : null;
  }
  state.search = params.get(`${prefix}search`) ?? state.search;
  if (params.has(`${prefix}searchMode`)) state.searchMode = params.get(`${prefix}searchMode`);
  state.match = params.get(`${prefix}match`) ?? state.match;
  state.sorting = params.getAll(`${prefix}sort`).map((value) => {
    const separator = value.lastIndexOf(".");
    return { columnId: value.slice(0, separator), direction: separator < 0 ? "" : value.slice(separator + 1) };
  });
  const filterPrefix = `${prefix}filter.`;
  const rulePrefix = `${prefix}rule.`;
  state.filters = Object.fromEntries([...params].filter(([key]) => key.startsWith(filterPrefix))
    .map(([key, value]) => [key.slice(filterPrefix.length), value]));
  for (const [key, value] of params) {
    if (!key.startsWith(rulePrefix)) continue;
    const separator = key.lastIndexOf(".");
    state.conditions.push({
      id: state.conditions.length + 1,
      columnId: key.slice(rulePrefix.length, separator),
      operator: key.slice(separator + 1),
      value,
    });
  }
  return serializeGridPreferences(state, version);
}

// Share only non-default settings and active rules, in sort and rule priority order.
export function writeGridUrl(state, prefix, initialPageSize, defaultMatch) {
  const params = new URLSearchParams();
  if (state.page !== 1) params.set(`${prefix}page`, state.page);
  if (state.pageSize !== initialPageSize) params.set(`${prefix}pageSize`, state.pageSize);
  if (state.search.trim()) params.set(`${prefix}search`, state.search);
  if (state.searchMode) params.set(`${prefix}searchMode`, state.searchMode);
  for (const [column, value] of Object.entries(state.filters)) {
    if (value.trim()) params.set(`${prefix}filter.${column}`, value);
  }
  for (const { columnId, direction } of state.sorting) {
    params.append(`${prefix}sort`, `${columnId}.${direction}`);
  }
  const rules = state.conditions.filter(({ operator, value }) => !needsFilterValue(operator) || value.trim());
  for (const { columnId, operator, value } of rules) {
    params.append(`${prefix}rule.${columnId}.${operator}`, needsFilterValue(operator) ? value : "");
  }
  if (rules.length && state.match !== defaultMatch) params.set(`${prefix}match`, state.match);
  return params.toString();
}
