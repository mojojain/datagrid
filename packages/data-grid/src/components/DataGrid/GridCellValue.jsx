import CellTag from "../CellTag/CellTag.jsx";
import RichCell from "../RichCell/RichCell.jsx";
import { getMessages } from "../../locales/index.js";

export default function GridCellValue({ value, row, column, locale }) {
  const placeholders = getMessages(locale);
  if (value == null) return placeholders.grid.notProvided;
  const formatted = column.formatValue ? column.formatValue(value) : value;
  const content = column.render ? column.render(value, row)
    : column.display ? <RichCell value={value} row={row} column={column} formatted={formatted} locale={locale} />
      : formatted;
  return column.tag ? <CellTag value={value} options={column.tag}>{content}</CellTag> : content;
}
