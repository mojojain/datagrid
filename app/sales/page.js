import RecordsGrid from "@/components/RecordsGrid/RecordsGrid";

const config = {
  labelKey: "sales",
  api: { url: "/api/sales", dataKey: "sales" },
  rowId: "orderId",
  rowIdType: "string",
  columns: [
    { id: "customer", field: "customer", header: "Customer", filter: "text", editor: { type: "text" } },
    { id: "region", field: "region", header: "Region", filter: "select", options: ["North", "South", "East", "West"], editor: { type: "select" }, tag: {} },
    { id: "revenue", field: "amount", header: "Revenue", type: "number", format: "currency", min: 0, editor: { type: "number" } },
    { id: "soldAt", field: "soldAt", header: "Sold", type: "date", format: "date" },
  ],
  appearance: { design: "classic", showDesignSwitcher: true },
  features: {
    allowEditing: true,
    allowResize: true,
    allowColumnReorder: true,
    allowSelection: true,
    allowExport: true,
    allowAddRow: true,
    allowAdvancedFilters: true,
    syncUrl: true,
  },
  table: { striped: true, bordered: true, compact: false, hover: true, sticky: true },
  pagination: {
    mode: "pagination", lazyLoadTrigger: "button", showNavigationIcons: true,
    defaultPageSize: 10, pageSizes: [10, 20, 50],
  },
  editing: { actionDisplay: "icons", actionPosition: "right" },
  selection: { bulkEdit: true, delete: true },
  persistence: { storagePrefix: "datagrid:state:", version: 1 },
  filtering: {
    placement: "header",
    defaultMatch: "and",
    operators: {
      text: ["contains", "equals", "notEquals", "startsWith", "endsWith", "isEmpty", "isNotEmpty"],
      select: ["equals", "notEquals", "isEmpty", "isNotEmpty"],
      number: ["equals", "notEquals", "greaterThan", "greaterOrEqual", "lessThan", "lessOrEqual", "isEmpty", "isNotEmpty"],
      date: ["equals", "notEquals", "greaterThan", "greaterOrEqual", "lessThan", "lessOrEqual", "isEmpty", "isNotEmpty"],
    },
  },
  columnSettings: { storagePrefix: "datagrid:columns:", defaultWidth: 250, minWidth: 250, maxWidth: 600, widthStep: 10 },
  formatting: {
    locale: "en-GB", timeZone: "Europe/London", currency: "GBP",
    maximumFractionDigits: 2, dateStyle: "medium",
  },
};


export default function SalesPage() {
  return <RecordsGrid config={config} useSessionConfig={false} />;
}
