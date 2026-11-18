"use client";

import { useId, useState } from "react";
import DataGrid from "@/components/data-grid/DataGrid";
import { useRecords } from "./use-records";
import { useGridQuery } from "./use-grid-query";
import styles from "./RecordsGrid.module.css";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

/** @type {import("@/components/data-grid/grid-model").GridColumn[]} */
const columns = [
  { id: "name", header: "Name", accessor: (row) => row.name, filter: "text" },
  { id: "department", header: "Department", accessor: (row) => row.department, filter: "select" },
  { id: "salary", header: "Salary", accessor: (row) => row.salary, type: "number", render: (value) => currency.format(value) },
  { id: "joinedAt", header: "Joined", accessor: (row) => row.joinedAt, type: "date", render: (value) => date.format(new Date(value)) },
  { id: "status", header: "Status", accessor: (row) => row.status, filter: "select" },
];

const getRowId = (row) => row.id;

function EmployeeTable({ rows }) {
  const { state, onAction } = useGridQuery(columns, rows);
  return (
    <DataGrid
      rows={rows}
      columns={columns}
      getRowId={getRowId}
      title="Employees"
      state={state}
      onAction={onAction}
    />
  );
}

export default function RecordsGrid() {
  const id = useId();
  const [scenario, setScenario] = useState("success");
  const { rows, status, error, retry } = useRecords(`/api/employees?scenario=${scenario}`);

  return (
    <section aria-label="Employee records">
      <div className={styles.toolbar}>
        <div className={styles.scenario}>
          <label htmlFor={id}>Demo API response</label>
          <select id={id} value={scenario} onChange={(event) => setScenario(event.target.value)}>
            <option value="success">Normal data</option>
            <option value="empty">Empty dataset</option>
            <option value="error">API failure</option>
          </select>
        </div>
      </div>

      {status === "loading" && <p className={styles.message} role="status">Loading employees...</p>}
      {status === "error" && (
        <div className={`${styles.message} ${styles.error}`} role="alert">
          <p>{error}</p>
          <button type="button" onClick={retry}>Retry</button>
        </div>
      )}
      {status === "success" && <EmployeeTable rows={rows} />}
    </section>
  );
}
