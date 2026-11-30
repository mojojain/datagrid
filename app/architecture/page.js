import Image from "next/image";
import DocsPage from "@/components/DocsPage/DocsPage";
import styles from "@/components/GridStructure/GridStructure.module.css";
import placeholders from "@/config/placeholders";
import architectureStyles from "./Architecture.module.css";

const sections = [
  ["folder-structure", "Folder structure"],
  ["datagrid-flow", "How DataGrid works"],
];

const folderTree = `datagrid/
├── app/                    # Next.js pages, layout, and API routes
│   ├── sales/page.js       # Sales page with inline grid config
│   └── api/products/       # Standalone Products API and its own store
├── components/             # UI, API adapters, and React providers
│   ├── DataGrid/           # Renders rows, filters, and pagination controls
│   ├── ApiGrid/            # Connects the grid to endpoints or a custom adapter
│   └── ConfigProvider/     # Shares the live config preview across the app
├── config/                 # Defaults, schemas, dataset bindings, and UI text
│   ├── app.json            # Demo datasets, API bindings, and startup page
│   ├── app.js              # Validates app.json and resolves dataset configs
│   ├── app.schema.json     # Validation rules for demo app settings
│   ├── grid.json           # Default grid options, row ID, and columns
│   ├── grid.js             # Loads, repairs, and validates saved grid settings
│   ├── grid.schema.json    # JSON editor and runtime validation rules
│   ├── grid-fallbacks.json # Safe defaults for invalid optional settings
│   ├── grid-features.js    # Merges and validates feature switches
│   ├── demo-api.json       # Demo API scenarios and server permissions
│   └── placeholders.js     # Shared labels, help text, and messages
├── hooks/                  # Grid state, browser preferences, and data fetching
│   └── use-grid-state.js   # Runs the reducer and syncs preferences
├── state/                  # State transitions and query serialization
│   └── grid-state.js       # Reducer for filters, sorting, page, and selection
├── lib/                    # Reusable validation, filtering, and sorting logic
└── services/               # HTTP clients, demo handlers, and persistence
    ├── records-api.js      # Sends requests and validates responses
    └── record-store.js     # SQLite persistence for the original demos`;

// Show where the grid and demo app keep their main responsibilities.
export default function ArchitecturePage() {
  return (
    <DocsPage title={placeholders.app.architecture} sections={sections}
      introduction="See where the code lives, then follow how configuration, state, and data come together in the grid.">
      <section id="folder-structure" className={styles.reference} tabIndex={-1}>
        <h3>Folder structure</h3>
        <p className={styles.introduction}>
          Pages choose the configuration, components render the UI, hooks connect React to state and
          requests, and the reducer defines how state changes. The grid uses React state and context
          rather than Redux or Zustand. Demo mutations go through API routes, not Server Actions.
        </p>
        <figure className={styles.diagram} aria-labelledby="folder-tree-caption">
          <figcaption id="folder-tree-caption">Repository layout (selected files)</figcaption>
          <pre className={styles.sample} tabIndex={0}><code>{folderTree}</code></pre>
        </figure>
      </section>
      <section id="datagrid-flow" className={styles.reference} tabIndex={-1}>
        <h3>How DataGrid works</h3>
        <figure className={styles.diagram} aria-labelledby="datagrid-flow-caption">
          <figcaption id="datagrid-flow-caption">From configuration to visible rows</figcaption>
          <div className={architectureStyles.flowFrame} role="region" aria-label="Scrollable DataGrid flowchart" tabIndex={0}>
            <Image src="/datagrid-flow.svg" width={516} height={882} unoptimized
              alt="DataGrid reads in client or server mode after page configuration and grid controls update the query." />
          </div>
          <p className={styles.introduction}>
            Client mode filters, sorts, and paginates locally after loading all rows.
            Server mode sends the active query and receives only the requested rows and total.
            If rows are already loaded, pass them and the config directly to <code>DataGrid</code> and skip <code>ApiGrid</code>.
          </p>
        </figure>
      </section>
    </DocsPage>
  );
}
