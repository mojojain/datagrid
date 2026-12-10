import Link from "next/link";
import DocsPage from "@/components/DocsPage/DocsPage";
import styles from "@/components/GridStructure/GridStructure.module.css";

export default function ProductDocumentation({ title, introduction, sections }) {
  return <DocsPage title={title} introduction={introduction} sections={sections.map((section) => [section.id, section.title])}>
    {sections.map((section) => <section key={section.id} id={section.id} className={styles.reference} tabIndex={-1}>
      <h3>{section.title}</h3>
      {section.paragraphs?.map((paragraph) => <p key={paragraph} className={styles.introduction}>{paragraph}</p>)}
      {section.examples?.map((example) => <figure key={example.title} className={styles.diagram}>
        <figcaption>{example.title}</figcaption>
        <pre className={styles.sample} tabIndex={0} dir="ltr"><code>{example.code}</code></pre>
      </figure>)}
      {section.table && <div className={styles.tableScroll}>
        <table className={styles.options} aria-label={section.table.label}>
          <thead><tr>{section.table.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{section.table.rows.map(([name, ...values]) => <tr key={name}>
            <th scope="row"><code>{name}</code></th>
            {values.map((text, index) => <td key={index}>{text}</td>)}
          </tr>)}</tbody>
        </table>
      </div>}
      {section.note && <p className={styles.note}>{section.note}</p>}
      {section.links && <div className={styles.guideLinks}>{section.links.map((link) =>
        <Link key={link.href} href={link.href}>{link.title}</Link>)}</div>}
    </section>)}
  </DocsPage>;
}
