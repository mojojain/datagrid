import { getLanguage } from "@datagrid/core/locales";
import placeholders from "./placeholders.js";

// Display-only translations. Stored and requested values remain English.
const translations = {
  ar: {
    title: "إدارة الموظفين",
    headers: {
      name: "الاسم", department: "القسم", designation: "المسمى الوظيفي", email: "البريد الإلكتروني",
      location: "الموقع", employment: "نوع التوظيف", salary: "الراتب", performance: "الأداء",
      joinedAt: "تاريخ الانضمام", status: "الحالة",
    },
    terms: {
      Engineering: "الهندسة", Sales: "المبيعات", Design: "التصميم", Operations: "العمليات",
      "Software Engineer": "مهندس برمجيات", "Account Executive": "مدير حسابات",
      "Product Designer": "مصمم منتجات", "Operations Lead": "قائد العمليات",
      London: "لندن", "New York": "نيويورك", Bengaluru: "بنغالورو",
      "Full-time": "دوام كامل", Contractor: "متعاقد", Active: "نشط", "On leave": "في إجازة",
      JavaScript: "جافا سكريبت", "System design": "تصميم الأنظمة", "Code review": "مراجعة الشيفرة",
      "Account strategy": "استراتيجية الحسابات", Negotiation: "التفاوض", "CRM analytics": "تحليلات إدارة العملاء",
      "Product design": "تصميم المنتجات", "User research": "أبحاث المستخدمين", Accessibility: "إمكانية الوصول",
      "Process improvement": "تحسين العمليات", "Resource planning": "تخطيط الموارد", "Risk management": "إدارة المخاطر",
      "Customer Portal": "بوابة العملاء", "Platform Reliability": "موثوقية المنصة",
      "Enterprise Expansion": "توسع المؤسسات", "Customer Partnerships": "شراكات العملاء",
      "Design System": "نظام التصميم", "Customer Experience": "تجربة العملاء",
      "Operational Excellence": "التميز التشغيلي", "Regional Planning": "التخطيط الإقليمي",
      Expert: "خبير", Advanced: "متقدم", Intermediate: "متوسط",
      "In progress": "قيد التنفيذ", Planning: "التخطيط", "On hold": "معلّق",
    },
    associate: (designation) => `${designation} مساعد`,
    labels: {
      dataset: "مجموعة البيانات", sample: "100 موظف", large: "50,000 موظف",
      employeeCount: "الموظفون", totalSalary: "إجمالي الرواتب", averageSalary: "متوسط الراتب",
      groupSummary: "ملخص مجموعة الموظفين", filteredSummary: "إجماليات الموظفين المطابقين",
      loadingSummary: "جارٍ تحميل ملخصات الموظفين...", summaryUnavailable: "ملخصات الموظفين غير متاحة حتى يتم تحميل السجلات.",
      details: (name) => `تفاصيل ${name}`,
      loadingDetails: "جارٍ تحميل المهارات والمشاريع وسجل التوظيف...",
      refreshDetails: "تحديث التفاصيل", retry: "إعادة المحاولة", present: "حتى الآن",
    },
    sections: {
      skills: { title: "المهارات", headers: { name: "المهارة", level: "المستوى", years: "السنوات" } },
      projects: { title: "المشاريع المسندة", headers: { name: "المشروع", role: "الدور", allocation: "نسبة التخصيص", status: "الحالة" } },
      history: { title: "السجل الوظيفي", headers: { company: "الشركة", designation: "المسمى الوظيفي", start: "من", end: "إلى" } },
    },
  },
  de: {
    title: "Mitarbeiterverwaltung",
    headers: {
      name: "Name", department: "Abteilung", designation: "Position", email: "E-Mail",
      location: "Standort", employment: "Anstellungsart", salary: "Gehalt", performance: "Leistung",
      joinedAt: "Eintritt", status: "Status",
    },
    terms: {
      Engineering: "Entwicklung", Sales: "Vertrieb", Design: "Design", Operations: "Betrieb",
      "Software Engineer": "Softwareentwickler", "Account Executive": "Kundenbetreuer",
      "Product Designer": "Produktdesigner", "Operations Lead": "Betriebsleiter",
      London: "London", "New York": "New York", Bengaluru: "Bengaluru",
      "Full-time": "Vollzeit", Contractor: "Freiberuflich", Active: "Aktiv", "On leave": "Abwesend",
      JavaScript: "JavaScript", "System design": "Systemdesign", "Code review": "Code-Review",
      "Account strategy": "Kundenstrategie", Negotiation: "Verhandlung", "CRM analytics": "CRM-Analyse",
      "Product design": "Produktdesign", "User research": "Nutzerforschung", Accessibility: "Barrierefreiheit",
      "Process improvement": "Prozessverbesserung", "Resource planning": "Ressourcenplanung", "Risk management": "Risikomanagement",
      "Customer Portal": "Kundenportal", "Platform Reliability": "Plattformzuverlässigkeit",
      "Enterprise Expansion": "Unternehmenswachstum", "Customer Partnerships": "Kundenpartnerschaften",
      "Design System": "Designsystem", "Customer Experience": "Kundenerlebnis",
      "Operational Excellence": "Operative Exzellenz", "Regional Planning": "Regionalplanung",
      Expert: "Experte", Advanced: "Fortgeschritten", Intermediate: "Mittelstufe",
      "In progress": "In Bearbeitung", Planning: "In Planung", "On hold": "Pausiert",
    },
    associate: (designation) => `Junior-${designation}`,
    labels: {
      dataset: "Datensatz", sample: "100 Mitarbeitende", large: "50.000 Mitarbeitende",
      employeeCount: "Mitarbeitende", totalSalary: "Gehälter gesamt", averageSalary: "Durchschnittsgehalt",
      groupSummary: "Zusammenfassung der Mitarbeitergruppe", filteredSummary: "Summen der gefilterten Mitarbeitenden",
      loadingSummary: "Mitarbeiterzusammenfassungen werden geladen...", summaryUnavailable: "Zusammenfassungen sind erst nach dem Laden der Datensätze verfügbar.",
      details: (name) => `Details zu ${name}`,
      loadingDetails: "Fähigkeiten, Projekte und Werdegang werden geladen...",
      refreshDetails: "Details aktualisieren", retry: "Erneut versuchen", present: "Heute",
    },
    sections: {
      skills: { title: "Fähigkeiten", headers: { name: "Fähigkeit", level: "Niveau", years: "Jahre" } },
      projects: { title: "Projektzuweisungen", headers: { name: "Projekt", role: "Rolle", allocation: "Auslastung", status: "Status" } },
      history: { title: "Werdegang", headers: { company: "Unternehmen", designation: "Position", start: "Von", end: "Bis" } },
    },
  },
};

export function getEmployeeCopy(locale) {
  const copy = translations[getLanguage(locale)];
  const translate = (text) => {
    if (!copy || typeof text !== "string") return text;
    if (Object.hasOwn(copy.terms, text)) return copy.terms[text];
    if (text.startsWith("Associate ")) return copy.associate(translate(text.slice("Associate ".length)));
    // Project names arrive as "Project · Location".
    if (text.includes(" · ")) return text.split(" · ").map(translate).join(" · ");
    return text;
  };
  return {
    translated: Boolean(copy),
    title: copy?.title,
    labels: { ...placeholders.employeeManagement, ...copy?.labels },
    translate,
    section: (section) => copy ? {
      ...section, title: copy.sections[section.field].title,
      columns: section.columns.map((column) => ({ ...column, header: copy.sections[section.field].headers[column.id] })),
    } : section,
    localizeColumns: (columns) => copy ? columns.map((column) => ({
      ...column, header: copy.headers[column.id] ?? column.header,
      ...(column.options ? { optionLabels: Object.fromEntries(column.options.map((option) => [option, translate(option)])) } : {}),
    })) : columns,
  };
}
