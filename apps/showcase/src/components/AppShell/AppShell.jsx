"use client";

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import placeholders from "@/configs/placeholders";
import styles from "./AppShell.module.css";
import ThemeToggle from "./ThemeToggle.jsx";
import { BlogsIcon, CloseIcon, ColumnsIcon, GridIcon, MenuIcon } from "@datagrid/ui/icons";
import { useConfig } from "@/components/ConfigProvider/ConfigProvider";
import ConfigEditor from "@/components/ConfigEditor/ConfigEditor";
import { PushPanelOutlet, PushPanelProvider } from "@datagrid/ui/push-panel";
import demoApi from "@/configs/demo-api.json";

const guideLinks = [
  { href: "/features", label: placeholders.app.features, Icon: GridIcon },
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
  const [scenarios, setScenarios] = useState({});
  const [configsOpen, setConfigsOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(null);
  const menuOpen = menuPath !== null && menuPath === pathname;
  const menuId = useId();
  const toggleRef = useRef(null);
  const sidebarRef = useRef(null);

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
      {pathname === "/" || pathname === "/demo" ? children : (
      <div className={styles.shell}>
        <header className={styles.header}>
          <div className={styles.brand}>
            <button type="button" ref={toggleRef} className={styles.menuButton}
              aria-label={placeholders.app.navigationMenu} aria-controls={menuId} aria-expanded={menuOpen}
              onClick={() => menuOpen ? closeMenu() : setMenuPath(pathname)} onKeyDown={dismissWithEscape}>
              {menuOpen ? <CloseIcon width={20} /> : <MenuIcon />}
            </button>
            <Link href="/" className={styles.wordmark} aria-label="DataGrid home">
              <span className={styles.brandMark} aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" focusable="false">
                  <rect x="2" y="2" width="7" height="7" rx="2" />
                  <rect x="11" y="2" width="7" height="7" rx="2" opacity=".55" />
                  <rect x="2" y="11" width="7" height="7" rx="2" opacity=".55" />
                  <rect x="11" y="11" width="7" height="7" rx="2" />
                </svg>
              </span>
              <h1>{placeholders.app.title}</h1>
            </Link>
          </div>
          <ThemeToggle />
          <div className={styles.headerActions}>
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
            <Link href="/demo" className={styles.templateLink} onClick={followLink}>
              <GridIcon />
              <span className={styles.navLabel}>{placeholders.app.demo}</span>
            </Link>
            <Link href="/showcase" className={styles.templateLink}
              data-active={pathname === "/showcase" || undefined}
              aria-current={pathname === "/showcase" ? "page" : undefined} onClick={followLink}>
              <GridIcon />
              <span className={styles.navLabel}>{placeholders.app.showcase}</span>
            </Link>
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
      )}
    </DemoContext.Provider>
  );
}
