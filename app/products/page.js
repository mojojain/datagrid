import ApiGrid from "@/components/ApiGrid/ApiGrid";

const config = {
  title: "Products",
  rowId: "sku",
  rowIdType: "string",
  api: {
    mode: "server",
    listUrl: "/api/products",
    queryUrl: "/api/products/query",
    updateUrl: "/api/products/update",
    deleteUrl: "/api/products/delete",
  },
  columns: [
    { id: "name", field: "name", header: "Name", filter: "text", editor: { type: "text", maxLength: 100 } },
    { id: "category", field: "category", header: "Category", filter: "select", options: ["Office", "Electronics", "Home"], editor: { type: "select" } },
    { id: "price", field: "price", header: "Price", type: "number", format: "currency", min: 0, editor: { type: "number" } },
    { id: "stock", field: "stock", header: "Stock", type: "number", min: 0, editor: { type: "number" } },
  ],
  appearance: { design: "classic", showDesignSwitcher: true },
  table: { striped: true, bordered: true, compact: false, hover: true, sticky: true },
  features: { allowEditing: true, allowSelection: true, syncUrl: true },
  pagination: { mode: "pagination", defaultPageSize: 5, pageSizes: [5, 10, 20] },
  formatting: { locale: "en-US", currency: "USD" },
};

// Pass endpoint URLs and column definitions to the same API grid clients can use.
export default function ProductsPage() {
  return <ApiGrid config={config} />;
}
