const config = {
  rowId: "id",
  toolbar: {
    showColumnVisibility: false,
    showAggregateSummary: false,
  },
  appearance: {
    design: "inherit",
    direction: "ltr",
  },
  features: {
    allowEditing: true,
    allowResize: true,
    allowColumnReorder: true,
    allowSelection: true,
    allowExport: true,
    allowCharts: true,
    allowAddRow: true,
    allowAdvancedFilters: true,
    allowGrouping: true,
    syncUrl: false,
  },
  charts: {
    items: [{
      id: "salary-by-department",
      title: "Average salary by department",
      type: "bar",
      scope: "filtered",
      category: "department",
      fields: ["salary"],
      aggregation: "avg",
    }],
    persistence: { enabled: true, key: null },
    allowedTypes: [
      "bar", "horizontalBar", "stackedBar", "line", "area", "scatter",
      "bubble", "pie", "donut", "radar", "heatmap", "waterfall",
      "venn", "quadrant", "nightingale", "slope",
    ],
    allowedAggregations: ["sum", "avg", "count"],
    defaultScope: "auto",
    defaultType: "auto",
    defaultAggregation: "auto",
    showLegend: true,
    showDataTable: true,
    limits: {
      maxCategories: 50,
      maxSeries: 12,
    },
  },
  table: {
    striped: true,
    bordered: true,
    compact: true,
    hover: true,
    sticky: false,
  },
  pagination: {
    mode: "pagination",
    lazyLoadTrigger: "button",
    showNavigationIcons: true,
    defaultPageSize: 25,
    pageSizes: [25, 50, 100],
  },
  editing: {
    actionDisplay: "icons",
    actionPosition: "right",
  },
  selection: {
    bulkEdit: true,
    bulkEditAllFields: true,
    delete: true,
  },
  filtering: {
    searchMode: "substring",
    placement: "header",
    defaultMatch: "and",
  },
  columnSettings: {
    defaultWidth: 180,
    minWidth: 100,
    maxWidth: 600,
    widthStep: 10,
  },
  formatting: {
    locale: "en-US",
    timeZone: "Asia/Kolkata",
    currency: "INR",
    maximumFractionDigits: 2,
    dateStyle: "medium",
  },
};

export default config;
