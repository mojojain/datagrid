import styles from "./DemoPage.module.css";
import { employeeManagementConfig } from "@/configs/employee-management";
import { getEmployeeCopy } from "@/configs/employee-management-i18n";

const { locale: datasetLocale, currency: currencyCode, maximumFractionDigits } = employeeManagementConfig.formatting;

export default function EmployeeSummary({ values, compact = false, loading = false, locale = datasetLocale }) {
  const { labels } = getEmployeeCopy(locale);
  if (!values) return <p role="status" className={styles.summaryLoading}>{loading ? labels.loadingSummary : labels.summaryUnavailable}</p>;
  const number = new Intl.NumberFormat(locale);
  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: currencyCode, maximumFractionDigits });
  return <div className={compact ? styles.groupStats : styles.employeeStats}
    role={compact ? "group" : "status"} aria-label={compact ? labels.groupSummary : labels.filteredSummary}>
    <span><small>{labels.employeeCount}</small><strong>{number.format(values.employeeCount)}</strong></span>
    <span><small>{labels.totalSalary}</small><strong>{currency.format(values.totalSalary)}</strong></span>
    <span><small>{labels.averageSalary}</small><strong>{values.averageSalary === null ? "-" : currency.format(values.averageSalary)}</strong></span>
  </div>;
}
