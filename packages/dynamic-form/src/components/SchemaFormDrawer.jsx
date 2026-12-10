"use client";

import { useCallback, useMemo, useState } from "react";
import { LocaleProvider, useMessages } from "@datagrid/core/i18n";
import { validateNewValues } from "@datagrid/core/validation";
import { isDetailColumn } from "@datagrid/core/column-options";
import PushPanel from "@datagrid/ui/push-panel";
import ConfiguredForm from "./ConfiguredForm.jsx";
import { readFormConfig } from "../config/form-config.js";
import { cleanSubmissionValues } from "../runtime/fields.js";

const noFormProps = {};

export default function SchemaFormDrawer(props) {
  const locale = props.formProps?.locale ?? props.formConfig?.locale ?? props.locale;
  return <LocaleProvider locale={locale}><RecordFormDrawer {...props} locale={locale} /></LocaleProvider>;
}

function RecordFormDrawer({ title, formConfig, recordConfig, columns, onCreate, onClose, locale, formProps = noFormProps }) {
  const messages = useMessages();
  const [busy, setBusy] = useState(false);
  const { mapValues, onBusyChange, ...props } = formProps;
  const setPending = useCallback((value) => {
    setBusy(value);
    onBusyChange?.(value);
  }, [onBusyChange]);
  const issue = useMemo(() => {
    try {
      readFormConfig(formConfig);
      if (["config", "onSubmit", "onCreate"].some((key) => Object.hasOwn(formProps, key))) {
        throw new RangeError("Form config and creation handlers are supplied by the grid, not addFormProps.");
      }
      if (mapValues !== undefined && typeof mapValues !== "function") throw new TypeError("mapValues must be a function.");
      if (typeof onCreate !== "function") throw new TypeError("This grid does not provide record creation.");
      if (!mapValues) {
        const fields = new Set(columns.filter((column) => !isDetailColumn(column) &&
          column.field !== recordConfig.rowId).map((column) => column.field));
        const unknown = Object.entries(formConfig.schema.properties).find(([name, field]) =>
          field?.submit !== false && !fields.has(name));
        if (unknown) throw new RangeError(`Map form field "${unknown[0]}" to grid columns with mapValues, or mark it submit: false.`);
      }
      return null;
    } catch (error) {
      if (!(error instanceof RangeError || error instanceof TypeError)) throw error;
      return error.message;
    }
  }, [formConfig, formProps, mapValues, onCreate, columns, recordConfig.rowId]);

  return <PushPanel title={title ?? messages.create.title} onClose={onClose} busy={busy} size="wide">
    {issue ? <p role="alert">{issue}</p> : <ConfiguredForm {...props} config={formConfig} locale={locale}
      onBusyChange={setPending} onSubmit={async (values, context) => {
        const record = cleanSubmissionValues(mapValues ? await mapValues(values, context) : values);
        const error = validateNewValues(record, { ...recordConfig, columns }, messages);
        if (error) throw new Error(error);
        await onCreate(record);
        onClose();
      }} />}
  </PushPanel>;
}
