import { gridConfig as defaults } from "@datagrid/data-grid/config";
import placeholders from "@/configs/placeholders";
import { gridOptionSections, validateGridConfig } from "@datagrid/data-grid/validation";

function fail(path) {
  throw new Error(placeholders.configs.invalid(path));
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

export function validateSessionConfig(candidate) {
  validateGridConfig(candidate);
  if (!equal(omit(candidate, gridOptionSections), omit(defaults, gridOptionSections))) fail(placeholders.configs.serverSettings);
  if (!equal(omit(candidate.filtering, ["placement"]), omit(defaults.filtering, ["placement"]))) fail("filtering");
  if (!candidate.pagination.pageSizes.every((size) => defaults.pagination.pageSizes.includes(size))) fail("pagination.pageSizes");
  return candidate;
}
