
import { splitGridBinding } from "@datagrid/data-grid/validation";
import DataGrid from "@datagrid/data-grid/charts";
import placeholders from "@/configs/placeholders";
import { marketRows as rows } from "@/configs/market-data";
import styles from "./page.module.css";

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

export default function ShowcasePage() {
  const labels = placeholders.showcase;
  return (
    <section className={styles.showcase}>
      <header className={styles.intro}>
        <p className={styles.eyebrow}>{labels.eyebrow}</p>
        <h2>{labels.title}</h2>
        <p>{labels.description}</p>
        <p className={styles.note}>{labels.note}</p>
      </header>
      <DataGrid rows={rows} {...splitGridBinding(config)} title={labels.gridTitle}
        columnSettingsKey="market-showcase" stateKey="market-showcase" />
      <section>
        <header className={styles.intro}>
          <h2>{labels.inventoryTitle}</h2>
          <p>{labels.inventoryDescription}</p>
        </header>
        <DataGrid rows={inventory} {...splitGridBinding(inventoryConfig)} title={labels.inventoryTitle}
          columnSettingsKey="inventory-showcase" stateKey="inventory-showcase" />
      </section>
    </section>
  );
}
