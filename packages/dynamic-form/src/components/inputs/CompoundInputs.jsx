"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import PhoneInput from "react-phone-number-input/input";
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString } from "libphonenumber-js";
import { ariaDescribedByIds, getUiOptions, toErrorList } from "@rjsf/utils";
import { ChevronIcon } from "@datagrid/ui/icons";
import InputFrame, { SelectControl } from "./InputFrame.jsx";
import { useFieldContext } from "./field-context.jsx";
import styles from "../Form.module.css";

export function PhoneWidget({ id, value, onChange, onBlur, onFocus, disabled, readonly, required, rawErrors, label }) {
  const { field, runtime } = useFieldContext();
  const parsed = typeof value === "string" ? parsePhoneNumberFromString(value) : undefined;
  const [chosen, setChosen] = useState(parsed?.country ?? field.options.defaultCountry ?? "");
  const country = parsed ? parsed.country ?? "" : chosen;
  const countries = useMemo(() => {
    const names = new Intl.DisplayNames([runtime.locale], { type: "region" });
    return getCountries().map((code) => ({ code, label: names.of(code) ?? code, callingCode: getCountryCallingCode(code) }))
      .sort((left, right) => left.label.localeCompare(right.label, runtime.locale));
  }, [runtime.locale]);
  return <InputFrame start={<span className={styles.countrySelect} data-disabled={disabled || readonly || undefined}>
    <span className={styles.callingCode} aria-hidden="true">
      <span dir="ltr">{country ? `+${getCountryCallingCode(country)}` : "+"}</span><ChevronIcon width={18} />
    </span>
    <select value={country} disabled={disabled || readonly}
      aria-label={`${label}: ${runtime.labels.countryCode}`} onChange={(event) => {
        setChosen(event.target.value); onChange(undefined, undefined, id);
      }}>
      <option value="">{runtime.labels.international}</option>
      {countries.map((entry) => <option key={entry.code} value={entry.code}>{entry.label} (+{entry.callingCode})</option>)}
    </select>
  </span>}>
    <PhoneInput id={id} dir="ltr" country={country || undefined} value={value || undefined}
      onChange={(next) => {
        if (!next && parsed) setChosen(parsed.country ?? "");
        onChange(next, undefined, id);
      }}
      disabled={disabled} readOnly={readonly} required={field.required ?? required}
      autoComplete={field.options.autocomplete ?? "tel-national"} placeholder={field.options.placeholder}
      aria-label={label} aria-invalid={Boolean(rawErrors?.length)} aria-describedby={ariaDescribedByIds(id)}
      onBlur={() => onBlur(id, value)} onFocus={() => onFocus(id, value)} />
  </InputFrame>;
}

function formattedIdentifier(value, mask, concealed, visibleDigits) {
  const digits = String(value ?? "");
  let index = 0;
  let result = "";
  const character = (position) => concealed && position < digits.length - visibleDigits ? "*" : digits[position];
  for (const token of mask) {
    if (index >= digits.length) break;
    result += token === "#" ? character(index++) : token;
  }
  while (index < digits.length) result += character(index++);
  return result;
}

