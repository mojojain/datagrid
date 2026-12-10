"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { createColumns } from "@datagrid/data-grid/columns";
import { filterRows, sortRows } from "@datagrid/data-grid/model";
import { gridReducer } from "@datagrid/data-grid/state";
import GridCellValue from "@datagrid/data-grid/cell-value";
import ProductHeader, { ProductBrand } from "@/components/common/ProductHeader/ProductHeader";
import productStyles from "@/components/common/ProductHeader/ProductHeader.module.css";
import { ChartIcon, CheckIcon, ChevronRightIcon, CloseIcon, GridIcon, RowsIcon, SearchIcon, SortIcon } from "@datagrid/ui/icons";
import { marketRows } from "@/configs/market-data";
import { products, productSections } from "@/configs/products";
import placeholders from "@/configs/placeholders";
import styles from "./HomePage.module.css";

const loading = () => <p role="status" className={styles.loading}>{placeholders.site.loading}</p>;
const FormPreview = dynamic(() => import("./ProductPreviews").then((module) => module.FormPreview), { loading });
const ChartPreview = dynamic(() => import("./ProductPreviews").then((module) => module.ChartPreview), { loading });
const icons = { grid: GridIcon, form: RowsIcon, chart: ChartIcon };
const sampleRows = marketRows.filter((row) => ["NOVA", "HELI", "VERD", "ORBT", "TIDE"].includes(row.symbol))
  .map((row) => ({ ...row, id: row.symbol }));
const previewColumns = createColumns([
  { id: "company", field: "company", header: "Company", display: { type: "icon", icon: "business" } },
  { id: "sector", field: "sector", header: "Sector", filter: "select", tag: {} },
  { id: "price", field: "price", header: "Price", type: "number", format: "currency", display: { type: "stock", changeField: "change" } },
  { id: "allocation", field: "allocation", header: "Allocation", type: "number", display: { type: "progress" } },
  { id: "volume", field: "volume", header: "Volume", sortable: false, display: { type: "barChart" } },
  { id: "rating", field: "rating", header: "Rating", type: "number", display: { type: "rating" } },
], { locale: "en-US", currency: "USD", maximumFractionDigits: 2 });
const examples = {
  "advanced-data-grid": `import DataGrid from "@datagrid/data-grid";

<DataGrid
  rows={rows}
  columns={columns}
  config={{ rowId: "id" }}
/>`,
  "dynamic-form": `import { DynamicForm } from "@datagrid/dynamic-form";

<DynamicForm
  config={formConfig}
  onSubmit={async (values) => save(values)}
/>`,
  charts: `import Charts from "@datagrid/charts";

<Charts
  type="bar"
  data={preparedData}
  columns={columns}
/>`,
};

function ProductVisual({ type }) {
  return <div className={styles.visual} data-type={type} aria-hidden="true">
    <div className={styles.visualTop}><span /><span /><span /><i /></div>
    {type === "grid" && <div className={styles.miniGrid}>
      <div className={styles.miniGridHead}><i /><i /><i /></div>
      {[72, 48, 86, 62].map((width, index) => <div key={width} className={styles.miniRow}>
        <b>{["NV", "HE", "VR", "OR"][index]}</b><span /><i style={{ "--fill": `${width}%` }} /><em />
      </div>)}
    </div>}
    {type === "form" && <div className={styles.miniForm}>
      <div className={styles.miniSteps}><b>1</b><i /><b>2</b><i /><b>3</b></div>
      <span /><div><i /><i /></div><span /><i /><p><CheckIcon /><i /></p><strong />
    </div>}
    {type === "chart" && <div className={styles.miniChart}>
      <div><span /><b /></div>
      <svg viewBox="0 0 300 110" preserveAspectRatio="none" focusable="false">
        <path d="M0 95 L40 70 L85 79 L130 38 L175 48 L220 20 L265 30 L300 6 L300 110 L0 110Z" fill="currentColor" opacity=".12" />
        <path d="M0 95 L40 70 L85 79 L130 38 L175 48 L220 20 L265 30 L300 6" fill="none" stroke="currentColor" strokeWidth="3" />
        <path d="M0 100 L40 89 L85 95 L130 72 L175 80 L220 57 L265 64 L300 44" fill="none" stroke="currentColor" strokeWidth="2" opacity=".4" strokeDasharray="5 5" />
      </svg>
      <div className={styles.miniLegend}><i /><span /><i /><span /></div>
    </div>}
  </div>;
}

