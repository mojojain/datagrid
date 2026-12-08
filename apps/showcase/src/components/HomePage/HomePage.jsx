"use client";

import { useState } from "react";
import Link from "next/link";
import { createColumns } from "@datagrid/data-grid/columns";
import { filterRows, sortRows } from "@datagrid/data-grid/model";
import { gridReducer } from "@datagrid/data-grid/state";
import GridCellValue from "@datagrid/data-grid/cell-value";
import ProductHeader, { ProductBrand } from "@/components/common/ProductHeader/ProductHeader";
import productStyles from "@/components/common/ProductHeader/ProductHeader.module.css";
import { CheckIcon, ChevronRightIcon, CloseIcon, ColumnsIcon, EmployeesIcon, ExportIcon, FilterIcon, GridIcon, SalesIcon, SearchIcon, SortIcon } from "@datagrid/ui/icons";
import categories from "@/configs/features";
import schema from "@datagrid/data-grid/schema.json";
import { marketRows } from "@/configs/market-data";
import placeholders from "@/configs/placeholders";
import styles from "./HomePage.module.css";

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
const implementedCount = categories.flatMap((category) => category.features).filter((feature) => feature.status === "available").length;
const featureIcons = { columns: ColumnsIcon, workflows: CheckIcon, server: SalesIcon, filters: FilterIcon, people: EmployeesIcon, exports: ExportIcon };
const example = `import DataGrid from "@datagrid/data-grid";

const columns = [
  { id: "company", field: "company", header: "Company" },
  { id: "price", field: "price", type: "number",
    format: "currency" },
];

export default function Portfolio({ rows }) {
  return (
    <DataGrid rows={rows} columns={columns}
      config={{ rowId: "id" }} />
  );
}`;

