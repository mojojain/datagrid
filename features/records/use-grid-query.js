"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { parseGridQuery, serializeGridQuery } from "@/components/data-grid/grid-query";
import { gridReducer } from "@/components/data-grid/grid-state";

function updateUrl(query, replace = false) {
  const { pathname, search, hash } = window.location;
  if (search === (query ? `?${query}` : "")) return false;

  const url = `${pathname}${query ? `?${query}` : ""}${hash}`;
  if (replace) {
    window.history.replaceState(null, "", url);
  } else {
    window.history.pushState(null, "", url);
  }
  return true;
}

export function useGridQuery(columns, rows) {
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const parsed = parseGridQuery(searchParams, columns, rows);
  const canonical = serializeGridQuery(searchParams, parsed.state, columns).toString();
  const invalid = parsed.invalid.join(", ");
  const [draft, setDraft] = useState(null);
  const pending = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).toString() === query) {
      if (invalid) console.warn(`Invalid grid URL parameters reset: ${invalid}.`);
      if (query !== canonical) updateUrl(canonical, true);
    }
    return () => clearTimeout(timer.current);
  }, [query, canonical, invalid]);

  function writeState(state) {
    const params = new URLSearchParams(window.location.search);
    return updateUrl(serializeGridQuery(params, state, columns).toString());
  }

  function onAction(action) {
    clearTimeout(timer.current);
    const activeDraft = pending.current;
    const currentQuery = window.location.search;
    const base = activeDraft?.source === searchParams && activeDraft.query === currentQuery
      ? activeDraft.state
      : parseGridQuery(new URLSearchParams(currentQuery), columns, rows).state;
    const nextState = gridReducer(base, action);
    const column = columns.find((candidate) => candidate.id === action.columnId);

    if (action.type === "filter" && column?.filter === "text") {
      const nextDraft = { source: searchParams, query: currentQuery, state: nextState };
      pending.current = nextDraft;
      setDraft(nextDraft);
      timer.current = setTimeout(() => {
        // Navigation must win over an older, unfinished search.
        if (window.location.search !== currentQuery) return;
        const changed = writeState(nextState);
        pending.current = null;
        if (!changed) setDraft(null);
      }, 250);
    } else {
      pending.current = null;
      setDraft(null);
      writeState(nextState);
    }
  }

  return {
    // Search is the only draft state; navigation invalidates it by source identity.
    state: draft?.source === searchParams ? draft.state : parsed.state,
    onAction,
  };
}
