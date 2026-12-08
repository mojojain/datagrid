const messages = {
  scrollbar: { vertical: "شريط التمرير العمودي", horizontal: "شريط التمرير الأفقي" },
  tools: {
    activeCount: (count) => `العناصر النشطة: ${count}`,
    export: "تصدير", exportFiltered: "تصدير الصفوف المصفاة", exportSelected: "تصدير الصفوف المحددة",
    exportFormats: { csv: "CSV", xlsx: "Excel", pdf: "PDF" },
    exportScope: (format) => `تصدير ${format}`,
    backToFormats: "العودة إلى التنسيقات", columns: "إعدادات الأعمدة", close: "إغلاق", reset: "إعادة ضبط الأعمدة",
    show: (column) => `إظهار ${column}`, pin: (column) => `تثبيت ${column}`,
    unpinned: "غير مثبت", pinnedLeft: "مثبت يسارًا", pinnedRight: "مثبت يمينًا",
    unpin: "إلغاء التثبيت", pinLeft: "تثبيت يسارًا", pinRight: "تثبيت يمينًا",
    drag: (column) => `سحب ${column}`,
    reorderHint: "اسحب لتغيير الترتيب أو استخدم سهمي الأعلى والأسفل.",
    resize: (column) => `تغيير عرض ${column}`,
    invalidSettings: "إعدادات الأعمدة المحفوظة غير صالحة. أعد ضبط الأعمدة لاستعادة الإعدادات الافتراضية.",
    storageError: "تعذر الوصول إلى إعدادات الأعمدة المحفوظة.",
    exportError: "تعذر تصدير الملف.",
    exportHttp: (status) => `فشل التصدير (HTTP ${status}).`,
    invalidExportFormat: "أعادت الواجهة تنسيق تصدير غير صالح.",
  },
};

export default messages;
