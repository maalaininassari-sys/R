import { RoomixDB, uid } from './db';
import { session } from './security';

export class RuleError extends Error {
  code: string; detail?: any;
  constructor(code: string, detail?: any) { super(code); this.name = 'RuleError'; this.code = code; this.detail = detail; }
}
export const SLOTS: [string, string][] = [['08:00', '10:00'], ['10:00', '12:00'], ['14:00', '16:00'], ['16:00', '18:00']];

const pad = (n: number) => String(n).padStart(2, '0');
export const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const overlap = (a1: string, a2: string, b1: string, b2: string) => toMin(a1) < toMin(b2) && toMin(b1) < toMin(a2);
export const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (date: string, n: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const weekdayOf = (date: string) => { const w = new Date(`${date}T00:00:00Z`).getUTCDay(); return w === 0 ? 7 : w; };
export const mondayOf = (date: string) => addDays(date, -(weekdayOf(date) - 1));
export function requireAdmin() { if (session.role !== 'admin') throw new RuleError('forbidden'); }

export type Slot = { start: string; end: string; src: 'lesson' | 'booking' | 'occurrence' | 'exam'; ref: any };
export async function occupied(db: RoomixDB, roomId: string, date: string): Promise<Slot[]> {
  const wd = weekdayOf(date);
  const [ls, bs, os, es] = await Promise.all([
    db.tbl('lessons').where('classroomId').equals(roomId).filter((l) => l.weekday === wd).toArray(),
    db.tbl('bookings').where('classroomId').equals(roomId).filter((b) => b.date === date && b.status === 'approved').toArray(),
    db.tbl('booking_occurrences').where('classroomId').equals(roomId).filter((o) => o.date === date && o.status === 'approved').toArray(),
    db.tbl('exam_sessions').where('classroomId').equals(roomId).filter((e) => e.date === date).toArray(),
  ]);
  return [
    ...ls.map((ref) => ({ start: ref.start, end: ref.end, src: 'lesson' as const, ref })),
    ...bs.map((ref) => ({ start: ref.start, end: ref.end, src: 'booking' as const, ref })),
    ...os.map((ref) => ({ start: ref.start, end: ref.end, src: 'occurrence' as const, ref })),
    ...es.map((ref) => ({ start: ref.start, end: ref.end, src: 'exam' as const, ref })),
  ];
}

export type SlotReq = { classroomId: string; date: string; start: string; end: string; groupId?: string };
/** Règles métier : lève RuleError (invalid, closed, maintenance, holiday, exam, capacity, conflict). */
export async function checkSlot(db: RoomixDB, r: SlotReq): Promise<void> {
  const okT = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date) || !okT(r.start) || !okT(r.end) || toMin(r.start) >= toMin(r.end)) throw new RuleError('invalid');
  const room = await db.tbl('classrooms').get(r.classroomId);
  if (!room) throw new RuleError('invalid');
  if (room.status === 'closed') throw new RuleError('closed');
  const maint = await db.tbl('maintenance_tasks').where('classroomId').equals(room.id).filter((m) => m.status === 'active' && m.from <= r.date && r.date <= m.to).count();
  if (maint) throw new RuleError('maintenance');
  const hol = await db.tbl('academic_calendar').filter((c) => c.type === 'holiday' && c.from <= r.date && r.date <= c.to).count();
  if (hol) throw new RuleError('holiday');
  const exam = await db.tbl('exam_sessions').where('classroomId').equals(room.id).filter((e) => e.date === r.date && overlap(r.start, r.end, e.start, e.end)).count();
  if (exam) throw new RuleError('exam');
  if (r.groupId) {
    const g = await db.tbl('academic_groups').get(r.groupId);
    if (!g) throw new RuleError('invalid');
    if (g.size > room.capacity) throw new RuleError('capacity');
  }
  if ((await occupied(db, room.id, r.date)).some((o) => overlap(r.start, r.end, o.start, o.end))) throw new RuleError('conflict');
}

