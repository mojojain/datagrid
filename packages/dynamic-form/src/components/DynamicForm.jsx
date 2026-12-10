"use client";

import ConfiguredForm from "./ConfiguredForm.jsx";
import RecordForm from "./RecordForm.jsx";

export default function DynamicForm(props) {
  return props.onCreate !== undefined ? <RecordForm {...props} /> : <ConfiguredForm {...props} />;
}
