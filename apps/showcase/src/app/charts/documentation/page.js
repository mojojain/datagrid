import ProductDocumentation from "@/components/ProductDocumentation/ProductDocumentation";
import { chartDocumentation } from "@/components/ProductDocumentation/charts";

export const metadata = {
  title: "Charts Documentation | DataGrid UI",
  description: "Learn data preparation, chart compatibility, display settings, interaction, workspaces and DataGrid integration.",
};

export default function ChartsDocumentationPage() {
  return <ProductDocumentation {...chartDocumentation} />;
}
