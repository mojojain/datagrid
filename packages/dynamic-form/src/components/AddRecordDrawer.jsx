"use client";

import { useState } from "react";
import { LocaleProvider, useMessages } from "@datagrid/core/i18n";
import PushPanel from "@datagrid/ui/push-panel";
import DynamicForm from "./DynamicForm.jsx";

export default function AddRecordDrawer(props) {
  return (
    <LocaleProvider locale={props.locale ?? props.config.formatting?.locale}>
      <RecordDrawer {...props} />
    </LocaleProvider>
  );
}

function RecordDrawer({ title, onClose, onCreate, ...props }) {
  const messages = useMessages();
  const [busy, setBusy] = useState(false);
  return (
    <PushPanel title={title ?? messages.create.title} onClose={onClose} busy={busy}>
      <DynamicForm {...props} onCreate={async (values) => {
        setBusy(true);
        try {
          await onCreate(values);
        } finally {
          setBusy(false);
        }
      }} onSuccess={onClose} />
    </PushPanel>
  );
}
