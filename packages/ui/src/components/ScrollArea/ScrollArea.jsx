"use client";

import { useCallback, useContext, useEffect, useId, useRef } from "react";
import { useLocale } from "@datagrid/core/i18n";
import { observeScrollActivity } from "./scroll-activity.js";
import { useMessages } from "../../locales/use-messages.js";
import { GridDirectionContext } from "../../theme/GridDesign.jsx";
import styles from "./Scrollbar.module.css";

const thumbLength = 50;
const clamp = (value, max) => Math.min(max, Math.max(0, value));

export default function ScrollArea({ children, className = "", viewportRef, inert, ...props }) {
  const messages = useMessages();
  const locale = useLocale();
  const gridDirection = useContext(GridDirectionContext);
  const direction = gridDirection ?? locale.direction;
  const generatedId = useId();
  const id = props.id ?? generatedId;
  const frame = useRef(null);
  const viewport = useRef(null);
  const horizontal = useRef(null);
  const vertical = useRef(null);
  const attachViewport = useCallback((element) => {
    viewport.current = element;
    const cleanup = viewportRef?.(element);
    return () => {
      cleanup?.();
      viewport.current = null;
    };
  }, [viewportRef]);

  useEffect(() => {
    const root = frame.current;
    const element = viewport.current;
    const stopActivity = observeScrollActivity(element);
    let animation;
    const axes = [
      { track: horizontal.current, horizontal: true },
      { track: vertical.current, horizontal: false },
    ];

    function metrics(axis) {
      const horizontal = axis.horizontal;
      const max = Math.max(0, horizontal
        ? element.scrollWidth - element.clientWidth : element.scrollHeight - element.clientHeight);
      const rtl = horizontal && direction === "rtl";
      const position = clamp(horizontal ? element.scrollLeft + (rtl ? max : 0) : element.scrollTop, max);
      const length = horizontal ? axis.track.clientWidth : axis.track.clientHeight;
      return { max, rtl, position, travel: Math.max(0, length - thumbLength) };
    }

    function scrollTo(axis, position) {
      const { max, rtl } = metrics(axis);
      const value = clamp(position, max);
      if (axis.horizontal) element.scrollLeft = value - (rtl ? max : 0);
      else element.scrollTop = value;
    }

    function measure() {
      animation = undefined;
      const overflowX = element.scrollWidth > element.clientWidth;
      const overflowY = element.scrollHeight > element.clientHeight;
      root.dataset.overflowX = String(overflowX);
      root.dataset.overflowY = String(overflowY);
      horizontal.current.hidden = !overflowX;
      vertical.current.hidden = !overflowY;
      for (const axis of axes) {
        const { max, position, travel } = metrics(axis);
        const progress = max ? position / max : 0;
        const thumb = axis.track.firstElementChild;
        thumb.style.transform = axis.horizontal
          ? `translateX(${progress * travel}px)` : `translateY(${progress * travel}px)`;
        thumb.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
      }
    }

    function scheduleMeasure() {
      if (animation === undefined) animation = requestAnimationFrame(measure);
    }

    const removeListeners = axes.map((axis) => {
      const { track } = axis;
      const thumb = track.firstElementChild;
      let drag;
      const coordinate = (event) => axis.horizontal ? event.clientX : event.clientY;

      function start(event) {
        if (event.button !== 0 || !event.isPrimary) return;
        event.preventDefault();
        const current = metrics(axis);
        if (event.target !== thumb) {
          const bounds = track.getBoundingClientRect();
          const offset = coordinate(event) - (axis.horizontal ? bounds.left : bounds.top) - thumbLength / 2;
          scrollTo(axis, current.travel ? offset / current.travel * current.max : 0);
        }
        drag = { pointerId: event.pointerId, coordinate: coordinate(event), position: metrics(axis).position };
        root.dataset.dragging = "true";
        thumb.focus({ preventScroll: true });
        track.setPointerCapture(event.pointerId);
        scheduleMeasure();
      }

      function move(event) {
        if (!drag || event.pointerId !== drag.pointerId) return;
        const { max, travel } = metrics(axis);
        if (travel) scrollTo(axis, drag.position + (coordinate(event) - drag.coordinate) / travel * max);
      }

      function finish(event) {
        if (!drag || event.pointerId !== drag.pointerId) return;
        const pointerId = drag.pointerId;
        drag = null;
        delete root.dataset.dragging;
        if (track.hasPointerCapture(pointerId)) track.releasePointerCapture(pointerId);
      }

      function keyDown(event) {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const { max, rtl, position } = metrics(axis);
        const page = (axis.horizontal ? element.clientWidth : element.clientHeight) * 0.9;
        const keys = {
          Home: rtl ? max : 0,
          End: rtl ? 0 : max,
          PageUp: position - page * (rtl ? -1 : 1),
          PageDown: position + page * (rtl ? -1 : 1),
          ...(axis.horizontal
            ? { ArrowLeft: position - 40, ArrowRight: position + 40 }
            : { ArrowUp: position - 40, ArrowDown: position + 40 }),
        };
        if (!Object.hasOwn(keys, event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        scrollTo(axis, keys[event.key]);
      }

      track.addEventListener("pointerdown", start);
      track.addEventListener("pointermove", move);
      track.addEventListener("pointerup", finish);
      track.addEventListener("pointercancel", finish);
      track.addEventListener("lostpointercapture", finish);
      thumb.addEventListener("keydown", keyDown);
      return () => {
        if (drag && track.hasPointerCapture(drag.pointerId)) track.releasePointerCapture(drag.pointerId);
        track.removeEventListener("pointerdown", start);
        track.removeEventListener("pointermove", move);
        track.removeEventListener("pointerup", finish);
        track.removeEventListener("pointercancel", finish);
        track.removeEventListener("lostpointercapture", finish);
        thumb.removeEventListener("keydown", keyDown);
      };
    });

    const resizeObserver = new ResizeObserver(scheduleMeasure);
    function observeContent() {
      resizeObserver.disconnect();
      resizeObserver.observe(element);
      for (const child of element.children) resizeObserver.observe(child);
      scheduleMeasure();
    }
    const mutationObserver = new MutationObserver(observeContent);
    mutationObserver.observe(element, { childList: true, subtree: true, characterData: true });
    element.addEventListener("scroll", scheduleMeasure, { passive: true });
    observeContent();
    return () => {
      stopActivity?.();
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      element.removeEventListener("scroll", scheduleMeasure);
      removeListeners.forEach((remove) => remove());
      if (animation !== undefined) cancelAnimationFrame(animation);
      delete root.dataset.dragging;
    };
  }, [direction]);

  return (
    <div ref={frame} className={`${styles.frame} ${className}`} inert={inert}>
      <div {...props} id={id} ref={attachViewport} className={styles.viewport} data-scroll-viewport="">
        {children}
      </div>
      {[["vertical", vertical], ["horizontal", horizontal]].map(([orientation, ref]) => (
        <div key={orientation} ref={ref} className={`${styles.track} ${styles[orientation]}`} hidden>
          <div className={styles.thumb} role="scrollbar" tabIndex={0} aria-controls={id}
            aria-orientation={orientation} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}
            aria-label={props["aria-label"]
              ? `${messages.scrollbar[orientation]}: ${props["aria-label"]}` : messages.scrollbar[orientation]} />
        </div>
      ))}
    </div>
  );
}
