export type CsvCell = string | number | null | undefined;

export interface CsvColumn<T> {
  header: string;
  // A number stays a number in the spreadsheet; anything typed by a person must be a string
  value: (row: T) => CsvCell;
}

const BYTE_ORDER_MARK = '\uFEFF';
const LINE_BREAK = '\r\n';
const LEDGER_DECIMALS = 6;
// Spreadsheets run a cell that starts like this, even inside quotes
const FORMULA_START = /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/;
const NEEDS_QUOTES = /[",;\t\r\n]/;

function toText(cell: CsvCell): string {
  if (cell === null || cell === undefined) return '';
  if (typeof cell === 'number') {
    return Number.isFinite(cell) ? cell.toFixed(LEDGER_DECIMALS).replace(/\.?0+$/, '') : '';
  }
  return FORMULA_START.test(cell) ? `'${cell}` : cell;
}

function toField(cell: CsvCell): string {
  const text = toText(cell);
  return NEEDS_QUOTES.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** UTF-8 CSV that Excel opens with Vietnamese letters intact. */
export function toCsv<T>(columns: ReadonlyArray<CsvColumn<T>>, rows: readonly T[]): string {
  const lines = [
    columns.map((column) => toField(column.header)),
    ...rows.map((row) => columns.map((column) => toField(column.value(row))))
  ];
  return BYTE_ORDER_MARK + lines.map((line) => line.join(',') + LINE_BREAK).join('');
}

/** trades-2026-12-24.csv, dated by the viewer's clock */
export function csvFileName(name: string, now: Date = new Date()): string {
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
  return `${name}-${day}.csv`;
}

export function downloadCsv(fileName: string, csv: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Safari still reads the URL right after the click
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
