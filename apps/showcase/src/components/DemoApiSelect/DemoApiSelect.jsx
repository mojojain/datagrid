"use client";

import { useId } from "react";
import Select from "@datagrid/ui/select";
import demoApi from "@/configs/demo-api.json";
import placeholders from "@/configs/placeholders";
import styles from "./DemoApiSelect.module.css";

export default function DemoApiSelect({ value, onChange }) {
  const id = useId();
  return (
    <div className={styles.control}>
      <label htmlFor={id}>{placeholders.records.scenario}</label>
      <Select className={styles.scenarioSelect} id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {demoApi.scenarios.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label ?? placeholders.scenarios[option.value]}
          </option>
        ))}
      </Select>
    </div>
  );
}
