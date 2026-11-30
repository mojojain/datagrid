"use client";

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import placeholders from "@/config/placeholders";
import styles from "./AppShell.module.css";
import DemoApiSelect from "@/components/DemoApiSelect/DemoApiSelect";
import { BlogsIcon, CloseIcon, ColumnsIcon, EmployeesIcon, GridIcon, MenuIcon, SalesIcon } from "@/components/common/Icons/Icons";
import { useConfig } from "@/components/ConfigProvider/ConfigProvider";
import ConfigEditor from "@/components/ConfigEditor/ConfigEditor";
import { activeDatasetName, datasetConfigs } from "@/config/app";
import { PushPanelOutlet, PushPanelProvider } from "@/components/common/PushPanel/PushPanel";
import demoApi from "@/config/demo-api.json";

const datasetIcons = {
  employees: EmployeesIcon,
  sales: SalesIcon,
  blogs: BlogsIcon,
};
const guideLinks = [
  { href: "/configuration", label: placeholders.app.documentation, Icon: ColumnsIcon },
  { href: "/apis", label: placeholders.app.apis, Icon: BlogsIcon },
  { href: "/architecture", label: placeholders.app.architecture, Icon: GridIcon },
];
const DemoContext = createContext(null);

// Scope the scenario by both dataset label and API endpoint.
function scenarioKey(config) {
  return `${config.labelKey}:${config.api.url}`;
}

// Read and update the scenario shared by the dataset's grid and the header selector.
export function useDemoScenario(config) {
  const demo = useContext(DemoContext);
  if (!demo) throw new Error(placeholders.records.missingShell);
  return [
    demo.scenarios[scenarioKey(config)] ?? demoApi.defaultScenario,
    (value) => demo.setScenario(config, value),
  ];
}

// Give the workspace Configs panel its own host, separate from grid panels.
export default function AppShell({ children }) {
  return (
    <PushPanelProvider>
      <WorkspaceContent>{children}</WorkspaceContent>
    </PushPanelProvider>
  );
}

// Track demo scenarios across routes and render the shared header and navigation.
function WorkspaceContent({ children }) {
  const { error } = useConfig();
  const pathname = usePathname();
  const dataset = pathname === "/" ? activeDatasetName : pathname.split("/")[1];
  const datasetConfig = datasetConfigs[dataset];
  const [scenarios, setScenarios] = useState({});
  const [configsOpen, setConfigsOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(null);
  const menuOpen = menuPath !== null && menuPath === pathname;
  const menuId = useId();
  const toggleRef = useRef(null);
  const sidebarRef = useRef(null);
  const scenario = datasetConfig ? scenarios[scenarioKey(datasetConfig)] ?? demoApi.defaultScenario : demoApi.defaultScenario;

  useEffect(() => {
    if (!menuOpen) return;
    const sidebar = sidebarRef.current;
    const toggle = toggleRef.current;
    sidebar.querySelector("a")?.focus();

    // Close the overlay without blocking the clicked control.
    function dismissOutside(event) {
      if (sidebar.contains(event.target) || toggle.contains(event.target)) return;
      if (sidebar.contains(document.activeElement)) toggle.focus();
      setMenuPath(null);
    }

    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [menuOpen]);

  // Return keyboard focus before the sidebar becomes hidden.
  function closeMenu() {
    setMenuPath(null);
    toggleRef.current.focus();
  }

  // Support Escape from either the toggle or a navigation link.
  function dismissWithEscape(event) {
    if (menuOpen && event.key === "Escape") {
      event.preventDefault();
      closeMenu();
    }
  }

  // Keep the current menu open when a link is opened in another tab.
  function followLink(event) {
    if (menuOpen && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) closeMenu();
  }

  // Change only this dataset so other demo selections survive navigation.
  function setScenario(config, value) {
    setScenarios((current) => ({ ...current, [scenarioKey(config)]: value }));
  }

  return (
    <DemoContext.Provider value={{ scenarios, setScenario }}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <div className={styles.brand}>
            <button type="button" ref={toggleRef} className={styles.menuButton}
              aria-label={placeholders.app.navigationMenu} aria-controls={menuId} aria-expanded={menuOpen}
              onClick={() => menuOpen ? closeMenu() : setMenuPath(pathname)} onKeyDown={dismissWithEscape}>
              {menuOpen ? <CloseIcon width={20} /> : <MenuIcon />}
            </button>
            <h1>{placeholders.app.title}</h1>
          </div>
          <div className={styles.headerActions}>
            {datasetConfig && datasetConfig.demoScenarios !== false && (
              <DemoApiSelect value={scenario} onChange={(value) => setScenario(datasetConfig, value)} />
            )}
            <button type="button" className={styles.configButton} onClick={() => setConfigsOpen(true)}>
              <ColumnsIcon />
              {placeholders.configs.open}
            </button>
          </div>
        </header>
        <nav id={menuId} ref={sidebarRef} className={styles.sidebar} aria-label={placeholders.app.templates}
          data-open={menuOpen} onKeyDown={dismissWithEscape}
          onBlur={(event) => {
            if (menuOpen && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) &&
                event.relatedTarget !== toggleRef.current) setMenuPath(null);
          }}>
          <div className={styles.sidebarHeading}>
            <span>{placeholders.app.templates}</span>
          </div>
          <div className={styles.sidebarNav}>
            {Object.entries(datasetConfigs).map(([name, datasetConfig]) => {
              const active = dataset === name;
              const label = placeholders.templates[datasetConfig.labelKey].navigation;
              const DatasetIcon = datasetIcons[name] ?? GridIcon;
              return (
                <div key={name} className={styles.templateGroup}>
                  <Link href={`/${name}`} className={styles.templateLink} data-active={active || undefined}
                    aria-current={active ? "page" : undefined} onClick={followLink}>
                    <DatasetIcon className={styles.templateIcon} />
                    <span className={styles.navLabel}>{label}</span>
                  </Link>
                </div>
              );
            })}
            <div className={styles.documentationGroup}>
              <p className={styles.sidebarHeading}>{placeholders.app.config}</p>
              {guideLinks.map(({ href, label, Icon }) => (
                <Link key={href} href={href} className={styles.templateLink}
                  data-active={pathname === href || undefined}
                  aria-current={pathname === href ? "page" : undefined} onClick={followLink}>
                  <Icon />
                  <span className={styles.navLabel}>{label}</span>
                </Link>
              ))}
            </div>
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
    </DemoContext.Provider>
  );
}
