import Charts from "@datagrid/charts";
import designStyles from "@datagrid/ui/styles/design.css";
import { ChartIcon } from "@datagrid/ui/icons";
import { chartExamples } from "@/configs/chart-examples";
import placeholders from "@/configs/placeholders";
import styles from "./ChartsShowcase.module.css";

const labels = placeholders.site.chartsShowcase;
const views = [
  { type: "area", title: labels.trend },
  { type: "bar", title: labels.comparison },
  { type: "donut", title: labels.mix },
  { type: "waterfall", title: labels.cash },
];
const trends = chartExamples.find((entry) => entry.type === "area");
const shares = chartExamples.find((entry) => entry.type === "donut");
const channels = chartExamples.find((entry) => entry.type === "bar");
const totals = trends.data.groups.reduce((sum, group) =>
  [sum[0] + group.values[0], sum[1] + group.values[1]], [0, 0]);
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const stats = [
  { label: labels.revenue, value: money.format(totals[0]) },
  { label: labels.costs, value: money.format(totals[1]) },
  { label: labels.regions, value: shares.data.groups.length },
  { label: labels.sources, value: channels.data.series.length },
];

export default function ChartsShowcase() {
  return <section className={`${designStyles.design} ${styles.dashboard}`} data-design="inherit" aria-labelledby="dashboard-title">
    <header className={styles.header}>
      <div><p><ChartIcon />{labels.sample}</p><h2 id="dashboard-title">{labels.title}</h2><span>{labels.description}</span></div>
      <span className={styles.period}>{labels.period}</span>
    </header>
    <dl className={styles.stats}>{stats.map((stat) => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}</dl>
    <div className={styles.charts}>{views.map((view) => {
      const sample = chartExamples.find((entry) => entry.type === view.type);
      return <article key={view.type} className={styles.chart} aria-label={view.title}>
        <Charts {...sample} config={{ title: view.title, showFrame: false, showPreviewLabel: false }} locale="en-US" />
      </article>;
    })}</div>
    <p className={styles.notice}>{placeholders.site.sampleNotice}</p>
  </section>;
}
