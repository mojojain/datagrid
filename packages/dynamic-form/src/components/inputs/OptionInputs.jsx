"use client";

import { useEffect, useRef, useState } from "react";
import { ariaDescribedByIds } from "@rjsf/utils";
import { isEmpty } from "../../runtime/fields.js";
import InputFrame, { SelectControl } from "./InputFrame.jsx";
import { useFieldContext, useFieldOptions } from "./field-context.jsx";
import styles from "../Form.module.css";

function OptionFeedback({ id, state, labels }) {
  if (state.error) return <div id={`${id}--options-error`} role="alert" className={styles.inputFeedback}>
    <span>{state.error}</span><button type="button" onClick={state.retry}>{labels.retry}</button>
  </div>;
  if (!state.ready) return <p role="status" className={styles.inputFeedback}>{labels.dependencies}</p>;
  if (state.loading) return <p role="status" className={styles.inputFeedback}>{labels.loadingOptions}</p>;
  return null;
}

export function RemoteSelectWidget({ id, value, onChange, onBlur, onFocus, disabled, readonly, required, rawErrors, label }) {
  const { field, runtime } = useFieldContext();
  const state = useFieldOptions();
  const labels = runtime.labels;
  const selected = state.items.findIndex((item) => Object.is(item.value, value));
  const selectedIndex = selected >= 0 ? String(selected) : isEmpty(value) ? "" : "invalid";
  return <>
    <InputFrame><SelectControl><select id={id} value={selectedIndex}
      aria-label={label} aria-invalid={Boolean(rawErrors?.length || state.error)}
      aria-describedby={`${ariaDescribedByIds(id)} ${state.error ? `${id}--options-error` : ""}`}
      aria-busy={state.loading || undefined}
      disabled={disabled || readonly || !state.ready || state.loading || Boolean(state.error)}
      required={field.required ?? required}
      onBlur={() => onBlur(id, value)} onFocus={() => onFocus(id, value)}
      onChange={(event) => onChange(event.target.value === "" ? undefined : state.items[Number(event.target.value)].value, undefined, id)}>
      <option value="">{field.options.placeholder ?? labels.chooseOption}</option>
      {selected < 0 && !isEmpty(value) && <option value="invalid" disabled>{String(value)}</option>}
      {state.items.map((item, index) => <option key={JSON.stringify(item.value)} value={index} disabled={item.disabled}>{item.label}</option>)}
    </select></SelectControl></InputFrame>
    <OptionFeedback id={id} state={state} labels={labels} />
    {state.ready && !state.loading && !state.error && !state.items.length &&
      <p className={styles.inputFeedback}>{labels.noOptions}</p>}
  </>;
}

export function AutocompleteWidget({ id, value, onChange, onBlur, onFocus, disabled, readonly, required, rawErrors, label }) {
  const { field, runtime } = useFieldContext();
  const labels = runtime.labels;
  const freeText = field.options.freeText === true;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef(null);
  const results = useFieldOptions(query, undefined, open);
  const selected = useFieldOptions("", value, !freeText && !isEmpty(value));
  const selectedLabel = freeText ? value ?? "" : selected.items.find((item) => Object.is(item.value, value))?.label ?? value ?? "";
  const items = results.items;
  const expanded = open && !disabled && !readonly && results.ready;
  useEffect(() => {
    if (expanded && active >= 0) document.getElementById(`${id}--option-${active}`)?.scrollIntoView?.({ block: "nearest" });
  }, [active, expanded, id]);

  function choose(item) {
    onChange(freeText ? item.label : item.value, undefined, id);
    setOpen(false);
    setQuery("");
    setActive(-1);
    input.current?.focus();
  }

  function move(direction) {
    const available = items.map((item, index) => !item.disabled ? index : -1).filter((index) => index >= 0);
    if (!available.length) { setActive(-1); return; }
    const current = available.indexOf(active);
    setActive(current < 0 ? direction > 0 ? available[0] : available.at(-1)
      : available[(current + direction + available.length) % available.length]);
  }

  return <div className={styles.autocomplete} onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false); setQuery(""); setActive(-1); onBlur(id, value);
    }
  }}>
    <InputFrame><input ref={input} id={id} type="text" role="combobox" autoComplete="off"
      value={open ? query : String(selectedLabel)}
      aria-label={label} aria-autocomplete="list" aria-expanded={expanded}
      aria-controls={expanded ? `${id}--listbox` : undefined}
      aria-activedescendant={expanded && active >= 0 && items[active] ? `${id}--option-${active}` : undefined}
      aria-invalid={Boolean(rawErrors?.length || results.error || selected.error)}
      aria-describedby={`${ariaDescribedByIds(id)} ${results.error ? `${id}--options-error` : ""}
        ${selected.error ? `${id}--selected--options-error` : ""}`}
      disabled={disabled || !results.ready} readOnly={readonly} required={field.required ?? required}
      placeholder={field.options.placeholder}
      onFocus={() => onFocus(id, value)}
      onClick={() => { if (!readonly) { setOpen(true); setQuery(""); } }}
      onChange={(event) => {
        setQuery(event.target.value); setOpen(true); setActive(-1);
        onChange(freeText ? event.target.value || undefined : undefined, undefined, id);
      }}
      onKeyDown={(event) => {
        if (readonly) return;
        if (["ArrowDown", "ArrowUp"].includes(event.key)) {
          event.preventDefault(); setOpen(true); move(event.key === "ArrowDown" ? 1 : -1);
        } else if (event.key === "Enter" && expanded && active >= 0 && items[active] && !items[active].disabled) {
          event.preventDefault(); choose(items[active]);
        } else if (event.key === "Escape" && open) {
          event.preventDefault(); event.stopPropagation(); setOpen(false); setQuery(""); setActive(-1);
        }
      }} /></InputFrame>
    {expanded && <div className={styles.suggestions}>
      <ul id={`${id}--listbox`} role="listbox" aria-label={label}>
        {items.map((item, index) => <li key={JSON.stringify(item.value)} role="presentation">
          <button type="button" role="option" tabIndex={-1} id={`${id}--option-${index}`}
            aria-selected={active === index} disabled={item.disabled}
            onMouseDown={(event) => event.preventDefault()} onClick={() => choose(item)}>{item.label}</button>
        </li>)}
      </ul>
      <OptionFeedback id={id} state={results} labels={labels} />
      {!results.loading && !results.error && !items.length && <p className={styles.inputFeedback}>{labels.noOptions}</p>}
    </div>}
    {!open && <OptionFeedback id={`${id}--selected`} state={isEmpty(value) || freeText
      ? { ready: results.ready, loading: false } : selected} labels={labels} />}
  </div>;
}
