"use client";

import { createContext, useContext, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import placeholders from "@/config/placeholders";
import styles from "./TemplateWorkspace.module.css";
import DemoApiSelect from "@/components/DemoApiSelect/DemoApiSelect";
import { BlogsIcon, ColumnsIcon, EmployeesIcon, GridIcon, SalesIcon } from "@/components/common/Icons/Icons";
import { useConfig } from "@/components/ConfigProvider/ConfigProvider";
import ConfigEditor from "@/components/ConfigEditor/ConfigEditor";
import { resolveTemplate } from "@/lib/session-config";
import { PushPanelOutlet, PushPanelProvider } from "@/components/common/PushPanel/PushPanel";

const templateIcons = {
  employees: EmployeesIcon,
  sales: SalesIcon,
  blogs: BlogsIcon,
};
const TemplateContext = createContext(null);

export function useTemplate() {
  const context = useContext(TemplateContext);
  if (!context) throw new Error("Template pages must be rendered inside TemplateWorkspace.");
  return context;
}

export default function TemplateWorkspace({ children }) {
  return (
    <PushPanelProvider>
      <WorkspaceContent>{children}</WorkspaceContent>
    </PushPanelProvider>
  );
}

function WorkspaceContent({ children }) {
  const { settings, error } = useConfig();
  const pathname = usePathname();
  const template = pathname.split("/")[1];
  const config = useMemo(() => settings.templates[template] ? resolveTemplate(settings, template) : null, [settings, template]);
  const [scenarios, setScenarios] = useState({});
  const [configsOpen, setConfigsOpen] = useState(false);
  const scenario = scenarios[template] ?? config?.api.defaultScenario ?? settings.demoApi.defaultScenario;
  return (
    <TemplateContext.Provider value={{ config, scenario }}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <h1>{placeholders.app.title}</h1>
          <div className={styles.headerActions}>
            {config && <DemoApiSelect value={scenario} onChange={(value) => setScenarios({ ...scenarios, [template]: value })} />}
            <button type="button" className={styles.configButton} onClick={() => setConfigsOpen(true)}>
              <ColumnsIcon />
              {placeholders.configs.open}
            </button>
          </div>
        </header>
        <nav className={styles.sidebar} aria-label={placeholders.app.templates}>
          <div className={styles.sidebarHeading}>
            <span>{placeholders.app.templates}</span>
          </div>
          <div className={styles.sidebarNav}>
            {Object.entries(settings.templates).map(([name, templateConfig]) => {
              const active = template === name;
              const label = placeholders.templates[templateConfig.labelKey].navigation;
              const TemplateIcon = templateIcons[name] ?? GridIcon;
              return (
                <div key={name} className={styles.templateGroup}>
                  <Link href={`/${name}`} className={styles.templateLink} data-active={active || undefined}
                    aria-current={active ? "page" : undefined}>
                    <TemplateIcon className={styles.templateIcon} />
                    <span className={styles.navLabel}>{label}</span>
                  </Link>
                </div>
              );
            })}
            <Link href="/configuration" className={styles.templateLink}
              data-active={pathname === "/configuration" || undefined}
              aria-current={pathname === "/configuration" ? "page" : undefined}>
              <ColumnsIcon />
              <span className={styles.navLabel}>{placeholders.app.config}</span>
            </Link>
          </div>
        </nav>
        <div className={styles.workspace}>
          <main className={styles.main}>
            {error && <p role="alert">{error}</p>}
            {children}
          </main>
          <PushPanelOutlet className={styles.panelSlot} />
        </div>
        {configsOpen && <ConfigEditor onClose={() => setConfigsOpen(false)} />}
      </div>
    </TemplateContext.Provider>
  );
}
