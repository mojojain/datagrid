"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "@/components/GridStructure/GridStructure.module.css";

const base = "/advanced-data-grid/documentation";
const links = [
  { href: base, title: "Getting started" },
  { href: `${base}/configuration`, title: "Configuration" },
  { href: `${base}/api`, title: "API reference" },
  { href: `${base}/architecture`, title: "Architecture" },
];

export default function GridDocumentationNav() {
  const pathname = usePathname();
  return <nav className={styles.documentationNav} aria-label="Data Grid documentation">
    {links.map((link) => <Link key={link.href} href={link.href}
      aria-current={pathname === link.href ? "page" : undefined}>{link.title}</Link>)}
  </nav>;
}
