import ProductDocumentation from "@/components/ProductDocumentation/ProductDocumentation";
import { gridDocumentation } from "@/components/ProductDocumentation/grid";

export const metadata = {
  title: "Advanced Data Grid Documentation | DataGrid UI",
  description: "Learn DataGrid setup, rows and columns, configuration, backend adapters, localization and composition.",
};

export default function DataGridDocumentationPage() {
  return <ProductDocumentation {...gridDocumentation} />;
}
