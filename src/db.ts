import Dexie from 'dexie';

export const TABLES = [
  'profiles', 'approved_devices', 'roles', 'departments', 'academic_programs', 'academic_levels', 'academic_groups',
  'students', 'teachers', 'subjects', 'classrooms', 'classroom_equipment', 'lessons', 'bookings', 'recurring_bookings',
  'booking_occurrences', 'attendance', 'lesson_usage', 'notifications', 'maintenance_reports', 'maintenance_tasks',
  'academic_calendar', 'examinations', 'exam_sessions', 'activity_logs',
] as const;

const INDEX: Record<string, string> = {
  classrooms: 'id,status', lessons: 'id,classroomId,weekday,teacherId', bookings: 'id,classroomId,date,status,teacherId',
  recurring_bookings: 'id,classroomId,status', booking_occurrences: 'id,classroomId,date,status,recurringId',
  attendance: 'id,classroomId,date', notifications: 'id,read,createdAt', maintenance_tasks: 'id,classroomId,status',
  exam_sessions: 'id,classroomId,date', activity_logs: 'id,createdAt', students: 'id,groupId', classroom_equipment: 'id,classroomId',
};

export class RoomixDB extends Dexie {
  constructor(name = 'roomix') {
    super(name);
    const s: Record<string, string> = {};
    for (const t of TABLES) s[t] = INDEX[t] ?? 'id';
    this.version(1).stores(s);
  }
  tbl(name: string) { return this.table(name); }
}

export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;

const BACKUP_KEY = 'roomix_backup_v1';
export type Dump = Record<string, any[]>;

export async function dump(db: RoomixDB): Promise<Dump> {
  const o: Dump = {};
  for (const t of TABLES) o[t] = await db.tbl(t).toArray();
  return o;
}
export async function exportJSON(db: RoomixDB): Promise<string> {
  return JSON.stringify({ app: 'ROOMIX', version: 1, exportedAt: new Date().toISOString(), data: await dump(db) });
}
/** Remplace tout le contenu par la sauvegarde ; transaction atomique, rien n'est modifié si le fichier est invalide. */
export async function importData(db: RoomixDB, data: any): Promise<boolean> {
  if (!data || typeof data !== 'object' || !Array.isArray(data.classrooms)) return false;
  for (const t of TABLES) if (data[t] !== undefined && !Array.isArray(data[t])) return false;
  await db.transaction('rw', db.tables, async () => {
    for (const t of TABLES) {
      await db.tbl(t).clear();
      if (data[t]?.length) await db.tbl(t).bulkAdd(data[t]);
    }
  });
  return true;
}
export async function importJSON(db: RoomixDB, text: string): Promise<boolean> {
  try { const o = JSON.parse(text); return await importData(db, o?.data ?? o); } catch { return false; }
}
export async function backupToLocalStorage(db: RoomixDB) {
  try { localStorage.setItem(BACKUP_KEY, JSON.stringify({ v: 1, at: Date.now(), data: await dump(db) })); } catch { /* quota */ }
}
export async function restoreFromLocalStorage(db: RoomixDB): Promise<boolean> {
  try {
    const raw = localStorage.getItem(BACKUP_KEY);
    return raw ? await importData(db, JSON.parse(raw).data) : false;
  } catch { return false; }
}
/** Copie automatique (différée) vers localStorage après chaque écriture. */
export function enableAutoBackup(db: RoomixDB) {
  let timer: any;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(() => backupToLocalStorage(db), 400); };
  for (const t of TABLES) {
    const tb = db.tbl(t);
    tb.hook('creating', () => { schedule(); });
    tb.hook('updating', () => { schedule(); });
    tb.hook('deleting', () => { schedule(); });
  }
}
