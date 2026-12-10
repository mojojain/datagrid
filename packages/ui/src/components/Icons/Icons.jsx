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

export function CopyIcon() {
  return <Icon path="M9 9h12v12H9zM5 15H3V3h12v2" />;
}

export function MailIcon() {
  return <Icon path="M3 5h18v14H3zM3 5l9 7 9-7" />;
}

export function LockIcon() {
  return <Icon path="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" />;
}

export function PhoneIcon() {
  return <Icon path="M7 3H4c-2 10 7 19 17 17v-3l-5-3-2 2c-3-1-5-3-6-6l2-2-3-5Z" />;
}

export function ColumnsIcon() {
  return <Icon width={18} strokeWidth={3} path="M6 4v16M12 4v16M18 4v16" />;
}

export function RowsIcon() {
  return <Icon width={18} strokeWidth={3} path="M4 6h16M4 12h16M4 18h16" />;
}

export function ChartIcon() {
  return <Icon width={18} strokeWidth={2} path="M4 3v17h17M8 16v-5M13 16V6M18 16V9" />;
}

export function UndoIcon() {
  return <Icon width={18} strokeWidth={2} path="m9 14-5-5 5-5M4 9h10a6 6 0 0 1 0 12h-3" />;
}

export function RedoIcon() {
  return <Icon width={18} strokeWidth={2} path="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />;
}

export function BrushIcon() {
  return <Icon width={18} strokeWidth={2}
    path="m9 11 9-9a2.8 2.8 0 0 1 4 4l-9 9-4-4ZM8 14c-2-1-4 0-4 2 0 3-2 4-2 4s6 2 8-2c1-2 0-3-2-4Z" />;
}

export function ClearAllIcon() {
  return <Icon width={18} strokeWidth={2} path="M4 5h16M4 11h8M4 17h5m7-5 5 5m0-5-5 5" />;
}

// Show the collapsed navigation control.
export function MenuIcon() {
  return <Icon width={20} strokeWidth={2} path="M4 6h16M4 12h16M4 18h16" />;
}

export function AddIcon() {
  return <Icon path="M12 5v14M5 12h14" />;
}

export function MoonIcon() {
  return <Icon width={18} path="M21 13.2A9 9 0 0 1 10.8 3 9 9 0 1 0 21 13.2Z" />;
}

export function SunIcon() {
  return <Icon width={18} path="M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42" />;
}

export function SettingsIcon({ className }) {
  return <Icon className={className} path="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4" />;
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

export function PinIcon({ pinned = false }) {
  return <Icon fill={pinned ? "currentColor" : "none"}
    path="M9 3h6l-1 6 4 4v2H6v-2l4-4-1-6Z M12 15v6" />;
}

export function AggregationIcon() {
  return <Icon strokeWidth={2} path="M18 4H6l7 8-7 8h12" />;
}
