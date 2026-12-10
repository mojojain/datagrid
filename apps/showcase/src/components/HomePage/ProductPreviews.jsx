"use client";

import { useState } from "react";
import { DynamicForm } from "@datagrid/dynamic-form";
import Charts from "@datagrid/charts";
import { chartExamples } from "@/configs/chart-examples";
import placeholders from "@/configs/placeholders";
import styles from "./HomePage.module.css";

const labels = placeholders.site;
const formConfig = {
  schema: {
    type: "object", title: labels.previewFormTitle, description: labels.previewFormDescription,
    additionalProperties: false,
    properties: {
      name: { type: "string", title: "Workspace name", required: true, minLength: 2, width: 6, placeholder: "Design studio" },
      email: { type: "string", title: "Work email", format: "email", required: true, width: 6, placeholder: "you@example.com" },
      team: { type: "string", title: "Team size", enum: ["Just me", "2-10 people", "11-50 people", "51+ people"], width: 6 },
      updates: { type: "boolean", title: "Keep me informed about product updates", default: false, width: 12 },
    },
  },
  appearance: { showFrame: false },
  actions: { submitLabel: "Try submitting", successMessage: labels.previewFormSuccess },
};

export function FormPreview() {
  const [result, setResult] = useState(null);
  return <section className={styles.livePreview} aria-label={labels.previewForm}>
    <div className={styles.liveForm}>
      <DynamicForm config={formConfig} onSubmit={async (values) => setResult(values)} onReset={() => setResult(null)} />
      {result && <pre aria-label={labels.previewSubmitted}>{JSON.stringify(result, null, 2)}</pre>}
    </div>
  </section>;
}

export function ChartPreview() {
  const sample = chartExamples.find((entry) => entry.type === "bar");
  return <section className={styles.livePreview} aria-label={labels.previewChart}>
    <Charts {...sample} config={{ title: labels.previewChartTitle, showFrame: false, showPreviewLabel: false }} locale="en-US" />
  </section>;
}
