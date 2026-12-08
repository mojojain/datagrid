import placeholders from "@/configs/placeholders";
import styles from "@/components/GridStructure/GridStructure.module.css";

// Give the guides the same section spacing and responsive contents list as Configuration.
export default function DocsPage({ title, introduction, sections, children }) {
  return (
    <section className={styles.page}>
      <div className={styles.layout}>
        <div className={styles.content}>
          <header className={styles.guideHeader}>
            <h2 className={styles.heading}>{title}</h2>
            <p className={styles.introduction}>{introduction}</p>
          </header>
          {children}
        </div>
        <nav className={styles.toc} aria-label={placeholders.structure.toc.title}>
          <h3>{placeholders.structure.toc.title}</h3>
          <ul>
            {sections.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}
          </ul>
        </nav>
      </div>
    </section>
  );
}
