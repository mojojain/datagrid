"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ThemeToggle from "@/components/AppShell/ThemeToggle";
import { ChevronRightIcon, CloseIcon, MenuIcon } from "@datagrid/ui/icons";
import placeholders from "@/configs/placeholders";
import { products } from "@/configs/products";
import styles from "./ProductHeader.module.css";

export function ProductBrand({ compact = false }) {
  return (
    <Link href="/" className={styles.brand} data-compact={compact || undefined} aria-label={placeholders.site.home}>
      <span className={styles.brandMark} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" opacity=".55" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" opacity=".55" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      </span>
      <span>DataGrid <span className={styles.brandDot}>UI</span></span>
    </Link>
  );
}

export default function ProductHeader({ activePath = "/", wide = false }) {
  const labels = placeholders.home;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle = useRef(null);
  const navigation = useRef(null);
  useEffect(() => {
    if (menuOpen) navigation.current.querySelector("a").focus();
  }, [menuOpen]);
  return (
    <header className={styles.header} data-wide={wide || undefined} onKeyDown={(event) => {
      if (menuOpen && event.key === "Escape") {
        setMenuOpen(false);
        menuToggle.current.focus();
      }
    }}>
      <ProductBrand />
      <nav ref={navigation} id="product-navigation" className={styles.navigation} aria-label="Primary" data-open={menuOpen}
        onClick={() => setMenuOpen(false)}>
        {products.map((product) => (
          <Link key={product.id} href={`/${product.id}/showcase`}
            aria-current={activePath.startsWith(`/${product.id}/`) ? "location" : undefined}>{product.shortName}</Link>
        ))}
      </nav>
      <div className={styles.headerActions}>
        <div className={styles.themeControl}><ThemeToggle /></div>
        <Link href="/advanced-data-grid/showcase" className={styles.workspaceLink}>{placeholders.site.start}<ChevronRightIcon /></Link>
        <button ref={menuToggle} type="button" className={styles.menuToggle}
          aria-label={menuOpen ? labels.closeNavigation : labels.openNavigation}
          aria-controls="product-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
    </header>
  );
}
