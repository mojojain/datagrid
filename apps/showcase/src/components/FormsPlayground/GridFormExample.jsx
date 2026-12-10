"use client";

import DataGrid from "@datagrid/data-grid";
import placeholders from "@/configs/placeholders";
import { formCities, formCountries, formStates } from "@/configs/form-demo-data";
import { connectedFields } from "./examples";
import { formProviders } from "./providers";
import styles from "./FormsPlayground.module.css";

const rows = [
  { id: 1, name: "Sample employee", username: "sample_user", country: "IN", state: "IN-KA", city: "blr", role: "employee" },
];
const columns = [
  { id: "id", field: "id", header: "ID", type: "number", width: 80 },
  { id: "name", field: "name", header: "Name", required: true, filter: "text", editor: { type: "text", maxLength: 80 } },
  { id: "username", field: "username", header: "Username", required: true, pattern: "^[A-Za-z][A-Za-z0-9_]{2,23}$", filter: "text" },
  { id: "country", field: "country", header: "Country", options: formCountries.map((entry) => entry.value), filter: "select" },
  { id: "state", field: "state", header: "State", options: formStates.map((entry) => entry.value), filter: "select" },
  { id: "city", field: "city", header: "City", options: formCities.map((entry) => entry.value), filter: "select" },
  { id: "role", field: "role", header: "Role", options: ["employee", "manager", "analyst"], filter: "select" },
];
const config = {
  features: { allowAddRow: true, allowEditing: false, allowCharts: false },
  pagination: { defaultPageSize: 5, pageSizes: [5, 10, 25] },
  table: { compact: true, sticky: false },
};
const addFormConfig = {
  schema: {
    type: "object", title: "Add an employee", additionalProperties: false,
    properties: {
      name: { type: "string", title: "Name", required: true, minLength: 1, maxLength: 80, pattern: "\\S", width: 12, leadingIcon: "user" },
      ...connectedFields,
    },
  },
  appearance: { showFrame: false },
  actions: { submitLabel: "Add row", failureMessage: "The row could not be added." },
};
const addFormProps = { providers: formProviders };

export default function GridFormExample() {
  const labels = placeholders.formShowcase;
  return <section className={styles.gridExample} aria-labelledby="form-grid-title">
    <header className={styles.intro}>
      <h3 id="form-grid-title">{labels.gridTitle}</h3>
      <p>{labels.gridDescription}</p>
    </header>
    <DataGrid rows={rows} columns={columns} config={config} title={labels.gridTitle}
      addFormConfig={addFormConfig} addFormProps={addFormProps}
      stateKey="form-demo-grid" columnSettingsKey="form-demo-grid" />
  </section>;
}
