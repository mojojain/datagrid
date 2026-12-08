"use client";

import { useId, useState } from "react";
import { useMessages } from "../locales/use-messages.js";
import Plot, { ChartMark, colors, scale, shortLabel, tickLabel } from "./ChartPlot.jsx";
import styles from "./GridCharts.module.css";

function sector(cx, cy, radius, start, end) {
  const point = (angle) => [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  const [x, y] = point(start);
  if (end - start >= Math.PI * 2 - 1e-8) {
    const [oppositeX, oppositeY] = point(start + Math.PI);
    return `M${x},${y}A${radius},${radius} 0 1,1 ${oppositeX},${oppositeY}A${radius},${radius} 0 1,1 ${x},${y}Z`;
  }
  const [endX, endY] = point(end);
  return `M${cx},${cy}L${x},${y}A${radius},${radius} 0 ${end - start > Math.PI ? 1 : 0},1 ${endX},${endY}Z`;
}

export function NightingalePlot({ data, title, number, series }) {
  const maximum = Math.max(...data.groups.map((group) => group.values[0]));
  const cx = 380, cy = 220, radius = 145;
  const angle = Math.PI * 2 / data.groups.length;
  const gap = data.groups.length === 1 ? 0 : Math.min(.035, angle * .08);
  return <Plot width={760} height={440} title={title} interactive data={data}>
    {[.25, .5, .75, 1].map((fraction) => <circle key={fraction} cx={cx} cy={cy}
      r={radius * Math.sqrt(fraction)} fill="none" className={styles.gridLine} />)}
    {data.groups.map((group, index) => {
      const start = -Math.PI / 2 + index * angle + gap / 2;
      const end = start + angle - gap;
      const middle = (start + end) / 2;
      const size = radius * Math.sqrt(group.values[0] / maximum);
      const labelX = cx + Math.cos(middle) * (radius + 24);
      const labelY = cy + Math.sin(middle) * (radius + 24);
      return <g key={index}>
        <ChartMark label={group.label} details={[`${series[0]}: ${number.format(group.values[0])}`]}
          anchor={[cx + Math.cos(middle) * (size / 2 + 12), cy + Math.sin(middle) * (size / 2 + 12)]}>
          <path d={sector(cx, cy, radius, start, end)} fill="transparent" />
          {size > 0 && <path d={sector(cx, cy, size, start, end)}
            fill={colors[index % colors.length]} fillOpacity=".8" stroke="var(--surface)" strokeWidth="2" />}
        </ChartMark>
        <text x={labelX} y={labelY} textAnchor={labelX > cx + 12 ? "start" : labelX < cx - 12 ? "end" : "middle"}
          dominantBaseline="middle" className={styles.axis}>{shortLabel(group.label)}</text>
      </g>;
    })}
  </Plot>;
}

function labelPositions(groups, field, axis, top, bottom) {
  const ordered = groups.map((group, index) => ({ index, position: axis.position(group.values[field]) }))
    .sort((left, right) => left.position - right.position);
  ordered.forEach((entry, index) => {
    entry.label = Math.max(entry.position, index ? ordered[index - 1].label + 20 : top);
  });
  for (let index = ordered.length - 1; index >= 0; index--) {
    ordered[index].label = Math.min(ordered[index].label, index === ordered.length - 1 ? bottom : ordered[index + 1].label - 20);
  }
  return new Map(ordered.map((entry) => [entry.index, entry.label]));
}

export function SlopePlot({ data, title, series, number, locale }) {
  const labels = useMessages().charts;
  const pairs = data.groups.filter((group) => group.values.every((value) => value !== null));
  const height = Math.max(430, pairs.length * 22 + 110);
  const top = 60, bottom = height - 45, left = 210, right = 550;
  const axis = scale(pairs.flatMap((group) => group.values), bottom, top);
  const leftLabels = labelPositions(pairs, 0, axis, top, bottom);
  const rightLabels = labelPositions(pairs, 1, axis, top, bottom);
  return <Plot width={760} height={height} title={title} interactive data={data}>
    {axis.ticks.map((tick, index) => <line key={index} x1={left} x2={right}
      y1={tick.position} y2={tick.position} className={styles.gridLine} />)}
    <text x={left} y="25" textAnchor="middle" className={styles.axisTitle}>{shortLabel(series[0])}</text>
    <text x={right} y="25" textAnchor="middle" className={styles.axisTitle}>{shortLabel(series[1])}</text>
    {[left, right].map((x) => <line key={x} x1={x} x2={x} y1={top} y2={bottom} className={styles.baseline} />)}
    {pairs.map((group, index) => {
      const y1 = axis.position(group.values[0]), y2 = axis.position(group.values[1]);
      return <ChartMark key={index} label={group.label} anchor={[(left + right) / 2, (y1 + y2) / 2]}
        details={[`${series[0]}: ${number.format(group.values[0])}`, `${series[1]}: ${number.format(group.values[1])}`,
          `${labels.changeValue}: ${number.format(group.values[1] - group.values[0])}`]}>
        <line x1={left} x2={right} y1={y1} y2={y2} stroke="transparent" strokeWidth="16" />
        <line x1={left} x2={right} y1={y1} y2={y2} stroke={colors[index % colors.length]} strokeWidth="2.5" />
        <circle cx={left} cy={y1} r="5" fill={colors[index % colors.length]} />
        <circle cx={right} cy={y2} r="5" fill={colors[index % colors.length]} />
        <path d={`M${left},${y1}L${left - 15},${leftLabels.get(index)}M${right},${y2}L${right + 15},${rightLabels.get(index)}`}
          fill="none" stroke={colors[index % colors.length]} strokeOpacity=".45" />
        <text x={left - 20} y={leftLabels.get(index)} textAnchor="end" dominantBaseline="middle" className={styles.axis}>
          {shortLabel(group.label)}: {tickLabel(group.values[0], locale)}
        </text>
        <text x={right + 20} y={rightLabels.get(index)} dominantBaseline="middle" className={styles.axis}>
          {tickLabel(group.values[1], locale)}
        </text>
      </ChartMark>;
    })}
  </Plot>;
}

export function QuadrantPlot({ data, title, series, number, locale, showLegend, dividers: savedDividers, onDividersChange }) {
  const labels = useMessages().charts;
  const pairs = data.groups.filter((group) => group.values.every((value) => value !== null));
  const x = scale([...pairs.map((group) => group.values[0]), ...(savedDividers ? [savedDividers.x] : [])], 80, 724);
  const y = scale([...pairs.map((group) => group.values[1]), ...(savedDividers ? [savedDividers.y] : [])], 326, 28);
  const midpoint = (field) => Math.min(...pairs.map((group) => group.values[field])) / 2 +
    Math.max(...pairs.map((group) => group.values[field])) / 2;
  const savedKey = JSON.stringify(savedDividers ?? null);
  const initial = () => ({ source: data, savedKey, x: savedDividers?.x ?? midpoint(0), y: savedDividers?.y ?? midpoint(1),
    draftX: String(savedDividers?.x ?? midpoint(0)), draftY: String(savedDividers?.y ?? midpoint(1)), error: null });
  const [dividers, setDividers] = useState(initial);
  if (dividers.source !== data || dividers.savedKey !== savedKey) setDividers(initial());
  const current = dividers.source === data && dividers.savedKey === savedKey ? dividers : initial();
  const splitX = x.position(current.x), splitY = y.position(current.y);
  const quadrant = (group) => (group.values[0] >= current.x ? 1 : 0) + (group.values[1] >= current.y ? 2 : 0);
  const counts = [0, 0, 0, 0];
  pairs.forEach((group) => counts[quadrant(group)]++);
  const zones = [
    [80, splitY, splitX - 80, 326 - splitY], [splitX, splitY, 724 - splitX, 326 - splitY],
    [80, 28, splitX - 80, splitY - 28], [splitX, 28, 724 - splitX, splitY - 28],
  ];

  function apply(event) {
    event.preventDefault();
    const nextX = Number(current.draftX), nextY = Number(current.draftY);
    if (!current.draftX.trim() || !current.draftY.trim() || !Number.isFinite(nextX) || !Number.isFinite(nextY) ||
        nextX < x.minimum || nextX > x.maximum || nextY < y.minimum || nextY > y.maximum) {
      setDividers({ ...current, error: labels.invalidDivider });
      return;
    }
    try {
      onDividersChange?.({ x: nextX, y: nextY });
      setDividers({ ...current, x: nextX, y: nextY, error: null });
    } catch (failure) {
      setDividers({ ...current, error: failure instanceof Error ? failure.message : labels.storageError });
    }
  }

  return <>
    <form className={styles.plotControls} onSubmit={apply} noValidate>
      <label>{labels.xDivider}
        <input type="number" step="any" value={current.draftX} min={x.minimum} max={x.maximum}
          onChange={(event) => setDividers({ ...current, draftX: event.target.value })} />
      </label>
      <label>{labels.yDivider}
        <input type="number" step="any" value={current.draftY} min={y.minimum} max={y.maximum}
          onChange={(event) => setDividers({ ...current, draftY: event.target.value })} />
      </label>
      <button type="submit">{labels.applyDividers}</button>
      {current.error && <p role="alert">{current.error}</p>}
    </form>
    <Plot key={`${current.x}:${current.y}`} width={760} height={400} title={title} interactive data={data}>
      {zones.map(([left, top, width, height], index) => <rect key={index}
        x={left} y={top} width={width} height={height} fill={colors[index]} fillOpacity=".09" />)}
      {x.ticks.map((tick, index) => <g key={index}>
        <line x1={tick.position} x2={tick.position} y1="28" y2="326" className={styles.gridLine} />
        <text x={tick.position} y="348" textAnchor="middle" className={styles.axis}>{tickLabel(tick.value, locale)}</text>
      </g>)}
      {y.ticks.map((tick, index) => <g key={index}>
        <line x1="80" x2="724" y1={tick.position} y2={tick.position} className={styles.gridLine} />
        <text x="68" y={tick.position + 4} textAnchor="end" className={styles.axis}>{tickLabel(tick.value, locale)}</text>
      </g>)}
      <line x1={splitX} x2={splitX} y1="28" y2="326" className={styles.divider} />
      <line x1="80" x2="724" y1={splitY} y2={splitY} className={styles.divider} />
      <text x="402" y="380" textAnchor="middle" className={styles.axisTitle}>{series[0]}</text>
      <text transform="translate(18,177) rotate(-90)" textAnchor="middle" className={styles.axisTitle}>{series[1]}</text>
      {pairs.map((group, index) => <ChartMark key={index} label={group.label}
        anchor={[x.position(group.values[0]), y.position(group.values[1])]}
        details={[`${series[0]}: ${number.format(group.values[0])}`, `${series[1]}: ${number.format(group.values[1])}`,
          labels.quadrants[quadrant(group)]]}>
        <circle cx={x.position(group.values[0])} cy={y.position(group.values[1])} r="7"
          fill={colors[quadrant(group)]} stroke="var(--surface)" strokeWidth="2" />
      </ChartMark>)}
    </Plot>
    {showLegend && <ul className={styles.legend} aria-label={labels.legend}>
      {counts.map((count, index) => <li key={index}>
        <i aria-hidden="true" style={{ background: colors[index] }} />
        <span>{labels.quadrants[index]}</span><strong>{number.format(count)}</strong>
      </li>)}
    </ul>}
  </>;
}

export function VennPlot({ data, title, fields, number }) {
  const labels = useMessages().charts;
  const id = useId();
  const triple = fields.length === 3;
  const radius = triple ? 118 : 126;
  const centers = triple ? [[315, 175], [445, 175], [380, 280]] : [[310, 220], [450, 220]];
  const positions = triple
    ? { 1: [265, 135], 2: [495, 135], 3: [380, 145], 4: [380, 350], 5: [315, 260], 6: [445, 260], 7: [380, 215] }
    : { 1: [250, 220], 2: [510, 220], 3: [380, 220] };
  const outside = data.groups.find((group) => group.mask === 0);
  return <Plot width={760} height={460} title={title} interactive data={data}>
    <defs>{centers.map(([cx, cy], index) => <g key={index}>
      <clipPath id={`${id}-in-${index}`} clipPathUnits="userSpaceOnUse"><circle cx={cx} cy={cy} r={radius} /></clipPath>
      <clipPath id={`${id}-out-${index}`} clipPathUnits="userSpaceOnUse">
        <path clipRule="evenodd" fillRule="evenodd"
          d={`M0,0H760V460H0ZM${cx - radius},${cy}a${radius},${radius} 0 1,0 ${2 * radius},0a${radius},${radius} 0 1,0 ${-2 * radius},0Z`} />
      </clipPath>
    </g>)}</defs>
    {data.groups.filter((group) => group.mask !== 0).map((group) => {
      const included = fields.map((field, index) => index).filter((index) => group.mask & (1 << index));
      const fill = included.reduce((mixed, index, position) => position
        ? `color-mix(in srgb, ${mixed} ${position / (position + 1) * 100}%, ${colors[index]})` : colors[index], "");
      const region = centers.reduce((shape, center, index) =>
        <g clipPath={`url(#${id}-${group.mask & (1 << index) ? "in" : "out"}-${index})`}>{shape}</g>,
      <rect width="760" height="460" fill={fill} fillOpacity={group.values[0] ? ".32" : ".1"} />);
      const [x, y] = positions[group.mask];
      return <ChartMark key={group.mask} label={group.label} anchor={[x, y]}
        details={[`${labels.records}: ${number.format(group.values[0])}`]}>
        {region}
        <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" className={styles.regionCount}
          pointerEvents="none">{number.format(group.values[0])}</text>
      </ChartMark>;
    })}
    {centers.map(([cx, cy], index) => <circle key={index} cx={cx} cy={cy} r={radius}
      fill="none" stroke={colors[index]} strokeWidth="2" pointerEvents="none" />)}
    {fields.map((field, index) => <text key={index} x={triple ? [230, 530, 380][index] : [260, 500][index]}
      y={triple && index === 2 ? 427 : 65} textAnchor="middle" className={styles.axisTitle}>
      {shortLabel(field)}
    </text>)}
    <ChartMark label={labels.noSets} anchor={[130, 435]} details={[`${labels.records}: ${number.format(outside.values[0])}`]}>
      <text x="24" y="440" className={styles.axis}>{labels.noSets}: {number.format(outside.values[0])}</text>
    </ChartMark>
  </Plot>;
}
