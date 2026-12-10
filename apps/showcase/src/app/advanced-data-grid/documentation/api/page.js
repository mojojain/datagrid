import DocsPage from "@/components/DocsPage/DocsPage";
import styles from "@/components/GridStructure/GridStructure.module.css";
import placeholders from "@/configs/placeholders";

const sections = [
  ["products-api", "Products endpoints"],
  ["products-query-fields", "Query fields and operators"],
  ["advanced-api", "Aggregates, charts, exports and history"],
  ["employee-management-api", "Employee management"],
  ["api-errors", "Errors and retry"],
];

export const metadata = {
  title: "Data Grid API Reference | DataGrid UI",
  description: "Connect your backend with query, mutation, chart, export and history contracts for Advanced Data Grid.",
};

const product = { sku: "SKU-50", name: "Product 50", category: "Electronics", price: 132.5, stock: 34 };
const productQuery = {
  page: 1,
  pageSize: 5,
  search: "Product 50",
  filters: { name: "Product", category: "Electronics" },
  sorting: [{ columnId: "price", direction: "desc" }, { columnId: "name", direction: "asc" }],
  conditions: [{ id: 1, columnId: "price", operator: "greaterOrEqual", value: "100" }],
  match: "and",
  version: 1,
};
const productEndpoints = [
  {
    name: "List all rows", route: "GET /api/products", status: 200,
    description: 'Used with api.mode: "client" and listUrl. The grid applies the query in the browser. The example response shows one row; return the entire dataset.',
    request: "No request body or grid query parameters.", response: { rows: [product] },
  },
  {
    name: "Query rows", route: "POST /api/products/query", status: 200,
    description: 'Used with api.mode: "server" and queryUrl. Filter and sort before taking the page. Return the last valid page if the request is past the end, or { rows: [], total: 0 } for no matches.',
    request: productQuery, response: { rows: [product], total: 1 },
  },
  {
    name: "Update one product", route: "PATCH /api/products/update", status: 200,
    description: "Used when updateUrl is supplied. Send the actual record field, not its visible heading, and return the entire saved record with its ID unchanged.",
    request: { id: product.sku, field: "price", value: 135.5 },
    response: { record: { ...product, price: 135.5 } },
  },
  {
    name: "Delete products", route: "DELETE /api/products/delete", status: 200,
    description: "Used when deleteUrl is supplied. Delete every requested ID or none; confirm the same IDs in the response.",
    request: { ids: ["SKU-50", "SKU-51"] }, response: { deletedIds: ["SKU-50", "SKU-51"] },
  },
];

// Show the request and response side by side without hiding the JSON shape.
function Endpoint({ endpoint }) {
  const { name, route, description, request, response, status } = endpoint;
  return (
    <article className={styles.endpoint}>
      <h4>{name}: <code>{route}</code></h4>
      <p className={styles.introduction}>{description}</p>
      <div className={styles.payloads}>
        <figure>
          <figcaption>What the UI sends</figcaption>
          <pre className={styles.sample}><code>{typeof request === "string" ? request : JSON.stringify(request, null, 2)}</code></pre>
        </figure>
        <figure>
          <figcaption>What the server returns (HTTP {status})</figcaption>
          <pre className={styles.sample}><code>{typeof response === "string" ? response : JSON.stringify(response, null, 2)}</code></pre>
        </figure>
      </div>
    </article>
  );
}

