"use client";

import { Component, useCallback, useEffect, useId, useMemo, useReducer, useRef, useState } from "react";
import Form from "@rjsf/core";
import { getUiOptions, toErrorList, toPath } from "@rjsf/utils";
import { customizeValidator } from "@rjsf/validator-ajv8";
import localizeAr from "ajv-i18n/localize/ar/index.js";
import localizeDe from "ajv-i18n/localize/de/index.js";
import { LocaleProvider, useLocale } from "@datagrid/core/i18n";
import designStyles from "@datagrid/ui/styles/design.css";
import { fieldErrorsToSchema, FormSubmissionError, prepareFormConfig } from "../config/form-config.js";
import {
  appendFieldErrors, clearInactiveValues, filterFieldErrors, projectFormValues, redactFormValues,
  readValue, resetDependentValues, resolveFormView, resolveParameters, restoreInactiveValues, synchronousFieldErrors,
} from "../runtime/fields.js";
import { createFieldServices } from "../runtime/providers.js";
import RuntimeFieldTemplate from "./inputs/RuntimeFieldTemplate.jsx";
import { composeFormWidgets, formFields } from "./inputs/index.jsx";
import { getMessages } from "../locales/index.js";
import { ArrayFieldItemTemplate, ButtonTemplates, ErrorListTemplate, ObjectFieldTemplate } from "./form-templates.jsx";
import styles from "./Form.module.css";

const noProviders = {};

class FormRenderBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error("Dynamic form rendering failed.", error); }
  componentDidUpdate(previous) {
    if (this.state.error && previous.config !== this.props.config) this.setState({ error: null });
  }
  render() {
    return this.state.error
      ? <p role="alert" className={styles.notice}>{this.props.labels.invalidConfig}: {this.state.error.message}</p>
      : this.props.children;
  }
}

export default function ConfiguredForm(props) {
  const inherited = useLocale();
  const labels = getMessages(props.locale ?? props.config?.locale ?? inherited.locale);
  const parsed = useMemo(() => {
    try { return prepareFormConfig(props.config); } catch (error) {
      if (!(error instanceof RangeError || error instanceof TypeError)) throw error;
      return { error: error.message };
    }
  }, [props.config]);
  if (parsed.error) return <p role="alert" className={styles.notice}>{labels.invalidConfig}: {parsed.error}</p>;
  if (props.value !== undefined && typeof props.onChange !== "function") {
    return <p role="alert" className={styles.notice}>{labels.controlled}</p>;
  }
  return <LocaleProvider locale={props.locale ?? parsed.config.locale} direction={props.direction ?? parsed.config.direction}>
    <FormRenderBoundary config={props.config} labels={labels}>
      <FormController {...props} config={parsed.config} schema={parsed.schema} uiSchema={parsed.uiSchema} steps={parsed.steps} />
    </FormRenderBoundary>
  </LocaleProvider>;
}

