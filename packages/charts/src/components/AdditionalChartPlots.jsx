import Plot, { ChartMark, colors, shortLabel, scale, tickLabel } from "./ChartPlot.jsx";
import { useMessages } from "../locales/use-messages.js";
import styles from "./GridCharts.module.css";

export function RadarPlot({ data, title, series, number, locale }) {
  const maximum = Math.max(...data.groups.flatMap((group) => group.values));
  const centerX = 380, centerY = 211, radius = 146;
  const vertex = (index, fraction) => {
    const angle = -Math.PI / 2 + index * Math.PI * 2 / data.groups.length;
    return [centerX + Math.cos(angle) * radius * fraction, centerY + Math.sin(angle) * radius * fraction];
  };
  const polygon = (fractions) => fractions.map((fraction, index) => vertex(index, fraction).join(",")).join(" ");

  return <Plot width={760} height={430} title={title} interactive data={data}>
    {[.25, .5, .75, 1].map((fraction) => <g key={fraction}>
      <polygon points={polygon(data.groups.map(() => fraction))} fill="none" className={styles.gridLine} />
      <text x={centerX + 7} y={centerY - radius * fraction - 4} className={styles.axis}>{tickLabel(maximum * fraction, locale)}</text>
    </g>)}
    {data.groups.map((group, index) => {
      const [x, y] = vertex(index, 1);
      const [labelX, labelY] = vertex(index, 1.18);
      const relative = labelX - centerX;
      return <g key={index}>
        <line x1={centerX} y1={centerY} x2={x} y2={y} className={styles.baseline} />
        <text x={labelX} y={labelY} textAnchor={relative > 20 ? "start" : relative < -20 ? "end" : "middle"}
          dominantBaseline="middle" className={styles.axis}><title>{group.label}</title>{shortLabel(group.label)}</text>
      </g>;
    })}
    {data.series.map((id, seriesIndex) => <g key={id}>
      <polygon points={polygon(data.groups.map((group) => group.values[seriesIndex] / maximum))}
        fill={colors[seriesIndex]} fillOpacity=".08" stroke={colors[seriesIndex]} strokeWidth="2.25"
        strokeLinejoin="round"><title>{series[seriesIndex]}</title></polygon>
      {data.groups.map((group, index) => {
        const [x, y] = vertex(index, group.values[seriesIndex] / maximum);
        return <ChartMark key={index} label={group.label} anchor={[x, y]}
          details={[`${series[seriesIndex]}: ${number.format(group.values[seriesIndex])}`]}>
          <circle cx={x} cy={y} r="12" fill="transparent" />
          <circle cx={x} cy={y} r="4" fill={colors[seriesIndex]} stroke="var(--surface)"
            strokeWidth="1.5" className={styles.mark} />
        </ChartMark>;
      })}
    </g>)}
  </Plot>;
}

