import demoApi from "@/configs/demo-api.json";
import placeholders from "@/configs/placeholders";

export const demoPermissions = demoApi.permissions;
const permissions = ["editing", "bulkEdit", "deletion", "creation", "export", "advancedFilters"];
if (!demoPermissions || permissions.some((name) => typeof demoPermissions[name] !== "boolean") ||
    Object.keys(demoPermissions).some((name) => !permissions.includes(name))) {
  throw new Error(placeholders.configuration.invalid("demo-api.permissions", placeholders.configuration.permissions));
}

const datasetPermissions = demoApi.datasetPermissions === undefined ? {} : demoApi.datasetPermissions;
if (!datasetPermissions || typeof datasetPermissions !== "object" || Array.isArray(datasetPermissions)) {
  throw new Error(placeholders.configuration.invalid("demo-api.datasetPermissions", placeholders.configuration.permissionOverrides));
}
for (const [dataset, overrides] of Object.entries(datasetPermissions)) {
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides) ||
      Object.entries(overrides).some(([name, value]) => !permissions.includes(name) || typeof value !== "boolean")) {
    throw new Error(placeholders.configuration.invalid(`demo-api.datasetPermissions.${dataset}`, placeholders.configuration.permissionOverrides));
  }
}

export function getDemoPermissions(dataset) {
  return { ...demoPermissions, ...datasetPermissions[dataset] };
}

export function getDemoScenario(value = demoApi.defaultScenario) {
  const scenario = demoApi.scenarios.find((option) => option.value === value);
  if (!scenario) throw new RangeError(placeholders.errors.unknownScenario);
  return scenario;
}

export function scenarioUrl(url, scenario) {
  const [path, query = ""] = url.split("?");
  const params = new URLSearchParams(query);
  params.set("scenario", scenario);
  return `${path}?${params}`;
}

export function withDemoScenario(config, scenario) {
  const api = { ...config.api };
  for (const key of ["url", "updateUrl", "bulkUrl", "deleteUrl", "createUrl"]) {
    if (api[key]) api[key] = scenarioUrl(api[key], scenario);
  }
  return { ...config, api };
}
