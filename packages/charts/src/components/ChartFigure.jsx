"use client";

import { useId } from "react";
import { LocaleProvider, useLocale } from "@datagrid/core/i18n";
import { useMessages } from "../locales/use-messages.js";
import styles from "./GridCharts.module.css";
import Plot, { ChartMark, colors, shortLabel, scale, tickLabel } from "./ChartPlot.jsx";
import { HeatmapPlot, RadarPlot, WaterfallPlot } from "./AdditionalChartPlots.jsx";
import { NightingalePlot, QuadrantPlot, SlopePlot, VennPlot } from "./ExtendedChartPlots.jsx";
import { chartSetLabel } from "../data/chart-data.js";

const pointString = (points) => points.map(([x, y]) => `${x},${y}`).join(" L");

function CartesianPlot({ data, type, title, series, number, locale }) {
  const gradient = useId();
  const horizontal = type === "horizontalBar";
  const stacked = type === "stackedBar";
  const width = horizontal ? 760 : Math.max(720, Math.min(3000, data.groups.length * (stacked ? 56 : Math.max(50, series.length * 16))));
  const height = horizontal ? Math.max(360, Math.min(3600, data.groups.length * Math.max(34, series.length * 14)) + 64) : 380;
  const left = horizontal ? 154 : 74, top = 28, right = width - 28, bottom = height - (horizontal ? 48 : 86);
  const values = stacked ? data.groups.map((group) => group.values.reduce((total, value) => total + (value ?? 0), 0))
    : data.groups.flatMap((group) => group.values.filter((value) => value !== null));
  const axis = scale(values, horizontal ? left : bottom, horizontal ? right : top);
  const slot = (horizontal ? bottom - top : right - left) / data.groups.length;
  const zero = axis.position(0);

  return <Plot key={type} width={width} height={height} title={title} interactive data={data}>
    <defs>{data.series.map((id, index) => <linearGradient key={id} id={`${gradient}-${index}`} x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stopColor={colors[index]} stopOpacity=".3" />
      <stop offset="100%" stopColor={colors[index]} stopOpacity=".035" />
    </linearGradient>)}</defs>
    {axis.ticks.map((tick, index) => <g key={index}>
      <line x1={horizontal ? tick.position : left} x2={horizontal ? tick.position : right}
        y1={horizontal ? top : tick.position} y2={horizontal ? bottom : tick.position} className={styles.gridLine} />
      <text x={horizontal ? tick.position : left - 12} y={horizontal ? bottom + 24 : tick.position + 4}
        textAnchor={horizontal ? "middle" : "end"} className={styles.axis}>{tickLabel(tick.value, locale)}</text>
    </g>)}
    <line x1={horizontal ? zero : left} x2={horizontal ? zero : right}
      y1={horizontal ? top : zero} y2={horizontal ? bottom : zero} className={styles.baseline} />
    {data.groups.map((group, index) => <text key={index}
      transform={horizontal ? `translate(${left - 14},${top + slot * (index + .5) + 4})`
        : `translate(${left + slot * (index + .5)},${bottom + 24}) rotate(-28)`}
      textAnchor="end" className={styles.axis}><title>{group.label}</title>{shortLabel(group.label)}</text>)}
    {stacked ? data.groups.map((group, groupIndex) => {
      let total = 0;
      return <g key={groupIndex}>{group.values.map((value, seriesIndex) => {
        if (value === null) return null;
        const start = total;
        total += value;
        const x = left + slot * (groupIndex + .15);
        const y = axis.position(total);
        const size = Math.abs(axis.position(start) - y);
        return <ChartMark key={seriesIndex} label={group.label}
          details={[`${series[seriesIndex]}: ${number.format(value)}`]}
          anchor={[x + slot * .35, y + size / 2]}>
          <rect x={x} y={y} width={slot * .7} height={size}
            rx="2" fill={colors[seriesIndex]} className={styles.mark} />
        </ChartMark>;
      })}</g>;
    }) : data.series.map((id, seriesIndex) => {
      const segments = [];
      let segment = [];
      data.groups.forEach((group, index) => {
        const value = group.values[seriesIndex];
        if (value === null) {
          if (segment.length) segments.push(segment);
          segment = [];
        } else segment.push([left + slot * (index + .5), axis.position(value)]);
      });
      if (segment.length) segments.push(segment);
      return <g key={id} fill={colors[seriesIndex]}>
        {type === "area" && segments.map((points, index) => <path key={index}
          d={`M${points[0][0]},${zero} L${pointString(points)} L${points.at(-1)[0]},${zero} Z`}
          fill={`url(#${gradient}-${seriesIndex})`} />)}
        {(type === "line" || type === "area") && <path
          d={segments.map((points) => `M${pointString(points)}`).join(" ")} fill="none"
          stroke={colors[seriesIndex]} strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" />}
        {data.groups.map((group, index) => {
          const value = group.values[seriesIndex];
          if (value === null) return null;
          const details = [`${series[seriesIndex]}: ${number.format(value)}`];
          if (type === "line" || type === "area") {
            const x = left + slot * (index + .5), y = axis.position(value);
            return <ChartMark key={index} label={group.label} details={details} anchor={[x, y]}>
              <circle cx={x} cy={y} r="12" fill="transparent" />
              <circle cx={x} cy={y} r="4" stroke="var(--surface)" strokeWidth="2"
                className={styles.mark} />
            </ChartMark>;
          }
          const thickness = Math.max(.5, slot * .72 / series.length - 2);
          const offset = slot * .14 + seriesIndex * slot * .72 / series.length;
          const size = Math.abs(axis.position(value) - zero);
          const x = horizontal ? Math.min(axis.position(value), zero) : left + slot * index + offset;
          const y = horizontal ? top + slot * index + offset : Math.min(axis.position(value), zero);
          const markWidth = horizontal ? size : thickness, markHeight = horizontal ? thickness : size;
          const band = Math.max(.5, slot * .72 / series.length - .5);
          const hitWidth = horizontal ? Math.max(8, markWidth) : band;
          const hitHeight = horizontal ? band : Math.max(8, markHeight);
          return <ChartMark key={index} label={group.label} details={details}
            anchor={[x + markWidth / 2, y + markHeight / 2]}>
            <rect x={horizontal ? markWidth ? x : x - 4 : x - (hitWidth - markWidth) / 2}
              y={horizontal ? y - (hitHeight - markHeight) / 2 : markHeight ? y : y - 4}
              width={hitWidth} height={hitHeight} fill="transparent" />
            <rect x={x} y={y} width={markWidth} height={markHeight}
              rx={Math.min(5, thickness / 3, size / 2)} className={styles.mark} />
          </ChartMark>;
        })}
      </g>;
    })}
  </Plot>;
}

function ScatterPlot({ data, type, title, series, number, locale }) {
  const bubble = type === "bubble";
  const pairs = data.groups.filter((group) => group.values.every((value) => value !== null) && (!bubble || group.values[2] > 0));
  const width = 760, height = 400, left = 80, right = 724, top = 28, bottom = 326;
  const inset = bubble ? 26 : 0;
  const x = scale(pairs.map((group) => group.values[0]), left + inset, right - inset);
  const y = scale(pairs.map((group) => group.values[1]), bottom - inset, top + inset);
  const maximumSize = bubble ? Math.max(...pairs.map((group) => group.values[2])) : 1;
  return <Plot key={type} width={width} height={height} title={title} interactive data={data}>
    {x.ticks.map((tick, index) => <g key={index}>
      <line x1={tick.position} x2={tick.position} y1={top} y2={bottom} className={styles.gridLine} />
      <text x={tick.position} y={bottom + 22} textAnchor="middle" className={styles.axis}>{tickLabel(tick.value, locale)}</text>
    </g>)}
    {y.ticks.map((tick, index) => <g key={index}>
      <line x1={left} x2={right} y1={tick.position} y2={tick.position} className={styles.gridLine} />
      <text x={left - 12} y={tick.position + 4} textAnchor="end" className={styles.axis}>{tickLabel(tick.value, locale)}</text>
    </g>)}
    <text x={(left + right) / 2} y={height - 20} textAnchor="middle" className={styles.axisTitle}>{series[0]}</text>
    <text transform={`translate(18,${(top + bottom) / 2}) rotate(-90)`} textAnchor="middle" className={styles.axisTitle}>{series[1]}</text>
    {pairs.map((group, index) => {
      const details = group.values.map((value, field) => `${series[field]}: ${number.format(value)}`);
      const circle = <circle cx={x.position(group.values[0])} cy={y.position(group.values[1])}
        r={bubble ? Math.sqrt(group.values[2] / maximumSize) * 24 : 6}
        fill={colors[0]} fillOpacity={bubble ? ".55" : ".8"} stroke="var(--surface)" strokeWidth="2"
        className={styles.mark} />;
      return <ChartMark key={index} label={group.label} details={details}
        anchor={[x.position(group.values[0]), y.position(group.values[1])]}>
        <circle cx={x.position(group.values[0])} cy={y.position(group.values[1])}
          r={bubble ? Math.max(12, Math.sqrt(group.values[2] / maximumSize) * 24) : 12} fill="transparent" />
        {circle}
      </ChartMark>;
    })}
  </Plot>;
}

function CompositionPlot({ data, type, title, number, percent }) {
  const placeholders = useMessages();
  const magnitude = Math.max(1, ...data.groups.map((group) => group.values[0] ?? 0));
  const total = data.groups.reduce((sum, group) => sum + (group.values[0] ?? 0) / magnitude, 0);
  const outer = 142, inner = type === "donut" ? 97 : 0;
  let angle = -Math.PI / 2;
  const point = (radius, radians) => `${360 + radius * Math.cos(radians)},${180 + radius * Math.sin(radians)}`;
  return <Plot key={type} width={720} height={360} title={title} interactive data={data}>
    {data.groups.map((group, index) => {
      const value = group.values[0] ?? 0;
      if (value <= 0) return null;
      const fraction = (value / magnitude) / total;
      const start = angle;
      angle += fraction * Math.PI * 2;
      const details = [`${number.format(value)} (${percent.format(fraction)})`];
      const middle = (start + angle) / 2, radius = (outer + inner) / 2;
      const anchor = [360 + radius * Math.cos(middle), 180 + radius * Math.sin(middle)];
      if (fraction === 1) return <ChartMark key={index} label={group.label} details={details} anchor={anchor}>
        <circle cx="360" cy="180" r={inner ? (outer + inner) / 2 : outer}
          fill={inner ? "none" : colors[index]} stroke={inner ? colors[index] : "none"} strokeWidth={outer - inner} />
      </ChartMark>;
      const path = inner
        ? `M${point(outer, start)} A${outer},${outer} 0 ${fraction > .5 ? 1 : 0},1 ${point(outer, angle)} L${point(inner, angle)} A${inner},${inner} 0 ${fraction > .5 ? 1 : 0},0 ${point(inner, start)} Z`
        : `M360,180 L${point(outer, start)} A${outer},${outer} 0 ${fraction > .5 ? 1 : 0},1 ${point(outer, angle)} Z`;
      return <ChartMark key={index} label={group.label} details={details} anchor={anchor}>
        <path d={path} fill={colors[index]} stroke="var(--surface)" strokeWidth="3"
          strokeLinejoin="round" className={styles.mark} />
      </ChartMark>;
    })}
    {inner > 0 && <g textAnchor="middle">
      <text x="360" y="181" className={styles.donutValue}>{number.format(data.groups.length)}</text>
      <text x="360" y="205" className={styles.axis}>{placeholders.charts.categoriesLabel}</text>
    </g>}
  </Plot>;
}

export default function ChartFigure(props) {
  return (
    <LocaleProvider locale={props.locale}>
      <LocalizedFigure {...props} />
    </LocaleProvider>
  );
}

function LocalizedFigure({
  data: suppliedData, type, columns, showTitle = true, showDescription = true,
  showLegend = true, showDataTable = true, showFrame = true, showPreviewLabel = true,
  title: suppliedTitle, dividers, onDividersChange, headerActions,
}) {
  const placeholders = useMessages();
  const { locale, direction } = useLocale();
  const labels = placeholders.charts;
  const sets = suppliedData.mode === "sets";
  if (type === "venn" && !sets) throw new RangeError(labels.needsSetMode);
  if (sets && type !== "venn") throw new RangeError(labels.needsCategoryData);
  const data = sets ? { ...suppliedData, groups: suppliedData.groups.map((group) => ({
    ...group, label: chartSetLabel(group.mask, suppliedData.setFields, columns, locale),
  })) } : suppliedData;
  const category = sets ? labels.setMembership : columns.find((column) => column.id === data.category).header;
  const series = data.series.map((id) => id === "__count" && data.aggregation === "count"
    ? labels.records : columns.find((column) => column.id === id).header);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const composition = type === "pie" || type === "donut";
  const xy = type === "scatter" || type === "bubble";
  const magnitude = Math.max(1, ...data.groups.map((group) => group.values[0] ?? 0));
  const total = data.groups.reduce((sum, group) => sum + (group.values[0] ?? 0) / magnitude, 0);
  const categoryColors = composition || type === "nightingale" || type === "slope";
  const setFields = sets ? data.setFields.map((id) => columns.find((column) => column.id === id).header ?? id) : [];
  const legend = sets ? setFields.map((label, index) => ({
    label, color: colors[index],
    detail: number.format(data.groups.filter((group) => group.mask & (1 << index))
      .reduce((sum, group) => sum + group.values[0], 0)),
  })) : categoryColors ? data.groups.map((group, index) => ({
    label: group.label,
    ...(composition ? { detail: percent.format(((group.values[0] ?? 0) / magnitude) / total) } : {}),
    color: colors[index % colors.length],
  })) : type === "waterfall" ? [
    { label: labels.increase, color: colors[2] }, { label: labels.decrease, color: colors[1] },
    { label: labels.finalTotal, color: colors[0] },
  ] : type === "heatmap" ? [
    { label: labels.heatPositive, color: colors[0] }, { label: labels.heatNegative, color: colors[1] },
    { label: labels.missing, color: "var(--border)" },
  ] : (xy ? [`${series[0]} (X) / ${series[1]} (Y)`] : series).map((label, index) => ({ label, color: colors[index] }));
  const title = suppliedTitle ?? (sets ? labels.vennTitle : labels.figure(labels.types[type], category));
  const DataContainer = showDataTable ? "details" : "div";

  return <figure className={styles.figure} lang={locale} dir={direction} aria-label={title}>
    {(showTitle || showDescription || headerActions) && <figcaption>
      {(showTitle || headerActions) && <div className={styles.figureHeading}>
        {showTitle && <div className={styles.figureTitle}>
          {showPreviewLabel && <span className={styles.eyebrow}>{labels.previewLabel}</span>}
          <strong>{title}</strong>
        </div>}
        {headerActions}
      </div>}
      {showDescription && <div className={styles.figureMetadata}>
        <span>{labels.aggregations[data.aggregation]} / {series.join(", ")}</span>
        <small>{sets ? labels.vennSummary(number.format(data.rowCount), number.format(setFields.length))
          : labels.summary(number.format(data.rowCount), number.format(data.groups.length))}</small>
      </div>}
    </figcaption>}
    <div className={styles.chartFrame} data-framed={showFrame}>
    {showLegend && type !== "quadrant" && <ul className={styles.legend} aria-label={labels.legend}>{legend.map((entry, index) => <li key={index}>
      <i aria-hidden="true" style={{ background: entry.color }} /><span>{entry.label}</span>
      {entry.detail && <strong>{entry.detail}</strong>}
    </li>)}</ul>}
    {type === "venn" ? <VennPlot data={data} title={title} fields={setFields} number={number} />
      : type === "quadrant" ? <QuadrantPlot data={data} title={title} series={series} number={number} locale={locale}
        showLegend={showLegend} dividers={dividers} onDividersChange={onDividersChange} />
        : type === "nightingale" ? <NightingalePlot data={data} title={title} series={series} number={number} />
          : type === "slope" ? <SlopePlot data={data} title={title} series={series} number={number} locale={locale} />
      : composition ? <CompositionPlot data={data} type={type} title={title} number={number} percent={percent} />
      : xy ? <ScatterPlot data={data} type={type} title={title} series={series} number={number} locale={locale} />
        : type === "radar" ? <RadarPlot data={data} title={title} series={series} number={number} locale={locale} />
          : type === "heatmap" ? <HeatmapPlot data={data} title={title} series={series} number={number} locale={locale} />
            : type === "waterfall" ? <WaterfallPlot data={data} title={title} number={number} locale={locale} />
        : <CartesianPlot data={data} type={type} title={title} series={series} number={number} locale={locale} />}
    <DataContainer className={showDataTable ? styles.data : styles.visuallyHidden}>
      {showDataTable && <summary>{labels.data}</summary>}
      <div className={styles.tableScroll}>
        <table><caption>{title}</caption>
          <thead><tr><th scope="col">{category}</th>{series.map((label, index) => <th scope="col" key={index}>{label}</th>)}</tr></thead>
          <tbody>{data.groups.map((group, index) => <tr key={index}><th scope="row">{group.label}</th>
            {group.values.map((value, valueIndex) => <td key={valueIndex}>{value === null ? "-" : number.format(value)}</td>)}
          </tr>)}</tbody>
          {type === "waterfall" && <tfoot><tr><th scope="row">{labels.finalTotal}</th>
            <td>{number.format(data.groups.reduce((sum, group) => sum + group.values[0], 0))}</td>
          </tr></tfoot>}
        </table>
      </div>
    </DataContainer>
    </div>
  </figure>;
}
