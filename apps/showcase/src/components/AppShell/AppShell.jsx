"use client";

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import placeholders from "@/configs/placeholders";
import styles from "./AppShell.module.css";
import ThemeToggle from "./ThemeToggle.jsx";
import { ChartIcon, CloseIcon, ColumnsIcon, GridIcon, MenuIcon, RowsIcon } from "@datagrid/ui/icons";
import { useConfig } from "@/components/ConfigProvider/ConfigProvider";
import ConfigEditor from "@/components/ConfigEditor/ConfigEditor";
import { PushPanelOutlet, PushPanelProvider } from "@datagrid/ui/push-panel";
import demoApi from "@/configs/demo-api.json";
import { getProduct, products, productSections } from "@/configs/products";
import { ProductBrand } from "@/components/common/ProductHeader/ProductHeader";
import productStyles from "@/components/common/ProductHeader/ProductHeader.module.css";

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
  const product = getProduct(pathname);
  const section = product && productSections.find((entry) => {
    const href = `/${product.id}/${entry.id}`;
    return pathname === href || pathname.startsWith(`${href}/`);
  });
  const sectionCopy = section && product.sections[section.id];
  const productIcons = { grid: GridIcon, form: RowsIcon, chart: ChartIcon };
  const showGridConfig = !product || pathname === "/advanced-data-grid/documentation/configuration";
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
      <div className={`${productStyles.surface} ${styles.shell}`} data-product={product?.id}>
        <a href="#workspace-content" className={styles.skipLink}>{placeholders.home.skip}</a>
        <header className={styles.header}>
          <div className={styles.brand}>
            <button type="button" ref={toggleRef} className={styles.menuButton}
              aria-label={placeholders.app.navigationMenu} aria-controls={menuId} aria-expanded={menuOpen}
              onClick={() => menuOpen ? closeMenu() : setMenuPath(pathname)} onKeyDown={dismissWithEscape}>
              {menuOpen ? <CloseIcon width={20} /> : <MenuIcon />}
            </button>
            <ProductBrand compact />
          </div>
          <nav className={styles.productNavigation} aria-label={placeholders.site.products}>
            {products.map((entry) => <Link key={entry.id} href={`/${entry.id}/showcase`}
              data-active={product?.id === entry.id || undefined}
              aria-current={product?.id === entry.id ? "location" : undefined}>{entry.shortName}</Link>)}
          </nav>
          <div className={styles.headerActions}>
            <ThemeToggle />
            {showGridConfig && <button type="button" className={styles.configButton} onClick={() => setConfigsOpen(true)}>
              <ColumnsIcon />
              {placeholders.configs.open}
            </button>}
          </div>
        </header>
        <nav id={menuId} ref={sidebarRef} className={styles.sidebar} aria-label={placeholders.app.templates}
          data-open={menuOpen} onKeyDown={dismissWithEscape}
          onBlur={(event) => {
            if (menuOpen && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) &&
                event.relatedTarget !== toggleRef.current) setMenuPath(null);
          }}>
          <div className={styles.sidebarNav}>
            <Link href="/" className={styles.templateLink} onClick={followLink}>
              <GridIcon />
              <span className={styles.navLabel}>{placeholders.site.overview}</span>
            </Link>
            {products.map((entry) => {
              const Icon = productIcons[entry.icon];
              return <div key={entry.id} role="group" aria-label={entry.name}
                className={styles.productGroup} data-current={product?.id === entry.id || undefined}>
                <p className={styles.groupTitle}><Icon />{entry.name}</p>
                {productSections.map((item) => {
                  const href = `/${entry.id}/${item.id}`;
                  const active = pathname === href || pathname?.startsWith(`${href}/`);
                  return <Link key={item.id} href={href} className={`${styles.templateLink} ${styles.sectionLink}`}
                    data-active={active || undefined}
                    aria-current={pathname === href ? "page" : active ? "location" : undefined} onClick={followLink}>
                    <span className={styles.navLabel}>{item.title}</span>
                    {active && <span className={styles.activeDot} aria-hidden="true" />}
                  </Link>;
                })}
              </div>;
            })}
          </div>
        </nav>
        <div className={styles.workspace}>
          <main id="workspace-content" tabIndex={-1} className={styles.main}>
            {error && <p role="alert">{error}</p>}
            {sectionCopy && <header className={styles.pageHeader}>
              <p className={styles.breadcrumb}><Link href="/">{placeholders.site.products}</Link><span>/</span>{product.name}<span>/</span>{section.title}</p>
              <div className={styles.pageHeading}>
                <div><p className={styles.pageEyebrow}>{product.category}</p><h1>{sectionCopy.title}</h1><p>{sectionCopy.description}</p></div>
                <span className={styles.packageName}>{product.packageName}</span>
              </div>
              <nav className={styles.pageTabs} aria-label={placeholders.site.sections}>
                {productSections.map((item) => <Link key={item.id} href={`/${product.id}/${item.id}`}
                  aria-current={section.id === item.id
                    ? pathname === `/${product.id}/${item.id}` ? "page" : "location" : undefined}>{item.title}</Link>)}
              </nav>
            </header>}
            {children}
          </main>
          <PushPanelOutlet className={styles.panelSlot} />
        </div>
        {configsOpen && showGridConfig && <ConfigEditor onClose={() => setConfigsOpen(false)} />}
      </div>
      )}
    </DemoContext.Provider>
  );
}
