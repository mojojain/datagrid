"use client";

import { useState } from "react";
import { getDefaultRegistry } from "@rjsf/core";
import { getTemplate, getUiOptions } from "@rjsf/utils";
import { fieldPointer, isEmpty, matchesCondition, readValue, referencePath } from "../../runtime/fields.js";
import { FieldContext, useLiveFieldValidation } from "./field-context.jsx";
import styles from "../Form.module.css";

const DefaultTemplate = getDefaultRegistry().templates.FieldTemplate;

export default function RuntimeFieldTemplate(props) {
  const runtime = props.registry.formContext.runtime;
  const [touched, setTouched] = useState(false);
  const options = getUiOptions(props.uiSchema);
  const field = runtime.model.byPointer.get(fieldPointer(props.fieldPathId.path)) ?? {
    path: props.fieldPathId.path, options, schema: props.schema,
    required: options.requiredWhen ? matchesCondition(options.requiredWhen, runtime.values, props.fieldPathId.path) : props.required,
    active: matchesCondition(options.visibleWhen, runtime.values, props.fieldPathId.path),
  };
  const check = useLiveFieldValidation(field, runtime, props.hidden || props.disabled || props.readonly);
  const value = readValue(runtime.values, field.path);
  const mismatch = touched && field.options.matchesField && !isEmpty(value) &&
    value !== readValue(runtime.values, referencePath(field.options.matchesField, field.path)) ? runtime.labels.mismatch : null;
  const error = check.error ?? mismatch;
  const errors = [...new Set([...(props.rawErrors ?? []), ...(error ? [error] : [])])];
  const ErrorTemplate = getTemplate("FieldErrorTemplate", props.registry, getUiOptions(props.uiSchema));
  const Template = runtime.fieldTemplate ?? DefaultTemplate;
  if (!field.active) return null;
  return <FieldContext.Provider value={{ field, runtime, error }}>
    <div onBlurCapture={() => { if (field.options.matchesField) setTouched(true); }}>
      <Template {...props} required={field.required}
        rawErrors={errors} classNames={`${props.classNames} ${error ? "rjsf-field-error" : ""}`}
        errors={error ? <ErrorTemplate {...props} errors={errors} /> : props.errors} />
      {check.pending && <p role="status" className={styles.inputFeedback}>{runtime.labels.checking}</p>}
      {check.success && !errors.length && <p role="status" className={styles.inputFeedback}>{check.success}</p>}
    </div>
  </FieldContext.Provider>;
}
