const messages = {
  scrollbar: { vertical: "Vertikale Bildlaufleiste", horizontal: "Horizontale Bildlaufleiste" },
  tools: {
    activeCount: (count) => `Aktive Einträge: ${count}`,
    export: "Exportieren", exportFiltered: "Gefilterte Zeilen exportieren", exportSelected: "Ausgewählte Zeilen exportieren",
    exportFormats: { csv: "CSV", xlsx: "Excel", pdf: "PDF" },
    exportScope: (format) => `${format} exportieren`,
    backToFormats: "Zurück zu den Formaten", columns: "Spalteneinstellungen", close: "Schließen", reset: "Spalten zurücksetzen",
    show: (column) => `${column} anzeigen`, pin: (column) => `${column} fixieren`,
    unpinned: "Nicht fixiert", pinnedLeft: "Links fixiert", pinnedRight: "Rechts fixiert",
    unpin: "Fixierung aufheben", pinLeft: "Links fixieren", pinRight: "Rechts fixieren",
    drag: (column) => `${column} verschieben`,
    reorderHint: "Zum Sortieren ziehen oder die Pfeiltasten nach oben und unten verwenden.",
    resize: (column) => `Breite von ${column} ändern`,
    invalidSettings: "Die gespeicherten Spalteneinstellungen sind ungültig. Setzen Sie die Spalten auf die Standardwerte zurück.",
    storageError: "Auf die gespeicherten Spalteneinstellungen konnte nicht zugegriffen werden.",
    exportError: "Die Datei konnte nicht exportiert werden.",
    exportHttp: (status) => `Export fehlgeschlagen (HTTP ${status}).`,
    invalidExportFormat: "Die API hat ein ungültiges Exportformat zurückgegeben.",
  },
};

export default messages;
