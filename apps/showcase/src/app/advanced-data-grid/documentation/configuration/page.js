import GridStructure from "@/components/GridStructure/GridStructure";

export const metadata = {
  title: "Data Grid Configuration | DataGrid UI",
  description: "Explore grid defaults, column options, live session settings and the complete configuration reference.",
};

// Show the schema reference and session settings without fetching records.
export default function ConfigurationPage() {
  return <GridStructure />;
}
