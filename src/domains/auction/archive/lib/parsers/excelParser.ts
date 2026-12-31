import { ArchivedLot } from '@models/slot.model';

const EXCEL_EXTENSIONS = ['.xlsx', '.xls', '.xlsm', '.ods'];

export interface ExcelParseOptions {
  /** 1-based column index for lot names */
  nameColumnIndex: number;
  /** 1-based column index for lot costs */
  costColumnIndex: number;
  /** Whether to skip the first row (e.g. table header) */
  skipFirstRow?: boolean;
}

export function isExcelFile(file: File | string): boolean {
  const fileName = (typeof file === 'string' ? file : file.name).toLowerCase();
  return EXCEL_EXTENSIONS.some((ext) => fileName.endsWith(ext));
}

function parseCost(rawCost: unknown): number {
  if (typeof rawCost === 'number') {
    return Number.isFinite(rawCost) && rawCost > 0 ? rawCost : 1;
  }

  if (typeof rawCost === 'string') {
    const normalized = rawCost.trim().replace(/\s+/g, '').replace(',', '.');
    if (!normalized) return 1;
    const parsed = Number(normalized);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  }

  return 1;
}

function isRowEmpty(row: unknown[]): boolean {
  return row.every((cell) => cell === null || cell === undefined || String(cell).trim() === '');
}

/**
 * Reads the first worksheet of an Excel file (.xlsx, .xls, .xlsm, .ods) into a 2D array of cell values.
 * Completely empty rows are omitted.
 */
export async function readExcelRows(file: File): Promise<unknown[][]> {
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    return [];
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });

  return rows.filter((row) => Array.isArray(row) && !isRowEmpty(row));
}

/**
 * Converts 2D worksheet rows into ArchivedLot entries using 1-based column indices.
 * Duplicate lot names are merged by summing their costs.
 */
export function parseExcelRows(rows: unknown[][], options: ExcelParseOptions): ArchivedLot[] {
  const { nameColumnIndex, costColumnIndex, skipFirstRow = false } = options;
  const nameIdx = Math.max(0, Math.floor(nameColumnIndex) - 1);
  const costIdx = Math.max(0, Math.floor(costColumnIndex) - 1);
  const dataRows = skipFirstRow ? rows.slice(1) : rows;

  const uniqueRows = new Map<string, number>();

  for (const row of dataRows) {
    if (!Array.isArray(row)) continue;

    const rawName = row[nameIdx];
    if (rawName === null || rawName === undefined) continue;

    const name = String(rawName).trim();
    if (!name) continue;

    const cost = parseCost(row[costIdx]);
    const existingCost = uniqueRows.get(name);

    if (existingCost !== undefined) {
      uniqueRows.set(name, existingCost + cost);
    } else {
      uniqueRows.set(name, cost);
    }
  }

  const lots: ArchivedLot[] = [];
  for (const [name, amount] of uniqueRows) {
    lots.push({ name, amount, contributors: [] });
  }

  return lots;
}

/**
 * Parses an Excel file directly into ArchivedLot entries using default or provided column indices.
 */
export async function parseExcelFile(
  file: File,
  options: Partial<ExcelParseOptions> = {},
): Promise<ArchivedLot[]> {
  const rows = await readExcelRows(file);
  return parseExcelRows(rows, {
    nameColumnIndex: options.nameColumnIndex ?? 1,
    costColumnIndex: options.costColumnIndex ?? 2,
    skipFirstRow: options.skipFirstRow ?? false,
  });
}
