import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from '../../config/env.js';

const MAX_BYTES = 10 * 1024 * 1024;
const BLOCKED_EXT = new Set(['.exe', '.bat', '.cmd', '.sh', '.ps1', '.js', '.mjs', '.html', '.htm', '.svg', '.php', '.dll', '.msi']);

/** Multipart handler for employee attachments: stored under UPLOAD_DIR/employees/{id}/. */
export const attachmentUpload = multer({
  limits: { fileSize: MAX_BYTES, files: 1 },
  storage: multer.diskStorage({
    destination(req, _file, cb) {
      const dir = path.resolve(env.UPLOAD_DIR, 'employees', String(Number(req.params.id)));
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename(_req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
      const base = path
        .basename(file.originalname, path.extname(file.originalname))
        .replace(/[^A-Za-z0-9_-]+/g, '_')
        .slice(0, 80) || 'file';
      cb(null, `${base}_${Math.floor(Date.now() / 1000)}_${randomBytes(3).toString('hex')}${ext}`);
    },
  }),
  fileFilter(_req, file, cb) {
    cb(null, !BLOCKED_EXT.has(path.extname(file.originalname).toLowerCase()));
  },
});
