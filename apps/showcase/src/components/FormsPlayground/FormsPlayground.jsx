"use client";

import { useState } from "react";
import Link from "next/link";
import { DynamicForm, FormSubmissionError, readFormConfig } from "@datagrid/dynamic-form";
import placeholders from "@/configs/placeholders";
import { examples } from "./examples";
import { formProviders } from "./providers";
import GridFormExample from "./GridFormExample";
import { playgroundWidgets } from "./ScoreWidget";
import styles from "./FormsPlayground.module.css";

export default function FormsPlayground({ embedded = false }) {
  const labels = placeholders.formShowcase;
  const [selected, setSelected] = useState(examples[0].id);
  const [config, setConfig] = useState(examples[0].config);
  const [source, setSource] = useState(JSON.stringify(examples[0].config, null, 2));
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [pending, setPending] = useState(false);
  const [rejectNext, setRejectNext] = useState(false);
  const example = examples.find((entry) => entry.id === selected);

  function choose(entry) {
    setSelected(entry.id);
    setConfig(entry.config);
    setSource(JSON.stringify(entry.config, null, 2));
    setError(null);
    setResult(null);
    setRejectNext(false);
    setRevision((current) => current + 1);
  }

  function update(next) {
    setConfig(next);
    setSource(JSON.stringify(next, null, 2));
    setError(null);
  }

  function apply() {
    try {
      const next = JSON.parse(source);
      readFormConfig(next);
      setConfig(next);
      setError(null);
      setResult(null);
      setRevision((current) => current + 1);
    } catch (failure) {
      if (!(failure instanceof SyntaxError || failure instanceof RangeError || failure instanceof TypeError)) throw failure;
      setError(`${labels.invalidConfig}: ${failure.message}`);
    }
  }

  async function submit(values, context) {
    setResult(null);
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (rejectNext) {
      setRejectNext(false);
      throw new FormSubmissionError(labels.serverRejected, { [example.errorPath]: labels.fieldRejected });
    }
    setResult(context.redactedValues);
  }

  return <section className={styles.playground} aria-labelledby={embedded ? undefined : "forms-title"} aria-label={embedded ? labels.title : undefined}>
    {!embedded && <header className={styles.intro}>
      <h2 id="forms-title">{labels.title}</h2>
      <p>{labels.description}</p>
      <Link href="/dynamic-form/components">{labels.elementsLink}</Link>
    </header>}
    <nav className={styles.examples} aria-label={labels.examples}>
      {examples.map((entry) => <button key={entry.id} type="button" disabled={pending}
        aria-pressed={selected === entry.id} onClick={() => choose(entry)}>{entry.title}</button>)}
    </nav>
    <p className={styles.note}>{example.description}</p>
    <fieldset className={styles.controls} disabled={pending}>
      <legend>{labels.controls}</legend>
      <label>{labels.language}<select value={config.locale ?? "en-US"}
        onChange={(event) => update({ ...config, locale: event.target.value })}>
        <option value="en-US">English</option><option value="ar-SA">العربية</option><option value="de-DE">Deutsch</option>
      </select></label>
      <label><input type="checkbox" checked={config.behavior?.readOnly ?? false}
        onChange={(event) => update({ ...config, behavior: { ...config.behavior, readOnly: event.target.checked } })} />{labels.readOnly}</label>
      <label><input type="checkbox" checked={config.appearance?.showFrame ?? true}
        onChange={(event) => update({ ...config, appearance: { ...config.appearance, showFrame: event.target.checked } })} />{labels.frame}</label>
      {(config.schema.stepper || config.steps?.length > 0) && <label>
        <input type="checkbox" checked={config.appearance?.showStepper ?? true}
          onChange={(event) => update({ ...config, appearance: { ...config.appearance, showStepper: event.target.checked } })} />
        {labels.showStepper}
      </label>}
      <label><input type="checkbox" checked={rejectNext} onChange={(event) => setRejectNext(event.target.checked)} />{labels.rejectNext}</label>
    </fieldset>
    <p className={styles.privacy}>{labels.privacy}</p>
    <div className={styles.workspace}>
      <div className={styles.preview}>
        <DynamicForm key={`${selected}:${revision}`} config={config} widgets={playgroundWidgets} providers={formProviders}
          onSubmit={submit} onBusyChange={setPending}
          onReset={() => setResult(null)} />
        <section className={styles.result} aria-label={labels.result}>
          <h3>{labels.result}</h3>
          <pre aria-live="polite" dir="ltr">{result ? JSON.stringify(result, null, 2) : labels.noResult}</pre>
        </section>
      </div>
      <details className={styles.editor} open>
        <summary>{labels.configuration}</summary>
        <p>{labels.editorHint}</p>
        <label htmlFor="form-config">{labels.configLabel}</label>
        <textarea id="form-config" value={source} disabled={pending} spellCheck={false} dir="ltr"
          onChange={(event) => setSource(event.target.value)} />
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <button type="button" disabled={pending} onClick={apply}>{labels.apply}</button>
      </details>
    </div>
    <GridFormExample />
  </section>;
}
