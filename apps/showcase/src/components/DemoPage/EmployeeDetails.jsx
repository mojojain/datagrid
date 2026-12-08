"use client";

import { useEffect, useState } from "react";
import RowDetails from "@datagrid/data-grid/row-details";
import { employeeManagementConfig } from "@/configs/employee-management";
import { validateRecordRows } from "@datagrid/data-grid/adapters";
import placeholders from "@/configs/placeholders";
import styles from "./DemoPage.module.css";

const sections = [
  { field: "skills", title: "Skills", columns: [
    { id: "name", field: "name", header: "Skill" },
    { id: "level", field: "level", header: "Level" },
    { id: "years", field: "years", header: "Years", type: "number", min: 0 },
  ] },
  { field: "projects", title: "Project assignments", columns: [
    { id: "name", field: "name", header: "Project" },
    { id: "role", field: "role", header: "Role" },
    { id: "allocation", field: "allocation", header: "Allocation", type: "number", min: 0, max: 100, display: { type: "progress" } },
    { id: "status", field: "status", header: "Status" },
  ] },
  { field: "history", title: "Employment history", columns: [
    { id: "company", field: "company", header: "Company" },
    { id: "designation", field: "designation", header: "Designation" },
    { id: "start", field: "start", header: "From", nullable: true },
    { id: "end", field: "end", header: "To", nullable: true },
  ] },
];

export default function EmployeeDetails({ employee, size }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const labels = placeholders.employeeManagement;
  const key = JSON.stringify([size, employee, attempt]);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const response = await fetch(`/api/management/employees/${employee.id}/details?size=${size}`, { signal: controller.signal });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? `${labels.apiError} (HTTP ${response.status})`);
      for (const section of sections) validateRecordRows(payload?.[section.field], { rowId: "id", columns: section.columns });
      if (!controller.signal.aborted) setResult({ key, data: payload, error: null });
    }
    load().catch((error) => {
      if (!controller.signal.aborted) setResult({ key, data: null, error: error instanceof Error ? error.message : labels.apiError });
    });
    return () => controller.abort();
  }, [key, employee.id, size, labels]);
  const current = result?.key === key;
  return <section className={styles.employeeDetails} aria-label={labels.details(employee.name)}>
    <div className={styles.detailHeading}><strong>{labels.details(employee.name)}</strong>
      <button type="button" className={styles.resetButton} onClick={() => setAttempt((value) => value + 1)}>
        {current && result.error ? labels.retry : labels.refreshDetails}
      </button></div>
    {!current && <p role="status">{labels.loadingDetails}</p>}
    {current && result.error && <p role="alert">{result.error}</p>}
    {current && result.data && <div className={styles.detailSections}>{sections.map((section) =>
      <RowDetails key={section.field} parentId={employee.id}
        rows={section.field === "history" ? result.data.history.map((row) => ({ ...row, end: row.end ?? labels.present })) : result.data[section.field]}
        options={{ ...section, rowId: "id" }} formatting={employeeManagementConfig.formatting}
        locale={employeeManagementConfig.formatting.locale} />)}</div>}
  </section>;
}
