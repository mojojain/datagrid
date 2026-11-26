import RecordsGrid from "@/components/RecordsGrid/RecordsGrid";
import { activeDatasetName, datasetConfigs } from "@/config/app";
import SalesPage from "./sales/page";
import ProductsPage from "./products/page";

// Show the startup dataset from app config without redirecting away from the home URL.
export default function Home() {
  if (activeDatasetName === "sales") return <SalesPage />;
  if (activeDatasetName === "products") return <ProductsPage />;
  return <RecordsGrid config={datasetConfigs[activeDatasetName]} />;
}
