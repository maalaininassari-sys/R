import type { RoomixDB } from './db';

const K_PIN = 'roomix_admin_pin';
const K_DEV = 'roomix_device_id';

export type Session = { role: 'admin' | 'teacher' | null; teacherId?: string };
export const session: Session = { role: null };

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export async function sha256(s: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
}
const randHex = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)).buffer);

export function getDeviceId(): string {
  let id = localStorage.getItem(K_DEV);
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(K_DEV, id); }
  return id;
}
export const isAdminSetUp = () => !!localStorage.getItem(K_PIN);

export async function setupAdminPin(pin: string) {
  if (isAdminSetUp()) throw new Error('already_setup');
  if (!/^\d{4,8}$/.test(pin)) throw new Error('pin_invalid');
  const salt = randHex(16);
  localStorage.setItem(K_PIN, JSON.stringify({ salt, hash: await sha256(`${salt}:${pin}`) }));
}
export async function verifyAdminPin(pin: string): Promise<boolean> {
  const raw = localStorage.getItem(K_PIN);
  if (!raw || !/^\d{4,8}$/.test(pin)) return false;
  const { salt, hash } = JSON.parse(raw);
  return (await sha256(`${salt}:${pin}`)) === hash;
}
export async function enterAdmin(pin: string): Promise<boolean> {
  if (!(await verifyAdminPin(pin))) return false;
  session.role = 'admin'; session.teacherId = undefined;
  return true;
}
export function leave() { session.role = null; session.teacherId = undefined; }

/** Enregistre l'appareil. L'appareil qui a créé le PIN est le premier appareil approuvé. */
export async function ensureDevice(db: RoomixDB, approvedByDefault = true) {
  const id = getDeviceId();
  const row = await db.tbl('approved_devices').get(id);
  if (!row) await db.tbl('approved_devices').add({ id, label: 'device', approved: approvedByDefault, createdAt: Date.now() });
}
export async function deviceApproved(db: RoomixDB): Promise<boolean> {
  return !!(await db.tbl('approved_devices').get(getDeviceId()))?.approved;
}
export async function enterTeacher(db: RoomixDB, teacherId: string): Promise<{ ok: boolean; pending?: boolean }> {
  session.role = 'teacher'; session.teacherId = teacherId;
  return (await deviceApproved(db)) ? { ok: true } : { ok: true, pending: true };
}
