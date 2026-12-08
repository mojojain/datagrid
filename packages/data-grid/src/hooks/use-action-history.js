"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { useMessages } from "../locales/use-messages.js";

const limit = 100;

function initialHistory(source, external) {
  const future = (external?.future ?? []).slice(-limit).map((token) => ({ kind: "external", token }));
  const remaining = limit - future.length;
  return {
    source,
    past: remaining
      ? (external?.past ?? []).slice(-remaining).map((token) => ({ kind: "external", token })) : [],
    future,
    pending: [], busy: false, error: null,
  };
}

function append(state, entry) {
  const previous = state.past.at(-1);
  const merge = entry.mergeKey !== undefined && previous?.mergeKey === entry.mergeKey &&
    entry.time - previous.time <= entry.mergeWindow;
  const past = merge
    ? [...state.past.slice(0, -1), { ...entry, undo: previous.undo }]
    : [...state.past, entry].slice(-limit);
  return { ...state, past, future: [], error: null };
}

function reducer(state, action) {
  if (action.type === "reset") return initialHistory(action.source, action.external);
  if (action.source !== state.source) return state;
  if (action.type === "record") {
    return state.busy
      ? { ...state, pending: [...state.pending, action.entry] }
      : append(state, action.entry);
  }
  if (action.type === "begin") return { ...state, busy: true, error: null };
  if (action.type === "settle") {
    let next = { ...state, busy: false, pending: [], error: action.error };
    if (!action.error && action.entry) {
      next = action.direction === "undo"
        ? { ...next, past: state.past.slice(0, -1), future: [...state.future, action.entry] }
        : { ...next, past: [...state.past, action.entry], future: state.future.slice(0, -1) };
    }
    for (const entry of state.pending) next = append(next, entry);
    return { ...next, error: action.error ?? next.error };
  }
  throw new Error(`Unknown history action: ${action.type}`);
}

export function useActionHistory(source, external) {
  const messages = useMessages();
  const [timeline, send] = useReducer(reducer, null, () => initialHistory(source, external));
  const running = useRef(false);
  const discardPendingRedo = useRef(false);
  const subscribe = external?.subscribe;
  const clearRedo = external?.clearRedo;
  if (timeline.source !== source) send({ type: "reset", source, external });
  const current = timeline.source === source ? timeline : initialHistory(source, external);
  const record = useCallback((entry, { mergeKey, mergeWindow = 800 } = {}) => {
    if (entry.kind !== "external") {
      clearRedo?.();
      if (running.current) discardPendingRedo.current = true;
    }
    send({ type: "record", source, entry: { ...entry, mergeKey, mergeWindow, time: Date.now() } });
  }, [source, clearRedo]);

  useEffect(() => subscribe?.((token) => record({ kind: "external", token })), [subscribe, record]);

  async function replay(direction) {
    if (running.current || current.busy || external?.busy) return;
    const stack = direction === "undo" ? current.past : current.future;
    const entry = stack.at(-1);
    const legacy = !subscribe && external?.[direction === "undo" ? "canUndo" : "canRedo"];
    if (!entry && !legacy) return;
    running.current = true;
    discardPendingRedo.current = false;
    send({ type: "begin", source });
    let error = null;
    try {
      const externalStack = direction === "undo" ? external?.past : external?.future;
      if (entry?.kind === "external" && externalStack && externalStack.at(-1) !== entry.token) {
        throw new Error(messages.history.failed);
      }
      const result = !entry || entry.kind === "external"
        ? await external[direction]() : await entry[direction]();
      if (result === false) throw new Error(messages.history.failed);
    } catch (failure) {
      error = failure instanceof Error ? failure.message : messages.history.failed;
    } finally {
      if (discardPendingRedo.current) clearRedo?.();
      running.current = false;
      send({ type: "settle", source, direction, entry, error });
    }
  }

  return {
    record,
    canUndo: current.past.length > 0 || Boolean(!subscribe && external?.canUndo),
    canRedo: current.future.length > 0 || Boolean(!subscribe && external?.canRedo),
    busy: current.busy || Boolean(external?.busy),
    error: external?.error ?? current.error,
    undo: () => replay("undo"),
    redo: () => replay("redo"),
  };
}
