"use client";
import { splitGridBinding } from "@datagrid/data-grid/validation";


import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import DataGrid from "@datagrid/data-grid/charts";
import gridDefaults from "@datagrid/data-grid/config";
import AnchoredPopover from "@datagrid/ui/popover";
import ApiGrid from "@/components/ApiGrid/ApiGrid";
import ProductHeader from "@/components/common/ProductHeader/ProductHeader";
import productStyles from "@/components/common/ProductHeader/ProductHeader.module.css";
import { ChevronRightIcon, ColumnsIcon, EmployeesIcon, GridIcon, SalesIcon, SettingsIcon } from "@datagrid/ui/icons";
import { useColumnSettings } from "@datagrid/data-grid/use-column-settings";
import { demoDatasets } from "./demo-datasets.jsx";
import placeholders from "@/configs/placeholders";
import { getEmployeeCopy } from "@/configs/employee-management-i18n";
import styles from "./DemoPage.module.css";
import { createEmployeeManagementAdapter } from "./employee-management-adapter.js";
import EmployeeDetails from "./EmployeeDetails.jsx";
import EmployeeSummary from "./EmployeeSummary.jsx";

const tabIcons = { employees: EmployeesIcon, projects: ColumnsIcon, stocks: SalesIcon };

const featureKeys = ["allowGrouping", "allowEditing", "allowSelection", "allowExport", "allowCharts",
  "allowAdvancedFilters", "allowResize", "allowColumnReorder"];

function initialFeatures(config) {
  const features = { ...gridDefaults.features, ...config.features };
  return Object.fromEntries(featureKeys.map((key) => [key, Boolean(features[key])]));
}

