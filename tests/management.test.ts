import { describe, it, expect, beforeEach } from 'vitest';
import { RoomixDB, uid } from '../src/db';
import { seedIfEmpty } from '../src/seed';
import { asAdmin, session } from './helpers';
import * as sec from '../src/security';
import * as S from '../src/service';

const emptyDb = async () => { localStorage.clear(); sec.leave(); const db = new RoomixDB('m_' + uid()); await seedIfEmpty(db, false); return db; };

describe('démarrage vide : aucun nom inventé', () => {
  it('crée salles, groupes et jours fériés mais ni enseignants, ni matières, ni cours', async () => {
    const db = await emptyDb();
    expect(await db.tbl('classrooms').count()).toBe(12); expect(await db.tbl('academic_groups').count()).toBeGreaterThan(0);
    for (const t of ['teachers', 'subjects', 'lessons', 'bookings', 'notifications']) expect(await db.tbl(t).count(), t).toBe(0);
  });
});

describe('gestion administrateur : enseignants, matières, planning', () => {
  beforeEach(() => { localStorage.clear(); sec.leave(); });

  it("réserve la gestion à l'administrateur et exige un nom", async () => {
    const db = await emptyDb();
    await expect(S.saveTeacher(db, { name: 'X' })).rejects.toBeInstanceOf(S.RuleError);
    await asAdmin();
    await expect(S.saveTeacher(db, { name: '  ' })).rejects.toMatchObject({ code: 'name_required' });
    const id = await S.saveTeacher(db, { name: 'Nom saisi', phone: '0600' });
    expect((await db.tbl('teachers').get(id)).fr).toBe('Nom saisi');
  });

  it('refuse les chevauchements de salle, d’enseignant et de groupe, accepte « celui qui vient après »', async () => {
    const db = await emptyDb(); await asAdmin();
    const [t1, t2] = [await S.saveTeacher(db, { name: 'A' }), await S.saveTeacher(db, { name: 'B' })]; const sb = await S.saveSubject(db, 'M1');
    const L = (o: object) => S.addLesson(db, { classroomId: 'room-01', weekday: 1, start: '08:00', end: '10:00', subjectId: sb, teacherId: t1, groupId: 'g1', ...o });
    await L({});
    await expect(L({ teacherId: t2, groupId: 'g2' })).rejects.toMatchObject({ code: 'conflict' });
    await expect(L({ classroomId: 'room-02', groupId: 'g2' })).rejects.toMatchObject({ code: 'teacher_conflict' });
    await expect(L({ classroomId: 'room-02', teacherId: t2 })).rejects.toMatchObject({ code: 'group_conflict' });
    await L({ teacherId: t2, groupId: 'g2', start: '10:00', end: '12:00' }); // l'enseignant suivant, même salle, heure suivante
  });

  it('occupation à une heure donnée : occupée, libre, et prochain enseignant', async () => {
    const db = await emptyDb(); await asAdmin();
    const [t1, t2] = [await S.saveTeacher(db, { name: 'A' }), await S.saveTeacher(db, { name: 'B' })]; const sb = await S.saveSubject(db, 'M1');
    const base = { classroomId: 'room-01', weekday: 1, subjectId: sb, groupId: 'g1' };
    await S.addLesson(db, { ...base, start: '08:00', end: '10:00', teacherId: t1 }); await S.addLesson(db, { ...base, start: '10:00', end: '12:00', teacherId: t2 });
    const monday = '2027-03-08';
    const at9 = (await S.occupancyAt(db, monday, '09:00')).find((x) => x.room.id === 'room-01')!;
    expect(at9.status).toBe('occupied'); expect(at9.current!.ref.teacherId).toBe(t1); expect(at9.next!.ref.teacherId).toBe(t2);
    expect((await S.occupancyAt(db, monday, '13:00')).find((x) => x.room.id === 'room-01')!.status).toBe('free');
    expect((await S.occupancyAt(db, monday, '09:00')).find((x) => x.room.id === 'room-02')!.status).toBe('free');
    expect((await S.teacherAt(db, t2, monday, '09:00')).next!.start).toBe('10:00');
  });

  it('protège les suppressions utilisées et efface les données d’exemple', async () => {
    const db = await emptyDb(); await asAdmin();
    const t = await S.saveTeacher(db, { name: 'A' }); const sb = await S.saveSubject(db, 'M1');
    const l = await S.addLesson(db, { classroomId: 'room-01', weekday: 2, start: '08:00', end: '10:00', subjectId: sb, teacherId: t, groupId: 'g1' });
    await expect(S.deleteTeacher(db, t)).rejects.toMatchObject({ code: 'in_use' }); await expect(S.deleteSubject(db, sb)).rejects.toMatchObject({ code: 'in_use' });
    await S.deleteLesson(db, l); await S.deleteTeacher(db, t); await S.deleteSubject(db, sb);
    expect(await db.tbl('teachers').count()).toBe(0);
    const demo = new RoomixDB('d_' + uid()); await seedIfEmpty(demo); expect(await demo.tbl('teachers').count()).toBeGreaterThan(0);
    await S.clearPeopleData(demo); expect(await demo.tbl('teachers').count()).toBe(0); expect(await demo.tbl('classrooms').count()).toBe(12);
  });

  it('profil : un enseignant modifie sa fiche, l’administrateur la sienne', async () => {
    const db = await emptyDb(); await asAdmin();
    const t = await S.saveTeacher(db, { name: 'A' });
    sec.leave(); await sec.enterTeacher(db, t);
    await S.saveOwnProfile(db, { name: 'A Nouveau', phone: '0611', photo: 'data:image/jpeg;base64,AAA' });
    expect(await db.tbl('teachers').get(t)).toMatchObject({ fr: 'A Nouveau', phone: '0611', photo: 'data:image/jpeg;base64,AAA' });
    sec.leave(); await sec.enterAdmin('1234'); await S.saveOwnProfile(db, { name: 'Admin', email: 'a@b.c' });
    expect(await db.tbl('profiles').get('p-admin')).toMatchObject({ name: 'Admin', email: 'a@b.c' });
    expect(session.role).toBe('admin');
  });
});
