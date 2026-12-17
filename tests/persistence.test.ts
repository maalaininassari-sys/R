import { describe, it, expect } from 'vitest';
import { freshDb, asAdmin, base } from './helpers';
import { RoomixDB, uid, backupToLocalStorage, restoreFromLocalStorage, exportJSON, importJSON, importData, enableAutoBackup } from '../src/db';
import { createBooking } from '../src/service';
import { buildTable, toCSV } from '../src/exporter';

describe('persistance hors ligne', () => {
  it('les données survivent à la fermeture et à la réouverture de la base', async () => {
    const db = await freshDb(); await asAdmin();
    const b = await createBooking(db, base, 'approved'); const name = db.name; db.close();
    const again = new RoomixDB(name);
    expect((await again.tbl('bookings').get(b.id)).status).toBe('approved');
  });
  it('restaure depuis la copie localStorage quand IndexedDB est vide', async () => {
    const db = await freshDb(); await asAdmin();
    const b = await createBooking(db, base, 'approved'); await backupToLocalStorage(db);
    const empty = new RoomixDB('t_' + uid());
    expect(await empty.tbl('classrooms').count()).toBe(0);
    expect(await restoreFromLocalStorage(empty)).toBe(true);
    expect(await empty.tbl('classrooms').count()).toBe(12); expect((await empty.tbl('bookings').get(b.id)).id).toBe(b.id);
  });
  it('la copie automatique suit les écritures', async () => {
    const db = await freshDb(); enableAutoBackup(db);
    await db.tbl('notifications').add({ id: 'auto-1', type: 'notif_room_free', params: { classroomId: 'room-01' }, createdAt: 1, read: false });
    await new Promise((r) => setTimeout(r, 700));
    expect(localStorage.getItem('roomix_backup_v1')).toContain('auto-1');
  });
  it('export puis import JSON redonne les mêmes données', async () => {
    const a = await freshDb(); await asAdmin(); await createBooking(a, base, 'approved');
    const json = await exportJSON(a); const b = new RoomixDB('t_' + uid());
    expect(await importJSON(b, json)).toBe(true);
    expect(await b.tbl('bookings').count()).toBe(await a.tbl('bookings').count());
    expect(await b.tbl('lessons').count()).toBe(await a.tbl('lessons').count());
  });
  it('rejette un fichier invalide sans toucher aux données', async () => {
    const db = await freshDb(); const n = await db.tbl('classrooms').count();
    expect(await importJSON(db, 'pas du json')).toBe(false);
    expect(await importData(db, { classrooms: 'x' })).toBe(false);
    expect(await importData(db, { foo: [] })).toBe(false);
    expect(await db.tbl('classrooms').count()).toBe(n);
  });
});

describe('export emploi du temps', () => {
  it('produit des en-têtes et des noms en français puis en arabe', async () => {
    const db = await freshDb();
    const fr = await buildTable(db, 'fr'); const ar = await buildTable(db, 'ar');
    expect(fr.header).toEqual(['Jour', 'Heure', 'Salle', 'Matière', 'Enseignant', 'Groupe']);
    expect(ar.header[0]).toBe('اليوم'); expect(ar.rows.length).toBe(fr.rows.length);
    expect(fr.rows[0][2]).toMatch(/^Salle \d\d$/); expect(ar.rows[0][2]).toMatch(/^القاعة \d\d$/);
  });
  it("filtre par professeur et protège le CSV (BOM, guillemets)", async () => {
    const db = await freshDb();
    const all = await buildTable(db, 'fr'); const mine = await buildTable(db, 'fr', { teacherId: 't1' });
    expect(mine.rows.length).toBeGreaterThan(0); expect(mine.rows.length).toBeLessThan(all.rows.length);
    expect(mine.rows.every((r) => r[4] === 'Dr. Ahmed El Mansouri')).toBe(true);
    const csv = toCSV(['a', 'b'], [['x;y', 'dit "oui"']]);
    expect(csv.charCodeAt(0)).toBe(0xfeff); expect(csv).toContain('"x;y";"dit ""oui"""');
  });
});
