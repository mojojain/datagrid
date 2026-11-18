import RecordsGrid from "@/features/records/RecordsGrid";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1>Employee directory</h1>
      </header>
      <Suspense fallback={<p role="status">Loading employees...</p>}>
        <RecordsGrid />
      </Suspense>
    </main>
  );
}
import { Suspense } from "react";
