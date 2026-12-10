export const productSections = [
  { id: "showcase", title: "Showcase", description: "See complete, real-world examples." },
  { id: "playground", title: "Playground", description: "Change the configuration. Make it yours." },
  { id: "components", title: "Components", description: "Explore the building blocks, one by one." },
  { id: "documentation", title: "Documentation", description: "Learn the API, configuration and integration patterns." },
];

export const products = [
  {
    id: "advanced-data-grid", name: "Advanced Data Grid", shortName: "Data Grid", icon: "grid",
    category: "Organize & explore", packageName: "@datagrid/data-grid",
    tagline: "Bring clarity to every row.",
    description: "A powerful workspace for your data. Sort, filter, group and edit records, with rich cells and your own backend.",
    tags: ["Rich data cells", "Client + server", "Grouping & editing"],
    sections: {
      showcase: { title: "Your data. A better point of view.", description: "Explore employee management, project planning and market data in three complete, interactive workflows." },
      playground: { title: "A grid that works your way.", description: "Tune the design, filtering and pagination, then explore rich cells and nested inventory records." },
      components: { title: "Every capability, clearly explained.", description: "Browse the grid's features, implementation details and current limitations. Search for exactly what your application needs." },
      documentation: { title: "Build with Advanced Data Grid.", description: "Start with rows and columns, configure the experience, and connect your own backend. Explore configuration, API contracts and architecture." },
    },
  },
  {
    id: "dynamic-form", name: "Dynamic Form", shortName: "Forms", icon: "form",
    category: "Collect & validate", packageName: "@datagrid/dynamic-form",
    tagline: "From configuration to conversation.",
    description: "Build thoughtful forms from a schema. Connect fields, validate input and guide people through multi-step workflows.",
    tags: ["Schema-driven", "Connected fields", "Multi-step flows"],
    sections: {
      showcase: { title: "Good forms keep things moving.", description: "Try complete registration, onboarding and project-request flows, powered by the same configurable form engine." },
      playground: { title: "Your schema. Your experience.", description: "Explore presets, edit field properties and see your configuration become a working form." },
      components: { title: "The right input for every answer.", description: "Explore individual controls, composed inputs and form interactions. Validate values and inspect each configuration." },
      documentation: { title: "Build with Dynamic Form.", description: "Define fields, validation and layout in one configuration. Learn connected inputs, step submissions, custom controls and grid integration." },
    },
  },
  {
    id: "charts", name: "Charts", shortName: "Charts", icon: "chart",
    category: "Visualize & understand", packageName: "@datagrid/charts",
    tagline: "Make the important things visible.",
    description: "Give numbers a narrative with standalone, interactive charts. Show trends, compare categories and explore the underlying data.",
    tags: ["16 chart types", "Standalone charts", "Accessible data views"],
    sections: {
      showcase: { title: "A clearer picture of performance.", description: "An illustrative business dashboard: revenue trends, regional performance, channel mix and cash flow." },
      playground: { title: "Find your data's best angle.", description: "Try every chart type and configure its title, frame, legend and data view in a focused workspace." },
      components: { title: "One collection. Many perspectives.", description: "Browse every available chart type with tailored sample data and inspect the underlying values." },
      documentation: { title: "Build with Charts.", description: "Prepare your data, choose a compatible chart and control its presentation. Learn standalone rendering, saved workspaces and grid integration." },
    },
  },
];

export function getProduct(pathname) {
  return products.find((product) => pathname === `/${product.id}` || pathname?.startsWith(`/${product.id}/`));
}
