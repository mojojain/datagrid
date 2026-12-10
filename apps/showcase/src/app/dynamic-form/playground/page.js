import FormsPlayground from "@/components/FormsPlayground/FormsPlayground";

export const metadata = {
  title: "Dynamic Form Playground | DataGrid UI",
  description: "Edit schema-driven forms, connected fields, step APIs and DataGrid Add Row in an interactive playground.",
};

export default function FormPlaygroundPage() {
  return <FormsPlayground embedded />;
}
