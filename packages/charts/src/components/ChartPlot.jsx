import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { useMessages } from "../locales/use-messages.js";
import styles from "./GridCharts.module.css";

export const colors = Array.from({ length: 12 }, (_, index) => `var(--chart-${index})`);
export const shortLabel = (label) => label.length > 18 ? `${label.slice(0, 17)}...` : label;
const InteractionContext = createContext(null);

function screenAnchor(node, anchor) {
  const matrix = node.ownerSVGElement?.getScreenCTM?.();
  if (matrix && anchor && typeof DOMPoint !== "undefined") return new DOMPoint(...anchor).matrixTransform(matrix);
  const bounds = node.getBoundingClientRect();
  return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
}

export function scale(values, start, end) {
  const magnitude = Math.max(1, ...values.map(Math.abs));
  const minimum = Math.min(0, ...values.map((value) => value / magnitude));
  const maximum = Math.max(0, ...values.map((value) => value / magnitude));
  const span = maximum - minimum || 1;
  return {
    minimum: minimum * magnitude,
    maximum: (maximum === minimum ? minimum + span : maximum) * magnitude,
    position: (value) => start + ((value / magnitude - minimum) / span) * (end - start),
    ticks: Array.from({ length: 5 }, (_, index) => ({
      value: (minimum + span * index / 4) * magnitude,
      position: start + index / 4 * (end - start),
    })),
  };
}

