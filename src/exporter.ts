import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { RoomixDB } from './db';
import { entries, type Entry } from './service';
import { tl, loc, roomName, type Lang } from './i18n';

export type Table = { header: string[]; rows: string[][] };

export async function buildTable(db: RoomixDB, lang: Lang, scope: { teacherId?: string; roomId?: string } = {}): Promise<Table> {
  const [rooms, subj, teachers, groups, list] = await Promise.all([
    db.tbl('classrooms').toArray(), db.tbl('subjects').toArray(), db.tbl('teachers').toArray(), db.tbl('academic_groups').toArray(), entries(db, scope),
  ]);
  const by = (a: any[]) => new Map(a.map((x) => [x.id, x]));
  const R = by(rooms), S = by(subj), T = by(teachers), G = by(groups);
  const header = (['col_day', 'col_time', 'col_room', 'col_subject', 'col_teacher', 'col_group'] as const).map((k) => tl(lang, k));
  const rows = list.map((e: Entry) => [
    tl(lang, `d${e.weekday}` as any) + (e.date ? ` ${e.date}` : ''), `${e.start}-${e.end}`, roomName(R.get(e.classroomId), lang),
    loc(S.get(e.subjectId), lang), loc(T.get(e.teacherId), lang), G.get(e.groupId)?.name ?? '',
  ]);
  return { header, rows };
}

/** CSV UTF-8 avec BOM (Excel lit correctement l'arabe), séparateur « ; » (Excel en français). */
export function toCSV(header: string[], rows: string[][]): string {
  const q = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return '\uFEFF' + [header, ...rows].map((r) => r.map(q).join(';')).join('\r\n');
}

/** PDF : le tableau est dessiné sur canvas (le navigateur gère les lettres arabes liées et le RTL), puis placé dans un PDF A4. */
export async function renderPdf(header: string[], rows: string[][], title: string, lang: Lang): Promise<ArrayBuffer> {
  const { jsPDF } = await import('jspdf');
  const rtl = lang === 'ar';
  try { await Promise.all([document.fonts.load('600 26px Cairo'), document.fonts.load('600 26px Montserrat')]); } catch { /* polices système */ }
  const W = 1240, H = 1754, M = 70, RH = 54, perPage = Math.floor((H - 260) / RH) - 1;
  const cols = header.length, cw = (W - 2 * M) / cols;
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  for (let p = 0; p < pages; p++) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d')!;
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl ? 'right' : 'left'; x.textBaseline = 'middle';
    x.font = "700 40px Cairo, Montserrat, sans-serif"; x.fillStyle = '#0B192C';
    x.fillText(`ROOMIX — ${title}`, rtl ? W - M : M, 110);
    const cell = (i: number, y: number, s: string) => x.fillText(s, rtl ? W - M - i * cw - 10 : M + i * cw + 10, y);
    x.fillStyle = '#1E3E62'; x.fillRect(M, 170, W - 2 * M, RH);
    x.fillStyle = '#fff'; x.font = '700 24px Cairo, Montserrat, sans-serif';
    header.forEach((h, i) => cell(i, 170 + RH / 2, h));
    x.font = '400 22px Cairo, Montserrat, sans-serif';
    rows.slice(p * perPage, (p + 1) * perPage).forEach((r, k) => {
      const y = 170 + RH * (k + 1);
      x.fillStyle = k % 2 ? '#EEF3FA' : '#fff'; x.fillRect(M, y, W - 2 * M, RH);
      x.fillStyle = '#0B192C'; r.forEach((s, i) => cell(i, y + RH / 2, s));
    });
    x.fillStyle = '#6b7a90'; x.font = '400 20px Montserrat, sans-serif'; x.textAlign = 'center'; x.direction = 'ltr';
    x.fillText(`${p + 1} / ${pages}`, W / 2, H - 60);
    if (p) pdf.addPage();
    pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
  }
  return pdf.output('arraybuffer');
}

const b64 = (bytes: Uint8Array) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };

/** Android : écrit dans le cache puis ouvre la feuille de partage. Navigateur : téléchargement classique. */
export async function saveFile(name: string, mime: string, payload: { text?: string; bytes?: ArrayBuffer }) {
  const bytes = payload.bytes ? new Uint8Array(payload.bytes) : new TextEncoder().encode(payload.text ?? '');
  if (Capacitor.isNativePlatform()) {
    const r = await Filesystem.writeFile({ path: name, data: b64(bytes), directory: Directory.Cache });
    await Share.share({ title: name, url: r.uri, dialogTitle: name });
    return;
  }
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
