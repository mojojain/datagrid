"use client";

import { useState } from "react";
import { gridDesigns, splitGridBinding } from "@datagrid/data-grid/validation";
import DataGrid from "@datagrid/data-grid/charts";
import placeholders from "@/configs/placeholders";
import { marketRows as rows } from "@/configs/market-data";
import styles from "./GridPlayground.module.css";

const config = {
  rowId: "symbol",
  features: { allowGrouping: true, allowEditing: false, allowAddRow: false },
  pagination: { defaultPageSize: 10, pageSizes: [5, 10, 20] },
  formatting: { locale: "en-US", currency: "USD", maximumFractionDigits: 2 },
  columns: [
    { id: "company", field: "company", header: "Company", width: 250, pinned: "left", group: "Company details", filter: "text", comparator: "length", display: { type: "icon", icon: "business" } },
    { id: "symbol", field: "symbol", header: "Symbol", group: "Company details", width: 250 },
    { id: "sector", field: "sector", header: "Sector", group: "Company details", filter: "select", options: ["Technology", "Energy", "Healthcare"], width: 250 },
    { id: "price", field: "price", header: "Price / daily change", group: "Performance", type: "number", format: "currency", groupable: false, width: 270, aggregate: "range", display: { type: "stock", changeField: "change" } },
    { id: "allocation", field: "allocation", header: "Allocation", group: "Performance", type: "number", groupable: false, width: 250, aggregate: "avg", display: { type: "progress" } },
    { id: "volume", field: "volume", header: "Volume history", group: "Performance", sortable: false, groupable: false, width: 250, display: { type: "barChart" } },
    { id: "rating", field: "rating", header: "Analyst rating", group: "Research", type: "number", pinned: "right", groupable: false, width: 250, display: { type: "rating" } },
  ],
};

const inventoryConfig = {
  rowId: "sku",
  features: { allowEditing: false, allowAddRow: false, allowGrouping: true },
  columns: [
    { id: "product", field: "product", header: "Product", pinned: "left", filter: "text" },
    { id: "category", field: "category", header: "Category", filter: "select", options: ["Accessories", "Displays"] },
    { id: "available", field: "available", header: "Available", type: "number", aggregate: "sum" },
    { id: "warehouses", field: "warehouses", rowId: "id", header: "Warehouse stock",
      columns: [
        { id: "warehouse", field: "warehouse", header: "Warehouse" },
        { id: "available", field: "available", header: "Available", type: "number" },
        { id: "reserved", field: "reserved", header: "Reserved", type: "number" },
        { id: "updated", field: "updated", header: "Updated", type: "date", format: "date" },
      ],
    },
  ],
};

const inventory = [
  { sku: "INV-100", product: "Mechanical keyboard", category: "Accessories", available: 128, warehouses: [
    { id: "LON", warehouse: "London", available: 80, reserved: 12, updated: "2026-12-05" },
    { id: "BRS", warehouse: "Bristol", available: 18, reserved: 4, updated: "2026-12-03" },
    { id: "MAN", warehouse: "Manchester", available: 30, reserved: 8, updated: "2026-12-06" },
  ] },
  { sku: "INV-101", product: "Ultra-wide monitor", category: "Displays", available: 42, warehouses: [
    { id: "LON", warehouse: "London", available: 25, reserved: 5, updated: "2026-12-06" },
    { id: "MAN", warehouse: "Manchester", available: 17, reserved: 3, updated: "2026-12-04" },
  ] },
  { sku: "INV-102", product: "Wireless mouse", category: "Accessories", available: 0, warehouses: [] },
];

const initialSettings = { design: "inherit", pagination: "pagination", filters: true, grouping: true };

export default function GridPlayground() {
  const labels = placeholders.showcase;
  const controls = placeholders.site.gridPlayground;
  const [settings, setSettings] = useState(initialSettings);
  const previewConfig = {
    ...config,
    appearance: { design: settings.design },
    features: { ...config.features, allowAdvancedFilters: settings.filters, allowGrouping: settings.grouping },
    pagination: { ...config.pagination, mode: settings.pagination, lazyLoadTrigger: "button" },
  };
  function change(key, value) {
    setSettings((current) => ({ ...current, [key]: value }));
  }
  return (
    <section className={styles.showcase}>
      <fieldset className={styles.controls}>
        <legend>{controls.controls}</legend>
        <label>{controls.design}<select value={settings.design} onChange={(event) => change("design", event.target.value)}>
          {gridDesigns.map((design) => <option key={design} value={design}>{placeholders.designs.names[design]}</option>)}
        </select></label>
        <label>{controls.pagination}<select value={settings.pagination} onChange={(event) => change("pagination", event.target.value)}>
          {Object.entries(controls.paginationModes).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select></label>
        <label><input type="checkbox" checked={settings.filters} onChange={(event) => change("filters", event.target.checked)} />{controls.filtering}</label>
        <label><input type="checkbox" checked={settings.grouping} onChange={(event) => change("grouping", event.target.checked)} />{controls.grouping}</label>
        <button type="button" onClick={() => setSettings(initialSettings)}>{controls.reset}</button>
      </fieldset>
      <p className={styles.note}>{labels.note}</p>
      <DataGrid rows={rows} {...splitGridBinding(previewConfig)} title={labels.gridTitle}
        columnSettingsKey="market-showcase" stateKey="" />
      <details className={styles.configuration}>
        <summary>{controls.configuration}</summary>
        <pre dir="ltr">{JSON.stringify(splitGridBinding(previewConfig), null, 2)}</pre>
      </details>
      <section>
        <header className={styles.intro}>
          <h2>{labels.inventoryTitle}</h2>
          <p>{labels.inventoryDescription}</p>
        </header>
        <DataGrid rows={inventory} {...splitGridBinding({ ...inventoryConfig, appearance: { design: settings.design } })} title={labels.inventoryTitle}
          columnSettingsKey="inventory-showcase" stateKey="inventory-showcase" />
      </section>
    </section>
  );
}
