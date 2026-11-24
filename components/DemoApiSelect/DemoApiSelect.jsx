"use client";

import { useId } from "react";
import settings from "@/config/grid.json";
import placeholders from "@/config/placeholders";
import styles from "./DemoApiSelect.module.css";

export default function DemoApiSelect({ value, onChange }) {
  const id = useId();
  return (
    <div className={styles.control}>
      <label htmlFor={id}>{placeholders.records.scenario}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {settings.demoApi.scenarios.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label ?? placeholders.scenarios[option.value]}
          </option>
        ))}
      </select>
    </div>
  );
}
