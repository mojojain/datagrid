"use client";

import { useState } from "react";
import PushPanel from "@/components/common/PushPanel/PushPanel";
import { useConfig } from "@/components/ConfigProvider/ConfigProvider";
import placeholders from "@/config/placeholders";
import { gridDesigns } from "@/lib/grid-config";
import defaults from "@/config/grid";
import styles from "./ConfigEditor.module.css";

export default function ConfigEditor({ onClose }) {
  const { settings, update, reset } = useConfig();
  const labels = placeholders.configs;
  const [draft, setDraft] = useState(JSON.stringify(settings, null, 2));
  const [lastSettings, setLastSettings] = useState(settings);
  const [error, setError] = useState(null);
  const [invalidDraft, setInvalidDraft] = useState(false);
  const [message, setMessage] = useState(null);
  if (lastSettings !== settings) {
    setLastSettings(settings);
    if (!invalidDraft) setDraft(JSON.stringify(settings, null, 2));
  }

  function apply(text) {
    setDraft(text);
    setMessage(null);
    try {
      const next = JSON.parse(text);
      update(next);
      setLastSettings(next);
      setError(null);
      setInvalidDraft(false);
    } catch (cause) {
      setError(cause.message);
      setInvalidDraft(true);
    }
  }

  function change(group, key, value) {
    apply(JSON.stringify({ ...settings, [group]: { ...settings[group], [key]: value } }, null, 2));
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(settings, null, 2));
      setMessage(labels.copied);
    } catch {
      setError(labels.copyError);
    }
  }

  return (
    <PushPanel title={labels.title} onClose={onClose}>
      <div className={styles.editor}>
        <p>{labels.description}</p>
        <p className={styles.hint}>{labels.overrides}</p>
        <fieldset disabled={invalidDraft}>
          <legend>{placeholders.structure.sections.appearance.title}</legend>
          <label>{placeholders.designs.label}
            <select value={settings.appearance.design} onChange={(event) => change("appearance", "design", event.target.value)}>
              {gridDesigns.map((design) => <option key={design} value={design}>{placeholders.designs.names[design]}</option>)}
            </select>
          </label>
          <label className={styles.toggle}>
            <input type="checkbox" checked={settings.appearance.showDesignSwitcher}
              onChange={(event) => change("appearance", "showDesignSwitcher", event.target.checked)} />
            {placeholders.designs.showSwitcher}
          </label>
        </fieldset>
        {["features", "table", "selection"].map((group) => (
          <fieldset key={group} disabled={invalidDraft}>
            <legend>{labels.groups[group]}</legend>
            {Object.entries({ ...defaults[group], ...settings[group] }).map(([key, value]) => (
              <label key={key} className={styles.toggle}>
                <input type="checkbox" checked={value} onChange={(event) => change(group, key, event.target.checked)} />
                {labels.options[key]}
              </label>
            ))}
          </fieldset>
        ))}
        <fieldset disabled={invalidDraft}>
          <legend>{labels.groups.pagination}</legend>
          <label>{labels.mode}
            <select value={settings.pagination.mode} onChange={(event) => change("pagination", "mode", event.target.value)}>
              {["pagination", "none", "lazy"].map((mode) => <option key={mode} value={mode}>{mode}</option>)}
            </select>
          </label>
          <label>{labels.lazyLoadTrigger}
            <select value={settings.pagination.lazyLoadTrigger}
              onChange={(event) => change("pagination", "lazyLoadTrigger", event.target.value)}>
              {["scroll", "button"].map((trigger) => <option key={trigger} value={trigger}>{trigger}</option>)}
            </select>
          </label>
          <label className={styles.toggle}>
            <input type="checkbox" checked={settings.pagination.showNavigationIcons}
              onChange={(event) => change("pagination", "showNavigationIcons", event.target.checked)} />
            {labels.showNavigationIcons}
          </label>
        </fieldset>
        <label className={styles.jsonLabel}>
          {labels.json}
          <textarea spellCheck={false} value={draft} onChange={(event) => apply(event.target.value)} />
        </label>
        <p className={styles.hint}>{labels.supported}</p>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        {message && <p role="status">{message}</p>}
        <div className={styles.actions}>
          <button type="button" disabled={invalidDraft} onClick={copy}>{labels.copy}</button>
          <button type="button" onClick={() => {
            try {
              setDraft(JSON.stringify(reset(), null, 2));
              setError(null);
              setInvalidDraft(false);
              setMessage(labels.resetDone);
            } catch {
              setError(labels.resetError);
            }
          }}>{labels.reset}</button>
          <button type="button" onClick={() => {
            setDraft(JSON.stringify(settings, null, 2));
            setError(null);
            setInvalidDraft(false);
            setMessage(null);
          }}>{labels.restoreDraft}</button>
        </div>
      </div>
    </PushPanel>
  );
}
