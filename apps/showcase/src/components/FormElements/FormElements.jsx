"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { DynamicForm } from "@datagrid/dynamic-form";
import { formProviders } from "@/components/FormsPlayground/providers";
import { playgroundWidgets } from "@/components/FormsPlayground/ScoreWidget";
import placeholders from "@/configs/placeholders";
import { formElements } from "./elements";
import styles from "./FormElements.module.css";

function ElementExample({ entry }) {
  const labels = placeholders.formElements;
  const [result, setResult] = useState(null);
  const config = useMemo(() => ({
    schema: {
      type: "object", additionalProperties: false, properties: entry.properties,
      ...(entry.stepper ? { stepper: true } : {}),
    },
    appearance: { showFrame: false, showTitle: false, showDescription: false },
    validation: { mode: entry.stepper ? "submit" : "blur" },
    actions: { submitLabel: labels.validate, successMessage: labels.valid },
  }), [entry, labels.validate, labels.valid]);
  return <article id={`form-${entry.id}`} className={styles.element} aria-labelledby={`form-${entry.id}-title`} tabIndex={-1}>
    <header>
      <h3 id={`form-${entry.id}-title`}>{entry.title}</h3>
      {entry.description && <p>{entry.description}</p>}
    </header>
    <DynamicForm config={config} providers={formProviders} widgets={playgroundWidgets}
      onSubmit={async (values, context) => setResult(context.redactedValues)} onReset={() => setResult(null)} />
    {result !== null && <section className={styles.value} aria-label={labels.value}>
      <h4>{labels.value}</h4>
      <pre dir="ltr">{JSON.stringify(result, null, 2)}</pre>
    </section>}
    <details className={styles.config}>
      <summary>{labels.configuration}</summary>
      <pre dir="ltr">{JSON.stringify(config.schema, null, 2)}</pre>
    </details>
  </article>;
}

export default function FormElements({ embedded = false }) {
  const labels = placeholders.formElements;
  return <section className={styles.catalog} aria-labelledby={embedded ? undefined : "form-elements-title"} aria-label={embedded ? labels.title : undefined}>
    {!embedded && <header className={styles.intro}>
      <h2 id="form-elements-title">{labels.title}</h2>
      <p>{labels.description(formElements.length)}</p>
      <Link href="/dynamic-form/playground">{labels.playgroundLink}</Link>
    </header>}
    <nav className={styles.index} aria-label={labels.navigation}>
      {formElements.map((entry) => <a key={entry.id} href={`#form-${entry.id}`}>{entry.title}</a>)}
    </nav>
    <p className={styles.privacy}>{labels.privacy}</p>
    <div className={styles.elements}>
      {formElements.map((entry) => <ElementExample key={entry.id} entry={entry} />)}
    </div>
  </section>;
}