function DemoGrid({ dataset, onSizeChange }) {
  const labels = placeholders.demo;
  const { config: baseConfig, rows, settingsKey } = dataset;
  const employeeMode = dataset.id === "employees";
  const [locale, setLocale] = useState("");
  const displayLocale = locale || baseConfig.formatting?.locale || gridDefaults.formatting.locale;
  const employeeCopy = getEmployeeCopy(displayLocale);
  const title = employeeMode && employeeCopy.title ? employeeCopy.title : dataset.title;
  const [pagingMode, setPagingMode] = useState("pagination");
  const [showColumns, setShowColumns] = useState(Boolean(baseConfig.toolbar?.showColumnVisibility));
  const [features, setFeatures] = useState(() => initialFeatures(baseConfig));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsButton = useRef(null);
  const settingsId = useId();
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const viewColumns = useMemo(() => employeeMode
    ? getEmployeeCopy(displayLocale).localizeColumns(baseConfig.columns) : baseConfig.columns,
  [employeeMode, displayLocale, baseConfig.columns]);
  const config = useMemo(() => ({
    ...baseConfig,
    ...(employeeMode ? { title } : {}),
    columns: viewColumns,
    features: { ...baseConfig.features, ...features },
    toolbar: { ...baseConfig.toolbar, showColumnVisibility: showColumns },
  }), [baseConfig, employeeMode, title, viewColumns, features, showColumns]);
  const binding = useMemo(() => splitGridBinding(config), [config]);
  const { columns } = config;
  const layout = useColumnSettings(columns, settingsKey, config.columnSettings);
  const [groupBy, setGroupBy] = useState([]);
  const [employeeSize, setEmployeeSize] = useState(100);
  const [simulate, setSimulate] = useState(false);
  const simulation = useRef(false);
  const adapter = useMemo(() => employeeMode ? createEmployeeManagementAdapter(employeeSize, simulation) : null,
    [employeeMode, employeeSize]);
  const [revision, setRevision] = useState(0);
  const resetButton = useRef(null);
  const restoreResetFocus = useRef(false);
  useEffect(() => {
    if (restoreResetFocus.current) {
      resetButton.current?.focus({ preventScroll: true });
      restoreResetFocus.current = false;
    }
  }, [revision]);

  function reset() {
    layout.reset();
    setGroupBy([]);
    setSimulate(false);
    simulation.current = false;
    setLocale("");
    setPagingMode("pagination");
    setShowColumns(Boolean(baseConfig.toolbar?.showColumnVisibility));
    setFeatures(initialFeatures(baseConfig));
    setSettingsOpen(false);
    restoreResetFocus.current = true;
    setRevision((value) => value + 1);
  }

  const allEnabled = featureKeys.every((key) => features[key]);
  const noneEnabled = featureKeys.every((key) => !features[key]);
  const setAllFeatures = (value) => setFeatures(Object.fromEntries(featureKeys.map((key) => [key, value])));
  const demoControls = (
    <div className={styles.demoControls} role="group" aria-label={labels.demoControls(title)}>
      <span className={styles.demoControlsTitle}>{labels.demoControlsTitle}</span>
      {employeeMode && <>
        <label className={styles.employeeMode}>{employeeCopy.labels.dataset}
          <select value={employeeSize} onChange={(event) => {
            const size = Number(event.target.value);
            setEmployeeSize(size);
            setGroupBy([]);
            setRevision((value) => value + 1);
            onSizeChange(dataset.id, size);
          }}>
            <option value={100}>{employeeCopy.labels.sample}</option>
            <option value={50000}>{employeeCopy.labels.large}</option>
          </select>
        </label>
        <label className={styles.failureMode}>
          <input type="checkbox" checked={simulate} onChange={(event) => {
            setSimulate(event.target.checked);
            simulation.current = event.target.checked;
          }} />{placeholders.employeeManagement.simulate}
        </label>
      </>}
      <label className={styles.controlField}>{labels.language}
        <select value={locale} onChange={(event) => setLocale(event.target.value)}>
          <option value="">{labels.datasetLanguage}</option>
          <option value="en-US" lang="en">English</option>
          <option value="ar-SA" lang="ar">العربية</option>
          <option value="de-DE" lang="de">Deutsch</option>
        </select>
      </label>
      <label className={styles.controlField}>{labels.pagination}
        <select value={pagingMode} onChange={(event) => setPagingMode(event.target.value)}>
          {Object.entries(labels.paginationModes).map(([value, label]) =>
            <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className={styles.controlToggle}>
        <input type="checkbox" checked={showColumns} onChange={(event) => setShowColumns(event.target.checked)} />
        {labels.columnDisplay}
      </label>
      <button ref={settingsButton} type="button" className={styles.settingsButton}
        aria-label={labels.settings} title={labels.settings} aria-haspopup="dialog" aria-expanded={settingsOpen}
        aria-controls={settingsOpen ? settingsId : undefined} onClick={() => setSettingsOpen(!settingsOpen)}>
        <SettingsIcon />
        <span className={styles.settingsCount} aria-hidden="true">
          {featureKeys.filter((key) => features[key]).length}/{featureKeys.length}
        </span>
      </button>
      {settingsOpen && <AnchoredPopover id={settingsId} label={labels.settings} triggerRef={settingsButton}
        onClose={closeSettings} align="end" className={styles.settingsPanel}>
        <fieldset>
          <legend>{labels.settings}</legend>
          <div className={styles.settingsBulk}>
            <button type="button" disabled={allEnabled} onClick={() => setAllFeatures(true)}>{labels.enableAll}</button>
            <button type="button" disabled={noneEnabled} onClick={() => setAllFeatures(false)}>{labels.disableAll}</button>
          </div>
          {featureKeys.map((key) => <label key={key}>
            <input type="checkbox" checked={features[key]}
              onChange={(event) => setFeatures((current) => ({ ...current, [key]: event.target.checked }))} />
            {labels.featureLabels[key]}
          </label>)}
        </fieldset>
      </AnchoredPopover>}
      <button ref={resetButton} type="button" className={styles.resetButton} onClick={reset}>
        <span aria-hidden="true">{"\u21bb"}</span>{labels.reset}
      </button>
    </div>
  );
  const gridProps = {
    title, groupBy: features.allowGrouping ? groupBy : [], onGroupByChange: setGroupBy, exportFileName: `${dataset.id}.csv`,
    ...(locale ? { locale } : {}),
    paginationOptions: pagingMode === "scroll" ? { mode: "lazy", lazyLoadTrigger: "scroll" }
      : pagingMode === "button" ? { mode: "lazy", lazyLoadTrigger: "button" } : { mode: "pagination" },
    ...(employeeMode ? {
      renderRowDetails: (employee) => <EmployeeDetails employee={employee} size={employeeSize} locale={displayLocale} />,
      renderGroupSummary: (group) => <EmployeeSummary compact values={group.aggregates} locale={displayLocale} />,
      renderSummary: ({ aggregates, loading }) => <EmployeeSummary values={aggregates} loading={loading} locale={displayLocale} />,
    } : {}),
  };

  return (
        <section aria-label={labels.gridRegion(title)}>
          {demoControls}
          {layout.error && <p role="alert" className={styles.controlError}>{layout.error}</p>}
          <div className={styles.frame}>
          {employeeMode
            ? <ApiGrid {...binding} requestConfig={baseConfig} adapter={adapter} gridKey={settingsKey} stateKey=""
              dataGridKey={revision} gridProps={gridProps} />
            : <DataGrid {...gridProps} key={revision} rows={rows} {...binding}
              columnSettingsKey={settingsKey} stateKey="" />}
          </div>
        </section>
  );
}

export default function DemoPage({ embedded = false }) {
  const labels = placeholders.demo;
  const [activeId, setActiveId] = useState(demoDatasets[0].id);
  const [sizes, setSizes] = useState(() => Object.fromEntries(demoDatasets.map((dataset) => [
    dataset.id, dataset.recordCount ?? dataset.rows.length,
  ])));
  const changeSize = useCallback((id, size) => setSizes((current) => current[id] === size ? current : { ...current, [id]: size }), []);
  const activeDataset = demoDatasets.find((dataset) => dataset.id === activeId) ?? demoDatasets[0];
  const tabRefs = useRef([]);
  const Content = embedded ? "div" : "main";

  function navigateTabs(event) {
    const index = demoDatasets.findIndex((dataset) => dataset.id === activeDataset.id);
    let next;
    switch (event.key) {
      case "ArrowRight": next = (index + 1) % demoDatasets.length; break;
      case "ArrowLeft": next = (index - 1 + demoDatasets.length) % demoDatasets.length; break;
      case "Home": next = 0; break;
      case "End": next = demoDatasets.length - 1; break;
      default: return;
    }
    event.preventDefault();
    setActiveId(demoDatasets[next].id);
    tabRefs.current[next].focus();
  }

  return (
    <div className={`${productStyles.surface} ${styles.demo}`} data-demo-page data-embedded={embedded || undefined}>
      {!embedded && <><a href="#demo-content" className={styles.skipLink}>{placeholders.home.skip}</a>
        <ProductHeader activePath="/advanced-data-grid/showcase" wide /></>}
      <Content id="demo-content" className={styles.content}>
        {!embedded && <header className={styles.intro}>
          <div className={styles.introGrid} aria-hidden="true" />
          <span className={styles.demoMark} aria-hidden="true"><GridIcon /></span>
          <p className={styles.eyebrow}>{labels.eyebrow}</p>
          <h1>{labels.title}</h1>
          <p className={styles.description}>{labels.description}</p>
          <div className={styles.introMeta}><span><i />{labels.interactive}</span><span>{labels.sampleCount(sizes[activeDataset.id].toLocaleString(), activeDataset.noun)}</span><span>{labels.builtWith}</span></div>
        </header>}
        <div className={styles.tabs} role="tablist" aria-label={labels.tabs} onKeyDown={navigateTabs}>
          {demoDatasets.map((dataset, index) => {
            const Icon = tabIcons[dataset.id];
            const selected = activeDataset.id === dataset.id;
            return (
              <button type="button" key={dataset.id} role="tab" className={styles.tab}
                ref={(element) => { tabRefs.current[index] = element; }}
                id={`demo-tab-${dataset.id}`} aria-controls={`demo-panel-${dataset.id}`}
                aria-label={dataset.title}
                aria-selected={selected} tabIndex={selected ? 0 : -1} onClick={() => setActiveId(dataset.id)}>
                <Icon /><span>{dataset.title}</span><small aria-hidden="true">{sizes[dataset.id].toLocaleString()}</small>
              </button>
            );
          })}
        </div>
        {demoDatasets.map((dataset) => (
          <section key={dataset.id} id={`demo-panel-${dataset.id}`} role="tabpanel"
            aria-labelledby={`demo-tab-${dataset.id}`} aria-describedby={`demo-description-${dataset.id}`}
            hidden={activeDataset.id !== dataset.id} className={styles.tabPanel}>
            <p id={`demo-description-${dataset.id}`} className={styles.datasetDescription}>{dataset.description}</p>
            <DemoGrid dataset={dataset} onSizeChange={changeSize} />
          </section>
        ))}
        <footer className={styles.footer}>
          <p>{activeDataset.disclaimer}</p>
          <div><Link href="/advanced-data-grid/playground">{labels.moreExamples}</Link><Link href="/advanced-data-grid/components">{labels.features}<ChevronRightIcon /></Link></div>
        </footer>
      </Content>
    </div>
  );
}