export function IdentifierWidget({ id, value, onChange, onBlur, onFocus, disabled, readonly, required, rawErrors, label }) {
  const { field, runtime } = useFieldContext();
  const [focused, setFocused] = useState(false);
  const input = useRef(null);
  const caret = useRef(null);
  const mask = field.options.mask ?? "#### #### ####";
  const digits = value ?? "";
  const text = formattedIdentifier(digits, mask, (field.options.maskOnBlur ?? true) && (!focused || readonly), field.options.visibleDigits ?? 4);
  useLayoutEffect(() => {
    if (!focused || caret.current === null || !input.current) return;
    let remaining = caret.current, position = 0;
    while (position < text.length && remaining > 0) if (/\d/.test(text[position++])) remaining--;
    input.current.setSelectionRange(position, position);
    caret.current = null;
  }, [text, focused]);
  return <>
    <InputFrame><input ref={input} id={id} dir="ltr" type="text" inputMode="numeric" autoComplete="off" value={text}
      disabled={disabled} readOnly={readonly} required={field.required ?? required} aria-label={label}
      aria-invalid={Boolean(rawErrors?.length)} aria-describedby={`${ariaDescribedByIds(id)} ${id}--identifier-hint`}
      placeholder={field.options.placeholder}
      onFocus={() => { setFocused(true); onFocus(id, value); }}
      onBlur={() => { setFocused(false); onBlur(id, value); }}
      onChange={(event) => {
        caret.current = event.target.value.slice(0, event.target.selectionStart ?? 0).replace(/\D/g, "").length;
        onChange(event.target.value.replace(/\D/g, "") || undefined, undefined, id);
      }}
      onKeyDown={(event) => {
        if (readonly || disabled) return;
        const element = event.currentTarget;
        const start = element.selectionStart ?? 0;
        if (element.selectionEnd !== start || !["Backspace", "Delete"].includes(event.key)) return;
        const adjacent = event.key === "Backspace" ? text[start - 1] : text[start];
        if (!adjacent || /\d/.test(adjacent)) return;
        const before = text.slice(0, start).replace(/\D/g, "").length;
        const index = event.key === "Backspace" ? before - 1 : before;
        if (index < 0 || index >= digits.length) return;
        event.preventDefault();
        caret.current = Math.max(0, index);
        onChange(`${digits.slice(0, index)}${digits.slice(index + 1)}` || undefined, undefined, id);
      }} /></InputFrame>
    <p id={`${id}--identifier-hint`} className={styles.inputFeedback}>{runtime.labels.identifierHint}</p>
  </>;
}

export function MeasurementField({ fieldPathId, schema, formData, onChange, onBlur, onFocus, disabled, readonly,
  required, uiSchema, errorSchema }) {
  const { field, runtime } = useFieldContext();
  const options = getUiOptions(uiSchema);
  const units = options.units ?? schema.properties.unit.enum;
  const [chosen, setChosen] = useState(options.defaultUnit ?? units[0]);
  const unit = formData?.unit ?? chosen;
  const id = fieldPathId.$id;
  const errors = toErrorList({ ...errorSchema, __errors: [] });
  return <fieldset id={id} className={styles.measurement}>
    <legend>{schema.title ?? field.path.at(-1)}{(field.required ?? required) &&
      <span className={styles.requiredMarker} aria-hidden="true">*</span>}</legend>
    <InputFrame end={<SelectControl className={styles.unitSelect}><select aria-label={runtime.labels.unit} value={unit} disabled={disabled || readonly}
      onChange={(event) => {
        setChosen(event.target.value);
        if (formData?.value !== undefined) onChange({ ...formData, unit: event.target.value }, fieldPathId.path, undefined, id);
      }}>
      {units.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
    </select></SelectControl>}>
      <input id={`${id}--value`} dir="ltr" type="number" step={schema.properties.value.multipleOf ?? (schema.properties.value.type === "integer" ? 1 : "any")}
        min={schema.properties.value.minimum} max={schema.properties.value.maximum} value={formData?.value ?? ""}
        disabled={disabled} readOnly={readonly} required={field.required ?? required}
        aria-label={`${schema.title ?? ""} ${runtime.labels.amount}`}
        aria-invalid={Boolean(errors.length)} aria-describedby={`${id}--measurement-errors`}
        onFocus={() => onFocus(id, formData)} onBlur={() => onBlur(id, formData)}
        onChange={(event) => {
          if (event.target.value === "") setChosen(unit);
          onChange(event.target.value === "" ? undefined : { value: Number(event.target.value), unit },
            fieldPathId.path, undefined, id);
        }} />
    </InputFrame>
    {errors.length > 0 && <ul id={`${id}--measurement-errors`} className={styles.inputFeedback}>
      {errors.map((error, index) => <li key={index}>{error.message}</li>)}
    </ul>}
  </fieldset>;
}
