"use client";

import { useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { useLocale } from "@datagrid/core/i18n";
import { getLanguage } from "@datagrid/core/locales";
import { getMessages } from "../locales/index.js";
import { useMessages } from "../locales/use-messages.js";
import { GridDirectionContext } from "@datagrid/ui/theme";
import { ChevronLeftIcon, ChevronRightIcon } from "@datagrid/ui/icons";
import { chartTypes, readChartSettings } from "../data/chart-data.js";
import styles from "./GridCharts.module.css";

function validFirst(choices) {
  return [...choices.filter((choice) => !choice.reason), ...choices.filter((choice) => choice.reason)];
}

export function getChartChoices(data, category, locale, settings) {
  const labels = getMessages(locale).charts;
  const config = readChartSettings(settings, locale);
  const values = data.groups.flatMap((group) => group.values.filter((value) => value !== null));
  const negative = values.some((value) => value < 0);
  const reason = (type) => {
    if (!config.allowedAggregations.includes(data.aggregation)) return labels.invalidOptions;
    if (data.groups.length > config.limits.maxCategories) return labels.tooManyCategories(config.limits.maxCategories);
    if (data.series.length > config.limits.maxSeries) return labels.invalidFields(config.limits.maxSeries);
    if (data.mode === "sets") {
      if (type !== "venn") return labels.needsCategoryData;
      if (!Array.isArray(data.setFields) || data.setFields.length < 2 || data.setFields.length > 3 ||
          data.setFields.length > config.limits.maxSeries) return labels.needsSetFields;
      return data.groups.some((group) => group.mask > 0 && group.values[0] > 0) ? null : labels.noSetMembers;
    }
    if (type === "venn") return labels.needsSetMode;
    if (!values.length) return labels.noValues;
    if (type === "line" || type === "area") return data.groups.some((group, index) => index > 0 &&
      group.values.some((value, seriesIndex) => value !== null && data.groups[index - 1].values[seriesIndex] !== null))
      ? null : labels.needsCategories;
    if (type === "scatter" || type === "quadrant") {
      if (data.series.length !== 2) return labels.needsTwoFields;
      return data.groups.filter((group) => group.values.every((value) => value !== null)).length < 2
        ? labels.needsPairs : null;
    }
    if (type === "bubble") {
      if (data.series.length !== 3) return labels.needsThreeFields;
      if (data.groups.some((group) => group.values[2] !== null && group.values[2] < 0)) return labels.bubbleSize;
      return data.groups.filter((group) => group.values.every((value) => value !== null) && group.values[2] > 0).length < 2
        ? labels.needsTriples : null;
    }
    if (type === "radar") {
      if (data.groups.length < 3 || data.groups.length > 12) return labels.radarAxes;
      if (data.series.length > 6) return labels.radarSeries;
      if (data.groups.some((group) => group.values.includes(null))) return labels.needsComplete;
      return negative || !values.some((value) => value > 0) ? labels.needsPositive : null;
    }
    if (type === "heatmap") return data.series.length < 2 || data.groups.length < 2 ? labels.heatmapDimensions : null;
    if (type === "slope") {
      if (data.series.length !== 2) return labels.needsTwoFields;
      const pairs = data.groups.filter((group) => group.values.every((value) => value !== null));
      if (!pairs.length) return labels.needsSlopePairs;
      return pairs.some((group) => !Number.isFinite(group.values[1] - group.values[0])) ? labels.overflow : null;
    }
    if (type === "nightingale") {
      if (data.series.length !== 1) return labels.needsOneField;
      if (data.groups.some((group) => group.values[0] === null)) return labels.needsComplete;
      if (negative || !values.some((value) => value > 0)) return labels.needsPositive;
      return data.groups.length > 24 ? labels.nightingaleLimit : null;
    }
    if (type === "waterfall") {
      if (data.series.length !== 1) return labels.needsOneField;
      if (data.aggregation === "avg") return labels.needsAdditive;
      if (data.groups.length < 2) return labels.waterfallCategories;
      if (data.groups.some((group) => group.values[0] === null)) return labels.needsComplete;
      let total = 0;
      for (const group of data.groups) {
        total += group.values[0];
        if (!Number.isFinite(total)) return labels.overflow;
      }
      return null;
    }
    if (type === "stackedBar") {
      if (data.series.length < 2) return labels.needsMultipleFields;
      if (data.aggregation !== "sum") return labels.needsSum;
      if (negative) return labels.needsPositive;
      return data.groups.some((group) => !Number.isFinite(group.values.reduce((total, value) => total + (value ?? 0), 0)))
        ? labels.overflow : null;
    }
    if (type === "pie" || type === "donut") {
      if (data.series.length !== 1) return labels.needsOneField;
      if (data.aggregation === "avg") return labels.needsAdditive;
      if (negative || !values.some((value) => value > 0)) return labels.needsPositive;
      return data.groups.length > 12 ? labels.compositionLimit : null;
    }
    return null;
  };
  const choices = chartTypes.filter((type) => config.allowedTypes.includes(type))
    .map((type) => ({ type, reason: reason(type) }));
  const supports = (type) => choices.some((choice) => choice.type === type && !choice.reason);
  let recommended = "bar";
  if (category?.type === "date" && supports("line")) recommended = "line";
  else if (data.groups.some((group) => group.label.length > 18)) recommended = "horizontalBar";
  else if (data.series.length > 1 && supports("stackedBar")) recommended = "stackedBar";
  else if (data.groups.length <= 6 && supports("donut")) recommended = "donut";
  recommended = [config.defaultType, recommended, ...config.allowedTypes].find(supports);
  return validFirst(choices.map((choice) => ({ ...choice, recommended: choice.type === recommended && !choice.reason })));
}

function Thumbnail({ type }) {
  return (
    <svg viewBox="0 0 160 88" aria-hidden="true" focusable="false">
      {type === "pie" || type === "donut" ? <>
        <circle cx="80" cy="44" r="28" fill={type === "pie" ? "currentColor" : "none"}
          stroke="currentColor" strokeWidth={type === "donut" ? 13 : 0} opacity=".16" />
        {type === "donut"
          ? <circle cx="80" cy="44" r="28" fill="none" stroke="currentColor" strokeWidth="13"
            strokeDasharray="118 176" transform="rotate(-90 80 44)" />
          : <path d="M80 44V16a28 28 0 1 1-28 28Z" fill="currentColor" />}
      </> : <>
        {!["radar", "heatmap", "venn", "nightingale"].includes(type) && <path d="M15 12v62h132" fill="none" stroke="currentColor" opacity=".16" />}
        {type === "venn" && <>
          <circle cx="65" cy="40" r="24" fill="currentColor" fillOpacity=".15" stroke="currentColor" />
          <circle cx="95" cy="40" r="24" fill="currentColor" fillOpacity=".25" stroke="currentColor" />
          <circle cx="80" cy="59" r="24" fill="currentColor" fillOpacity=".1" stroke="currentColor" />
        </>}
        {type === "quadrant" && <>
          <path d="M80 12v62M15 43h132" fill="none" stroke="currentColor" strokeDasharray="3 3" opacity=".45" />
          {[[35, 54], [56, 32], [97, 52], [120, 25]].map(([x, y], index) =>
            <circle key={index} cx={x} cy={y} r="5" fill="currentColor" />)}
        </>}
        {type === "slope" && [25, 45, 65].map((y, index) => <g key={y} stroke="currentColor" fill="currentColor">
          <line x1="30" x2="130" y1={y} y2={[57, 22, 38][index]} strokeWidth="2" opacity=".65" />
          <circle cx="30" cy={y} r="3" /><circle cx="130" cy={[57, 22, 38][index]} r="3" />
        </g>)}
        {type === "nightingale" && [26, 34, 20, 30, 17, 24].map((radius, index) => {
          const start = index * Math.PI / 3 - Math.PI / 2;
          const end = start + Math.PI / 3;
          return <path key={index} d={`M80,44L${80 + Math.cos(start) * radius},${44 + Math.sin(start) * radius}A${radius},${radius} 0 0,1 ${80 + Math.cos(end) * radius},${44 + Math.sin(end) * radius}Z`}
            fill="currentColor" fillOpacity={.3 + index * .1} stroke="var(--surface)" />;
        })}
        {type === "radar" && <>
          <path d="m80 10 32 19v34L80 81 48 63V29Zm0 15 19 11v20L80 67 61 56V36Z"
            fill="none" stroke="currentColor" opacity=".2" />
          <path d="m80 18 21 22 5 19-26 13-27-15 10-20Z" fill="currentColor" fillOpacity=".15" stroke="currentColor" strokeWidth="2.5" />
        </>}
        {type === "heatmap" && Array.from({ length: 15 }, (_, index) => <rect key={index}
          x={25 + index % 5 * 23} y={17 + Math.floor(index / 5) * 19} width="19" height="15" rx="3"
          fill="currentColor" opacity={.15 + (index * 7 % 11) * .075} />)}
        {type === "waterfall" && <>
          <path d="M39 54h17m15-14h14m14 7h14" fill="none" stroke="currentColor" opacity=".3" strokeDasharray="3 3" />
          {[[24, 54, 18], [49, 40, 14], [74, 40, 7], [99, 22, 25], [124, 22, 51]].map(([x, y, height], index) =>
            <rect key={index} x={x} y={y} width="15" height={height} rx="2" fill="currentColor" opacity={index === 2 ? .35 : .85} />)}
        </>}
        {type === "bar" && [28, 48, 36, 58, 44].map((height, index) =>
          <rect key={index} x={26 + index * 23} y={73 - height} width="14" height={height} rx="3" fill="currentColor" opacity={.5 + index * .1} />)}
        {type === "horizontalBar" && [82, 112, 62, 96].map((width, index) =>
          <rect key={index} x="20" y={16 + index * 15} width={width} height="9" rx="3" fill="currentColor" opacity={.5 + index * .15} />)}
        {type === "stackedBar" && [30, 48, 36, 57, 43].map((height, index) => <g key={index}>
          <rect x={26 + index * 23} y={73 - height} width="14" height={height} rx="3" fill="currentColor" opacity=".27" />
          <rect x={26 + index * 23} y={73 - height * .55} width="14" height={height * .55} rx="2" fill="currentColor" />
        </g>)}
        {(type === "line" || type === "area") && <>
          {type === "area" && <path d="M20 60 45 38 71 49 98 21 140 30V73H20Z" fill="currentColor" opacity=".16" />}
          <path d="M20 60 45 38 71 49 98 21 140 30" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {[[20, 60], [45, 38], [71, 49], [98, 21], [140, 30]].map(([x, y], index) =>
            <circle key={index} cx={x} cy={y} r="3" fill="currentColor" />)}
        </>}
        {(type === "scatter" || type === "bubble") && [[28, 58], [49, 45], [61, 58], [83, 34], [99, 44], [114, 22], [135, 32]].map(([x, y], index) =>
          <circle key={index} cx={x} cy={y} r={type === "bubble" ? 5 + index % 4 * 2 : index % 2 ? 5 : 4}
            fill="currentColor" opacity={index % 2 ? .8 : .3} />)}
      </>}
    </svg>
  );
}

export default function ChartTypePicker({ choices, value, onChange, locale }) {
  const placeholders = useMessages(locale);
  const inherited = useLocale();
  const labels = placeholders.charts;
  const orderedChoices = validFirst(choices);
  const orderKey = JSON.stringify(orderedChoices.map(({ type, reason }) => [type, Boolean(reason)]));
  const id = useId();
  const gridDirection = useContext(GridDirectionContext);
  const direction = locale ? getLanguage(locale) === "ar" ? "rtl" : "ltr" : gridDirection ?? inherited.direction;
  const scroller = useRef(null);
  const [navigation, setNavigation] = useState({ previous: false, next: false });
  const measure = useCallback(() => {
    const element = scroller.current;
    const offset = Math.abs(element.scrollLeft);
    const previous = offset > 1;
    const next = offset < element.scrollWidth - element.clientWidth - 1;
    setNavigation((current) => current.previous === previous && current.next === next ? current : { previous, next });
  }, []);

  useEffect(() => {
    const element = scroller.current;
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    window.addEventListener("resize", measure);
    const frame = window.requestAnimationFrame(measure);
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure, direction, orderKey]);

  useEffect(() => {
    const element = scroller.current;
    const selected = element.querySelector('[aria-pressed="true"]:not(:disabled)');
    if (selected) {
      selected.focus({ preventScroll: true });
      const bounds = element.getBoundingClientRect();
      const card = selected.getBoundingClientRect();
      const delta = card.left < bounds.left + 4 ? card.left - bounds.left - 4
        : card.right > bounds.right - 4 ? card.right - bounds.right + 4 : 0;
      if (delta) element.scrollBy({ left: delta, behavior: "instant" });
    } else element.scrollTo({ left: 0, behavior: "instant" });
  }, [value, direction, orderKey]);

  function move(step) {
    const element = scroller.current;
    element.scrollBy({
      left: step * Math.max(78, Math.floor((element.clientWidth - 8) / 78) * 78) * (direction === "rtl" ? -1 : 1),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <div className={styles.carousel} lang={locale ?? inherited.locale} dir={direction}>
      <button type="button" className={styles.carouselArrow} aria-label={labels.previousCharts}
        title={labels.previousCharts} disabled={!navigation.previous} onClick={() => move(-1)}>
        {direction === "rtl" ? <ChevronRightIcon /> : <ChevronLeftIcon />}
      </button>
      <div ref={scroller} className={styles.chartCards} role="group" aria-label={labels.chooseChart}
        tabIndex={0} onScroll={measure}>
      {orderedChoices.map(({ type, reason, recommended }) => (
        <button key={type} type="button" className={styles.chartCard} disabled={Boolean(reason)}
          aria-label={labels.types[type]} aria-describedby={`${id}-${type}`} aria-pressed={value === type}
          title={`${labels.types[type]} / ${reason ?? (recommended ? labels.recommended : labels.chartDescriptions[type])}`}
          onClick={() => onChange(type)}>
          <span className={styles.thumbnail}><Thumbnail type={type} /></span>
          <span className={styles.cardName}>{labels.types[type]}</span>
          {recommended && <i className={styles.recommendedDot} aria-hidden="true" />}
          <span id={`${id}-${type}`} className={styles.cardReason}>
            {reason ?? (recommended ? labels.recommended : labels.supported)}
          </span>
        </button>
      ))}
      </div>
      <button type="button" className={styles.carouselArrow} aria-label={labels.nextCharts}
        title={labels.nextCharts} disabled={!navigation.next} onClick={() => move(1)}>
        {direction === "rtl" ? <ChevronLeftIcon /> : <ChevronRightIcon />}
      </button>
    </div>
  );
}
