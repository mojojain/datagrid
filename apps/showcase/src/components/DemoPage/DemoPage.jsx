"use client";
import { splitGridBinding } from "@datagrid/data-grid/validation";


import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import DataGrid from "@datagrid/data-grid/charts";
import ApiGrid from "@/components/ApiGrid/ApiGrid";
import ProductHeader from "@/components/common/ProductHeader/ProductHeader";
import productStyles from "@/components/common/ProductHeader/ProductHeader.module.css";
import { ChevronRightIcon, ColumnsIcon, EmployeesIcon, GridIcon, SalesIcon } from "@datagrid/ui/icons";
import { useColumnSettings } from "@datagrid/data-grid/use-column-settings";
import { demoDatasets } from "./demo-datasets.jsx";
import placeholders from "@/configs/placeholders";
import styles from "./DemoPage.module.css";
import { createEmployeeManagementAdapter } from "./employee-management-adapter.js";
import EmployeeDetails from "./EmployeeDetails.jsx";
import EmployeeSummary from "./EmployeeSummary.jsx";

const tabIcons = { employees: EmployeesIcon, projects: ColumnsIcon, stocks: SalesIcon };

const employeeGroups = ["department", "designation", "employment"];

function DemoGrid({ dataset, onSizeChange }) {
  const labels = placeholders.demo;
  const { config, rows, settingsKey } = dataset;
  const binding = useMemo(() => splitGridBinding(config), [config]);
  const { columns } = config;
  const layout = useColumnSettings(columns, settingsKey, config.columnSettings);
  const employeeMode = dataset.id === "employees";
  const [groupBy, setGroupBy] = useState(() => employeeMode ? employeeGroups : []);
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
    setGroupBy(employeeMode ? employeeGroups : []);
    setSimulate(false);
    simulation.current = false;
    restoreResetFocus.current = true;
    setRevision((value) => value + 1);
  }

  const demoControls = (
    <div className={styles.demoControls} role="group" aria-label={labels.demoControls(dataset.title)}>
      <span className={styles.demoControlsTitle}>{labels.demoControlsTitle}</span>
      {employeeMode && <>
        <label className={styles.employeeMode}>{placeholders.employeeManagement.dataset}
          <select value={employeeSize} onChange={(event) => {
            const size = Number(event.target.value);
            setEmployeeSize(size);
            setGroupBy(employeeGroups);
            setRevision((value) => value + 1);
            onSizeChange(dataset.id, size);
          }}>
            <option value={100}>{placeholders.employeeManagement.sample}</option>
            <option value={50000}>{placeholders.employeeManagement.large}</option>
          </select>
        </label>
        <label className={styles.failureMode}>
          <input type="checkbox" checked={simulate} onChange={(event) => {
            setSimulate(event.target.checked);
            simulation.current = event.target.checked;
          }} />{placeholders.employeeManagement.simulate}
        </label>
      </>}
      <button ref={resetButton} type="button" className={styles.resetButton} onClick={reset}>
        <span aria-hidden="true">{"\u21bb"}</span>{labels.reset}
      </button>
    </div>
  );
  const gridProps = {
    title: dataset.title, groupBy, onGroupByChange: setGroupBy, exportFileName: `${dataset.id}.csv`,
    ...(employeeMode ? {
      renderRowDetails: (employee) => <EmployeeDetails employee={employee} size={employeeSize} />,
      renderGroupSummary: (group) => <EmployeeSummary compact values={group.aggregates} />,
      renderSummary: ({ aggregates, loading }) => <EmployeeSummary values={aggregates} loading={loading} />,
    } : {}),
  };

  return (
        <section aria-label={labels.gridRegion(dataset.title)}>
          {demoControls}
          {layout.error && <p role="alert" className={styles.controlError}>{layout.error}</p>}
          <div className={styles.frame}>
          {employeeMode
            ? <ApiGrid {...binding} requestConfig={config} adapter={adapter} gridKey={settingsKey} stateKey=""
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
