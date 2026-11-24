import settings from "@/config/grid.json";
import placeholders from "@/config/placeholders";
import { getGridFeatures } from "@/config/grid-features";
import { getDemoScenario, withDemoScenario } from "@/lib/demo-config";
import { getPaginationOptions } from "@/lib/pagination";
import styles from "./GridStructure.module.css";

export default function GridStructure({ config, scenario }) {
  const structure = {
    ...(scenario === "success" ? config : withDemoScenario(config, scenario)),
    features: getGridFeatures(config.features),
    editing: { ...settings.editing, ...config.editing },
    selection: { ...settings.selection, ...config.selection },
    filtering: { ...settings.filtering, ...config.filtering },
    pagination: getPaginationOptions(config.pagination),
    columnSettings: settings.columnSettings,
    persistence: settings.persistence,
    demoApi: getDemoScenario(scenario),
  };
  return (
    <section>
      <h2 className={styles.heading}>
        {placeholders.templates[config.labelKey].pageTitle} - {placeholders.app.structure}
      </h2>
      <pre className={styles.json} tabIndex={0} aria-label={placeholders.app.configuration}>
        <code>{JSON.stringify(structure, null, 2)}</code>
      </pre>
    </section>
  );
}
