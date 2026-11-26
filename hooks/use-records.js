"use client";

import { useEffect, useReducer, useState } from "react";
import { bulkEditRecords, createRecord, deleteRecords, fetchRecords, recordLabels, saveRecord, validateRecordRows } from "@/services/records-api";
import { isRecordValid } from "@/services/record-validation";
import placeholders from "@/config/placeholders";

export function useRecords(url, config, adapter) {
  const [attempt, retry] = useReducer((value) => value + 1, 0);
  const [result, setResult] = useState(null);

  const loadAll = adapter ? adapter.mode === "client" : Boolean(url);
  useEffect(() => {
    if (!loadAll) return;
    const controller = new AbortController();

    // An adapter may throw before it returns a promise; handle that as a load error too.
    async function load() {
      return adapter ? validateRecordRows(await adapter.list(controller.signal), config)
        : fetchRecords(url, controller.signal, config);
    }

    load()
      .then((rows) => {
        if (!controller.signal.aborted) {
          setResult({ url, config, adapter, attempt, signal: controller.signal, status: "success", rows, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({
            url,
            config,
            adapter,
            attempt,
            signal: controller.signal,
            status: "error",
            rows: [],
            error: error instanceof Error
              ? error.message
              : placeholders.errors.loadRecords(recordLabels(config).subject),
          });
        }
      });

    return () => controller.abort();
  }, [loadAll, url, attempt, config, adapter]);

  // A changed URL or retry is loading immediately, without showing stale data.
  const current = result?.url === url && result?.config === config && result?.adapter === adapter && result?.attempt === attempt;

  function updateRows(transform) {
    if (!loadAll) {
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
    const id = row[config.rowId];
    const updated = adapter ? await adapter.update({ id, field: column.field, value })
      : await saveRecord(row, column, value, config);
    if (!isRecordValid(updated, config) || updated[config.rowId] !== id) {
      throw new Error(placeholders.edit.invalidResponse);
    }
    updateRows((rows) => rows.map((item) => {
      if (item[config.rowId] !== id) return item;
      const changes = adapter ? Object.fromEntries(Object.entries(updated).filter(([field]) =>
        field === column.field || Object.is(item[field], row[field]))) : { [column.field]: updated[column.field] };
      return { ...item, ...changes };
    }));
  }

  async function bulkEdit(ids, column, value) {
    const updated = adapter ? await adapter.bulkUpdate(ids, column, value) : await bulkEditRecords(ids, column, value, config);
    const values = new Map(updated.map((row) => [row[config.rowId], row[column.field]]));
    updateRows((rows) => rows.map((row) => values.has(row[config.rowId])
      ? { ...row, [column.field]: values.get(row[config.rowId]) }
      : row));
  }

  async function deleteRows(ids) {
    const removed = adapter ? await adapter.remove(ids) : await deleteRecords(ids, config);
    if (!Array.isArray(removed) || removed.length !== ids.length || new Set(removed).size !== ids.length ||
        !ids.every((id) => removed.includes(id))) throw new Error(placeholders.selection.invalidResponse);
    const deleted = new Set(removed);
    updateRows((rows) => rows.filter((row) => !deleted.has(row[config.rowId])));
  }

  async function addRow(values) {
    const created = adapter ? await adapter.create(values) : await createRecord(values, config);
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
