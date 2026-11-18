"use client";

import { useEffect, useReducer, useState } from "react";
import { fetchEmployees } from "./records-api";

export function useRecords(url) {
  const [attempt, retry] = useReducer((value) => value + 1, 0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    fetchEmployees(url, controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) {
          setResult({ url, attempt, status: "success", rows, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({
            url,
            attempt,
            status: "error",
            rows: [],
            error: error instanceof Error ? error.message : "Unable to load employees.",
          });
        }
      });

    return () => controller.abort();
  }, [url, attempt]);

  // A changed URL or retry is loading immediately, without showing stale data.
  const current = result?.url === url && result?.attempt === attempt;
  return {
    rows: current ? result.rows : [],
    status: current ? result.status : "loading",
    error: current ? result.error : null,
    retry,
  };
}
