import { describe, it, expect } from 'vitest';
import { freshDb, asAdmin, base } from './helpers';
import { TABLES } from '../src/db';
import * as S from '../src/service';

const code = (p: Promise<any>) => p.then(() => 'ok', (e) => e.code);

describe('données initiales', () => {
  it('crée exactement 12 salles et les 25 tables', async () => {
    const db = await freshDb();
    expect(await db.tbl('classrooms').count()).toBe(12);
    expect((await db.tbl('classrooms').toArray()).map((r) => r.no).sort()[11]).toBe('12');
    expect(TABLES.length).toBe(25);
    expect(await db.tbl('lessons').count()).toBeGreaterThan(20);
    expect(await db.tbl('classroom_equipment').count()).toBeGreaterThan(12);
  });
  it("n'écrase pas les données au second lancement", async () => {
    const db = await freshDb(); const { seedIfEmpty } = await import('../src/seed');
    expect(await seedIfEmpty(db)).toBe(false); expect(await db.tbl('classrooms').count()).toBe(12);
  });
});

describe('règles de réservation', () => {
  it('empêche deux réservations approuvées qui se chevauchent', async () => {
    const db = await freshDb(); await asAdmin();
    await S.createBooking(db, base, 'approved');
    expect(await code(S.createBooking(db, { ...base, start: '11:00', end: '13:00' }))).toBe('conflict');
    expect(await code(S.createBooking(db, { ...base, start: '10:00', end: '12:00' }))).toBe('conflict');
    expect(await code(S.createBooking(db, { ...base, start: '10:30', end: '11:00' }))).toBe('conflict');
  });
  it('autorise des créneaux contigus et une autre salle', async () => {
    const db = await freshDb(); await asAdmin();
    await S.createBooking(db, base, 'approved');
    expect(await code(S.createBooking(db, { ...base, start: '12:00', end: '14:00' }))).toBe('ok');
    expect(await code(S.createBooking(db, { ...base, classroomId: 'room-02' }))).toBe('ok');
  });
  it("une demande en attente ne bloque pas, mais l'approbation re-vérifie le conflit", async () => {
    const db = await freshDb(); await asAdmin();
    const a = await S.createBooking(db, base); const b = await S.createBooking(db, { ...base, teacherId: 't2' });
    await S.approveBooking(db, a.id);
    expect(await code(S.approveBooking(db, b.id))).toBe('conflict');
    expect((await db.tbl('bookings').get(b.id)).status).toBe('pending');
  });
  it("tient compte de l'emploi du temps hebdomadaire existant", async () => {
    const db = await freshDb();
    const l = (await db.tbl('lessons').toArray())[0];
    const monday = '2027-03-08'; const date = S.addDays(monday, l.weekday - 1);
    expect(await code(S.createBooking(db, { ...base, classroomId: l.classroomId, date, start: l.start, end: l.end }))).toBe('conflict');
  });
  it('bloque une salle fermée, puis la rouvre', async () => {
    const db = await freshDb(); await asAdmin();
    await S.setClassroomStatus(db, 'room-01', 'closed');
    expect(await code(S.createBooking(db, base))).toBe('closed');
    expect(await S.roomStatus(db, await db.tbl('classrooms').get('room-01'), '2027-03-07', '10:00')).toBe('closed');
    await S.setClassroomStatus(db, 'room-01', 'open');
    expect(await code(S.createBooking(db, base))).toBe('ok');
  });
  it('bloque pendant une maintenance', async () => {
    const db = await freshDb();
    expect(await code(S.createBooking(db, { ...base, classroomId: 'room-05', date: '2027-02-02' }))).toBe('maintenance');
    expect(await code(S.createBooking(db, { ...base, classroomId: 'room-05', date: '2027-02-07' }))).toBe('ok');
  });
  it("bloque pendant une session d'examen", async () => {
    const db = await freshDb();
    expect(await code(S.createBooking(db, { ...base, classroomId: 'room-04', date: '2027-01-20', start: '09:00', end: '10:00' }))).toBe('exam');
    expect(await code(S.createBooking(db, { ...base, classroomId: 'room-04', date: '2027-01-20', start: '14:00', end: '16:00' }))).not.toBe('exam');
  });
  it('bloque les jours fériés', async () => {
    const db = await freshDb();
    expect(await code(S.createBooking(db, { ...base, date: '2027-05-01' }))).toBe('holiday');
  });
  it("vérifie la capacité de la salle par rapport à l'effectif du groupe", async () => {
    const db = await freshDb();
    expect(await code(S.createBooking(db, { ...base, classroomId: 'room-06', groupId: 'g4' }))).toBe('capacity'); // 30 < 55
    expect(await code(S.createBooking(db, { ...base, classroomId: 'room-01', groupId: 'g4' }))).toBe('ok'); // 60 >= 55
  });
  it('rejette les données invalides', async () => {
    const db = await freshDb();
    expect(await code(S.createBooking(db, { ...base, start: '12:00', end: '10:00' }))).toBe('invalid');
    expect(await code(S.createBooking(db, { ...base, date: 'demain' }))).toBe('invalid');
    expect(await code(S.createBooking(db, { ...base, classroomId: 'nope' }))).toBe('invalid');
  });
  it('un échec ne laisse aucune écriture (transaction atomique)', async () => {
    const db = await freshDb(); const n = await db.tbl('bookings').count();
    await code(S.createBooking(db, { ...base, date: '2027-05-01' }));
    expect(await db.tbl('bookings').count()).toBe(n);
  });
});

