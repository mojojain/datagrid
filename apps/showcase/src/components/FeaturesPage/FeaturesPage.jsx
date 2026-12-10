"use client";

import { useState } from "react";
import Link from "next/link";
import categories from "@/configs/features";
import placeholders from "@/configs/placeholders";
import { CheckIcon, ChevronRightIcon, CloseIcon, ColumnsIcon, GridIcon, SearchIcon } from "@datagrid/ui/icons";
import styles from "./FeaturesPage.module.css";

const statuses = ["available", "partial", "unavailable"];
const allFeatures = categories.flatMap((category) => category.features);

function Status({ status }) {
  return (
    <span className={styles.status} data-status={status}>
      {status === "available" ? <CheckIcon /> : status === "unavailable" ? <CloseIcon /> : <span aria-hidden="true">~</span>}
      {placeholders.features.statuses[status]}
    </span>
  );
}

export default function FeaturesPage({ embedded = false }) {
  const labels = placeholders.features;
  const [query, setQuery] = useState("");
  const [support, setSupport] = useState("all");
  const counts = Object.fromEntries(statuses.map((status) => [status, allFeatures.filter((feature) => feature.status === status).length]));
  const search = query.trim().toLowerCase();
  const matchingCategories = categories.map((category, index) => ({
    ...category,
    index,
    features: category.features.filter((feature) =>
      (support === "all" || feature.status === support) &&
      `${category.title} ${feature.name} ${feature.details}`.toLowerCase().includes(search)),
  })).filter((category) => category.features.length);
  const shown = matchingCategories.reduce((total, category) => total + category.features.length, 0);
  return (
    <section className={styles.page} aria-labelledby={embedded ? undefined : "features-title"} aria-label={embedded ? labels.title : undefined}>
      {!embedded && <header className={styles.hero}>
        <div>
          <p className={styles.eyebrow}><GridIcon />{labels.eyebrow}</p>
          <h2 id="features-title">{labels.title}</h2>
          <p className={styles.lead}>{labels.introduction}</p>
        </div>
        <div className={styles.heroActions}>
          <Link href="/advanced-data-grid/showcase" className={styles.primaryLink}>{labels.showcase}<ChevronRightIcon /></Link>
          <Link href="/advanced-data-grid/documentation" className={styles.secondaryLink}>{labels.documentation}<ColumnsIcon /></Link>
        </div>
      </header>}

      <dl className={styles.stats} aria-label={labels.summary}>
        <div className={styles.stat}><dt>{labels.total}</dt><dd>{allFeatures.length}<span>{labels.categories(categories.length)}</span></dd></div>
        {statuses.map((status) => (
          <div key={status} className={styles.stat} data-status={status}>
            <dt>{labels.statuses[status]}</dt><dd>{counts[status]}<span>{labels.explanations[status]}</span></dd>
          </div>
        ))}
      </dl>

      <aside className={styles.scope}>
        <strong>{labels.scopeTitle}</strong>
        <p>{labels.scope}</p>
      </aside>

      <div className={styles.toolbar}>
        <div className={styles.search}>
          <SearchIcon />
          <input type="search" aria-label={labels.search} placeholder={labels.searchPlaceholder}
            value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <div className={styles.supportFilters} role="group" aria-label={labels.filter}>
          {["all", ...statuses].map((status) => (
            <button type="button" key={status} aria-pressed={support === status}
              onClick={() => setSupport(status)}>
              {labels.statuses[status]}
              <span aria-hidden="true">{status === "all" ? allFeatures.length : counts[status]}</span>
            </button>
          ))}
        </div>
        <button type="button" className={styles.clear} disabled={!query && support === "all"}
          onClick={() => { setQuery(""); setSupport("all"); }}>
          {labels.clear}
        </button>
      </div>

      <div className={styles.layout}>
        <nav className={styles.toc} aria-label={labels.navigation}>
          <p className={styles.eyebrow}>{labels.browse}</p>
          {matchingCategories.map((category) => (
            <a key={category.id} href={`#${category.id}`}>
              <span className={styles.navIndex}>{String(category.index + 1).padStart(2, "0")}</span>
              <span>{category.title}</span><span className={styles.navCount}>{category.features.length}</span>
            </a>
          ))}
          <p className={styles.tocNote}>{labels.counting}</p>
        </nav>
        <div className={styles.content}>
          <p className={styles.results} role="status">{labels.showing(shown, allFeatures.length)}</p>
          {!shown && (
            <div className={styles.empty}>
              <SearchIcon />
              <h3>{labels.noResults}</h3>
              <p>{labels.noResultsHint}</p>
            </div>
          )}
          {matchingCategories.map((category) => (
            <section key={category.id} id={category.id} className={styles.category} aria-labelledby={`${category.id}-title`}>
              <header className={styles.categoryHeader}>
                <span className={styles.sectionIndex}>{String(category.index + 1).padStart(2, "0")}</span>
                <div>
                  <h3 id={`${category.id}-title`}>{category.title}</h3>
                  <p>{category.description}</p>
                </div>
                <span className={styles.categoryCount}>{labels.capabilities(category.features.length)}</span>
              </header>
              <table className={styles.table}>
                <caption className={styles.visuallyHidden}>{category.title}</caption>
                <thead><tr><th scope="col">{labels.capability}</th><th scope="col">{labels.support}</th><th scope="col">{labels.details}</th></tr></thead>
                <tbody>
                  {category.features.map((feature) => (
                    <tr key={feature.name}>
                      <th scope="row">{feature.name}</th>
                      <td><Status status={feature.status} /></td>
                      <td>{feature.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <footer className={styles.categoryFooter}>
                <Link href={category.href}>{labels.explore}<ChevronRightIcon /></Link>
              </footer>
            </section>
          ))}
          <p className={styles.disclaimer}>{labels.disclaimer}</p>
        </div>
      </div>
    </section>
  );
}
