import { RoomixDB, uid } from '../src/db';
import { seedIfEmpty } from '../src/seed';
import { session, setupAdminPin, enterAdmin, leave } from '../src/security';

export async function freshDb() {
  localStorage.clear(); leave();
  const db = new RoomixDB('t_' + uid());
  await seedIfEmpty(db);
  return db;
}
export async function asAdmin() {
  await setupAdminPin('1234');
  await enterAdmin('1234');
}
export const base = { classroomId: 'room-01', groupId: 'g1', subjectId: 's1', teacherId: 't1', date: '2027-03-07', start: '10:00', end: '12:00' }; // dimanche : aucun cours
export { session };