describe('réservations récurrentes', () => {
  it('génère toutes les occurrences hebdomadaires', async () => {
    const db = await freshDb(); await asAdmin();
    const { occurrences } = await S.createRecurring(db, { ...base, weeks: 4 }, 'approved');
    expect(occurrences.map((o) => o.date)).toEqual(['2027-03-07', '2027-03-14', '2027-03-21', '2027-03-28']);
    expect(await db.tbl('booking_occurrences').count()).toBe(4);
    expect(await code(S.createBooking(db, { ...base, date: '2027-03-21' }))).toBe('conflict');
  });
  it('annule tout si une seule date est en conflit', async () => {
    const db = await freshDb(); await asAdmin();
    await S.createBooking(db, { ...base, date: '2027-03-21' }, 'approved');
    const err: any = await S.createRecurring(db, { ...base, weeks: 4 }, 'approved').catch((e) => e);
    expect(err.code).toBe('conflict'); expect(err.detail.date).toBe('2027-03-21');
    expect(await db.tbl('booking_occurrences').count()).toBe(0);
    expect(await db.tbl('recurring_bookings').count()).toBe(0);
  });
  it('annule tout si une date tombe un jour férié', async () => {
    const db = await freshDb();
    const err: any = await S.createRecurring(db, { ...base, date: '2027-04-24', weeks: 2 }).catch((e) => e); // 24/04 puis 01/05
    expect(err.code).toBe('holiday'); expect(await db.tbl('booking_occurrences').count()).toBe(0);
  });
  it('limite le nombre de semaines et approuve atomiquement', async () => {
    const db = await freshDb();
    expect(await code(S.createRecurring(db, { ...base, weeks: 0 }))).toBe('invalid');
    expect(await code(S.createRecurring(db, { ...base, weeks: 53 }))).toBe('invalid');
    const { rec } = await S.createRecurring(db, { ...base, weeks: 3 });
    expect(await code(S.approveRecurring(db, rec.id))).toBe('forbidden');
    await asAdmin(); await S.approveRecurring(db, rec.id);
    expect((await db.tbl('booking_occurrences').toArray()).every((o) => o.status === 'approved')).toBe(true);
  });
});

describe('statuts, statistiques et présence', () => {
  it('calcule libre / occupée / réservée', async () => {
    const db = await freshDb(); await asAdmin();
    const room = await db.tbl('classrooms').get('room-02');
    await S.createBooking(db, { ...base, classroomId: 'room-02', start: '14:00', end: '16:00' }, 'approved');
    expect(await S.roomStatus(db, room, '2027-03-07', '09:00')).toBe('reserved');
    expect(await S.roomStatus(db, room, '2027-03-07', '15:00')).toBe('occupied');
    expect(await S.roomStatus(db, room, '2027-03-07', '17:00')).toBe('free');
  });
  it("le taux d'utilisation reste entre 0 et 100", async () => {
    const db = await freshDb(); const u = await S.utilization(db, '2027-03-08');
    expect(u.perDay).toHaveLength(5); expect(u.overall).toBeGreaterThan(0); expect(u.perDay.every((x) => x >= 0 && x <= 100)).toBe(true);
  });
  it('enregistre la présence', async () => {
    const db = await freshDb();
    await S.setAttendance(db, { classroomId: 'room-01', date: '2027-03-08', studentId: 'g1-s1', present: false });
    expect((await db.tbl('lesson_usage').get('room-01|2027-03-08')).absentCount).toBe(1);
    await S.setAttendance(db, { classroomId: 'room-01', date: '2027-03-08', studentId: 'g1-s1', present: true });
    expect((await db.tbl('lesson_usage').get('room-01|2027-03-08')).absentCount).toBe(0);
  });
});
