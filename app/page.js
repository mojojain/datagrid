"use client";

import { useState } from "react";
import RecordsGrid from "@/components/RecordsGrid/RecordsGrid";
import placeholders from "@/config/placeholders";
import { activeTemplate } from "@/config/grid";
import settings from "@/config/grid.json";
import styles from "./page.module.css";
import DemoApiSelect from "@/components/DemoApiSelect/DemoApiSelect";
import GridStructure from "@/components/GridStructure/GridStructure";

const gridIcon = "M4 4h16v16H4zM4 10h16M10 4v16";
const templateIcons = {
  employees: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  sales: "M4 4v16h16M8 13v3M12 9v7M16 6v10",
  blogs: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8L14 2ZM14 2v6h6M8 13h8M8 17h6",
};

export default function Home() {
  const [config, setConfig] = useState(activeTemplate);
  const [view, setView] = useState("grid");
  const [scenario, setScenario] = useState(activeTemplate.api.defaultScenario ?? settings.demoApi.defaultScenario);

  function selectTemplate(template) {
    setConfig(template);
    setView("grid");
    setScenario(template.api.defaultScenario ?? settings.demoApi.defaultScenario);
  }
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <h1>{placeholders.app.title}</h1>
        <DemoApiSelect value={scenario} onChange={setScenario} />
      </header>
      <nav className={styles.sidebar} aria-label={placeholders.app.templates}>
        <div className={styles.sidebarHeading}>
          <span>{placeholders.app.templates}</span>
        </div>
        <div className={styles.sidebarNav}>
          {Object.entries(settings.templates).map(([name, template]) => {
            const active = config.labelKey === template.labelKey;
            const label = placeholders.templates[template.labelKey].navigation;
            return (
              <div key={name} className={styles.templateGroup}>
                <button type="button" className={styles.templateButton} data-active={active || undefined} aria-expanded={active}
                  aria-controls={active ? `${name}-pages` : undefined} onClick={() => selectTemplate(template)}>
                  <svg className={styles.templateIcon} aria-hidden="true" focusable="false"
                    width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d={templateIcons[name] ?? gridIcon} />
                  </svg>
                  <span className={styles.navLabel}>{label}</span>
                  <svg className={styles.templateChevron} aria-hidden="true" focusable="false"
                    width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
                {active && (
                  <div id={`${name}-pages`} className={styles.subnav}>
                    {["grid", "structure"].map((page) => (
                      <button type="button" key={page} className={styles.subnavButton}
                        aria-label={placeholders.app.templatePage(label, placeholders.app[page])}
                        aria-current={view === page ? "page" : undefined} onClick={() => setView(page)}>
                        {placeholders.app[page]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </nav>
      <main className={styles.main}>
        {view === "grid"
          ? <RecordsGrid config={config} scenario={scenario} />
          : <GridStructure config={config} scenario={scenario} />}
      </main>
    </div>
  );
}