export default function HomePage() {
  const labels = placeholders.home;
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("");
  const [sorting, setSorting] = useState([]);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const visibleRows = sortRows(filterRows(sampleRows, previewColumns, { sector }, [], "and", "UTC", search), previewColumns, sorting);

  async function copyExample() {
    try {
      await navigator.clipboard.writeText(example);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  }

  return (
    <div className={`${productStyles.surface} ${styles.landing}`} data-homepage>
      <a href="#home-content" className={styles.skipLink}>{labels.skip}</a>
      <ProductHeader />

      <main id="home-content" className={styles.main}>
        <section className={styles.hero} aria-labelledby="home-title">
          <div className={styles.heroGrid} aria-hidden="true" />
          <Link href="/features" className={styles.release}>
            <span className={styles.releaseDot} />{labels.release}<ChevronRightIcon />
          </Link>
          <h1 id="home-title">{labels.headline}{" "}<span>{labels.headlineAccent}</span></h1>
          <p className={styles.heroDescription}>{labels.introduction}</p>
          <div className={styles.heroActions}>
            <Link href="/demo" className={styles.primaryButton}>{labels.explore}<ChevronRightIcon /></Link>
            <Link href="/configuration" className={styles.secondaryButton}>{labels.start}<span aria-hidden="true">{"</>"}</span></Link>
          </div>
          <div className={styles.heroNotes}>
            <span><CheckIcon />{labels.react}</span>
            <span><CheckIcon />{labels.configurable}</span>
            <span><CheckIcon />{labels.yourBackend}</span>
          </div>
        </section>

        <section className={styles.product} aria-label={labels.previewRegion}>
          <div className={styles.productTopbar}>
            <div className={styles.windowDots} aria-hidden="true"><i /><i /><i /></div>
            <span className={styles.productPath}><GridIcon />{labels.previewPath}</span>
            <span className={styles.liveLabel}><span />{labels.interactive}</span>
          </div>
          <div className={styles.previewToolbar}>
            <div><h2>{labels.previewTitle}</h2><p>{labels.previewDescription}</p></div>
            <div className={styles.previewControls}>
              <div className={styles.searchField}>
                <SearchIcon />
                <input type="search" aria-label={labels.previewSearch} placeholder={labels.previewSearchPlaceholder}
                  value={search} onChange={(event) => setSearch(event.target.value)} />
              </div>
              <select aria-label={labels.previewSector} value={sector} onChange={(event) => setSector(event.target.value)}>
                <option value="">{labels.allSectors}</option>
                <option>Technology</option><option>Energy</option><option>Healthcare</option>
              </select>
              <button type="button" className={styles.previewReset} aria-label={labels.resetPreview}
                title={labels.resetPreview} disabled={!search && !sector && !sorting.length}
                onClick={() => { setSearch(""); setSector(""); setSorting([]); }}>
                <CloseIcon />
              </button>
            </div>
          </div>
          <div className={styles.previewScroll} role="region" tabIndex={0} aria-label={labels.previewScroll}>
            <table className={styles.previewTable}>
              <caption className={styles.visuallyHidden}>{labels.previewTable}</caption>
              <thead>
                <tr>{previewColumns.map((column) => {
                  const sort = sorting.find((sort) => sort.columnId === column.id);
                  return (
                    <th key={column.id} scope="col" aria-sort={sorting[0]?.columnId === column.id
                      ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
                      {column.sortable === false ? column.header : (
                        <button type="button" aria-label={labels.previewSort(column.header)}
                          onClick={() => setSorting((current) => gridReducer({ sorting: current }, { type: "sort", columnId: column.id }).sorting)}>
                          {column.header}<SortIcon direction={sort?.direction} />
                        </button>
                      )}
                    </th>
                  );
                })}</tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr key={row.id}>{previewColumns.map((column) => (
                    <td key={column.id}><GridCellValue value={column.accessor(row)} row={row} column={column} locale="en-US" /></td>
                  ))}</tr>
                ))}
                {!visibleRows.length && <tr><td colSpan={previewColumns.length} className={styles.empty}>{labels.emptyPreview}</td></tr>}
              </tbody>
            </table>
          </div>
          <div className={styles.previewFooter}>
            <p role="status">{labels.previewCount(visibleRows.length, sampleRows.length)}</p>
            <Link href="/demo">{labels.fullPlayground}<ChevronRightIcon /></Link>
          </div>
          <span className={styles.previewGlow} aria-hidden="true" />
        </section>

        <section className={styles.proof} aria-label={labels.atAGlance}>
          <div><strong>{implementedCount}<span>+</span></strong><p>{labels.available}</p></div>
          <div><strong>{schema.definitions.appearance.properties.design.enum.length}</strong><p>{labels.designs}</p></div>
          <div><strong>CSV<span> / </span>XLSX<span> / </span>PDF</strong><p>{labels.exports}</p></div>
          <div><strong>{labels.processingValue}</strong><p>{labels.processing}</p></div>
        </section>

        <section id="capabilities" className={styles.capabilities} aria-labelledby="capabilities-title">
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrow}>{labels.capabilitiesEyebrow}</p><h2 id="capabilities-title">{labels.capabilitiesTitle}</h2></div>
            <p>{labels.capabilitiesDescription}</p>
          </div>
          <div className={styles.featureGrid}>
            {labels.features.map((feature, index) => {
              const Icon = featureIcons[feature.icon];
              return (
                <article key={feature.title} className={styles.feature}>
                  <div className={styles.featureTop}><Icon /><span>0{index + 1}</span></div>
                  <h3>{feature.title}</h3><p>{feature.description}</p>
                  <div className={styles.featureTags}>{feature.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                </article>
              );
            })}
          </div>
          <Link href="/features" className={styles.textLink}>{labels.capabilityLink}<ChevronRightIcon /></Link>
        </section>

        <section id="build" className={styles.developer} aria-labelledby="build-title">
          <div className={styles.developerCopy}>
            <p className={styles.eyebrow}>{labels.developerEyebrow}</p>
            <h2 id="build-title">{labels.developerTitle}</h2>
            <p>{labels.developerDescription}</p>
            <ul>{labels.developerPoints.map((point) => <li key={point}><CheckIcon />{point}</li>)}</ul>
            <Link href="/configuration" className={styles.textLink}>{labels.integrationLink}<ChevronRightIcon /></Link>
          </div>
          <div className={styles.codeCard}>
            <div className={styles.codeHeader}><span><span aria-hidden="true">{"</>"}</span> GridExample.jsx</span>
              <button type="button" onClick={copyExample}>{copied ? labels.copiedButton : labels.copy}</button>
            </div>
            <pre><code>{example}</code></pre>
            <div className={styles.codeFooter}>
              <span>{labels.exampleNote}</span>
              {copied && <span role="status">{labels.copied}</span>}
              {copyError && <span role="alert">{labels.copyFailed}</span>}
            </div>
          </div>
        </section>

        <section className={styles.useCases} aria-labelledby="use-cases-title">
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrow}>{labels.examplesEyebrow}</p><h2 id="use-cases-title">{labels.examplesTitle}</h2></div>
            <p>{labels.examplesDescription}</p>
          </div>
          <div className={styles.exampleGrid}>
            {labels.examples.map((item, index) => (
              <Link key={item.title} href={item.href} className={styles.exampleCard}>
                <div className={styles.exampleVisual} data-variant={index} aria-hidden="true">
                  <div className={styles.miniHeader}><i /><i /><i /></div>
                  {Array.from({ length: 4 }, (_, row) => (
                    <div className={styles.miniRow} key={row}><i /><span /><span /><b style={{ "--bar-width": `${30 + (row * 17 + index * 23) % 65}%` }} /></div>
                  ))}
                </div>
                <div className={styles.exampleBody}><div><h3>{item.title}</h3><p>{item.description}</p></div><ChevronRightIcon /></div>
              </Link>
            ))}
          </div>
        </section>

        <section className={styles.bottomCta} aria-labelledby="next-step-title">
          <div className={styles.ctaGrid} aria-hidden="true" />
          <p className={styles.eyebrow}>{labels.nextStepEyebrow}</p>
          <h2 id="next-step-title">{labels.nextStepTitle}</h2>
          <p>{labels.nextStepDescription}</p>
          <Link href="/demo" className={styles.primaryButton}>{labels.nextStepAction}<ChevronRightIcon /></Link>
        </section>
      </main>
      <footer className={styles.footer}>
        <div><ProductBrand compact /><p>{labels.footer}</p></div>
        <nav aria-label={labels.footerNavigation}>
          <Link href="/features">{labels.featuresLink}</Link><Link href="/apis">{labels.apis}</Link><Link href="/architecture">{labels.architecture}</Link>
        </nav>
        <span>{labels.builtWith}</span>
      </footer>
    </div>
  );
}
