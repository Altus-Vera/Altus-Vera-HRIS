import { db } from '../../db/knex.js';
import { syncEmployeeActs } from '../../lib/labourAct.js';
import path from 'node:path';
import { BadRequestMessage, NotFoundError } from '../../lib/errors.js';
import { buildWorkbook, fileStamp, readCsvRows, readSheetRows } from '../../lib/excel.js';
import { exportDefs, templates } from './dataCenter.exports.js';
import { importDefs, runImport } from './dataCenter.imports.js';

export interface UploadedFile {
  originalname: string;
  buffer: Buffer;
  size: number;
}

export interface FileOut {
  fileName: string;
  data: Buffer;
}

export const dataCenterService = {
  async import(entity: string, file: UploadedFile | undefined, by: string) {
    const def = Object.hasOwn(importDefs, entity) ? importDefs[entity] : undefined;
    if (!def) throw new NotFoundError('Import', entity);
    if (!file || file.size === 0) throw new BadRequestMessage('No file provided.');
    const ext = path.extname(file.originalname).toLowerCase();
    if (!['.xlsx', '.xls', '.csv'].includes(ext)) throw new BadRequestMessage('Only .xlsx, .xls, or .csv files are accepted.');
    let rows: string[][];
    try {
      rows = ext === '.csv' ? readCsvRows(file.buffer.toString('utf8'), def.columns) : await readSheetRows(file.buffer, def.columns);
    } catch {
      throw new BadRequestMessage('The file could not be read. Save it as .xlsx or .csv and try again.');
    }
    const result = await runImport(def, rows, by);
    // Imported employees take their company's Labour Act.
    if (entity === 'employees') await syncEmployeeActs(db);
    return result;
  },

  async export(entity: string, query: (name: string) => string | undefined): Promise<FileOut> {
    const def = Object.hasOwn(exportDefs, entity) ? exportDefs[entity] : undefined;
    if (!def) throw new NotFoundError('Export', entity);
    const sheet = await def(query);
    return { fileName: `${sheet.name}_${fileStamp()}.xlsx`, data: await buildWorkbook(sheet.name, sheet.headers, sheet.rows) };
  },

  async template(entity: string): Promise<FileOut | undefined> {
    const key = entity.toLowerCase();
    const t = Object.hasOwn(templates, key) ? templates[key] : undefined;
    if (!t) return undefined;
    return { fileName: `${t[0]}.xlsx`, data: await buildWorkbook('Template', t[1], []) };
  },
};
