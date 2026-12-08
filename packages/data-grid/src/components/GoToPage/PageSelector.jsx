"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import { useLocale } from "@datagrid/core/i18n";
import AnchoredPopover from "@datagrid/ui/popover";
import { observeScrollActivity } from "@datagrid/ui/scroll-activity";
import scrollbarStyles from "@datagrid/ui/styles/scrollbar.css";
import styles from "@datagrid/ui/styles/grid.css";
import { useMessages } from "../../locales/use-messages.js";

const optionHeight = 36;
const visibleOptions = 10;
// Keep even million-page menus below browser scroll-height limits.
const maximumScrollHeight = 8_000_000;

function scrollRatio(element, totalHeight, contentHeight) {
  return Math.max(1, (totalHeight - element.clientHeight) / Math.max(1, contentHeight - element.clientHeight));
}

function PageList({ id, page, pageCount, onChoose }) {
  const { locale } = useLocale();
  const labels = useMessages().grid;
  const viewport = useRef(null);
  const activeRef = useRef(page);
  const typed = useRef({ value: "", time: 0 });
  const [active, setActive] = useState(page);
  const totalHeight = pageCount * optionHeight;
  const contentHeight = Math.min(totalHeight, maximumScrollHeight);
  const [scroll, setScroll] = useState(() => {
    const height = Math.min(pageCount, visibleOptions) * optionHeight;
    const ratio = Math.max(1, (totalHeight - height) / Math.max(1, contentHeight - height));
    const top = Math.max(0, Math.min((page - 5) * optionHeight, totalHeight - height)) / ratio;
    return { top, height };
  });
  const ratio = Math.max(1, (totalHeight - scroll.height) / Math.max(1, contentHeight - scroll.height));
  const virtualTop = scroll.top * ratio;
  const start = Math.max(0, Math.floor(virtualTop / optionHeight) - 2);
  const number = new Intl.NumberFormat(locale, { useGrouping: false });
  const reveal = useCallback((value) => {
    const element = viewport.current;
    const ratio = scrollRatio(element, totalHeight, contentHeight);
    const virtualTop = element.scrollTop * ratio;
    const top = (value - 1) * optionHeight;
    if (top < virtualTop) element.scrollTop = top / ratio;
    else if (top + optionHeight > virtualTop + element.clientHeight) {
      element.scrollTop = (top + optionHeight - element.clientHeight) / ratio;
    }
  }, [totalHeight, contentHeight]);
  const measure = useCallback(() => {
    const element = viewport.current;
    setScroll({
      top: Math.max(0, Math.min(element.scrollTop, contentHeight - element.clientHeight)),
      height: element.clientHeight,
    });
  }, [contentHeight]);

  useLayoutEffect(() => {
    const element = viewport.current;
    const cleanupScroll = observeScrollActivity(element);
    element.scrollTop = Math.max(0, Math.min((page - 5) * optionHeight, totalHeight - element.clientHeight)) /
      scrollRatio(element, totalHeight, contentHeight);
    element.focus({ preventScroll: true });
    const observer = typeof ResizeObserver === "undefined" ? null
      : new ResizeObserver(() => {
        reveal(activeRef.current);
        measure();
      });
    observer?.observe(element);
    return () => {
      cleanupScroll?.();
      observer?.disconnect();
    };
  }, [page, reveal, measure, totalHeight, contentHeight]);

  function activate(value) {
    const next = Math.max(1, Math.min(pageCount, value));
    activeRef.current = next;
    setActive(next);
    reveal(next);
  }

  const pages = Array.from({ length: Math.min(pageCount - start, visibleOptions + 4) },
    (_, index) => start + index + 1);
  if (!pages.includes(active)) pages.push(active);

  return (
    <div ref={viewport} role="listbox" aria-label={labels.goToPage} tabIndex={0}
      aria-activedescendant={`${id}-page-${active}`} className={`${styles.pageList} ${scrollbarStyles.scrollArea}`}
      style={{ height: Math.min(pageCount, visibleOptions) * optionHeight }}
      onScroll={measure}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const moves = { ArrowDown: 1, ArrowUp: -1, PageDown: visibleOptions, PageUp: -visibleOptions };
        if (Object.hasOwn(moves, event.key)) {
          event.preventDefault();
          activate(active + moves[event.key]);
        } else if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          activate(event.key === "Home" ? 1 : pageCount);
        } else if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onChoose(active);
        } else if (/^[0-9٠-٩۰-۹]$/.test(event.key)) {
          event.preventDefault();
          const now = Date.now();
          const digit = "0123456789٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹".indexOf(event.key) % 10;
          const value = `${now - typed.current.time < 1000 ? typed.current.value : ""}${digit}`;
          typed.current = { value, time: now };
          if (Number(value) >= 1 && Number(value) <= pageCount) activate(Number(value));
        }
      }}>
      <div className={styles.pageListContent} style={{ height: contentHeight }}>
        {pages.map((value) => (
          <div key={value} id={`${id}-page-${value}`} role="option"
            aria-selected={value === page} aria-posinset={value} aria-setsize={pageCount}
            className={styles.pageOption} data-active={value === active || undefined}
            style={{ top: scroll.top + (value - 1) * optionHeight - virtualTop }}
            onMouseDown={(event) => event.preventDefault()} onClick={() => onChoose(value)}>
            {number.format(value)}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PageSelector({ page, pageCount, disabled, onGo }) {
  const placeholders = useMessages();
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  const labels = placeholders.grid;
  const number = new Intl.NumberFormat(locale, { useGrouping: false });

  function choose(value) {
    if (value !== page) onGo(value);
    close();
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <button ref={trigger} type="button" className={`${styles.button} ${styles.pageSelector}`}
        aria-label={labels.goToNumber(number.format(page))} title={labels.goToPage}
        disabled={disabled || pageCount <= 1} aria-haspopup="dialog" aria-expanded={open}
        aria-controls={open ? id : undefined}
        style={{ minWidth: Math.max(44, String(pageCount).length * 9 + 20) }}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          }
        }}>
        {number.format(page)}
      </button>
      {open && !disabled && pageCount > 1 && (
        <AnchoredPopover id={id} label={labels.goToPage} triggerRef={trigger} onClose={close}
          align="end" className={styles.pagePopover}>
          <PageList key={`${page}:${pageCount}`} id={id} page={page} pageCount={pageCount} onChoose={choose} />
        </AnchoredPopover>
      )}
    </>
  );
}
