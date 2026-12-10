import ProductDocumentation from "@/components/ProductDocumentation/ProductDocumentation";
import { formDocumentation } from "@/components/ProductDocumentation/forms";

export const metadata = {
  title: "Dynamic Form Documentation | DataGrid UI",
  description: "Learn schema-driven fields, validation, conditional inputs, API providers, step actions and DataGrid integration.",
};

export default function FormDocumentationPage() {
  return <ProductDocumentation {...formDocumentation} />;
}