export async function log(db: RoomixDB, action: string, detail: any = {}) {
  await db.tbl('activity_logs').add({ id: uid('log'), action, detail, role: session.role, createdAt: Date.now() });
}
export async function notify(db: RoomixDB, type: string, classroomId: string) {
  await db.tbl('notifications').add({ id: uid('n'), type, params: { classroomId }, createdAt: Date.now(), read: false });
}

export type BookingInput = { classroomId: string; groupId: string; subjectId: string; teacherId: string; date: string; start: string; end: string };
export async function createBooking(db: RoomixDB, input: BookingInput, status: 'pending' | 'approved' = 'pending') {
  if (status === 'approved') requireAdmin();
  return db.transaction('rw', db.tables, async () => {
    await checkSlot(db, input);
    const b = { id: uid('bk'), ...input, status, createdAt: Date.now() };
    await db.tbl('bookings').add(b);
    await log(db, 'booking.create', { id: b.id });
    await notify(db, 'notif_new_request', input.classroomId);
    return b;
  });
}
async function decide(db: RoomixDB, id: string, to: 'approved' | 'rejected') {
  requireAdmin();
  return db.transaction('rw', db.tables, async () => {
    const b = await db.tbl('bookings').get(id);
    if (!b || b.status !== 'pending') throw new RuleError('invalid');
    if (to === 'approved') await checkSlot(db, b);
    await db.tbl('bookings').update(id, { status: to });
    await log(db, `booking.${to}`, { id });
    await notify(db, to === 'approved' ? 'notif_approved' : 'notif_rejected', b.classroomId);
  });
}
export const approveBooking = (db: RoomixDB, id: string) => decide(db, id, 'approved');
export const rejectBooking = (db: RoomixDB, id: string) => decide(db, id, 'rejected');

export type RecurringInput = BookingInput & { startDate?: string; weeks: number };
/** Génère toutes les occurrences hebdomadaires dans une seule transaction : un seul conflit annule tout. */
export async function createRecurring(db: RoomixDB, input: RecurringInput, status: 'pending' | 'approved' = 'pending') {
  if (status === 'approved') requireAdmin();
  if (!Number.isInteger(input.weeks) || input.weeks < 1 || input.weeks > 52) throw new RuleError('invalid');
  const first = input.startDate ?? input.date;
  return db.transaction('rw', db.tables, async () => {
    const id = uid('rc');
    const occ: any[] = [];
    for (let i = 0; i < input.weeks; i++) {
      const date = addDays(first, 7 * i);
      try { await checkSlot(db, { ...input, date }); } catch (e) { if (e instanceof RuleError) e.detail = { date }; throw e; }
      occ.push({ id: uid('oc'), recurringId: id, classroomId: input.classroomId, groupId: input.groupId, subjectId: input.subjectId, teacherId: input.teacherId, date, start: input.start, end: input.end, status });
    }
    const { weeks, groupId, subjectId, teacherId, classroomId, start, end } = input;
    const rec = { id, classroomId, groupId, subjectId, teacherId, startDate: first, weeks, start, end, status, createdAt: Date.now() };
    await db.tbl('recurring_bookings').add(rec);
    await db.tbl('booking_occurrences').bulkAdd(occ);
    await log(db, 'recurring.create', { id, weeks });
    await notify(db, 'notif_new_request', classroomId);
    return { rec, occurrences: occ };
  });
}
async function decideRecurring(db: RoomixDB, id: string, to: 'approved' | 'rejected') {
  requireAdmin();
  return db.transaction('rw', db.tables, async () => {
    const rec = await db.tbl('recurring_bookings').get(id);
    if (!rec || rec.status !== 'pending') throw new RuleError('invalid');
    const occ = await db.tbl('booking_occurrences').where('recurringId').equals(id).toArray();
    if (to === 'approved') for (const o of occ) { try { await checkSlot(db, o); } catch (e) { if (e instanceof RuleError) e.detail = { date: o.date }; throw e; } }
    await db.tbl('booking_occurrences').where('recurringId').equals(id).modify({ status: to });
    await db.tbl('recurring_bookings').update(id, { status: to });
    await notify(db, to === 'approved' ? 'notif_approved' : 'notif_rejected', rec.classroomId);
  });
}
export const approveRecurring = (db: RoomixDB, id: string) => decideRecurring(db, id, 'approved');
export const rejectRecurring = (db: RoomixDB, id: string) => decideRecurring(db, id, 'rejected');

