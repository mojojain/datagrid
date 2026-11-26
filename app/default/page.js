import RecordsGrid from "@/components/RecordsGrid/RecordsGrid";
import { datasetConfigs } from "@/config/app";

// Showcase the reusable grid defaults without defining a second set of columns.
export default function DefaultPage() {
  return <RecordsGrid config={datasetConfigs.default} />;
}
