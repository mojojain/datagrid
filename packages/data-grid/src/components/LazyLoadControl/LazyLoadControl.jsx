"use client";

import { useEffect, useRef } from "react";
import { useMessages } from "../../locales/use-messages.js";
import styles from "@datagrid/ui/styles/grid.css";

export default function LazyLoadControl({
  trigger, scrollRoot, hasMore, loading, disabled, onLoadMore, onManualLoadMore = onLoadMore,
}) {
  const placeholders = useMessages();
  const sentinel = useRef(null);

  useEffect(() => {
    if (trigger !== "scroll" || !hasMore || loading || disabled || typeof IntersectionObserver === "undefined") return;
    let requested = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !requested) {
        requested = true;
        onLoadMore();
      }
    }, { root: scrollRoot.current, rootMargin: "0px 0px 120px 0px" });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [trigger, scrollRoot, hasMore, loading, disabled, onLoadMore]);

  if (!hasMore) return null;
  return (
    <div className={styles.lazyControls}>
      <div ref={sentinel} className={styles.lazySentinel} aria-hidden="true" />
      <button type="button" className={styles.button} disabled={loading || disabled} onClick={onManualLoadMore}>
        {loading ? placeholders.grid.loadingMore : placeholders.grid.loadMore}
      </button>
    </div>
  );
}
