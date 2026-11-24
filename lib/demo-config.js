import settings from "@/config/grid.json";
import placeholders from "@/config/placeholders";

export function getDemoScenario(value = settings.demoApi.defaultScenario) {
  const scenario = settings.demoApi.scenarios.find((option) => option.value === value);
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
