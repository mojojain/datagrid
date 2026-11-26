import RecordsGrid from "@/components/RecordsGrid/RecordsGrid";
import { datasetConfigs } from "@/config/app";

// Pass the employee API and column definitions to the shared grid.
export default function EmployeesPage() {
  return <RecordsGrid config={datasetConfigs.employees} />;
}