export async function setClassroomStatus(db: RoomixDB, id: string, status: 'open' | 'closed') {
  requireAdmin();
  await db.tbl('classrooms').update(id, { status });
  await log(db, 'classroom.status', { id, status });
  await notify(db, 'notif_timetable', id);
}
export async function setDeviceApproval(db: RoomixDB, id: string, approved: boolean) {
  requireAdmin();
  await db.tbl('approved_devices').update(id, { approved });
  await log(db, 'device.approval', { id, approved });
}

export type Status = 'free' | 'occupied' | 'reserved' | 'closed';
export async function roomStatus(db: RoomixDB, room: any, date: string, time: string): Promise<Status> {
  if (room.status === 'closed') return 'closed';
  const m = await db.tbl('maintenance_tasks').where('classroomId').equals(room.id).filter((x) => x.status === 'active' && x.from <= date && date <= x.to).count();
  if (m) return 'closed';
  const slots = await occupied(db, room.id, date);
  const t = toMin(time);
  if (slots.some((s) => toMin(s.start) <= t && t < toMin(s.end))) return 'occupied';
  if (slots.some((s) => s.src !== 'lesson' && toMin(s.start) > t)) return 'reserved';
  return 'free';
}
export async function slotStatus(db: RoomixDB, roomId: string, date: string, start: string, end: string): Promise<Status> {
  try { await checkSlot(db, { classroomId: roomId, date, start, end }); return 'free'; } catch (e) {
    if (!(e instanceof RuleError)) throw e;
    return e.code === 'conflict' ? 'occupied' : e.code === 'exam' ? 'reserved' : 'closed';
  }
}

export type Entry = { kind: 'lesson' | 'booking' | 'occurrence'; weekday: number; date: string | null; start: string; end: string; classroomId: string; subjectId: string; teacherId: string; groupId: string };
export async function entries(db: RoomixDB, f: { teacherId?: string; roomId?: string } = {}, today = isoDate()): Promise<Entry[]> {
  const out: Entry[] = [];
  const add = (kind: Entry['kind'], x: any, date: string | null) => out.push({ kind, weekday: date ? weekdayOf(date) : x.weekday, date, start: x.start, end: x.end, classroomId: x.classroomId, subjectId: x.subjectId, teacherId: x.teacherId, groupId: x.groupId });
  for (const l of await db.tbl('lessons').toArray()) add('lesson', l, null);
  for (const b of await db.tbl('bookings').filter((b) => b.status === 'approved' && b.date >= today).toArray()) add('booking', b, b.date);
  for (const o of await db.tbl('booking_occurrences').filter((o) => o.status === 'approved' && o.date >= today).toArray()) add('occurrence', o, o.date);
  return out
    .filter((e) => (!f.teacherId || e.teacherId === f.teacherId) && (!f.roomId || e.classroomId === f.roomId))
    .sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start) || (a.date ?? '').localeCompare(b.date ?? ''));
}

