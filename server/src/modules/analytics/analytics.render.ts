import type { ReportResult } from './reports.js';
import type { Cell } from '../../lib/excel.js';

const enc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const txt = (c: Cell) => enc(c === null || c === undefined ? '' : String(c));
const pad = (n: number) => String(n).padStart(2, '0');

const head = (title: string, css: string) =>
  '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1">' +
  `<title>${title}</title><style>${css}</style></head><body>`;

function table(headers: string[], rows: Cell[][]): string {
  const th = headers.map((h) => `<th>${enc(h)}</th>`).join('');
  const body = rows.map((r) => `<tr>${r.map((c) => `<td>${txt(c)}</td>`).join('')}</tr>`).join('');
  return `<table><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table>`;
}

const PREVIEW_CSS =
  '* { box-sizing: border-box; margin: 0; padding: 0; }' +
  "body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 13px; background: #f5f6fa; color: #222; }" +
  '.wrapper { max-width: 1200px; margin: 0 auto; padding: 24px 20px; }' +
  '.report-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }' +
  '.report-title { font-size: 20px; font-weight: 700; color: #1e3a5f; }' +
  '.report-meta { font-size: 11px; color: #888; }' +
  '.table-wrap { background: #fff; border-radius: 8px; box-shadow: 0 1px 4px rgba(0,0,0,.08); overflow: auto; }' +
  'table { width: 100%; border-collapse: collapse; }' +
  'thead th { background: #1e3a5f; color: #fff; padding: 10px 12px; text-align: left; font-size: 12px; font-weight: 600; white-space: nowrap; }' +
  'tbody tr:nth-child(even) { background: #f8f9fb; }' +
  'tbody tr:hover { background: #eef3fb; }' +
  'tbody td { padding: 8px 12px; border-bottom: 1px solid #eee; }' +
  '.empty { padding: 40px; text-align: center; color: #999; font-size: 14px; }' +
  '@media print { body { background: #fff; } .table-wrap { box-shadow: none; } }';

const SIMPLE_CSS =
  'body { font-family: Arial, sans-serif; font-size: 12px; padding: 16px; }' +
  'h2 { font-size: 15px; margin-bottom: 10px; }' +
  'table { border-collapse: collapse; width: 100%; }' +
  'th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; }' +
  'th { background: #3a5a8a; color: #fff; }' +
  'tr:nth-child(even) { background: #f4f4f4; }';

const PIVOT_CSS =
  'body { font-family: Arial, sans-serif; font-size: 12px; padding: 16px; }' +
  'h2 { font-size: 15px; margin-bottom: 6px; }' +
  'h3 { font-size: 12px; color: #666; margin-bottom: 10px; }' +
  'table { border-collapse: collapse; }' +
  'th, td { border: 1px solid #ccc; padding: 6px 10px; text-align: left; }' +
  'th { background: #3a5a8a; color: #fff; }' +
  'tr:nth-child(even) { background: #f4f4f4; }';

export function renderPreview(r: ReportResult, now = new Date()): string {
  const content = r.rows.length === 0
    ? '<div class="empty">No records found for the selected criteria.</div>'
    : table(r.headers, r.rows);
  const stamp = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return head(enc(r.title), PREVIEW_CSS) +
    '<div class="wrapper"><div class="report-header">' +
    `<div class="report-title">${enc(r.title)}</div>` +
    `<div class="report-meta">Generated: ${stamp} &nbsp;|&nbsp; Records: ${r.rows.length}</div>` +
    `</div><div class="table-wrap">${content}</div></div></body></html>`;
}

export function renderOnline(r: ReportResult): string {
  const content = r.rows.length === 0 ? '<p>No records found.</p>' : table(r.headers, r.rows);
  return head(enc(r.title), SIMPLE_CSS) + `<h2>${enc(r.title)}</h2>${content}</body></html>`;
}

export function renderPivot(r: ReportResult): string {
  if (r.rows.length === 0 || r.headers.length < 2) return renderOnline(r);
  const counts = new Map<string, number>();
  for (const row of r.rows) {
    const k = row[0] === null || row[0] === undefined ? '' : String(row[0]);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const rows = [...counts].sort((a, b) => b[1] - a[1]).map(([k, n]) => `<tr><td>${enc(k)}</td><td>${n}</td></tr>`).join('');
  const h0 = enc(r.headers[0]);
  return head(`${enc(r.title)} – Pivot`, PIVOT_CSS) +
    `<h2>${enc(r.title)}</h2><h3>Pivot by ${h0}</h3>` +
    `<table><thead><tr><th>${h0}</th><th>Count</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
}
