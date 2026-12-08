"use client";
import { splitGridBinding } from "@datagrid/data-grid/validation";


import { useMemo } from "react";
import ApiGrid from "@/components/ApiGrid/ApiGrid";
import { useConfig } from "@/components/ConfigProvider/ConfigProvider";
import { useDemoScenario } from "@/components/AppShell/AppShell";
import { recoverGridSettings } from "@datagrid/data-grid/validation";
import placeholders from "@/configs/placeholders";
import { getDemoScenario, withDemoScenario } from "@/lib/demo-config";

// Pick the demo scenario and reset the view when the dataset or scenario changes.
export default function RecordsGrid({
  config,
  scenario: scenarioOverride,
  useSessionConfig = true,
}) {
  const [selectedScenario, setScenario] = useDemoScenario(config);
  const scenario = scenarioOverride ?? selectedScenario;
  const retryDemo = scenarioOverride == null && scenario === "error" ? () => setScenario("success") : undefined;
  return <RecordsView key={`${config.labelKey}:${config.api.url}:${scenario}`} dataset={config}
    scenario={scenario} retryDemo={retryDemo} useSessionConfig={useSessionConfig} />;
}

// Combine session settings with dataset overrides and connect the grid to the API.
function RecordsView({ dataset, scenario, retryDemo, useSessionConfig }) {
  const { settings } = useConfig();
  const session = useSessionConfig ? settings : null;
  const demo = getDemoScenario(scenario);
  const labels = placeholders.templates[dataset.labelKey];
  const { config, warnings } = useMemo(() => {
    const resolved = session ? recoverGridSettings(dataset, session) : { settings: dataset, warnings: [] };
    return {
      warnings: resolved.warnings,
      config: {
        ...resolved.settings,
        labels,
        title: dataset.title ?? labels.title,
        columns: Array.isArray(dataset.columns) ? dataset.columns.map((column) =>
          column ? { ...column, header: column.header ?? labels.columns[column.id] } : column) : dataset.columns,
      },
    };
  }, [session, dataset, labels]);
  // Theme and session previews must not change the API request configuration.
  const requestConfig = useMemo(
    () => ({ ...(scenario === "success" ? dataset : withDemoScenario(dataset, scenario)), labels }),
    [dataset, scenario, labels],
  );
  const layoutKey = `${config.labelKey}:${config.api.url}`;

  return (
    <ApiGrid {...splitGridBinding(config)} requestConfig={requestConfig} demoServerSide={Boolean(demo.serverSide)} labels={labels} warnings={warnings}
      gridKey={layoutKey} stateKey={demo.recordCount ? `${layoutKey}:${scenario}` : layoutKey}
      onRetry={retryDemo} />
  );
}