/** Taux d'occupation (08:00-18:00, lundi-vendredi) pour la semaine commençant à `monday`. */
export async function utilization(db: RoomixDB, monday: string) {
  const rooms = await db.tbl('classrooms').toArray();
  const perDay: number[] = [];
  for (let d = 0; d < 5; d++) {
    const date = addDays(monday, d);
    let used = 0;
    for (const r of rooms) for (const s of await occupied(db, r.id, date)) used += Math.max(0, Math.min(toMin(s.end), 1080) - Math.max(toMin(s.start), 480));
    perDay.push(Math.min(100, Math.round((100 * used) / (rooms.length * 600))));
  }
  return { perDay, overall: Math.round(perDay.reduce((a, b) => a + b, 0) / 5) };
}

export async function setAttendance(db: RoomixDB, a: { classroomId: string; date: string; studentId: string; present: boolean }) {
  await db.tbl('attendance').put({ id: `${a.classroomId}|${a.date}|${a.studentId}`, ...a });
  const rows = await db.tbl('attendance').where('classroomId').equals(a.classroomId).filter((r) => r.date === a.date).toArray();
  await db.tbl('lesson_usage').put({ id: `${a.classroomId}|${a.date}`, classroomId: a.classroomId, date: a.date, absentCount: rows.filter((r) => !r.present).length });
}

/* ───────── Gestion (administrateur) : enseignants, matières, planning ───────── */
const clean = (v: unknown) => String(v ?? '').trim().slice(0, 120);
export type TeacherInput = { name: string; subjectId?: string; phone?: string; email?: string; note?: string; photo?: string };

export async function saveTeacher(db: RoomixDB, input: TeacherInput, id?: string): Promise<string> {
  requireAdmin();
  const name = clean(input.name); if (!name) throw new RuleError('name_required');
  const row = { fr: name, ar: name, subjectId: input.subjectId || undefined, phone: clean(input.phone), email: clean(input.email), note: clean(input.note), ...(input.photo !== undefined ? { photo: input.photo } : {}) };
  if (id) { await db.tbl('teachers').update(id, row); await log(db, 'teacher.update', { id }); return id; }
  const nid = uid('t'); await db.tbl('teachers').add({ id: nid, ...row }); await log(db, 'teacher.add', { id: nid }); return nid;
}
/** Un enseignant modifie sa propre fiche (nom, contact, photo) ; l'administrateur peut tout modifier. */
export async function saveOwnProfile(db: RoomixDB, input: { name?: string; phone?: string; email?: string; note?: string; photo?: string }) {
  const row: any = { phone: clean(input.phone), email: clean(input.email), note: clean(input.note) };
  if (input.photo !== undefined) row.photo = input.photo;
  if (session.role === 'teacher' && session.teacherId) {
    const name = clean(input.name); if (name) { row.fr = name; row.ar = name; }
    await db.tbl('teachers').update(session.teacherId, row);
  } else if (session.role === 'admin') {
    const name = clean(input.name); if (name) row.name = name;
    if (await db.tbl('profiles').get('p-admin')) await db.tbl('profiles').update('p-admin', row); else await db.tbl('profiles').add({ id: 'p-admin', role: 'admin', ...row });
  } else throw new RuleError('forbidden');
}
export async function deleteTeacher(db: RoomixDB, id: string) {
  requireAdmin();
  const used = (await db.tbl('lessons').where('teacherId').equals(id).count()) + (await db.tbl('bookings').where('teacherId').equals(id).count());
  if (used) throw new RuleError('in_use');
  await db.tbl('teachers').delete(id); await log(db, 'teacher.delete', { id });
}
export async function saveSubject(db: RoomixDB, name: string, id?: string): Promise<string> {
  requireAdmin(); const n = clean(name); if (!n) throw new RuleError('name_required');
  if (id) { await db.tbl('subjects').update(id, { fr: n, ar: n }); return id; }
  const nid = uid('s'); await db.tbl('subjects').add({ id: nid, fr: n, ar: n }); return nid;
}
export async function deleteSubject(db: RoomixDB, id: string) {
  requireAdmin();
  const used = (await db.tbl('lessons').filter((l) => l.subjectId === id).count()) + (await db.tbl('bookings').filter((b) => b.subjectId === id).count()) + (await db.tbl('teachers').filter((x) => x.subjectId === id).count());
  if (used) throw new RuleError('in_use');
  await db.tbl('subjects').delete(id);
}
export type LessonInput = { classroomId: string; weekday: number; start: string; end: string; subjectId: string; teacherId: string; groupId: string };
/** Ajoute un cours hebdomadaire : refuse le chevauchement de salle, d'enseignant ou de groupe. */
export async function addLesson(db: RoomixDB, i: LessonInput): Promise<string> {
  requireAdmin();
  const okT = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  if (!okT(i.start) || !okT(i.end) || toMin(i.start) >= toMin(i.end) || !(i.weekday >= 1 && i.weekday <= 7)) throw new RuleError('invalid');
  const [room, teacher, subject, group] = await Promise.all([db.tbl('classrooms').get(i.classroomId), db.tbl('teachers').get(i.teacherId), db.tbl('subjects').get(i.subjectId), db.tbl('academic_groups').get(i.groupId)]);
  if (!room || !teacher || !subject || !group) throw new RuleError('invalid');
  if (room.status === 'closed') throw new RuleError('closed');
  if (group.size > room.capacity) throw new RuleError('capacity');
  const same = (await db.tbl('lessons').where('weekday').equals(i.weekday).toArray()).filter((l) => overlap(i.start, i.end, l.start, l.end));
  if (same.some((l) => l.classroomId === i.classroomId)) throw new RuleError('conflict');
  if (same.some((l) => l.teacherId === i.teacherId)) throw new RuleError('teacher_conflict');
  if (same.some((l) => l.groupId === i.groupId)) throw new RuleError('group_conflict');
  const id = uid('l'); await db.tbl('lessons').add({ id, ...i }); await log(db, 'lesson.add', { id }); return id;
}
export async function deleteLesson(db: RoomixDB, id: string) { requireAdmin(); await db.tbl('lessons').delete(id); await log(db, 'lesson.delete', { id }); }
/** Supprime les données d'exemple (enseignants, matières, cours, réservations…) ; garde salles, groupes, jours fériés et appareils. */
export async function clearPeopleData(db: RoomixDB) {
  requireAdmin();
  for (const t of ['teachers', 'subjects', 'lessons', 'bookings', 'recurring_bookings', 'booking_occurrences', 'attendance', 'lesson_usage', 'notifications', 'examinations', 'exam_sessions', 'maintenance_tasks', 'maintenance_reports'])
    await db.tbl(t).clear();
  await db.tbl('profiles').filter((p) => p.role === 'teacher').delete();
}

