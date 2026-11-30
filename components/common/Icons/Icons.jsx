function Icon({
  path, className, width = 16, height = width, viewBox = "0 0 24 24",
  strokeWidth = 1.5, fill = "none", stroke = "currentColor", style,
}) {
  return (
    <svg className={className} aria-hidden="true" focusable="false"
      width={width} height={height} viewBox={viewBox} fill={fill} stroke={stroke}
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, ...style }}>
      <path d={path} />
    </svg>
  );
}

export function ExportIcon() {
  return <Icon path="M12 3v12m-5-5 5 5 5-5M5 17v4h14v-4" />;
}

export function ColumnsIcon() {
  return <Icon path="M4 4h16v16H4zM9 4v16M15 4v16" />;
}

// Show the collapsed navigation control.
export function MenuIcon() {
  return <Icon width={20} strokeWidth={2} path="M4 6h16M4 12h16M4 18h16" />;
}

export function AddIcon() {
  return <Icon path="M12 5v14M5 12h14" />;
}

export function FilterIcon({ className }) {
  return <Icon className={className} strokeWidth={1} path="M4 4h16l-6 7v7l-4 2v-9L4 4Z" />;
}

export function SearchIcon() {
  return <Icon path="M21 21l-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />;
}

export function EmployeesIcon({ className }) {
  return <Icon className={className} width={18}
    path="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />;
}

export function SalesIcon({ className }) {
  return <Icon className={className} width={18} path="M4 4v16h16M8 13v3M12 9v7M16 6v10" />;
}

export function BlogsIcon({ className }) {
  return <Icon className={className} width={18}
    path="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8L14 2ZM14 2v6h6M8 13h8M8 17h6" />;
}

export function GridIcon({ className }) {
  return <Icon className={className} width={18} path="M4 4h16v16H4zM4 10h16M10 4v16" />;
}

export function ChevronIcon({ className, style, width = 16 }) {
  return <Icon className={className} style={style} width={width} path="m6 9 6 6 6-6" />;
}

export function ChevronLeftIcon() {
  return <Icon path="m15 6-6 6 6 6" />;
}

export function ChevronRightIcon() {
  return <Icon path="m9 6 6 6-6 6" />;
}

export function SortIcon({ direction, className }) {
  const path = direction === "asc" ? "M8 13V3m-4 4 4-4 4 4"
    : direction === "desc" ? "M8 3v10m-4-4 4 4 4-4"
      : "M5 13V3m-3 3 3-3 3 3M11 3v10m-3-3 3 3 3-3";
  return <Icon className={className} strokeWidth={1} viewBox="0 0 16 16" path={path} />;
}

export function CheckIcon() {
  return <Icon strokeWidth={2} path="m5 12 4 4L19 6" />;
}

export function SpinnerIcon({ className }) {
  return <Icon className={className} strokeWidth={2} path="M20 12a8 8 0 1 1-8-8" />;
}

export function CloseIcon({ width = 16, strokeWidth = 2 }) {
  return <Icon width={width} strokeWidth={strokeWidth} path="m6 6 12 12M6 18 18 6" />;
}

export function DragHandleIcon() {
  return <Icon width={12} height={20} viewBox="0 0 12 20" fill="currentColor" stroke="none"
    path="M2 1h2v2H2zM8 1h2v2H8zM2 6h2v2H2zM8 6h2v2H8zM2 11h2v2H2zM8 11h2v2H8zM2 16h2v2H2zM8 16h2v2H8z" />;
}
