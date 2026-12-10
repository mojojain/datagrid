import gridConfig from "@datagrid/data-grid/config";
import { resolveGridConfig } from "@datagrid/data-grid/validation";

export const employeeManagementConfig = resolveGridConfig(gridConfig, {
  title: "Employee Management",
  labelKey: "employees",
  rowId: "id",
  rowIdType: "number",
  api: { url: "/api/management/employees", dataKey: "rows" },
  toolbar: { showColumnVisibility: true, showAggregateSummary: true },
  appearance: { design: "graphite" },
  pagination: { defaultPageSize: 20, pageSizes: [10, 20, 50, 100] },
  features: {
    allowGrouping: true,
    allowEditing: true,
    allowSelection: true,
    allowCharts: true,
    allowExport: true,
    allowAdvancedFilters: true,
    allowAddRow: false,
  },
  selection: { bulkEdit: true, bulkEditAllFields: true, delete: false },
  charts: {
    items: [
      { id: "salary-by-department", type: "nightingale", category: "department", fields: ["salary"], aggregation: "avg" },
      { id: "performance-by-department", type: "radar", category: "department", fields: ["performance"], aggregation: "avg" },
      { id: "performance-vs-salary", type: "scatter", category: "designation", fields: ["performance", "salary"], aggregation: "avg" },
    ],
  },
  persistence: { ...gridConfig.persistence, storagePrefix: "datagrid:employee-management:state:" },
  columnSettings: {
    ...gridConfig.columnSettings,
    storagePrefix: "datagrid:employee-management:columns:",
    minWidth: 90,
    defaultWidth: 160,
  },
  columns: [
    {
      id: "name", field: "name", header: "Name", width: 220, type: "text",
      filter: "text", groupable: false, pinned: "left",
      editor: { type: "text", maxLength: 100 },
    },
    {
      id: "department", field: "department", header: "Department", width: 160, type: "text",
      filter: "select", groupable: true, options: ["Engineering", "Sales", "Design", "Operations"],
      editor: { type: "select" }, tag: {},
    },
    {
      id: "designation", field: "designation", header: "Designation", width: 200, type: "text",
      filter: "select", groupable: true,
      options: ["Software Engineer", "Account Executive", "Product Designer", "Operations Lead"],
      editor: { type: "select" },
    },
    {
      id: "email", field: "email", header: "Email", width: 240, type: "text",
      filter: "text", groupable: false, editor: { type: "email" },
    },
    {
      id: "location", field: "location", header: "Location", width: 140, type: "text",
      filter: "select", groupable: false, options: ["London", "New York", "Bengaluru"],
      editor: { type: "select" },
    },
    {
      id: "employment", field: "employment", header: "Employment type", width: 150, type: "text",
      filter: "select", groupable: true, options: ["Full-time", "Contractor"],
      editor: { type: "select" }, tag: {},
    },
    {
      id: "salary", field: "salary", header: "Salary", width: 140, type: "number",
      filter: "text", format: "currency", nullable: true, min: 0, max: 2000000,
      editor: { type: "number" }, aggregate: "avg", groupable: false,
    },
    {
      id: "performance", field: "performance", header: "Performance", width: 160, type: "number",
      filter: "text", min: 0, max: 100, editor: { type: "number" },
      display: { type: "progress" }, groupable: false,
    },
    {
      id: "joinedAt", field: "joinedAt", header: "Joined", width: 150, type: "date",
      format: "date", nullable: true, editor: { type: "date" }, groupable: false,
    },
    {
      id: "status", field: "status", header: "Status", width: 130, type: "text",
      filter: "select", options: ["Active", "On leave"], editor: { type: "select" },
      groupable: false, tag: {},
    },
  ],
});

export default employeeManagementConfig;
