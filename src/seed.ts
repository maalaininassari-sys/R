import { RoomixDB } from './db';

const T = [
  ['Dr. Ahmed El Mansouri', 'د. أحمد المنصوري'], ['Dr. Fatima Zahra', 'د. فاطمة الزهراء'], ['Pr. Youssef Khalid', 'أ. يوسف خالد'],
  ['Dr. Salma Benjelloun', 'د. سلمى بنجلون'], ['Pr. Omar Idrissi', 'أ. عمر الإدريسي'], ['Dr. Nadia Tazi', 'د. نادية التازي'],
];
const SUBJ = [
  ['Mathématiques', 'رياضيات'], ['Physique', 'فيزياء'], ['Chimie', 'كيمياء'], ['Informatique', 'إعلاميات'], ['Électronique', 'إلكترونيات'], ['Anglais', 'إنجليزية'],
];
const CAP = [60, 45, 40, 50, 35, 30, 60, 40, 40, 55, 30, 25];
const EQ = ['projector', 'board', 'ac', 'computers', 'lab', 'wifi'];
const SLOTS: [string, string][] = [['08:00', '10:00'], ['10:00', '12:00'], ['14:00', '16:00'], ['16:00', '18:00']];

/** demo=false (application) : salles, groupes et jours fériés seulement, AUCUN nom d'enseignant/matière inventé. demo=true (tests) : jeu d'exemple complet. */
export async function seedIfEmpty(db: RoomixDB, demo = true): Promise<boolean> {
  if ((await db.tbl('classrooms').count()) > 0) return false;
  const put = (t: string, rows: any[]) => db.tbl(t).bulkAdd(rows);
  await db.transaction('rw', db.tables, async () => {
    await put('roles', [{ id: 'admin', fr: 'Administrateur', ar: 'مدير' }, { id: 'teacher', fr: 'Professeur', ar: 'أستاذ' }]);
    await put('departments', [{ id: 'dep-sci', fr: 'Sciences', ar: 'العلوم' }, { id: 'dep-info', fr: 'Informatique', ar: 'الإعلاميات' }]);
    await put('academic_programs', [{ id: 'prog-1', departmentId: 'dep-sci', fr: 'Licence Sciences', ar: 'إجازة العلوم' }]);
    await put('academic_levels', [{ id: 'lvl-1', programId: 'prog-1', fr: 'Année 1', ar: 'السنة 1' }]);
    await put('academic_groups', [
      { id: 'g1', name: 'G1', levelId: 'lvl-1', size: 24 }, { id: 'g2', name: 'G2', levelId: 'lvl-1', size: 22 },
      { id: 'g3', name: 'G3', levelId: 'lvl-1', size: 20 }, { id: 'g4', name: 'G4', levelId: 'lvl-1', size: 55 },
    ]);
    await put('students', ['g1', 'g2', 'g3', 'g4'].flatMap((g) => Array.from({ length: 8 }, (_, i) => ({ id: `${g}-s${i + 1}`, groupId: g, no: String(i + 1).padStart(2, '0') }))));
    if (demo) await put('teachers', T.map(([fr, ar], i) => ({ id: `t${i + 1}`, fr, ar, subjectId: `s${(i % 6) + 1}` })));
    await put('profiles', [{ id: 'p-admin', role: 'admin' }, ...(demo ? T.map((_, i) => ({ id: `p-t${i + 1}`, role: 'teacher', teacherId: `t${i + 1}` })) : [])]);
    if (demo) await put('subjects', SUBJ.map(([fr, ar], i) => ({ id: `s${i + 1}`, fr, ar })));
    const rooms = CAP.map((c, i) => ({ id: `room-${String(i + 1).padStart(2, '0')}`, no: String(i + 1).padStart(2, '0'), capacity: c, status: 'open', floor: 1 + (i % 3) }));
    await put('classrooms', rooms);
    await put('classroom_equipment', rooms.flatMap((r, i) => EQ.filter((_, k) => k < 2 || (i + k) % 2 === 0).map((e) => ({ id: `${r.id}-${e}`, classroomId: r.id, type: e }))));
    await put('academic_calendar', [
      { id: 'cal-1', type: 'holiday', from: '2027-01-11', to: '2027-01-11', fr: "Manifeste de l'indépendance", ar: 'ذكرى تقديم وثيقة الاستقلال' },
      { id: 'cal-2', type: 'holiday', from: '2027-05-01', to: '2027-05-01', fr: 'Fête du travail', ar: 'عيد الشغل' },
      { id: 'cal-3', type: 'holiday', from: '2027-07-30', to: '2027-07-30', fr: 'Fête du Trône', ar: 'عيد العرش' },
    ]);
    if (!demo) return;
    const lessons: any[] = [];
    rooms.forEach((r, i) => {
      for (let d = 1; d <= 5; d++) SLOTS.forEach(([start, end], s) => {
        if ((i + d + s) % 3 !== 0) return;
        lessons.push({ id: `l-${r.no}-${d}-${s}`, classroomId: r.id, weekday: d, start, end, subjectId: `s${((i + d + s) % 6) + 1}`, teacherId: `t${((i + s) % 6) + 1}`, groupId: `g${((i + d) % 3) + 1}` });
      });
    });
    await put('lessons', lessons);
    await put('examinations', [{ id: 'ex-1', subjectId: 's1', fr: 'Examen de Mathématiques', ar: 'امتحان الرياضيات' }]);
    await put('exam_sessions', [{ id: 'exs-1', examId: 'ex-1', classroomId: 'room-04', date: '2027-01-20', start: '08:00', end: '12:00' }]);
    await put('maintenance_tasks', [{ id: 'mt-1', classroomId: 'room-05', from: '2027-02-01', to: '2027-02-03', status: 'active', fr: 'Peinture', ar: 'صباغة' }]);
    await put('maintenance_reports', [{ id: 'mr-1', classroomId: 'room-05', fr: 'Projecteur à remplacer', ar: 'جهاز العرض يحتاج إلى استبدال', createdAt: Date.now() }]);
    await put('bookings', [
      { id: 'bk-seed-1', classroomId: 'room-01', groupId: 'g1', subjectId: 's2', teacherId: 't2', date: '2026-12-14', start: '14:00', end: '16:00', status: 'pending', createdAt: Date.now() - 3e6 },
      { id: 'bk-seed-2', classroomId: 'room-03', groupId: 'g2', subjectId: 's3', teacherId: 't3', date: '2026-12-15', start: '10:00', end: '12:00', status: 'approved', createdAt: Date.now() - 2e6 },
      { id: 'bk-seed-3', classroomId: 'room-08', groupId: 'g3', subjectId: 's4', teacherId: 't4', date: '2026-12-16', start: '08:00', end: '10:00', status: 'rejected', createdAt: Date.now() - 1e6 },
    ]);
    await put('notifications', [
      { id: 'n-1', type: 'notif_new_request', params: { classroomId: 'room-01' }, createdAt: Date.now() - 3e6, read: false },
      { id: 'n-2', type: 'notif_room_free', params: { classroomId: 'room-03' }, createdAt: Date.now() - 4e6, read: false },
    ]);
  });
  return true;
}
