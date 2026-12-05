import type { z } from 'zod';
import type { Row } from '../../db/repository.js';
import { kids, type ResourceDef } from '../../lib/crud.js';
import * as s from './admin.schemas.js';

export const loginTimePolicies: ResourceDef<z.infer<typeof s.loginTimePolicySchema>> = {
  entity: 'LoginTimePolicy',
  table: 'LoginTimePolicies',
  schema: s.loginTimePolicySchema,
  toRow: (i) => ({ Name: i.name }),
  children: [{
    key: 'entries', table: 'LoginTimePolicyEntries', parentColumn: 'LoginTimePolicyId',
    rows: (i) => i.entries.map((e) => ({
      DayType: e.dayType, WholeDay: e.wholeDay, StartHour: e.startHour ?? null, StartMinute: e.startMinute ?? null,
      EndHour: e.endHour ?? null, EndMinute: e.endMinute ?? null,
    })),
    toDto: (c) => ({
      id: c.Id, dayType: c.DayType, wholeDay: c.WholeDay, startHour: c.StartHour, startMinute: c.StartMinute, endHour: c.EndHour, endMinute: c.EndMinute,
    }),
  }],
  toDto: (r: Row) => ({ id: r.Id, name: r.Name, entries: kids(r, 'entries') }),
};

export const evaluationScripts: ResourceDef<z.infer<typeof s.evaluationScriptSchema>> = {
  entity: 'EvaluationScript',
  table: 'EvaluationScripts',
  schema: s.evaluationScriptSchema,
  toRow: (i) => ({ Name: i.name, ScriptType: i.scriptType, ScriptContent: i.scriptContent ?? null }),
  toDto: (r: Row) => ({ id: r.Id, name: r.Name, scriptType: r.ScriptType, scriptContent: r.ScriptContent }),
};
