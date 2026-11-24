"use client";

import { useEffect, useReducer, useState } from "react";
import { bulkEditRecords, createRecord, deleteRecords, fetchRecords, saveRecord } from "@/services/records-api";
import { activeTemplate } from "@/config/grid";
import placeholders from "@/config/placeholders";

export function useRecords(url, config = activeTemplate) {
  const [attempt, retry] = useReducer((value) => value + 1, 0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();

    fetchRecords(url, controller.signal, config)
      .then((rows) => {
        if (!controller.signal.aborted) {
          setResult({ url, config, attempt, signal: controller.signal, status: "success", rows, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({
            url,
            config,
            attempt,
            signal: controller.signal,
            status: "error",
            rows: [],
            error: error instanceof Error
              ? error.message
              : placeholders.errors.loadRecords(placeholders.templates[config.labelKey].subject),
          });
        }
      });

    return () => controller.abort();
  }, [url, attempt, config]);

  // A changed URL or retry is loading immediately, without showing stale data.
  const current = result?.url === url && result?.config === config && result?.attempt === attempt;

  function updateRows(transform) {
    if (!url) {
      retry();
      return;
    }
    setResult((previous) => {
      if (!previous || previous.signal !== result?.signal || previous.signal.aborted) {
        return previous;
      }
      return {
        ...previous,
        rows: transform(previous.rows),
      };
    });
  }

  async function saveCell(row, column, value) {
    const updated = await saveRecord(row, column, value, config);
    updateRows((rows) => rows.map((item) => item[config.rowId] === row[config.rowId]
      ? { ...item, [column.field]: updated[column.field] }
      : item));
  }

  async function bulkEdit(ids, column, value) {
    const updated = await bulkEditRecords(ids, column, value, config);
    const values = new Map(updated.map((row) => [row[config.rowId], row[column.field]]));
    updateRows((rows) => rows.map((row) => values.has(row[config.rowId])
      ? { ...row, [column.field]: values.get(row[config.rowId]) }
      : row));
  }

  async function deleteRows(ids) {
    const deleted = new Set(await deleteRecords(ids, config));
    updateRows((rows) => rows.filter((row) => !deleted.has(row[config.rowId])));
  }

  async function addRow(values) {
    const created = await createRecord(values, config);
    updateRows((rows) => [created, ...rows]);
  }

  return {
    rows: current ? result.rows : [],
    status: current ? result.status : "loading",
    error: current ? result.error : null,
    retry,
    revision: attempt,
    saveCell,
    bulkEdit,
    deleteRows,
    addRow,
  };
}
