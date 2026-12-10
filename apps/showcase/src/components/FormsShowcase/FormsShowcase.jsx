"use client";

import { useState } from "react";
import Link from "next/link";
import { DynamicForm } from "@datagrid/dynamic-form";
import { examples } from "@/components/FormsPlayground/examples";
import { formProviders } from "@/components/FormsPlayground/providers";
import { playgroundWidgets } from "@/components/FormsPlayground/ScoreWidget";
import { CheckIcon, ChevronRightIcon } from "@datagrid/ui/icons";
import placeholders from "@/configs/placeholders";
import styles from "./FormsShowcase.module.css";

const workflows = examples.filter((entry) => ["registration", "onboarding", "project"].includes(entry.id));

export default function FormsShowcase() {
  const labels = placeholders.site.formsShowcase;
  const [selected, setSelected] = useState(workflows[0].id);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState(null);
  const active = workflows.find((entry) => entry.id === selected);
  return <section className={styles.showcase} aria-label={labels.examples}>
    <div className={styles.workflows} role="group" aria-label={labels.examples}>
      {workflows.map((entry, index) => <button key={entry.id} type="button" disabled={pending}
        aria-pressed={selected === entry.id} onClick={() => { setSelected(entry.id); setResult(null); }}>
        <span>0{index + 1}</span><strong>{entry.title}</strong><ChevronRightIcon />
      </button>)}
    </div>
    <div className={styles.layout}>
      <aside className={styles.context}>
        <p className={styles.eyebrow}>{labels.setup}</p><h2>{active.title}</h2><p>{active.description}</p>
        <ul>{Object.values(active.config.schema.properties).map((field) => <li key={field.title}><CheckIcon />{field.title}</li>)}</ul>
        <Link href="/dynamic-form/playground">{placeholders.site.playground}<ChevronRightIcon /></Link>
        <p className={styles.notice}>{labels.privacy}</p>
      </aside>
      <div className={styles.preview}>
        <DynamicForm key={selected} config={active.config} providers={formProviders} widgets={playgroundWidgets}
          onBusyChange={setPending} onReset={() => setResult(null)}
          onSubmit={async (values, context) => setResult(context.redactedValues)} />
        <section className={styles.result} aria-label={labels.result}>
          <h3>{labels.result}</h3>
          <pre aria-live="polite" dir="ltr">{result === null ? labels.empty : JSON.stringify(result, null, 2)}</pre>
        </section>
      </div>
    </div>
  </section>;
}