function GridPreview() {
  const labels = placeholders.home;
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("");
  const [sorting, setSorting] = useState([]);
  const visibleRows = sortRows(filterRows(sampleRows, previewColumns, { sector }, [], "and", "UTC", search), previewColumns, sorting);
  return <section className={styles.gridPreview} aria-label={labels.previewRegion}>
    <div className={styles.previewToolbar}>
      <div><h3>{labels.previewTitle}</h3><p>{labels.previewDescription}</p></div>
      <div className={styles.previewControls}>
        <label className={styles.searchField}><SearchIcon />
          <input type="search" aria-label={labels.previewSearch} placeholder={labels.previewSearchPlaceholder}
            value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <select aria-label={labels.previewSector} value={sector} onChange={(event) => setSector(event.target.value)}>
          <option value="">{labels.allSectors}</option><option>Technology</option><option>Energy</option><option>Healthcare</option>
        </select>
        <button type="button" className={styles.previewReset} aria-label={labels.resetPreview}
          title={labels.resetPreview} disabled={!search && !sector && !sorting.length}
          onClick={() => { setSearch(""); setSector(""); setSorting([]); }}><CloseIcon /></button>
      </div>
    </div>
    <div className={styles.previewScroll} role="region" tabIndex={0} aria-label={labels.previewScroll}>
      <table className={styles.previewTable}>
        <caption className={styles.visuallyHidden}>{labels.previewTable}</caption>
        <thead><tr>{previewColumns.map((column) => {
          const sort = sorting.find((entry) => entry.columnId === column.id);
          return <th key={column.id} scope="col" aria-sort={sorting[0]?.columnId === column.id
            ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
            {column.sortable === false ? column.header : <button type="button" aria-label={labels.previewSort(column.header)}
              onClick={() => setSorting((current) => gridReducer({ sorting: current }, { type: "sort", columnId: column.id }).sorting)}>
              {column.header}<SortIcon direction={sort?.direction} />
            </button>}
          </th>;
        })}</tr></thead>
        <tbody>
          {visibleRows.map((row) => <tr key={row.id}>{previewColumns.map((column) =>
            <td key={column.id}><GridCellValue value={column.accessor(row)} row={row} column={column} locale="en-US" /></td>)}</tr>)}
          {!visibleRows.length && <tr><td colSpan={previewColumns.length} className={styles.empty}>{labels.emptyPreview}</td></tr>}
        </tbody>
      </table>
    </div>
    <p className={styles.previewCount} role="status">{labels.previewCount(visibleRows.length, sampleRows.length)}</p>
  </section>;
}

const gaugeCircumference = 2 * Math.PI * 56;
const gaugeDuration = 1200;

// Mirrors the Chrome DevTools Lighthouse gauge: a score ring, or a fraction for pass/total categories.
function LighthouseGauge({ label, score, passed, total, progress }) {
  const copy = placeholders.site.lighthouse;
  const fraction = score === undefined;
  const ratio = fraction ? passed / total : score / 100;
  const shown = ratio * progress;
  const rating = shown >= .9 ? "pass" : shown >= .5 ? "average" : "fail";
  return <div className={styles.gauge} data-rating={rating} data-fraction={fraction || undefined}>
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <circle className={styles.gaugeBase} r="56" cx="60" cy="60" />
      {shown > 0 && <circle className={styles.gaugeArc} r="56" cx="60" cy="60" transform="rotate(-90 60 60)"
        strokeDasharray={`${shown * gaugeCircumference} ${gaugeCircumference}`} />}
    </svg>
    <span className={styles.gaugeValue}>
      <span aria-hidden="true">{fraction ? `${Math.round(passed * progress)}/${total}` : Math.round(score * progress)}</span>
      <span className={styles.visuallyHidden}>{fraction ? `${passed}/${total} ${copy.passed}` : `${score} ${copy.outOf} 100`}</span>
    </span>
    <span className={styles.gaugeLabel}>{label}</span>
  </div>;
}

// Fill the gauges once the report scrolls into view.
function LighthouseReport() {
  const copy = placeholders.site.lighthouse;
  const report = useRef(null);
  const [progress, setProgress] = useState(0);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const element = report.current;
    let frame;
    if (typeof IntersectionObserver === "undefined") {
      frame = requestAnimationFrame(() => setProgress(1));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        frame = requestAnimationFrame(() => setProgress(1));
        return;
      }
      const start = performance.now();
      const step = (now) => {
        const linear = Math.min(1, (now - start) / gaugeDuration);
        setProgress(1 - (1 - linear) ** 3);
        if (linear < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, { threshold: .35 });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={report} className={styles.lighthouseReport}>
    <ul className={styles.gauges}>
      {copy.categories.map((category) => <li key={category.label}>
        <LighthouseGauge {...category} progress={progress} />
      </li>)}
    </ul>
    <div className={styles.lighthouseMetrics}>
      <div className={styles.metricsHeader}>
        <h3 id="lighthouse-metrics">{copy.metricsTitle}</h3>
        <button type="button" aria-expanded={expanded} aria-controls="lighthouse-metric-list"
          onClick={() => setExpanded(!expanded)}>{expanded ? copy.collapse : copy.expand}</button>
      </div>
      <dl id="lighthouse-metric-list" aria-labelledby="lighthouse-metrics">
        {copy.metrics.map((metric) => <div key={metric.label} data-rating="pass">
          <dt><i aria-hidden="true" />{metric.label}</dt>
          <dd>{metric.value}</dd>
          {expanded && <dd className={styles.metricDescription}>{metric.description}</dd>}
        </div>)}
      </dl>
    </div>
    <ul className={styles.lighthouseLegend} aria-hidden="true">
      {copy.legend.map(([rating, range]) => <li key={rating} data-rating={rating}><i />{range}</li>)}
    </ul>
  </div>;
}

export default function HomePage() {
  const labels = placeholders.site;
  const [activeId, setActiveId] = useState(products[0].id);
  const [visitedIds, setVisitedIds] = useState([products[0].id]);
  const [copyState, setCopyState] = useState({ id: null, status: null });
  const previewTabs = useRef([]);
  const activeIndex = products.findIndex((product) => product.id === activeId);
  const active = products[activeIndex];

  function showPreview(index) {
    const next = products[(index + products.length) % products.length];
    setActiveId(next.id);
    setVisitedIds((current) => current.includes(next.id) ? current : [...current, next.id]);
  }

  function navigatePreviews(event) {
    let next;
    switch (event.key) {
      case "ArrowLeft": next = (activeIndex - 1 + products.length) % products.length; break;
      case "ArrowRight": next = (activeIndex + 1) % products.length; break;
      case "Home": next = 0; break;
      case "End": next = products.length - 1; break;
      default: return;
    }
    event.preventDefault();
    showPreview(next);
    previewTabs.current[next].focus();
  }

  async function copyExample() {
    const id = activeId;
    try {
      await navigator.clipboard.writeText(examples[id]);
      setCopyState({ id, status: "copied" });
    } catch {
      setCopyState({ id, status: "error" });
    }
  }

  return <div className={`${productStyles.surface} ${styles.landing}`} data-homepage>
    <a href="#home-content" className={styles.skipLink}>{placeholders.home.skip}</a>
    <ProductHeader />
    <main id="home-content" tabIndex={-1} className={styles.main}>
      <section className={styles.hero} aria-labelledby="home-title">
        <p className={styles.badge}><span />{labels.eyebrow}</p>
        <h1 id="home-title">{labels.headline}<br /><span>{labels.headlineAccent}</span></h1>
        <p className={styles.heroDescription}>{labels.introduction}</p>
        <div className={styles.heroActions}>
          <a href="#products" className={styles.primaryButton}>{labels.explore}<ChevronRightIcon /></a>
          <a href="#interactive" className={styles.secondaryButton}>{labels.start}<span aria-hidden="true">{"</>"}</span></a>
        </div>
        <div className={styles.heroNotes}>
          {[placeholders.home.react, placeholders.home.configurable, placeholders.home.yourBackend].map((note) =>
            <span key={note}><CheckIcon />{note}</span>)}
        </div>
      </section>

      <section id="products" className={styles.products} aria-labelledby="products-title">
        <div className={styles.sectionHeading}>
          <div><p className={styles.eyebrow}>{labels.productEyebrow}</p><h2 id="products-title">{labels.productTitle}</h2></div>
          <p>{labels.productDescription}</p>
        </div>
        <div className={styles.productGrid}>
          {products.map((product, index) => {
            const Icon = icons[product.icon];
            return <article key={product.id} className={styles.productCard} data-product={product.icon}>
              <div className={styles.productMeta}><span><Icon />{product.category}</span><b>0{index + 1}</b></div>
              <ProductVisual type={product.icon} />
              <div className={styles.productBody}>
                <h3><Link href={`/${product.id}/showcase`} className={styles.productLink}>{product.name}</Link></h3>
                <p className={styles.tagline}>{product.tagline}</p><p>{product.description}</p>
                <ul className={styles.tags}>{product.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
              </div>
            </article>;
          })}
        </div>
      </section>

      <section id="interactive" className={styles.interactive} aria-labelledby="interactive-title">
        <div className={styles.sectionHeading}>
          <div><p className={styles.eyebrow}>{labels.previewEyebrow}</p><h2 id="interactive-title">{labels.previewTitle}</h2></div>
          <p>{labels.previewDescription}</p>
        </div>
        <div className={styles.previewWindow}>
          <div className={styles.previewTop}>
            <div className={styles.previewTabs} role="tablist" aria-label={labels.previewTabs} onKeyDown={navigatePreviews}>
              {products.map((product, index) => {
                const Icon = icons[product.icon];
                const selected = activeId === product.id;
                return <button key={product.id} type="button" role="tab" data-product={product.icon}
                  ref={(element) => { previewTabs.current[index] = element; }}
                  id={`home-preview-tab-${product.id}`} aria-controls={`home-preview-${product.id}`}
                  aria-selected={selected} tabIndex={selected ? 0 : -1} onClick={() => showPreview(index)}>
                  <Icon />{product.shortName}
                </button>;
              })}
            </div>
            <span className={styles.previewLive}><i />{placeholders.home.interactive}</span>
          </div>
          {products.map((product) => <div key={product.id} id={`home-preview-${product.id}`}
            role="tabpanel" aria-labelledby={`home-preview-tab-${product.id}`} tabIndex={0}
            hidden={activeId !== product.id} className={styles.previewPanel}>
            {visitedIds.includes(product.id) && (product.id === "advanced-data-grid" ? <GridPreview />
              : product.id === "dynamic-form" ? <FormPreview /> : <ChartPreview />)}
          </div>)}
          <div className={styles.previewFooter}><span>{active.packageName}</span>
            <Link href={`/${active.id}/playground`}>{labels.playground}<ChevronRightIcon /></Link>
          </div>
        </div>
        <div className={styles.codeStrip}>
          <div><span className={styles.eyebrow}>{placeholders.home.configurable}</span><h3>{active.name}</h3>
            <button type="button" onClick={copyExample}>{copyState.id === activeId && copyState.status === "copied"
              ? placeholders.home.copiedButton : placeholders.home.copy}</button>
            {copyState.id === activeId && copyState.status === "copied" && <p role="status">{placeholders.home.copied}</p>}
            {copyState.id === activeId && copyState.status === "error" && <p role="alert">{placeholders.home.copyFailed}</p>}
          </div>
          <pre><code>{examples[activeId]}</code></pre>
        </div>
      </section>

      <section className={styles.foundation} aria-labelledby="foundation-title">
        <p className={styles.eyebrow}>{labels.foundationEyebrow}</p>
        <h2 id="foundation-title">{labels.foundationTitle}</h2>
        <div>{labels.foundations.map((item, index) => <article key={item.title}>
          <span>0{index + 1}</span><h3>{item.title}</h3><p>{item.description}</p>
        </article>)}</div>
      </section>

      <section className={styles.lighthouse} aria-labelledby="lighthouse-title">
        <div className={styles.sectionHeading}>
          <div><p className={styles.eyebrow}>{labels.lighthouse.eyebrow}</p><h2 id="lighthouse-title">{labels.lighthouse.title}</h2></div>
          <p>{labels.lighthouse.description}</p>
        </div>
        <LighthouseReport />
        <p className={styles.lighthouseSummary}>
          <strong>{labels.lighthouse.summaryLead}</strong> {labels.lighthouse.summary}
        </p>
      </section>

      <section className={styles.developer} aria-labelledby="developer-title">
        <header className={styles.developerTopline}>
          <p className={styles.developerLabel}><span aria-hidden="true" />{labels.developer.eyebrow}</p>
          <span className={styles.developerReference} aria-hidden="true">{labels.developer.reference}</span>
        </header>
        <div className={styles.developerBody}>
          <div className={styles.developerIdentity}>
            <h2 id="developer-title">{labels.developer.name}<span aria-hidden="true">.</span></h2>
            <p className={styles.developerRole}>{labels.developer.role}</p>
            <p className={styles.developerSignature}><span aria-hidden="true">{"//"}</span>{labels.developer.signature}</p>
          </div>
          <div className={styles.developerArtwork} aria-hidden="true">
            <svg viewBox="0 0 280 260" fill="none" focusable="false">
              <path className={styles.creatorBezel} d="M79 19H201L251 69V191L201 241H79L29 191V69Z" />
              <path className={styles.creatorOrbit} d="M140 4V36M140 224V256M14 130H46M234 130H266M54 44L71 61M209 199L226 216M54 216L71 199M209 61L226 44" />
              <rect className={styles.creatorCore} x="78" y="68" width="124" height="124" rx="14" transform="rotate(45 140 130)" />
              <path className={styles.creatorCircuit} d="M29 97H61L83 75M197 185L219 163H251M97 241V217L119 195M183 19V43L161 65" />
              <path className={styles.creatorBrackets} d="M98 94H89V103M182 94H191V103M98 166H89V157M182 166H191V157" />
              <text x="140" y="146" textAnchor="middle" className={styles.creatorInitials}>MJ</text>
              <path className={styles.creatorNodes} d="M25 93H33V101H25ZM247 159H255V167H247ZM179 15H187V23H179ZM93 237H101V245H93Z" />
            </svg>
          </div>
        </div>
        <div className={styles.developerBottomline}>
          <div className={styles.developerDisciplines}>{labels.developer.disciplines.map((item, index) =>
            <span key={item}>{index > 0 && <b aria-hidden="true">/</b>}{item}</span>)}</div>
          <span className={styles.developerProductCount}><b>{String(products.length).padStart(2, "0")}</b>{labels.developer.products}</span>
        </div>
      </section>
    </main>
    <footer className={styles.footer}>
      <div><ProductBrand compact /><p>{labels.footer}</p></div>
      <div className={styles.footerProducts}>{products.map((product) => <nav key={product.id} aria-label={product.name}>
        <h2>{product.name}</h2>
        {productSections.map((section) => <Link key={section.id} href={`/${product.id}/${section.id}`}>{section.title}</Link>)}
      </nav>)}</div>
      <div className={styles.footerBottom}><span>{labels.builtWith}</span><a href="#products">{labels.overview}</a></div>
    </footer>
  </div>;
}