function FormController({
  config, schema, uiSchema: generatedUiSchema, steps, initialValues, value, onChange, onSubmit, onReset,
  widgets, fields, templates, customValidate, transformErrors, formContext, providers = noProviders, icons, onBusyChange,
}) {
  const { locale, language, direction } = useLocale();
  const labels = getMessages(locale);
  const validator = useMemo(() => customizeValidator({}, language === "ar" ? localizeAr : language === "de" ? localizeDe : undefined), [language]);
  const [draft, setDraft] = useState(() => initialValues ?? {});
  const [step, setStep] = useState(0);
  const [resetVersion, setResetVersion] = useState(0);
  const [extraErrors, setExtraErrors] = useState(undefined);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [focusVersion, requestFocus] = useReducer((current) => current + 1, 0);
  const container = useRef(null);
  const pending = useRef(false);
  const mounted = useRef(false);
  const focusRequest = useRef(null);
  const restoring = useRef(false);
  const operation = useRef(null);
  const stepActions = useRef(new Map());
  const busyCallback = useRef(onBusyChange);
  const id = useId();
  const data = value === undefined ? draft : value;
  const model = useMemo(() => resolveFormView(schema, generatedUiSchema, data, validator),
    [schema, generatedUiSchema, data, validator]);
  const services = useMemo(() => createFieldServices(providers, locale, formContext), [providers, locale, formContext]);
  const registeredWidgets = useMemo(() => composeFormWidgets(widgets), [widgets]);
  const retainsInactive = model.fields.some((entry) => entry.options.visibleWhen && entry.options.whenInactive !== "clear");
  const currentStep = steps[step];
  const last = !steps.length || step === steps.length - 1;
  const disabled = busy || config.behavior.disabled;
  const readOnly = config.behavior.readOnly;
  const number = new Intl.NumberFormat(locale);
  const fieldId = useCallback((error) => [id, ...toPath(error.property ?? "")].join("_"), [id]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      operation.current?.abort();
      busyCallback.current?.(false);
    };
  }, []);

  useEffect(() => {
    busyCallback.current = onBusyChange;
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  useEffect(() => {
    if (!focusRequest.current || !container.current) return;
    const targetId = fieldId(focusRequest.current);
    const target = document.getElementById(targetId);
    const selector = "input:not([type='hidden']):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled)";
    const control = target?.matches(selector) ? target : target?.querySelector(selector)
      ?? Array.from(container.current.querySelectorAll(selector)).find((element) => element.id.startsWith(`${targetId}_`));
    control?.focus();
  }, [step, focusVersion, fieldId]);

  useEffect(() => { restoring.current = false; }, [resetVersion]);

  function focusError(error) {
    const root = String(toPath(error.property ?? "")[0] ?? "");
    const target = steps.findIndex((entry) => entry.fields.includes(root));
    if (target >= 0) setStep(target);
    focusRequest.current = error;
    requestFocus();
  }

  function change({ formData, errors }, field) {
    const restored = restoreInactiveValues(formData, data, model);
    const changed = model.fields.find((entry) => [id, ...entry.path].join("_") === field);
    const resetData = changed ? resetDependentValues(data, restored, model, changed.path) : restored;
    const nextModel = resolveFormView(schema, generatedUiSchema, resetData, validator);
    const nextData = clearInactiveValues(resetData, nextModel);
    if (value === undefined) setDraft(nextData);
    if (!restoring.current) {
      setExtraErrors(undefined);
      setStatus(null);
    }
    onChange?.(nextData, { errors, field, redactedValues: redactFormValues(nextData, nextModel) });
  }

  const validateValues = useCallback((formData, errors, ui, schemaErrors) => {
    const current = resolveFormView(schema, generatedUiSchema, formData, validator);
    appendFieldErrors(errors, synchronousFieldErrors(current.values, current, labels));
    return customValidate ? customValidate(formData, errors, ui, schemaErrors) : errors;
  }, [schema, generatedUiSchema, validator, labels, customValidate]);

  const transformFieldErrors = useCallback((errors, ui) => {
    const filtered = filterFieldErrors(errors, model);
    return transformErrors ? transformErrors(filtered, ui) : filtered;
  }, [model, transformErrors]);

  function showFieldErrors(errors) {
    const tree = fieldErrorsToSchema(errors);
    setExtraErrors(tree);
    const list = toErrorList(tree);
    if (list.length) focusError(list[0]);
  }

  function showFailure(error, message) {
    const reason = error instanceof Error && error.message ? error.message : null;
    const heading = message ?? reason ?? labels.failed;
    setStatus({ error: heading, detail: reason && reason !== heading ? reason : null });
    if (error instanceof FormSubmissionError) {
      setExtraErrors(error.errorSchema);
      const errors = toErrorList(error.errorSchema);
      if (errors.length) focusError(errors[0]);
    }
  }

  async function submitStep(entry, current, controller) {
    if (!entry?.onSubmit) return;
    const source = entry.onSubmit;
    const values = readValue(projectFormValues(current.values, current, true), entry.fields);
    const { params, ready } = resolveParameters(source, current.values, entry.fields);
    if (!ready) throw new Error(labels.dependencies);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify({ api: source.api, values, params })));
    if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");
    const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    let saved = stepActions.current.get(entry.id);
    if (saved?.fingerprint !== fingerprint || saved?.services !== services) {
      saved = { fingerprint, services, key: crypto.randomUUID() };
      stepActions.current.set(entry.id, saved);
    }
    await services.runAction(source, values, params, entry.id, saved.key, controller.signal, labels);
    if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");
  }

  function reset() {
    if (pending.current) return;
    restoring.current = true;
    stepActions.current.clear();
    const next = structuredClone(initialValues ?? {});
    if (value === undefined) setDraft(next);
    onChange?.(next, { errors: [], reset: true });
    onReset?.(next);
    setStep(0);
    setExtraErrors(undefined);
    setStatus(null);
    setResetVersion((current) => current + 1);
  }

  async function next(event) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled || pending.current) return;
    if (readOnly) {
      setStep(step + 1);
      return;
    }
    const result = validator.validateFormData(model.values, schema, validateValues, transformFieldErrors, generatedUiSchema);
    const relevant = Object.fromEntries(Object.entries(result.errorSchema)
      .filter(([key]) => key === "__errors" || currentStep.fields.includes(key)));
    const errors = toErrorList(relevant);
    setExtraErrors(errors.length ? relevant : undefined);
    setStatus(null);
    if (errors.length) { focusError(errors[0]); return; }
    const controller = new AbortController();
    operation.current = controller;
    pending.current = true;
    setBusy(true);
    let submittingStep = false;
    try {
      const failures = await services.validateFields(model, model.values, controller.signal, labels, currentStep.fields);
      if (controller.signal.aborted || !mounted.current) return;
      if (Object.keys(failures).length) { showFieldErrors(failures); return; }
      submittingStep = true;
      await submitStep(currentStep, model, controller);
      if (controller.signal.aborted || !mounted.current) return;
      if (currentStep.onSubmit) setStatus({ success: currentStep.onSubmit.successMessage ?? labels.stepCompleted });
      setStep(step + 1);
    } catch (error) {
      if (!controller.signal.aborted && mounted.current) {
        showFailure(error, submittingStep ? currentStep.onSubmit?.failureMessage : undefined);
      }
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  async function submit({ formData }) {
    if (pending.current || disabled || readOnly) return;
    const delegated = steps.length > 0 && steps.every((entry) => entry.onSubmit?.api);
    if (typeof onSubmit !== "function" && !delegated) {
      setStatus({ error: labels.missingHandler });
      return;
    }
    pending.current = true;
    const controller = new AbortController();
    operation.current = controller;
    setBusy(true);
    setStatus(null);
    setExtraErrors(undefined);
    let submittingStep = false;
    try {
      const current = resolveFormView(schema, generatedUiSchema, formData, validator);
      const failures = await services.validateFields(current, current.values, controller.signal, labels);
      if (controller.signal.aborted || !mounted.current) return;
      if (Object.keys(failures).length) { showFieldErrors(failures); return; }
      const submitted = projectFormValues(current.values, current, true);
      submittingStep = Boolean(currentStep?.onSubmit);
      await submitStep(currentStep, current, controller);
      submittingStep = false;
      if (typeof onSubmit === "function") {
        await onSubmit(submitted, { signal: controller.signal, redactedValues: redactFormValues(submitted, current) });
      }
      if (!mounted.current || controller.signal.aborted) return;
      if (config.behavior.resetOnSuccess) resetAfterSuccess();
      setStatus({ success: config.actions.successMessage ?? currentStep?.onSubmit?.successMessage ?? labels.success });
    } catch (error) {
      if (!mounted.current || controller.signal.aborted) return;
      showFailure(error, submittingStep ? currentStep?.onSubmit?.failureMessage : config.actions.failureMessage);
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function resetAfterSuccess() {
    restoring.current = true;
    stepActions.current.clear();
    const nextData = structuredClone(initialValues ?? {});
    if (value === undefined) setDraft(nextData);
    onChange?.(nextData, { errors: [], reset: true });
    setStep(0);
    setResetVersion((current) => current + 1);
  }

  function translateString(key, params = []) {
    return params.reduce((text, param, index) => text.replaceAll(`%${index + 1}`, () => param), labels.engine[key] ?? key);
  }

  const context = {
    ...formContext, config, steps, labels, activeFields: currentStep?.fields, focusError, fieldId,
    runtime: { model, values: model.values, services, labels, locale, icons, validator, schema, config,
      fieldTemplate: templates?.FieldTemplate },
  };
  const uiSchema = {
    ...generatedUiSchema,
    "ui:globalOptions": {
      enableMarkdownInDescription: false, enableMarkdownInHelp: false,
    },
  };
  const rootOptions = getUiOptions(uiSchema);
  return <div ref={container} className={`${designStyles.design} ${styles.form}`} data-design={config.appearance.design}
    data-density={config.layout.density} data-framed={config.appearance.showFrame} lang={locale} dir={direction}
    onSubmitCapture={!last ? next : undefined}>
    <header className={styles.heading}>
      {config.appearance.showTitle && (rootOptions.title ?? schema.title) &&
        <h2>{rootOptions.title ?? schema.title}</h2>}
      {config.appearance.showDescription && (rootOptions.description ?? schema.description) &&
        <p>{rootOptions.description ?? schema.description}</p>}
    </header>
    {steps.length > 0 && config.appearance.showStepper && <nav aria-label={labels.steps} className={styles.steps}>
      <p role="status" aria-label={labels.progress(number.format(step + 1), number.format(steps.length))}>
        {number.format(step + 1)} / {number.format(steps.length)}
      </p>
      <ol>{steps.map((entry, index) => <li key={entry.id} aria-current={index === step ? "step" : undefined}>
        <button type="button" disabled={disabled || index >= step}
          aria-label={`${labels.progress(number.format(index + 1), number.format(steps.length))}: ${entry.title}`}
          title={entry.title} onClick={() => {
          setStep(index);
          setExtraErrors(undefined);
        }}>{number.format(index + 1)}</button>
      </li>)}</ol>
    </nav>}
    {currentStep && <header className={styles.stepHeading}>
      <h3>{currentStep.title}</h3>
      {currentStep.description && <p>{currentStep.description}</p>}
    </header>}
    {status?.error && <p role="alert" className={styles.notice}>
      {status.error}{status.detail && <span className={styles.errorDetail}>{status.detail}</span>}
    </p>}
    {status?.success && <p role="status" className={styles.success}>{status.success}</p>}
    <Form key={`${resetVersion}:${step}`} idPrefix={id} schema={schema} uiSchema={uiSchema}
      validator={validator} formData={model.values} formContext={context}
      widgets={registeredWidgets} fields={{ ...formFields, ...fields }}
      customValidate={validateValues} transformErrors={transformFieldErrors}
      templates={{ ObjectFieldTemplate, ArrayFieldItemTemplate, ErrorListTemplate,
        ...templates, FieldTemplate: RuntimeFieldTemplate,
        ButtonTemplates: { ...ButtonTemplates, ...templates?.ButtonTemplates } }}
      disabled={disabled} readonly={readOnly} noHtml5Validate
      liveValidate={config.validation.mode === "submit" ? false : config.validation.mode === "change" ? "onChange" : "onBlur"}
      omitExtraData={config.behavior.omitExtraData}
      liveOmit={config.behavior.omitExtraData && !retainsInactive ? "onChange" : false}
      showErrorList={config.validation.showSummary ? "top" : false}
      extraErrors={extraErrors} focusOnFirstError={false} translateString={translateString}
      onChange={change} onSubmit={submit}
      onError={(errors) => { if (errors.length) focusError(errors[0]); }}>
      <div className={styles.actions}>
        {config.actions.showReset && <button type="button" disabled={disabled || readOnly} onClick={reset}>
          {config.actions.resetLabel ?? labels.reset}
        </button>}
        {step > 0 && <button type="button" disabled={disabled} onClick={() => {
          setStep(step - 1);
          setExtraErrors(undefined);
        }}>{config.actions.backLabel ?? labels.back}</button>}
        {(!last || config.actions.showSubmit) && <button type="submit" className={styles.primary}
          disabled={disabled || last && readOnly}>
          {busy ? currentStep?.onSubmit?.submittingLabel ?? config.actions.submittingLabel ?? labels.submitting
            : !last ? currentStep?.onSubmit?.submitLabel ?? config.actions.nextLabel ?? labels.next
              : currentStep?.onSubmit?.submitLabel ?? config.actions.submitLabel ?? labels.submit}
        </button>}
      </div>
    </Form>
  </div>;
}