/* ───────── Occupation des salles à une date/heure précises ───────── */
export type RoomNow = { room: any; status: Status; current?: Slot; next?: Slot };
export async function occupancyAt(db: RoomixDB, date: string, time: string): Promise<RoomNow[]> {
  const rooms = (await db.tbl('classrooms').toArray()).sort((a, b) => a.no.localeCompare(b.no)); const t = toMin(time);
  return Promise.all(rooms.map(async (room) => {
    const slots = (await occupied(db, room.id, date)).sort((a, b) => toMin(a.start) - toMin(b.start));
    return { room, status: await roomStatus(db, room, date, time), current: slots.find((s) => toMin(s.start) <= t && t < toMin(s.end)), next: slots.find((s) => toMin(s.start) > t) };
  }));
}
/** Où est l'enseignant à cette heure (cours en cours) et quel est son prochain cours du jour. */
export async function teacherAt(db: RoomixDB, teacherId: string, date: string, time: string) {
  const t = toMin(time); const list = (await entries(db, { teacherId }, date)).filter((e) => (e.date ? e.date === date : e.weekday === weekdayOf(date))).sort((a, b) => toMin(a.start) - toMin(b.start));
  return { current: list.find((e) => toMin(e.start) <= t && t < toMin(e.end)), next: list.find((e) => toMin(e.start) > t) };
}
