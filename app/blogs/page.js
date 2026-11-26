import RecordsGrid from "@/components/RecordsGrid/RecordsGrid";
import { datasetConfigs } from "@/config/app";

// Bind the shared grid to blog posts, using each post's slug as the row ID.
export default function BlogsPage() {
  return <RecordsGrid config={datasetConfigs.blogs} />;
}