// Document the reusable API contract with the standalone Products example.
export default function ApisPage() {
  return (
    <DocsPage title={placeholders.site.api} sections={sections}
      introduction="Use the Products example to connect your own backend. Each endpoint shows what ApiGrid sends and what your server should return.">
      <section id="products-api" className={styles.reference} tabIndex={-1}>
        <h3>Products endpoints</h3>
        <p className={styles.introduction}>
          Pass <code>config.api</code> to <code>ApiGrid</code>. Choose just one read mode. Response rows use
          the key <code>rows</code> unless you set <code>api.dataKey</code>. Use unique, stable row IDs and
          native JSON values (for example, a numeric price rather than formatted currency).
          Omitting a mutation endpoint hides that action.
        </p>
        <p className={styles.introduction}>
          For an existing API with a different shape, pass an adapter: <code>list(signal)</code> returns
          the row array, <code>query(query, signal)</code> returns rows and total, and optional
          <code> update(change)</code> and <code>remove(ids)</code> return the saved record and confirmed IDs.
        </p>
        {productEndpoints.map((endpoint) => <Endpoint key={endpoint.route} endpoint={endpoint} />)}
      </section>
      <section id="products-query-fields" className={styles.reference} tabIndex={-1}>
        <h3>Query fields and operators</h3>
        <p className={styles.introduction}>
          Products requires a one-based <code>page</code> and a <code>pageSize</code> of 5, 10, or 20.
          <code> total</code> is the matching count before pagination. Request bodies are JSON.
        </p>
        <div className={styles.tableScroll}>
          <table className={styles.options} aria-label="Products query fields">
            <thead><tr><th scope="col">Field</th><th scope="col">Default</th><th scope="col">Meaning</th></tr></thead>
            <tbody>
              <tr><th scope="row"><code>search</code></th><td><code>{'""'}</code></td><td>Case-insensitive search across name, category, price, and stock.</td></tr>
              <tr><th scope="row"><code>filters</code></th><td><code>{"{}"}</code></td><td>String values keyed by column ID. Name is a substring; category is Office, Electronics, or Home.</td></tr>
              <tr><th scope="row"><code>sorting</code></th><td><code>[]</code></td><td>Unique column IDs in priority order, with <code>asc</code> or <code>desc</code>.</td></tr>
              <tr><th scope="row"><code>conditions</code></th><td><code>[]</code></td><td>Each rule has a unique positive integer ID, a column ID, an operator, and a string value. Send numbers as strings in rules.</td></tr>
              <tr><th scope="row"><code>match</code></th><td><code>and</code></td><td>Combine active advanced rules with <code>and</code> or <code>or</code>. Search, basic filters, and the advanced group combine with AND.</td></tr>
            </tbody>
          </table>
        </div>
        <p className={styles.introduction}>
          All fields support <code>equals</code>, <code>notEquals</code>, <code>isEmpty</code>, and
          <code> isNotEmpty</code>. Name also supports <code>contains</code>, <code>startsWith</code>,
          and <code>endsWith</code>. Price and stock support <code>greaterThan</code>, <code>greaterOrEqual</code>,
          <code> lessThan</code>, and <code>lessOrEqual</code>. Use an empty string for empty-value
          operators; blank values for other operators are unfinished rules. Products ignores <code>version</code>.
        </p>
      </section>
      <section id="advanced-api" className={styles.reference} tabIndex={-1}>
        <h3>Aggregates, charts, exports and history</h3>
        <p className={styles.introduction}>
          Queries optionally accept <code>searchMode: &quot;fuzzy&quot;</code>,
          <code> comparators: {"{ name: { name: \"length\" } }"}</code>, and
          <code> aggregations: {"{ stock: \"sum\", price: \"avg\" }"}</code>.
          Requested aggregates are returned as <code>aggregates</code> over the entire filtered
          dataset, before pagination. Named custom functions are registered on the server;
          executable client functions are never sent to an API.
        </p>
        <p className={styles.introduction}>
          Bind <code>api.exportUrl</code> to <code>/api/products/query</code>.
          Send the normal query plus <code>format</code> (csv, xlsx or pdf),
          <code>columns</code> (ordered column IDs), optional <code>ids</code> for a selected export,
          and optional <code>direction</code>. The response is a downloadable file, not JSON.
          Selected exports ignore active filters. XLSX has its native row limit;
          PDF rejects unsupported glyphs or rows too tall for one page rather than truncating.
        </p>
        <p className={styles.introduction}>
          Bind <code>api.chartUrl</code> to <code>/api/products/query</code>. Send the normal
          query plus <code>{'chart: { category: "category", fields: ["stock"], aggregation: "sum" }'}</code>.
          Aggregation supports sum, avg and count. Optional <code>chart.ids</code> selects records
          across pages and ignores filters. The JSON result contains category, aggregation,
          ordered series IDs, rowCount and groups with label/value arrays. Row count uses
          an empty fields array and the series ID <code>__count</code>. Up to 50 categories
          and 12 numeric series are supported; oversized results fail explicitly.
          Custom adapters provide <code>chartData(query, options, signal)</code>.
        </p>
        <p className={styles.introduction}>
          Updates and deletions return an <code>X-Grid-History</code> token.
          Bind <code>api.historyUrl</code> to <code>/api/products</code> and POST
          <code>{'{ history: { token, direction: "undo" } }'}</code> (or redo).
          Success returns <code>{'{ history: true }'}</code>; conflicts return HTTP 409.
          History restores original IDs and values atomically, not client-supplied snapshots.
          Products retains its existing update/delete scope; the Default demo also supports
          reversible creation and bulk editing.
        </p>
      </section>
      <section id="employee-management-api" className={styles.reference} tabIndex={-1}>
        <h3>Employee management</h3>
        <p className={styles.introduction}>
          <code>GET /api/management/employees</code> accepts <code>size=100</code> or
          <code> size=50000</code>, plus a JSON-encoded <code>query</code>. Ordered
          <code> groupBy</code> fields are department, designation and employment.
          Responses contain rows, total, aggregates and groupAggregates. Every group
          prefix includes a path, count, totalSalary and averageSalary over all matching
          records; only leaf records are paginated.
        </p>
        <p className={styles.introduction}>
          PATCH accepts a single id or an ids array with field and typed value.
          Bulk responses partition every ID into <code>records</code> or
          <code> failed: {"[{ id, message, retryable }]"}</code>, with a retry context.
          The UI retries only retryable failures and retains successful changes.
          The optional demo simulation fails part of the first batch, not subsequent retries.
          Each successful subset receives an X-Grid-History token; POST replays undo/redo.
        </p>
        <p className={styles.introduction}>
          <code>GET /api/management/employees/:id/details?size=100</code> returns skills,
          projects and employment history. The Employee tab loads these on expansion,
          with independent child-table sorting, cancellation and Retry/Refresh.
          The original employee API remains unchanged.
        </p>
      </section>
      <section id="api-errors" className={styles.reference} tabIndex={-1}>
        <h3>Errors and retry</h3>
        <p className={styles.introduction}>
          Return a non-2xx status and <code>{'{ "error": "Explanation" }'}</code>.
          Use 400 for invalid input, 404 for an unknown row ID, and 500 for an internal failure.
          <strong>Retry</strong> repeats the failed read. URL sync in the browser address bar
          is separate from the API request.
        </p>
      </section>
    </DocsPage>
  );
}
