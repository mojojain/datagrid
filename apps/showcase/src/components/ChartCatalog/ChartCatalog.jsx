import chartMessages from "@datagrid/charts/messages";
import designStyles from "@datagrid/ui/styles/design.css";
import placeholders from "@/configs/placeholders";
import { chartExamples } from "@/configs/chart-examples";
import ChartGallery from "./ChartGallery";
import styles from "./ChartCatalog.module.css";

export default function ChartCatalog() {
  const labels = placeholders.chartGallery;
  const names = chartMessages.charts.types;
  return (
    <section className={`${designStyles.design} ${styles.gallery}`} data-design="inherit"
      aria-label={labels.title}>
      <nav className={styles.navigation} aria-label={labels.navigation}>
        {chartExamples.map(({ type }) => <a key={type} href={`#chart-${type}`}>{names[type]}</a>)}
      </nav>
      <ChartGallery examples={chartExamples} />
    </section>
  );
}
