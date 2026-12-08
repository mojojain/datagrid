"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { fetchRecordPage, normalizeRecordPage, recordLabels } from "../adapters/records-api.js";
import { useMessages } from "../locales/use-messages.js";

export function useServerRecords(server, query, append = false) {
  const placeholders = useMessages();
  const url = server?.url;
  const queryRows = server?.queryRows;
  const config = server?.config;
  const revision = server?.revision ?? 0;
  const [attempt, retry] = useReducer((value) => value + 1, 0);
  const [result, setResult] = useState(null);
  const cache = useRef(null);
  const familyQuery = JSON.stringify({ ...JSON.parse(query), page: 1 });

  useEffect(() => {
    if (!url && !queryRows) return;
    const controller = new AbortController();
    const source = { url, queryRows, config, query, familyQuery, revision, attempt, append };
    const previous = cache.current;
    const reusable = previous?.append === append && previous.url === url && previous.queryRows === queryRows && previous.config === config &&
      previous.familyQuery === familyQuery && previous.revision === revision;
    const requested = JSON.parse(query);
    const continuing = append && reusable && previous.pagination.page + 1 === requested.page;

    async function load() {
      let rows = continuing ? previous.rows : [];
      let nextPage = continuing || !append ? requested.page : 1;
      let targetPage = requested.page;
      let pagination, aggregates, groupAggregates;
      while (nextPage <= targetPage) {
        const request = { ...requested, page: nextPage };
        const page = queryRows
          ? normalizeRecordPage(await queryRows(request, controller.signal), request, config)
          : await fetchRecordPage(url, JSON.stringify(request), controller.signal, config);
        if (controller.signal.aborted) return;
        if (append && page.pagination.page !== nextPage) {
          rows = [];
          nextPage = 1;
          targetPage = page.pagination.page;
          continue;
        }
        rows = append
          ? Array.from(new Map([...rows, ...page.rows].map((row) => [row[config.rowId], row])).values())
          : page.rows;
        pagination = page.pagination;
        aggregates = page.aggregates;
        groupAggregates = page.groupAggregates;
        if (!append) break;
        targetPage = Math.min(targetPage, pagination.pageCount);
        nextPage++;
      }
      const loaded = {
        ...source, rows, aggregates, groupAggregates,
        pagination: append ? { ...pagination, start: rows.length ? 1 : 0, end: rows.length } : pagination,
      };
      cache.current = loaded;
      setResult({ ...loaded, status: "success", error: null });
    }

    load().catch((error) => {
      if (!controller.signal.aborted) {
        setResult({
          ...source, rows: reusable ? previous.rows : [],
          pagination: reusable ? previous.pagination : null, status: "error",
          error: error instanceof Error ? error.message
            : placeholders.errors.loadRecords(recordLabels(config).subject),
        });
      }
    });
    return () => controller.abort();
  }, [url, queryRows, config, query, familyQuery, revision, attempt, append, placeholders]);

  const current = result?.url === url && result?.queryRows === queryRows && result?.config === config && result?.query === query &&
    result?.revision === revision && result?.attempt === attempt && result?.append === append;
  const related = result?.append === append && result.url === url && result.queryRows === queryRows && result.config === config &&
    result.familyQuery === familyQuery && result.revision === revision;
  return {
    rows: current || related ? result.rows : [],
    pagination: current || related ? result.pagination : null,
    aggregates: current || related ? result.aggregates : undefined,
    groupAggregates: current || related ? result.groupAggregates : undefined,
    status: current ? result.status : "loading",
    error: current ? result.error : null,
    retry,
  };
}
