"use client";

import RecordsGrid from "@/components/RecordsGrid/RecordsGrid";
import { useTemplate } from "@/components/TemplateWorkspace/TemplateWorkspace";

export default function TemplatePage() {
  const { config, scenario } = useTemplate();
  return <RecordsGrid config={config} scenario={scenario} />;
}
