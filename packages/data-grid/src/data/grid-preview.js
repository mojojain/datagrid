export const previewColumns = [
    { id: "text", field: "text", header: "Text", filter: "text", editor: { type: "text" } },
    { id: "email", field: "email", header: "Email", editor: { type: "email" } },
    { id: "number", field: "number", header: "Number", type: "number", editor: { type: "number" } },
    { id: "currency", field: "currency", header: "Currency", type: "number", format: "currency" },
    { id: "date", field: "date", header: "Date", type: "date", format: "date", editor: { type: "date" } },
    { id: "url", field: "url", header: "URL", editor: { type: "url" } },
    { id: "textarea", field: "textarea", header: "Textarea", editor: { type: "textarea" } },
    { id: "select", field: "select", header: "Select", filter: "select",
      options: ["Option A", "Option B", "Option C"], editor: { type: "select" } },
    { id: "tag", field: "tag", header: "Tag", tag: {} },
    { id: "icon", field: "icon", header: "Icon", display: { type: "icon", icon: "business" } },
    { id: "stock", field: "stock", header: "Stock", type: "number", format: "currency",
      display: { type: "stock", changeField: "change" } },
    { id: "progress", field: "progress", header: "Progress", type: "number", display: { type: "progress" } },
    { id: "barChart", field: "barChart", header: "Bar chart", sortable: false, display: { type: "barChart" } },
    { id: "rating", field: "rating", header: "Rating", type: "number", display: { type: "rating" } },
];

export const previewConfig = {
  rowId: "id",
  pagination: { mode: "pagination", defaultPageSize: 20, pageSizes: [20] },
  features: {
    allowEditing: false, allowAddRow: false, allowSelection: false,
    allowExport: false, allowCharts: false, syncUrl: false,
  },
};

const choices = previewColumns.find((column) => column.id === "select").options;

export const previewRows = Array.from({ length: 20 }, (_, index) => ({
  id: index + 1,
  text: `Sample text ${index + 1}`,
  email: `sample${index + 1}@example.com`,
  number: (index + 1) * 10.5,
  currency: 1000 + index * 125.5,
  date: new Date(Date.UTC(2025, 0, index + 1)).toISOString(),
  url: `https://example.com/items/${index + 1}`,
  textarea: `Sample note ${index + 1}.\nAdditional details for this record.`,
  select: choices[index % choices.length],
  tag: index % 2 ? "Pending" : "Active",
  icon: `Company ${index + 1}`,
  stock: 100 + index * 3.25,
  change: index % 2 ? -1.5 : 2.5,
  progress: (index + 1) * 5,
  barChart: [index + 2, index + 4, index + 3, index + 6, index + 5],
  rating: index % 5 + 1,
}));