export function tickLabel(value, locale) {
  return new Intl.NumberFormat(locale, {
    notation: Math.abs(value) >= 1e15 || value !== 0 && Math.abs(value) < .001 ? "scientific" : "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

export function ChartMark({ label, details = [], anchor, children }) {
  const context = useContext(InteractionContext);
  const id = useId();
  if (!context) throw new Error("ChartMark requires an interactive Plot.");
  const info = (node) => ({ id, label, details, anchor, node });
  return (
    <g role="button" tabIndex={-1} data-chart-mark={id}
      data-chart-x={anchor?.[0]} data-chart-y={anchor?.[1]} className={styles.interactiveMark}
      aria-label={[label, ...details].join(". ")} aria-pressed={context.selectedId === id}
      aria-describedby={context.activeId === id ? context.tooltipId : undefined}
      data-dimmed={Boolean(context.activeId && context.activeId !== id) || undefined}
      data-highlighted={context.activeId === id || undefined}
      onPointerEnter={(event) => context.hover(info(event.currentTarget))}
      onPointerLeave={context.leave}
      onFocus={(event) => context.hover(info(event.currentTarget))}
      onBlur={context.leave}
      onClick={(event) => {
        event.stopPropagation();
        event.currentTarget.focus({ preventScroll: true });
        context.select(info(event.currentTarget));
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          context.select(info(event.currentTarget));
        }
      }}>
      {children}
    </g>
  );
}

export default function Plot({ width, height, title, children, interactive = false, data }) {
  const placeholders = useMessages();
  const id = useId();
  const root = useRef(null);
  const tooltip = useRef(null);
  const [inputMethod, setInputMethod] = useState("keyboard");
  const [interaction, setInteraction] = useState({ source: data, hover: null, selected: null });
  if (interaction.source !== data) setInteraction({ source: data, hover: null, selected: null });
  const current = interaction.source === data ? interaction : { hover: null, selected: null };
  const active = current.hover ?? current.selected;

  const position = useCallback((info) => {
    const element = root.current;
    const bounds = element.getBoundingClientRect();
    const point = screenAnchor(info.node, info.anchor);
    const size = Math.max(1, Math.min(280, element.clientWidth - 16));
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    return {
      ...info, size,
      left: element.scrollLeft + clamp(point.x - bounds.left + 12, 8, element.clientWidth - size - 8),
      top: element.scrollTop + clamp(point.y - bounds.top - 100, 8, element.clientHeight - 148),
    };
  }, []);

  const reposition = useCallback((info) => {
    const next = position(info);
    setInteraction((previous) => {
      const current = previous.hover ?? previous.selected;
      if (!current || current.id !== info.id || current.node !== info.node ||
          current.left === next.left && current.top === next.top && current.size === next.size) return previous;
      return previous.hover ? { ...previous, hover: next } : { ...previous, selected: next };
    });
  }, [position]);

  useEffect(() => {
    if (!interactive || !active) return;
    const update = () => reposition(active);
    const observer = new ResizeObserver(update);
    observer.observe(root.current);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [active, interactive, reposition]);

  function hover(info) {
    const next = position(info);
    setInteraction((previous) => ({ ...previous, hover: next }));
  }

  function leave(event) {
    if (event.relatedTarget instanceof Node && tooltip.current?.contains(event.relatedTarget)) return;
    setInteraction((previous) => ({ ...previous, hover: null }));
  }

  function select(info) {
    const next = position(info);
    setInteraction((previous) => ({
      ...previous, selected: previous.selected?.id === info.id ? null : next,
    }));
  }

  function clear() {
    setInteraction((previous) => ({ ...previous, hover: null, selected: null }));
  }

  function keyDown(event) {
    if (!interactive || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key !== "Escape" && event.target.closest("[data-chart-tooltip]")) return;
    if (event.key === "Escape" && active) {
      event.preventDefault();
      event.stopPropagation();
      clear();
      return;
    }
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    const points = Array.from(root.current.querySelectorAll("[data-chart-mark]"));
    if (!points.length) return;
    event.preventDefault();
    event.stopPropagation();
    const index = points.indexOf(document.activeElement);
    const step = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
    const next = event.key === "Home" ? 0 : event.key === "End" ? points.length - 1
      : index < 0 ? step > 0 ? 0 : points.length - 1 : (index + step + points.length) % points.length;
    points[next].focus({ preventScroll: true });
    const bounds = root.current.getBoundingClientRect();
    const coordinates = [Number(points[next].dataset.chartX), Number(points[next].dataset.chartY)];
    const point = screenAnchor(points[next], coordinates.every(Number.isFinite) ? coordinates : undefined);
    const mark = { left: point.x - 12, right: point.x + 12, top: point.y - 12, bottom: point.y + 12 };
    root.current.scrollBy({
      left: mark.left < bounds.left ? mark.left - bounds.left : Math.max(0, mark.right - bounds.right),
      top: mark.top < bounds.top ? mark.top - bounds.top : Math.max(0, mark.bottom - bounds.bottom),
      behavior: "instant",
    });
  }

  return <div ref={root} className={styles.plot} data-scrollable={width > 800 || height > 500}
    data-input-method={inputMethod}
    onPointerDownCapture={interactive ? () => setInputMethod("pointer") : undefined}
    onKeyDownCapture={interactive ? () => setInputMethod("keyboard") : undefined}
    onKeyDown={keyDown}
    onClick={interactive ? (event) => {
      if (!event.target.closest("[data-chart-mark], [data-chart-tooltip]")) clear();
    } : undefined}
    onScroll={interactive ? () => {
      if (active) reposition(active);
    } : undefined}>
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role={interactive ? "group" : "img"}
      aria-label={title} aria-describedby={interactive ? `${id}-instructions` : undefined}
      tabIndex={interactive ? 0 : undefined} direction="ltr">
      <title>{title}</title><desc id={`${id}-instructions`}>
        {placeholders.charts.dataDescription}{interactive ? ` ${placeholders.charts.interactionHint}` : ""}
      </desc>
      <InteractionContext.Provider value={interactive ? {
        activeId: active?.id, selectedId: current.selected?.id, tooltipId: `${id}-tooltip`, hover, leave, select,
      } : null}>{children}</InteractionContext.Provider>
    </svg>
    {interactive && active && (
      <div ref={tooltip} id={`${id}-tooltip`} role="tooltip" data-chart-tooltip=""
        className={styles.plotTooltip} onPointerLeave={leave}
        style={{ left: active.left, top: active.top, width: active.size }}>
        <strong>{active.label}</strong>
        {active.details.map((detail, index) => <span key={index}>{detail}</span>)}
      </div>
    )}
  </div>;
}