export function HeatmapPlot({ data, title, series, number, locale }) {
  const placeholders = useMessages();
  const labels = placeholders.charts;
  const values = data.groups.flatMap((group) => group.values.filter((value) => value !== null));
  const maximum = Math.max(...values.map(Math.abs)) || 1;
  const left = 162, top = 28, cellHeight = 42;
  const width = Math.max(760, Math.min(3000, left + data.groups.length * 58 + 28));
  const bottom = top + series.length * cellHeight;
  const height = Math.max(260, bottom + 112);
  const cellWidth = (width - left - 28) / data.groups.length;
  return <Plot width={width} height={height} title={title} interactive data={data}>
    {series.map((label, index) => <text key={index} x={left - 12} y={top + cellHeight * (index + .5)}
      textAnchor="end" dominantBaseline="middle" className={styles.axis}>
      <title>{label}</title>{shortLabel(label)}
    </text>)}
    {data.groups.map((group, groupIndex) => <g key={groupIndex}>
      <text transform={`translate(${left + cellWidth * (groupIndex + .5)},${bottom + 20}) rotate(-28)`}
        textAnchor="end" className={styles.axis}><title>{group.label}</title>{shortLabel(group.label)}</text>
      {group.values.map((value, seriesIndex) => {
        const x = left + groupIndex * cellWidth + 2;
        const y = top + seriesIndex * cellHeight + 2;
        const color = value < 0 ? colors[1] : colors[0];
        const fill = value === null ? "transparent"
          : `color-mix(in srgb, ${color} ${Math.abs(value / maximum) * 100}%, var(--surface))`;
        return <ChartMark key={seriesIndex} label={group.label}
          anchor={[x + (cellWidth - 4) / 2, y + (cellHeight - 4) / 2]}
          details={[`${series[seriesIndex]}: ${value === null ? labels.missing : number.format(value)}`]}>
          <rect x={x} y={y} width={cellWidth - 4} height={cellHeight - 4} rx="5"
            fill={fill} stroke="var(--border)" strokeWidth=".5" className={styles.mark} />
          {value === null && <path d={`M${x + 8},${y + 8}l${cellWidth - 20},${cellHeight - 20}`}
            stroke="var(--muted)" strokeOpacity=".4" />}
        </ChartMark>;
      })}
    </g>)}
    <text x={left} y={height - 12} className={styles.axis}>
      {labels.heatRange(tickLabel(Math.min(...values), locale), tickLabel(Math.max(...values), locale))}
    </text>
  </Plot>;
}

export function WaterfallPlot({ data, title, number, locale }) {
  const placeholders = useMessages();
  const labels = placeholders.charts;
  let total = 0;
  const steps = data.groups.map((group) => {
    const start = total;
    total += group.values[0];
    return { label: group.label, value: group.values[0], start, end: total, final: false };
  });
  steps.push({ label: labels.finalTotal, value: total, start: 0, end: total, final: true });
  const width = Math.max(760, Math.min(3200, steps.length * 60 + 100));
  const left = 74, right = width - 28, top = 28, bottom = 294;
  const axis = scale(steps.flatMap((step) => [step.start, step.end]), bottom, top);
  const slot = (right - left) / steps.length;
  return <Plot width={width} height={380} title={title} interactive data={data}>
    {axis.ticks.map((tick, index) => <g key={index}>
      <line x1={left} x2={right} y1={tick.position} y2={tick.position} className={styles.gridLine} />
      <text x={left - 12} y={tick.position + 4} textAnchor="end" className={styles.axis}>{tickLabel(tick.value, locale)}</text>
    </g>)}
    <line x1={left} x2={right} y1={axis.position(0)} y2={axis.position(0)} className={styles.baseline} />
    {steps.map((step, index) => {
      const x = left + slot * (index + .18);
      return <g key={index}>
        <ChartMark label={step.label} anchor={[x + slot * .32, axis.position(step.end)]}
          details={[`${labels.changeValue}: ${number.format(step.value)}`, `${labels.runningTotal}: ${number.format(step.end)}`]}>
          <rect x={x} y={Math.min(axis.position(step.start), axis.position(step.end)) - (step.value === 0 ? 2 : 0)}
            width={slot * .64} height={Math.max(4, Math.abs(axis.position(step.start) - axis.position(step.end)))}
            fill="transparent" />
          <rect x={x} y={Math.min(axis.position(step.start), axis.position(step.end))}
            width={slot * .64} height={Math.abs(axis.position(step.start) - axis.position(step.end))} rx="3"
            fill={step.final ? colors[0] : step.value < 0 ? colors[1] : colors[2]} className={styles.mark} />
        </ChartMark>
        {index < steps.length - 1 && <line x1={x + slot * .64} x2={x + slot}
          y1={axis.position(step.end)} y2={axis.position(step.end)} className={styles.gridLine} />}
        <text transform={`translate(${left + slot * (index + .5)},${bottom + 24}) rotate(-28)`}
          textAnchor="end" className={styles.axis}><title>{step.label}</title>{shortLabel(step.label)}</text>
      </g>;
    })}
  </Plot>;
}
