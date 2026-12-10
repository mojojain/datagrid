import Image from "next/image";
import DocsPage from "@/components/DocsPage/DocsPage";
import styles from "@/components/GridStructure/GridStructure.module.css";
import placeholders from "@/configs/placeholders";
import architectureStyles from "./Architecture.module.css";

const sections = [
  ["folder-structure", "Folder structure"],
  ["datagrid-flow", "How DataGrid works"],
];

export const metadata = {
  title: "Data Grid Architecture | DataGrid UI",
  description: "Understand package boundaries and follow configuration, state and API data through Advanced Data Grid.",
};

const folderTree = `datagrid/
├── package.json                  # npm workspaces and shared validation commands
├── apps/
│   └── showcase/
│       ├── next.config.mjs       # Workspace compilation and Turbopack root
│       ├── public/               # Website assets and export fonts
│       └── src/
│           ├── app/              # Next.js pages, layout, and API routes
│           │   ├── advanced-data-grid/ # Grid showcase, playground, components, docs
│           │   ├── dynamic-form/ # Form showcase, playground, components, docs
│           │   ├── charts/       # Chart showcase, playground, components, docs
│           │   └── api/products/ # Products API and its own store
│           ├── components/      # Website and demo orchestration
│           ├── configs/
│           │   ├── app.js        # Validates app.json and resolves dataset configs
│           │   ├── app.json      # Sample datasets and API bindings
│           │   └── demo-api.json # Demo scenarios and server permissions
│           └── server/
│               └── record-store.js # SQLite persistence for the demos
└── packages/
    ├── core/src/                 # Framework-independent contracts and validation
    │   ├── data/                 # Shared aggregation and query rules
    │   └── schema/               # Shared validation contracts
    ├── ui/src/                   # React primitives, design tokens, and direction
    ├── charts/src/               # Standalone chart rendering
    ├── dynamic-form/src/         # DynamicForm and AddRecordDrawer
    └── data-grid/src/
        ├── components/           # DataGrid and its controls
        ├── schema/
        │   ├── grid.json         # Default grid options and row ID
        │   ├── columns.json      # Separate fallback column model
        │   └── grid.schema.json  # JSON editor and runtime validation
        ├── hooks/                # React state and data loading
        ├── state/
        │   └── grid-state.js     # Reducer for query and selection
        ├── adapters/             # HTTP clients and response validation
        └── integrations/         # ApiGrid and optional chart integration`;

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
          Packages use public <code>@datagrid/*</code> exports and never import the showcase.
          The chart package owns chart rendering, data preparation and saved settings; the grid's
          chart entry composes it. The base grid uses the form package for its default Add Row drawer.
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
