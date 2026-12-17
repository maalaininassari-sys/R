import { describe, it, expect, beforeEach } from 'vitest';
import { freshDb, session } from './helpers';
import * as sec from '../src/security';
import { setDeviceApproval, setClassroomStatus, approveBooking, RuleError } from '../src/service';

describe('appareil local et PIN administrateur', () => {
  beforeEach(() => { localStorage.clear(); sec.leave(); });

  it("génère un identifiant d'appareil stable", () => {
    const a = sec.getDeviceId(); expect(a.length).toBeGreaterThan(20); expect(sec.getDeviceId()).toBe(a);
  });
  it('refuse un PIN invalide et accepte 4 à 8 chiffres', async () => {
    await expect(sec.setupAdminPin('12')).rejects.toThrow('pin_invalid');
    await expect(sec.setupAdminPin('abcd')).rejects.toThrow('pin_invalid');
    await sec.setupAdminPin('2468'); expect(sec.isAdminSetUp()).toBe(true);
  });
  it('stocke un hachage SHA-256 salé, jamais le PIN en clair', async () => {
    await sec.setupAdminPin('2468');
    const raw = localStorage.getItem('roomix_admin_pin')!;
    expect(raw).not.toContain('2468'); expect(JSON.parse(raw).hash).toMatch(/^[0-9a-f]{64}$/);
  });
  it('vérifie le PIN et protège le mode administrateur', async () => {
    await sec.setupAdminPin('2468');
    expect(await sec.verifyAdminPin('0000')).toBe(false); expect(await sec.enterAdmin('0000')).toBe(false); expect(session.role).toBeNull();
    expect(await sec.enterAdmin('2468')).toBe(true); expect(session.role).toBe('admin');
  });
  it("interdit de refaire l'initialisation du PIN", async () => {
    await sec.setupAdminPin('2468'); await expect(sec.setupAdminPin('1357')).rejects.toThrow('already_setup');
  });
  it("un professeur ne peut pas exécuter d'action administrateur", async () => {
    const db = await freshDb();
    await sec.setupAdminPin('2468');
    await sec.enterTeacher(db, 't1');
    await expect(setClassroomStatus(db, 'room-01', 'closed')).rejects.toMatchObject({ code: 'forbidden' });
    await expect(approveBooking(db, 'bk-seed-1')).rejects.toBeInstanceOf(RuleError);
    await expect(setDeviceApproval(db, 'x', true)).rejects.toMatchObject({ code: 'forbidden' });
  });
  it("l'administrateur approuve et révoque un appareil", async () => {
    const db = await freshDb();
    await sec.setupAdminPin('2468'); await sec.ensureDevice(db, true);
    expect(await sec.deviceApproved(db)).toBe(true);
    await sec.enterAdmin('2468'); await setDeviceApproval(db, sec.getDeviceId(), false);
    expect(await sec.deviceApproved(db)).toBe(false);
    expect((await sec.enterTeacher(db, 't1')).pending).toBe(true);
    await sec.enterAdmin('2468'); await setDeviceApproval(db, sec.getDeviceId(), true);
    expect((await sec.enterTeacher(db, 't1')).pending).toBeUndefined();
  });
});
