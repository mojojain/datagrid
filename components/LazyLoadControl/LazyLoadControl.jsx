"use client";

import { useEffect, useRef } from "react";
import placeholders from "@/config/placeholders";
import styles from "@/components/common/Grid.module.css";

export default function LazyLoadControl({ trigger, scrollRoot, hasMore, loading, disabled, onLoadMore }) {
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
      <button type="button" className={styles.button} disabled={loading || disabled} onClick={onLoadMore}>
        {loading ? placeholders.grid.loadingMore : placeholders.grid.loadMore}
      </button>
    </div>
  );
}
