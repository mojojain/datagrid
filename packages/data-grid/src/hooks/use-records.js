"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { bulkEditRecords, createRecord, deleteRecords, fetchRecords, normalizeBulkUpdate, recordLabels, saveRecord, validateRecordRows } from "../adapters/records-api.js";
import { isRecordValid } from "@datagrid/core/validation";
import { useMessages } from "../locales/use-messages.js";

export function useRecords(url, config, adapter) {
  const placeholders = useMessages();
  const [attempt, retry] = useReducer((value) => value + 1, 0);
  const [result, setResult] = useState(null);
  const [cachedResult, setCachedResult] = useState(null);
  const [historyState, setHistoryState] = useState({ adapter, past: [], future: [], busy: false, error: null });
  const [mutating, setMutating] = useState(0);
  const historyBusy = useRef(false);
  const mutationCount = useRef(0);
  const historyCurrent = historyState.adapter === adapter;
  const past = historyCurrent ? historyState.past : [];
  const future = historyCurrent ? historyState.future : [];
  const clearRedo = useCallback(() => {
    setHistoryState((previous) => previous.adapter === adapter && previous.future.length
      ? { ...previous, future: [] } : previous);
  }, [adapter]);
  useEffect(() => adapter?.subscribeHistory?.((token) => {
    setHistoryState((previous) => ({
      adapter, past: [...(previous.adapter === adapter ? previous.past : []), token], future: [], busy: false, error: null,
    }));
  }), [adapter]);

  async function replay(direction) {
    const stack = direction === "undo" ? past : future;
    if (!stack.length || historyBusy.current || mutationCount.current) return false;
    const token = stack.at(-1);
    historyBusy.current = true;
    setHistoryState((previous) => ({ ...previous, busy: true, error: null }));
    try {
      await adapter.replay(token, direction);
      retry();
      setHistoryState((previous) => previous.adapter !== adapter ? previous : ({
        ...previous, busy: false, error: null,
        past: direction === "undo" ? previous.past.slice(0, -1) : [...previous.past, token],
        future: direction === "undo" ? [...previous.future, token] : previous.future.slice(0, -1),
      }));
      return true;
    } catch (error) {
      setHistoryState((previous) => previous.adapter !== adapter ? previous : ({
        ...previous, busy: false, error: error instanceof Error ? error.message : placeholders.history.failed,
      }));
      return false;
    } finally { historyBusy.current = false; }
  }

  async function mutate(action) {
    if (historyBusy.current || loadAll && cachedRows !== undefined && (!current || result.status !== "success")) {
      throw new Error(placeholders.history.pending);
    }
    mutationCount.current++;
    setMutating(mutationCount.current);
    try { return await action(); } finally {
      mutationCount.current--;
      setMutating(mutationCount.current);
    }
  }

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
  }, [loadAll, url, attempt, config, adapter, placeholders]);

  // Keep the last validated client result available while history-triggered reloads settle.
  const current = result?.url === url && result?.config === config && result?.adapter === adapter && result?.attempt === attempt;
  if (current && result.status === "success" && cachedResult !== result) setCachedResult(result);
  const cache = current && result.status === "success" ? result : cachedResult;
  const cachedRows = cache?.url === url && cache?.config === config && cache?.adapter === adapter
    ? cache.rows : undefined;
  const busy = mutating > 0 || historyCurrent && historyState.busy ||
    loadAll && cachedRows !== undefined && (!current || result.status !== "success");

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

  async function bulkEdit(ids, column, value, retryOptions) {
    const outcome = normalizeBulkUpdate(adapter ? await adapter.bulkUpdate(ids, column, value, retryOptions)
      : await bulkEditRecords(ids, column, value, config), ids, column, value, config);
    const updated = outcome.records;
    const values = new Map(updated.map((row) => [row[config.rowId], row[column.field]]));
    if (updated.length) updateRows((rows) => rows.map((row) => values.has(row[config.rowId])
      ? { ...row, [column.field]: values.get(row[config.rowId]) } : row));
    return outcome;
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
    cachedRows,
    busy,
    status: current ? result.status : "loading",
    error: current ? result.error : null,
    retry,
    revision: attempt,
    saveCell: (...args) => mutate(() => saveCell(...args)),
    bulkEdit: (...args) => mutate(() => bulkEdit(...args)),
    deleteRows: (...args) => mutate(() => deleteRows(...args)),
    addRow: (...args) => mutate(() => addRow(...args)),
    history: adapter?.replay ? {
      source: adapter, subscribe: adapter.subscribeHistory, past, future, clearRedo,
      canUndo: past.length > 0, canRedo: future.length > 0,
      busy,
      error: historyCurrent ? historyState.error : null,
      undo: () => replay("undo"), redo: () => replay("redo"),
    } : undefined,
  };
}
