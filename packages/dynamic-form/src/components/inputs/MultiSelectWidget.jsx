"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ariaDescribedByIds } from "@rjsf/utils";
import { useLocale } from "@datagrid/core/i18n";
import AnchoredPopover from "@datagrid/ui/popover";
import { ChevronIcon } from "@datagrid/ui/icons";
import { GridDesignContext, GridDirectionContext } from "@datagrid/ui/theme";
import InputFrame from "./InputFrame.jsx";
import { useFieldContext } from "./field-context.jsx";
import styles from "../Form.module.css";

export default function MultiSelectWidget({
  id, value, options, label, disabled, readonly, rawErrors, onChange, onBlur, onFocus, autofocus,
}) {
  const { field, runtime } = useFieldContext();
  const { direction } = useLocale();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const trigger = useRef(null);
  const latest = useRef({ onBlur, value, id });
  useEffect(() => { latest.current = { onBlur, value, id }; }, [onBlur, value, id]);
  const close = useCallback(() => {
    setOpen(false);
    latest.current.onBlur(latest.current.id, latest.current.value);
  }, []);
  const selected = Array.isArray(value) ? value : [];
  const items = options.enumOptions ?? [];
  const text = items.filter((item) => selected.some((entry) => Object.is(entry, item.value)))
    .map((item) => item.label).join(", ");
  const summary = text || field.options.placeholder || runtime.labels.chooseOption;
  const expanded = open && !disabled && !readonly;
  const matches = items.filter((item) => String(item.label).toLocaleLowerCase(runtime.locale)
    .includes(query.toLocaleLowerCase(runtime.locale)));
  return <>
    <InputFrame><button ref={trigger} id={id} type="button" className={styles.multiSelectTrigger}
      disabled={disabled || readonly} autoFocus={autofocus}
      aria-label={`${label}: ${summary}`} aria-haspopup="dialog" aria-expanded={expanded}
      aria-controls={expanded ? `${id}--options` : undefined}
      aria-describedby={ariaDescribedByIds(id)} aria-invalid={Boolean(rawErrors?.length)}
      title={summary}
      onFocus={() => onFocus(id, value)}
      onBlur={(event) => {
        if (!document.getElementById(`${id}--options`)?.contains(event.relatedTarget)) onBlur(id, value);
      }}
      onClick={() => {
        if (expanded) close();
        else { setQuery(""); setOpen(true); }
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault(); setQuery(""); setOpen(true);
        }
      }}>
      <span>{summary}</span><ChevronIcon width={20} />
    </button></InputFrame>
    {expanded && <GridDesignContext.Provider value={runtime.config.appearance.design}>
      <GridDirectionContext.Provider value={direction}>
        <AnchoredPopover id={`${id}--options`} label={label} triggerRef={trigger} onClose={close}
          className={styles.multiSelectPopover}>
          <input type="search" aria-label={runtime.labels.searchOptions} placeholder={runtime.labels.searchOptions}
            value={query} onChange={(event) => setQuery(event.target.value)} />
          <div className={styles.multiSelectOptions}>
            {matches.map((item, index) => {
              const checked = selected.some((entry) => Object.is(entry, item.value));
              const unavailable = options.enumDisabled?.some((entry) => Object.is(entry, item.value));
              return <label key={JSON.stringify([item.value, index])}>
                <input type="checkbox" checked={checked} disabled={unavailable}
                  onChange={() => onChange(checked
                    ? selected.filter((entry) => !Object.is(entry, item.value)) : [...selected, item.value], undefined, id)} />
                <span>{item.label}</span>
              </label>;
            })}
            {!matches.length && <p role="status">{runtime.labels.noOptions}</p>}
          </div>
          <button type="button" className={styles.multiSelectDone} onClick={() => {
            close();
            trigger.current?.focus({ preventScroll: true });
          }}>{runtime.labels.done}</button>
        </AnchoredPopover>
      </GridDirectionContext.Provider>
    </GridDesignContext.Provider>}
  </>;
}
