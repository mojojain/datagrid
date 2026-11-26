"use client";

import { useMemo } from "react";
import ApiGrid from "@/components/ApiGrid/ApiGrid";
import { useConfig } from "@/components/ConfigProvider/ConfigProvider";
import { useDemoScenario } from "@/components/AppShell/AppShell";
import { recoverGridSettings } from "@/lib/grid-config";
import placeholders from "@/config/placeholders";
import { getDemoScenario, withDemoScenario } from "@/lib/demo-config";

// Pick the demo scenario and reset the view when the dataset or scenario changes.
export default function RecordsGrid({
  config,
  scenario: scenarioOverride,
  onDesignChange,
  useSessionConfig = true,
}) {
  const [selectedScenario, setScenario] = useDemoScenario(config);
  const scenario = scenarioOverride ?? selectedScenario;
  const retryDemo = scenarioOverride == null && scenario === "error" ? () => setScenario("success") : undefined;
  return <RecordsView key={`${config.labelKey}:${config.api.url}:${scenario}`} dataset={config}
    scenario={scenario} retryDemo={retryDemo} onDesignChange={onDesignChange} useSessionConfig={useSessionConfig} />;
}

// Combine session settings with dataset overrides and connect the grid to the API.
function RecordsView({ dataset, scenario, retryDemo, onDesignChange, useSessionConfig }) {
  const { settings, update } = useConfig();
  const session = useSessionConfig ? settings : null;
  const demo = getDemoScenario(scenario);
  const labels = placeholders.templates[dataset.labelKey];
  const { config, warnings } = useMemo(() => {
    const resolved = session ? recoverGridSettings(dataset, session) : { settings: dataset, warnings: [] };
    return {
      warnings: resolved.warnings,
      config: {
        ...resolved.settings,
        title: dataset.title ?? labels.title,
        columns: Array.isArray(dataset.columns) ? dataset.columns.map((column) =>
          column ? { ...column, header: column.header ?? labels.columns[column.id] } : column) : dataset.columns,
      },
    };
  }, [session, dataset, labels]);
  // Theme and session previews must not change the API request configuration.
  const requestConfig = useMemo(
    () => scenario === "success" ? dataset : withDemoScenario(dataset, scenario),
    [dataset, scenario],
  );
  const layoutKey = `${config.labelKey}:${config.api.url}`;

  return (
    <ApiGrid config={config} requestConfig={requestConfig} demoServerSide={Boolean(demo.serverSide)} labels={labels} warnings={warnings}
      gridKey={layoutKey} stateKey={demo.recordCount ? `${layoutKey}:${scenario}` : layoutKey}
      onRetry={retryDemo}
      onDesignChange={onDesignChange ?? (session ? (design) => update({
        ...session, appearance: { ...session.appearance, design },
      }) : undefined)} />
  );
}
