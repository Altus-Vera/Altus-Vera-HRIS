import ExcelJS from 'exceljs';
import type { Response } from 'express';

export type Cell = string | number | boolean | null | undefined;

const HEADER_FILL = 'FF1E3A5F';

/** Builds a single-sheet workbook with a styled header row and content-sized columns. */
export async function buildWorkbook(sheetName: string, headers: string[], rows: Cell[][]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName.slice(0, 31).replace(/[\/?*[\]:]/g, '_') || 'Sheet1');
  const header = ws.addRow(headers);
  header.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };
  });
  for (const r of rows) ws.addRow(r.map((v) => (v === null || v === undefined ? '' : v)));
  ws.columns.forEach((col, i) => {
    let max = headers[i]?.length ?? 8;
    col.eachCell?.({ includeEmpty: false }, (c) => {
      max = Math.max(max, String(c.value ?? '').length);
    });
    col.width = Math.min(60, max + 2);
  });
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export function sendXlsx(res: Response, fileName: string, data: Buffer): void {
  res
    .status(200)
    .type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    .attachment(fileName)
    .send(data);
}

/** `yyyyMMdd` stamp used in export file names. */
export const fileStamp = (d = new Date()): string =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

/** Reads the first worksheet of an .xlsx file as rows of trimmed strings (header row skipped). */
export async function readSheetRows(data: Buffer, minCols: number): Promise<string[][]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(data as unknown as ArrayBuffer);
  const ws = wb.worksheets[0];
  if (!ws) return [];
  const rows: string[][] = [];
  ws.eachRow({ includeEmpty: false }, (row, n) => {
    if (n === 1) return;
    const width = Math.max(minCols, row.cellCount);
    const cells: string[] = [];
    for (let i = 1; i <= width; i++) cells.push(cellText(row.getCell(i).value));
    if (cells.some((c) => c !== '')) rows.push(cells.slice(0, Math.max(minCols, cells.length)));
  });
  return rows;
}

const pad = (n: number) => String(n).padStart(2, '0');

function cellText(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) {
    // Excel dates are read as UTC wall-clock values.
    const t = `${pad(v.getUTCHours())}:${pad(v.getUTCMinutes())}:${pad(v.getUTCSeconds())}`;
    const day = `${v.getUTCFullYear()}-${pad(v.getUTCMonth() + 1)}-${pad(v.getUTCDate())}`;
    return t === '00:00:00' ? day : `${day} ${t}`;
  }
  if (typeof v === 'object') {
    if ('result' in v) return cellText(v.result as ExcelJS.CellValue);
    if ('text' in v) return String(v.text).trim();
    if ('richText' in v) return v.richText.map((t) => t.text).join('').trim();
    return '';
  }
  return String(v).trim();
}

/** Splits CSV text into rows of trimmed fields (header skipped), honouring quoted fields. */
export function readCsvRows(text: string, minCols: number): string[][] {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  const out: string[][] = [];
  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const cells: string[] = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quoted) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') quoted = false;
        else cur += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ',') { cells.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    cells.push(cur.trim());
    while (cells.length < minCols) cells.push('');
    out.push(cells);
  }
  return out;
}
