"use client";

import { useState } from "react";
import { validateEdit, validateNewValues } from "@datagrid/core/validation";
import { useMessages } from "../locales/use-messages.js";

const emptyRows = [];

export function useLocalRecords(initialRows, config, columns, getRowId) {
  const messages = useMessages();
  const source = initialRows ?? emptyRows;
  const [records, setRecords] = useState({ source, rows: source, created: false });
  const current = records.source === source ? records : { source, rows: source, created: false };
  if (records.source !== source) setRecords(current);
  const formColumns = columns.filter((column) => column.field && column.display?.type !== "barChart");

  function updateRows(transform, created = false) {
    setRecords((previous) => ({
      source,
      rows: transform(previous.source === source ? previous.rows : source),
      created,
    }));
  }

  function saveCell(row, column, value) {
    if (!column.field || column.field === config.rowId || !column.editor) {
      throw new Error(messages.edit.readOnly);
    }
    const error = validateEdit(value, column, messages);
    if (error) throw new Error(error);
    const id = getRowId(row);
    if (!current.rows.some((record) => getRowId(record) === id)) {
      throw new Error(messages.edit.notFound);
    }
    updateRows((rows) => rows.map((record) =>
      getRowId(record) === id ? { ...record, [column.field]: value } : record));
  }

  function addRow(values) {
    const error = validateNewValues(values, { ...config, columns: formColumns }, messages);
    if (error) throw new Error(error);
    const ids = new Set(current.rows.map(getRowId));
    const numeric = config.rowIdType === "number" || config.rowIdType !== "string" &&
      (ids.size ? [...ids].every((id) => typeof id === "number")
        : columns.find((column) => column.field === config.rowId)?.type === "number");
    const nextId = numeric
      ? Math.floor(current.rows.reduce((max, row) => Math.max(max, getRowId(row)), 0)) + 1
      : crypto.randomUUID();
    if (numeric && !Number.isSafeInteger(nextId)) throw new Error(messages.create.invalidId);
    const row = { ...values, [config.rowId]: nextId };
    const id = getRowId(row);
    if (!(typeof id === "string" && id.trim() || typeof id === "number" && Number.isFinite(id)) || ids.has(id)) {
      throw new Error(messages.create.invalidId);
    }
    updateRows((rows) => [row, ...rows], true);
    return row;
  }

  return { rows: current.rows, created: current.created, formColumns, saveCell, addRow, restore: updateRows };
}
