import '@fontsource/montserrat/latin-400.css';
import '@fontsource/montserrat/latin-600.css';
import '@fontsource/montserrat/latin-700.css';
import '@fontsource/cairo/arabic-400.css';
import '@fontsource/cairo/arabic-600.css';
import '@fontsource/cairo/arabic-700.css';
import './style.css';
import { App as CapApp } from '@capacitor/app';
import { RoomixDB, enableAutoBackup, restoreFromLocalStorage, importJSON, exportJSON, backupToLocalStorage } from './db';
import { seedIfEmpty } from './seed';
import { t, tl, loc, roomName, getLang, setLang, loadLang, type Key, type Lang } from './i18n';
import * as S from './service';
import * as sec from './security';
import { buildTable, toCSV, renderPdf, saveFile } from './exporter';

const db = new RoomixDB();
const app = document.getElementById('app')!;
type Scr = { screen: string; params: any };
let cur: Scr = { screen: 'splash', params: {} };
const stack: Scr[] = [];
const flt = { status: 'all', cap: 0 };
const exp = { fmt: 'pdf', scope: 'mine' };
const ST: Status[] = ['free', 'occupied', 'reserved', 'closed'];
type Status = S.Status;
const COLOR: Record<Status, string> = { free: '#1fa36b', occupied: '#e0463c', reserved: '#f08a24', closed: '#7b8798' };
const TAB_SCREENS = ['dashboard', 'rooms', 'stats', 'settings'];

const esc = (s: any) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const all = (n: string) => db.tbl(n).toArray();
const idx = (a: any[]) => new Map(a.map((x) => [x.id, x]));
const nowDT = () => { const d = new Date(); return { date: S.isoDate(d), time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }; };
const isAdmin = () => sec.session.role === 'admin';
const P: Record<string, string> = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  door: '<path d="M5 21V4a1 1 0 011-1h9a1 1 0 011 1v17"/><path d="M3 21h18"/><circle cx="12.5" cy="12.5" r=".9" fill="currentColor"/>',
  chart: '<path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/>',
  more: '<circle cx="6" cy="6" r="1.6" fill="currentColor"/><circle cx="12" cy="6" r="1.6" fill="currentColor"/><circle cx="18" cy="6" r="1.6" fill="currentColor"/><circle cx="6" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18" cy="12" r="1.6" fill="currentColor"/><circle cx="6" cy="18" r="1.6" fill="currentColor"/><circle cx="12" cy="18" r="1.6" fill="currentColor"/><circle cx="18" cy="18" r="1.6" fill="currentColor"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', chev: '<path d="M9 5l7 7-7 7"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bell: '<path d="M6 16v-5a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  alert: '<path d="M12 7v7"/><circle cx="12" cy="18" r=".9" fill="currentColor"/>',
  inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 15c2.5.6 4 2.2 4 5"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  history: '<path d="M3 12a9 9 0 109-9 9 9 0 00-7 3.5"/><path d="M3 4v4h4M12 7v5l3 2"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.8" r=".9" fill="currentColor"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  moon: '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  building: '<path d="M4 21V5l8-2v18M12 8l8 2v11"/><path d="M8 9h1M8 13h1M8 17h1M16 14h1M16 18h1"/>',
};
const ic = (n: string) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const SI: Record<string, string> = { free: 'door', occupied: 'users', reserved: 'clock', closed: 'lock', total: 'building' };
const two = (n: number) => String(n).padStart(2, '0');
const pill = (st: string, cls = '') => `<span class="pill ${st} ${cls}">${t((st.startsWith('st_') ? st : ['free', 'occupied', 'reserved', 'closed'].includes(st) ? st : `st_${st}`) as Key)}</span>`;
const logo = (n = 72) => `<svg class="logo" width="${n}" height="${n}" viewBox="0 0 64 64" fill="none" aria-hidden="true"><defs><linearGradient id="rxg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2F86F0"/><stop offset="1" stop-color="#0B3C9C"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="16" fill="url(#rxg)" stroke="#6FB4FF" stroke-width="1.5"/><path d="M32 10 12 20l20 10 20-10z" fill="#fff"/><path d="M19 26v6c0 3 6 6 13 6s13-3 13-6v-6l-13 6z" fill="#fff" opacity=".92"/><path d="M11 42c6-2 14-1 21 2 7-3 15-4 21-2v10c-6-2-14-1-21 2-7-3-15-4-21-2z" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><path d="M32 44v10" stroke="#fff" stroke-width="2.2"/></svg>`;
const city = `<svg class="city" viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#5C93E6"><rect x="10" y="60" width="50" height="60"/><rect x="70" y="30" width="60" height="90"/><rect x="140" y="50" width="45" height="70"/><rect x="195" y="15" width="70" height="105"/><rect x="275" y="45" width="55" height="75"/><rect x="340" y="65" width="55" height="55"/></g><g fill="#0A2A66" opacity=".7"><rect x="80" y="42" width="8" height="8"/><rect x="100" y="42" width="8" height="8"/><rect x="80" y="62" width="8" height="8"/><rect x="100" y="62" width="8" height="8"/><rect x="210" y="28" width="8" height="8"/><rect x="232" y="28" width="8" height="8"/><rect x="210" y="52" width="8" height="8"/><rect x="232" y="52" width="8" height="8"/><rect x="285" y="58" width="8" height="8"/><rect x="305" y="58" width="8" height="8"/><rect x="150" y="62" width="8" height="8"/><rect x="168" y="62" width="8" height="8"/></g></svg>`;
const head = (key: Key, back = true, sub = '', right = '') => {
  const ghost = '<span class="ib ghost"></span>';
  const l = back ? `<button class="back" data-act="back" aria-label="back">${ic('back')}</button>` : right ? ghost : '';
  const r = right || (back ? ghost : '');
  return `<header class="hd">${l}<h1>${t(key)}${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</h1>${r}</header>`;
};
const dayName = (wd: number) => t(`d${wd}` as Key);
const initials = (n: string) => n.replace(/^(Dr\.|Pr\.|د\.|أ\.)\s*/, '').split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');
const av = (n: string, xl = false, id = '', photo = '') => `<span class="av${xl ? ' xl' : ''}">${esc(initials(n))}${photo ? `<img src="${esc(photo)}" alt="">` : id ? `<img src="images/teachers/${id}.jpg" alt="" onerror="this.remove()">` : ''}</span>`;
let navBadge = 0;

function go(screen: string, params: any = {}) { stack.push(cur); cur = { screen, params }; render(); }
function reset(screen: string, params: any = {}) { stack.length = 0; cur = { screen, params }; render(); }
function back() { cur = stack.pop() ?? { screen: 'dashboard', params: {} }; render(); }
function toast(msg: string) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
const errMsg = (code: string) => (code === 'conflict' ? t('conflict_msg') : t(`err_${code}` as Key));

const navBar = () => {
  const it: [string, string, Key][] = [['dashboard', 'home', 'home'], ['rooms', 'door', 'rooms'], ['stats', 'chart', 'stats'], ['settings', 'more', 'more']];
  return `<nav class="nav">${it.map(([s, i, k]) => `<button class="${cur.screen === s ? 'on' : ''}" data-nav="${s}">${ic(i)}${t(k)}${s === 'settings' && navBadge ? `<span class="badge">${navBadge}</span>` : ''}</button>`).join('')}</nav>`;
};

async function statuses() {
  const { date, time } = nowDT();
  const rooms = (await all('classrooms')).sort((a, b) => a.no.localeCompare(b.no));
  const st = await Promise.all(rooms.map((r) => S.roomStatus(db, r, date, time)));
  return rooms.map((r, i) => ({ r, st: st[i] }));
}
const roomCard = ({ r, st }: any) => `<button class="room ${st}" data-go="room:${r.id}"><span class="ico ${st}">${ic(SI[st])}</span><b>${roomName(r)}</b><em>${t(st as Key)}</em></button>`;
const entryRow = (e: S.Entry, m: any) => `<div class="row"><span class="tm">${e.start} - ${e.end}</span><div class="t"><b>${esc(loc(m.S.get(e.subjectId)))}</b><small>${roomName(m.R.get(e.classroomId))} · ${esc(loc(m.T.get(e.teacherId)))} · ${esc(m.G.get(e.groupId)?.name)}${e.date ? ` · ${e.date}` : ''}</small></div><span class="chev">${ic('chev')}</span></div>`;
async function maps() { const [R, Sb, T, G] = await Promise.all([all('classrooms'), all('subjects'), all('teachers'), all('academic_groups')]); return { R: idx(R), S: idx(Sb), T: idx(T), G: idx(G) }; }
const field = (label: Key, html: string) => `<label>${t(label)}${html}</label>`;
const gearBtn = () => `<button class="ib gear" data-nav="settings" aria-label="${t('settings')}">${ic('gear')}</button>`;
const searchBtn = () => `<button class="ib" data-go="search" aria-label="${t('search')}">${ic('search')}</button>`;
const mrow = (i: string, label: Key, go: string, badge = 0) => `<button class="mrow" data-go="${go}"><span class="ico">${ic(i)}</span><span>${t(label)}</span>${badge ? `<span class="badge">${badge}</span>` : ''}<span class="chev">${ic('chev')}</span></button>`;
async function badgeCount() {
  if (!sec.session.role) return 0;
  const pend = isAdmin() ? (await db.tbl('bookings').where('status').equals('pending').count()) + (await db.tbl('recurring_bookings').where('status').equals('pending').count()) : 0;
  const unread = localStorage.getItem('roomix_notif') === '0' ? 0 : await db.tbl('notifications').filter((x) => !x.read).count();
  return pend + unread;
}
const NI: Record<string, [string, string]> = { notif_new_request: ['inbox', 'total'], notif_room_free: ['bell', 'reserved'], notif_timetable: ['calendar', 'reserved'], notif_approved: ['check', 'free'], notif_rejected: ['x', 'occupied'] };

const dayTabs = (wd: number, days = [1, 2, 3, 4, 5, 6]) => `<div class="tabs">${days.map((d) => `<button class="tab ${d === wd ? 'on' : ''}" data-act="tab" data-k="wd" data-v="${d}">${dayName(d)}</button>`).join('')}</div>`;
const opts = (a: any[], f: (x: any) => string, sel?: string) => a.map((x) => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(f(x))}</option>`).join('');
const photoBox = (name: string, photo?: string) => `<div class="center" style="padding:6px 0 4px"><span class="av xl" id="ph-prev">${esc(initials(name) || '?')}${photo ? `<img src="${esc(photo)}" alt="">` : ''}</span><label class="filebtn">${ic('plus')} ${t('pick_photo')}<input type="file" accept="image/*" data-change="photo" hidden></label></div>`;
const infoFields = (o: any) => field('name', `<input id="e-name" maxlength="60" value="${esc(o.name)}" autocomplete="off">`) + field('phone', `<input id="e-phone" type="tel" maxlength="30" value="${esc(o.phone)}">`) + field('email', `<input id="e-email" type="email" maxlength="80" value="${esc(o.email)}">`) + field('note', `<input id="e-note" maxlength="120" value="${esc(o.note)}">`);
const readInfo = () => ({ name: val('e-name'), phone: val('e-phone'), email: val('e-email'), note: val('e-note') });
const who = (s: S.Slot, m: any) => s.src === 'exam' ? t('err_exam').replace(/\.$/, '') : [m.T.get(s.ref.teacherId) && loc(m.T.get(s.ref.teacherId)), m.S.get(s.ref.subjectId) && loc(m.S.get(s.ref.subjectId)), m.G.get(s.ref.groupId)?.name].filter(Boolean).join(' · ') || '—';
const fileToPhoto = (f: File) => new Promise<string>((res, rej) => {
  const img = new Image(); const url = URL.createObjectURL(f);
  img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const m = Math.min(img.width, img.height); c.getContext('2d')!.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 256, 256); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.82)); };
  img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); }; img.src = url;
});
let draftPhoto: string | undefined; let confirmClear = false;

const VIEWS2: Record<string, (p: any) => Promise<string> | string> = {
  manage: async (p) => {
    const tab = ['teachers', 'subjects', 'planning'].includes(p.tab) ? p.tab : ['subjects', 'planning'].includes(p.id) ? p.id : 'teachers';
    const [T, Sb, R, G] = await Promise.all([all('teachers'), all('subjects'), all('classrooms'), all('academic_groups')]);
    const byName = (a: any, b: any) => loc(a).localeCompare(loc(b)); const SM = idx(Sb);
    const tabs = `<div class="tabs">${(['teachers', 'subjects', 'planning'] as const).map((k) => `<button class="tab ${tab === k ? 'on' : ''}" data-act="tab" data-k="tab" data-v="${k}">${t(k)}</button>`).join('')}</div>`;
    let body = '';
    if (tab === 'teachers') {
      body = `<div class="card"><b>${t('add_teacher')}</b>${field('teacher_name', '<input id="m-name" maxlength="60" autocomplete="off">')}${field('subject', `<select id="m-subj"><option value="">${t('no_subject')}</option>${opts(Sb.sort(byName), (s) => loc(s))}</select>`)}<button class="btn" data-act="teacher-add">${t('add')}</button></div>
        <div class="card">${T.sort(byName).map((x) => `<button class="row rowbtn" data-go="teacherEdit:${x.id}">${av(loc(x), false, '', x.photo)}<span class="t"><b>${esc(loc(x))}</b><small>${esc(SM.get(x.subjectId) ? loc(SM.get(x.subjectId)) : '')}</small></span><span class="chev">${ic('chev')}</span></button>`).join('') || `<p class="muted center">${t('empty')}</p>`}</div>
        ${T.length || Sb.length ? `<div style="padding:0 16px"><button class="btn alt" data-act="clear-demo">${t(confirmClear ? 'clear_confirm' : 'clear_demo')}</button></div>` : ''}`;
    } else if (tab === 'subjects') {
      body = `<div class="card"><b>${t('add_subject')}</b>${field('subject_name', '<input id="m-sname" maxlength="60" autocomplete="off">')}<button class="btn" data-act="subj-add">${t('add')}</button></div>
        <div class="card">${Sb.sort(byName).map((s) => `<div class="row"><input id="sn-${s.id}" value="${esc(loc(s))}" maxlength="60" style="margin:0;flex:1"><button class="btn sm" data-act="subj-save" data-id="${s.id}" aria-label="${t('save')}">${ic('check')}</button><button class="btn sm red" data-act="subj-del" data-id="${s.id}" aria-label="${t('delete')}">${ic('x')}</button></div>`).join('') || `<p class="muted center">${t('empty')}</p>`}</div>`;
    } else {
      const wd = p.wd ?? 1; const L = (await all('lessons')).filter((l) => l.weekday === wd).sort((a, b) => a.start.localeCompare(b.start) || a.classroomId.localeCompare(b.classroomId)); const RM = idx(R), TM = idx(T), GM = idx(G);
      const form = T.length && Sb.length ? `<div class="card"><b>${t('add_lesson')} · ${dayName(wd)}</b>${field('teacher', `<select id="l-teacher">${opts(T.sort(byName), (x) => loc(x))}</select>`)}${field('subject', `<select id="l-subj">${opts(Sb.sort(byName), (x) => loc(x))}</select>`)}${field('room', `<select id="l-room">${opts(R.sort((a, b) => a.no.localeCompare(b.no)), (r) => roomName(r))}</select>`)}${field('group', `<select id="l-group">${opts(G, (g) => `${g.name} (${g.size})`)}</select>`)}
        <div style="display:flex;gap:10px"><div style="flex:1">${field('start', '<input id="l-start" type="time" value="08:00">')}</div><div style="flex:1">${field('end', '<input id="l-end" type="time" value="10:00">')}</div></div><button class="btn" data-act="lesson-add" data-wd="${wd}">${t('add_lesson')}</button></div>` : `<div class="card"><p class="muted center">${t('no_data_hint')}</p></div>`;
      body = `${dayTabs(wd)}${form}<div class="card">${L.map((l) => `<div class="row"><span class="tm">${l.start} - ${l.end}</span><div class="t"><b>${esc(TM.get(l.teacherId) ? loc(TM.get(l.teacherId)) : '—')} · ${esc(SM.get(l.subjectId) ? loc(SM.get(l.subjectId)) : '—')}</b><small>${esc(RM.get(l.classroomId) ? roomName(RM.get(l.classroomId)) : '')} · ${esc(GM.get(l.groupId)?.name)}</small></div><button class="btn sm red" data-act="lesson-del" data-id="${l.id}" aria-label="${t('delete')}">${ic('x')}</button></div>`).join('') || `<p class="muted center">${t('empty')}</p>`}</div>`;
    }
    return head('manage') + `<p class="muted small pad" style="padding-bottom:0">${t('manage_hint')}</p>${tabs}${body}`;
  },

  teacherEdit: async (p) => {
    draftPhoto = undefined; const x = await db.tbl('teachers').get(p.id); const Sb = await all('subjects');
    if (!x) return head('manage') + `<p class="muted center pad">${t('empty')}</p>`;
    return head('edit', true, loc(x)) + `<div class="card">${photoBox(loc(x), x.photo)}${infoFields({ name: loc(x), phone: x.phone, email: x.email, note: x.note })}${field('subject', `<select id="e-subj"><option value="">${t('no_subject')}</option>${opts(Sb, (s) => loc(s), x.subjectId)}</select>`)}<button class="btn" data-act="teacher-save" data-id="${x.id}">${t('save')}</button><button class="btn alt" data-act="teacher-del" data-id="${x.id}">${t('delete')}</button></div>`;
  },

  profileEdit: async () => {
    draftPhoto = undefined; const x = sec.session.teacherId ? await db.tbl('teachers').get(sec.session.teacherId) : await db.tbl('profiles').get('p-admin');
    const name = x ? (sec.session.teacherId ? loc(x) : x.name ?? '') : '';
    return head('my_profile') + `<div class="card">${photoBox(name || t('role_admin'), x?.photo)}${infoFields({ name, phone: x?.phone, email: x?.email, note: x?.note })}<button class="btn" data-act="profile-save">${t('save')}</button></div>`;
  },

  occupancy: async (p) => {
    const nw = nowDT(); const date = p.date ?? nw.date; const time = p.time ?? nw.time; const m = await maps(); const list = await S.occupancyAt(db, date, time);
    const busy = list.filter((x) => x.status === 'occupied'), closed = list.filter((x) => x.status === 'closed'), free = list.filter((x) => x.status !== 'occupied' && x.status !== 'closed');
    const next = (x: S.RoomNow) => (x.next ? `${t('next_up')} : ${who(x.next, m)} · ${x.next.start}` : '');
    const chips = `<div class="tabs" style="padding:8px 0 0"><button class="tab ${p.time ? '' : 'on'}" data-act="occ-now">${t('now')}</button>${S.SLOTS.map(([a]) => `<button class="tab ${p.time === a ? 'on' : ''}" data-act="occ-slot" data-v="${a}">${a}</button>`).join('')}</div>`;
    return head('occupancy', true, `${date} · ${time}`) + `<div class="card"><div style="display:flex;gap:10px"><div style="flex:1">${field('date', `<input type="date" value="${date}" data-change="occ-date">`)}</div><div style="flex:1">${field('start', `<input type="time" value="${time}" data-change="occ-time">`)}</div></div>${chips}</div>
      <div class="sum2" style="padding-top:0"><div class="cnt g"><b>${free.length}</b><span>${t('free_rooms')}</span></div><div class="cnt r"><b>${busy.length}</b><span>${t('busy_rooms')}</span></div></div>
      <div class="h2" style="padding-top:14px">${t('free_rooms')}</div><div class="grid2" style="padding-top:8px">${free.map((x) => `<button class="room free" data-go="room:${x.room.id}"><span class="ico free">${ic('door')}</span><b>${roomName(x.room)}</b><em>${t('free')}</em><small>${esc(next(x))}</small></button>`).join('') || `<p class="muted">${t('empty')}</p>`}</div>
      <div class="h2">${t('busy_rooms')}</div><div class="card">${busy.map((x) => `<button class="row rowbtn" data-go="room:${x.room.id}"><span class="ico occupied">${ic('users')}</span><span class="t"><b>${roomName(x.room)} · ${t('until')} ${x.current!.end}</b><small>${esc(who(x.current!, m))}</small>${x.next ? `<small>${esc(next(x))}</small>` : ''}</span><span class="chev">${ic('chev')}</span></button>`).join('') || `<p class="muted center">${t('empty')}</p>`}</div>
      ${closed.length ? `<div class="h2">${t('closed_rooms')}</div><div class="card">${closed.map((x) => `<span class="chip">${roomName(x.room)}</span>`).join('')}</div>` : ''}`;
  },

  teachers: async () => {
    const Sb = idx(await all('subjects')); const nw = nowDT(); const R = idx(await all('classrooms'));
    const T = (await all('teachers')).sort((a, b) => loc(a).localeCompare(loc(b)));
    const rows = await Promise.all(T.map(async (x) => { const at = await S.teacherAt(db, x.id, nw.date, nw.time); const sub = Sb.get(x.subjectId) ? loc(Sb.get(x.subjectId)) : ''; const state = at.current ? `${t('teaching_now')} · ${R.get(at.current.classroomId) ? roomName(R.get(at.current.classroomId)) : ''}` : t('free_now');
      return `<button class="row rowbtn item" data-q="${esc((x.fr + ' ' + x.ar + ' ' + sub).toLowerCase())}" data-go="teacher:${x.id}">${av(loc(x), false, x.id, x.photo)}<span class="t"><b>${esc(loc(x))}</b><small>${esc(sub)}${sub ? ' · ' : ''}<span class="${at.current ? 'warn' : 'ok'}">${esc(state)}</span></small></span><span class="chev">${ic('chev')}</span></button>`; }));
    const add = isAdmin() ? `<button class="ib" data-go="manage" aria-label="${t('manage')}">${ic('plus')}</button>` : '';
    return head('teachers', true, '', add) + `<div class="searchbox">${ic('search')}<input data-filter placeholder="${esc(t('search_name_subject'))}"></div><div class="card">${rows.join('') || `<p class="muted center">${t('no_teachers_hint')}</p>`}</div>`;
  },

  teacher: async (p) => {
    const x = await db.tbl('teachers').get(p.id); const nw = nowDT(); const m = await maps();
    if (!x) return head('teacher_profile') + `<p class="muted center pad">${t('empty')}</p>`;
    const subj = m.S.get(x.subjectId); const list = (await S.entries(db, { teacherId: x.id })).filter((e) => e.kind === 'lesson'); const at = await S.teacherAt(db, x.id, nw.date, nw.time);
    const sum = [1, 2, 3, 4, 5, 6].map((d) => { const l = list.filter((e) => e.weekday === d); return l.length ? `<div class="row"><b>${dayName(d)}</b><span class="small">${l.map((e) => `${e.start}-${e.end}`).join(' · ')}</span></div>` : ''; }).join('');
    const line = (k: Key, v?: string) => (v ? `<div class="kv"><span>${t(k)}</span><b>${esc(v)}</b></div>` : '');
    const nowTxt = at.current ? `${roomName(m.R.get(at.current.classroomId))} · ${at.current.start}-${at.current.end}` : t('free_now'); const nextTxt = at.next ? `${roomName(m.R.get(at.next.classroomId))} · ${at.next.start}` : '';
    return head('teacher_profile') + `<div class="card center">${av(loc(x), true, x.id, x.photo)}<b>${esc(loc(x))}</b><p class="muted">${esc(subj ? loc(subj) : '')}</p></div>
      <div class="card">${line('now', nowTxt)}${line('next_up', nextTxt)}${line('phone', x.phone)}${line('email', x.email)}${line('note', x.note)}</div>
      <div class="card"><b>${t('timetable')}</b>${sum || `<p class="muted center">${t('empty')}</p>`}<button class="btn" data-go="timetable:${x.id}">${t('view_courses')}</button></div>`;
  },

  profile: async () => {
    const x = sec.session.teacherId ? await db.tbl('teachers').get(sec.session.teacherId) : await db.tbl('profiles').get('p-admin');
    const nm = x ? (sec.session.teacherId ? loc(x) : x.name || t('role_admin')) : t('role_admin'); const has = !!(x?.phone || x?.email || x?.note || x?.photo || (!sec.session.teacherId && x?.name));
    const line = (k: Key, v?: string) => (v ? `<div class="kv"><span>${t(k)}</span><b>${esc(v)}</b></div>` : '');
    return head('my_profile') + `<div class="card center">${av(nm, true, '', x?.photo)}<b>${esc(nm)}</b><p class="muted">${t(isAdmin() ? 'role_admin' : 'role_teacher')}</p><button class="btn" data-go="profileEdit">${t(has ? 'edit_info' : 'add_info')}</button></div>
      <div class="card">${line('phone', x?.phone)}${line('email', x?.email)}${line('note', x?.note)}<div class="kv"><span>${t('device_id')}</span><code class="code" style="margin:0">${sec.getDeviceId().slice(0, 8).toUpperCase()}</code></div>${mrow('history', 'my_bookings', 'history')}${sec.session.teacherId ? mrow('calendar', 'my_timetable', `timetable:${sec.session.teacherId}`) : ''}</div>`;
  },
};

const V: Record<string, (p: any) => Promise<string> | string> = {
  splash: () => `<div class="splash">${city}<img class="bld" src="images/splash-building.jpg" alt="" onerror="this.remove()">${logo(104)}<h1>ROOMIX</h1><p>${t('tagline')}</p><div class="spin" role="status" aria-label="${t('loading')}"></div><small>v1.0.0</small></div>`,

  device: () => {
    const setup = sec.isAdminSetUp();
    return `<div class="auth">${logo(64)}<h1>${t('login_title')}</h1><p class="lead">${t(setup ? 'device_ok' : 'login_sub')}</p><div class="card center"><p class="muted small">${t('device_id')}</p><code class="code">${sec.getDeviceId().slice(0, 8).toUpperCase()}</code>` +
      (setup ? `<p class="ok">✔ ${t('device_ok')}</p><button class="btn" data-go="role">${t('continue')}</button>`
        : `<p class="small">${t('device_intro_setup')}</p>${field('pin', '<input id="pin1" type="password" inputmode="numeric" maxlength="8" autocomplete="off">')}${field('pin_confirm', '<input id="pin2" type="password" inputmode="numeric" maxlength="8" autocomplete="off">')}<p class="err" id="msg"></p><button class="btn" data-act="pin-setup">${t('pin_create')}</button>`) +
      `<p class="muted small">${t('no_account')}</p></div></div>`;
  },

  role: async (p) => {
    let extra = '';
    if (p.adminPin) extra = `<div class="card">${field('enter_pin', '<input id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off">')}<p class="err" id="msg"></p><button class="btn" data-act="admin-enter">${t('continue')}</button></div>`;
    if (p.pick) { const T = await all('teachers'); extra = `<div class="card"><b>${t('choose_teacher')}</b>${T.length ? '' : `<p class="muted small">${t('no_teachers_hint')}</p>`}${T.map((x) => `<div class="row"><div class="t">${esc(loc(x))}</div><button class="btn sm" data-act="teacher-pick" data-id="${x.id}">${t('continue')}</button></div>`).join('')}</div>`; }
    return `<div class="auth"><h1>${t('role_title')}</h1><p class="lead"></p><button class="opt" data-act="admin-show"><span class="ico">${ic('shield')}</span><b>${t('role_admin')}</b><small>${t('role_admin_sub')}</small></button>
      <button class="opt" data-act="teacher-show"><span class="ico">${ic('cap')}</span><b>${t('role_teacher')}</b><small>${t('role_teacher_sub')}</small></button>${extra}</div>`;
  },

  dashboard: async () => {
    const list = await statuses(); const c = (s: Status) => list.filter((x) => x.st === s).length; const n = list.length;
    const T = await db.tbl('teachers').get(sec.session.teacherId ?? '');
    const C = 2 * Math.PI * 40; let off = 0;
    const arcs = ST.map((s) => { const len = n ? (C * c(s)) / n : 0; const a = `<circle cx="50" cy="50" r="40" fill="none" stroke="${COLOR[s]}" stroke-width="13" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 50 50)"/>`; off += len; return a; }).join('');
    const cnt = (s: string, v: number, l: string) => `<div class="cnt"><span class="ico ${s}">${ic(SI[s])}</span><b>${two(v)}</b><span>${l}</span></div>`;
    const legend = ST.map((s) => `<div><span class="dot" style="background:${COLOR[s]}"></span>${t((s + '_p') as Key)}</div>`).join('');
    return `<header class="hd left"><h1>${isAdmin() ? t('hello_admin') : t('hello_teacher', { name: T ? loc(T) : '' })}<div class="sub">${t('good_day')}</div></h1>${gearBtn()}</header>
      <div class="grid4">${cnt('free', c('free'), t('free_p'))}${cnt('occupied', c('occupied'), t('occupied_p'))}${cnt('reserved', c('reserved'), t('reserved_p'))}${cnt('total', n, t('total'))}</div>
      ${isAdmin() && !(await db.tbl('teachers').count()) ? `<div class="card"><b>${t('start_here')}</b><p class="muted small">${t('manage_hint')}</p><button class="btn" data-go="manage">${t('manage')}</button></div>` : ''}
      <div class="h2">${t('overview')}</div>
      <div class="donut"><svg width="140" height="140" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="var(--line)" stroke-width="13"/>${arcs}<text x="50" y="49" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">${n ? Math.round((100 * c('free')) / n) : 0}%</text><text x="50" y="62" text-anchor="middle" font-size="7" fill="var(--muted)">${t('free_p')}</text></svg><div class="legend">${legend}</div></div>`;
  },

  rooms: async () => { const l = await statuses(); return head('all_rooms', false, `${l.length} ${t('rooms').toLowerCase()}`, searchBtn()) + `<div style="padding:12px 16px 0"><button class="btn alt" style="margin:0" data-go="occupancy">${ic('clock')} ${t('occupancy')}</button></div><div class="grid2">${l.map(roomCard).join('')}</div>`; },

  room: async (p) => {
    const r = await db.tbl('classrooms').get(p.id); const { date, time } = nowDT(); const st = await S.roomStatus(db, r, date, time);
    const m = await maps(); const eq = await db.tbl('classroom_equipment').where('classroomId').equals(r.id).toArray();
    const now = (await S.occupied(db, r.id, date)).find((s) => s.src !== 'exam' && S.toMin(s.start) <= S.toMin(time) && S.toMin(time) < S.toMin(s.end));
    const g = now ? m.G.get(now.ref.groupId) : null; const tc = now ? m.T.get(now.ref.teacherId) : null;
    const info = now ? `<div class="prof">${av(loc(tc), false, now.ref.teacherId, tc?.photo)}<div><small>${t('teacher')}</small><b>${esc(loc(tc))}</b></div></div><div class="kv"><span>${t('subject')}</span><b>${esc(loc(m.S.get(now.ref.subjectId)))}</b></div><div class="kv"><span>${t('group')}</span><b>${esc(g?.name)}</b></div><div class="kv"><span>${t('schedule')}</span><b>${now.start} - ${now.end}</b></div>` : `<p class="muted center">${t('nobody')}</p>`;
    return `<header class="hd"><button class="back" data-act="back" aria-label="back">${ic('back')}</button><h1>${roomName(r)}</h1>${searchBtn()}</header>` +
      `<img class="rphoto" src="images/rooms/room-${r.no}.jpg" alt="" onerror="this.remove()"><div class="detail-top">${pill(st, 'lg').replace(t('free'), st === 'free' ? t('available') : t('free'))}</div>
      <div class="card"><div class="kv"><span>${t('capacity')}</span><b>${r.capacity} ${t('places')}</b></div><div class="kv"><span>${t('present')}</span><b>${g ? `${g.size} ${t('students_word')}` : '—'}</b></div></div>
      <div class="card">${info}</div><div class="card" style="padding:8px">${eq.map((e) => `<span class="chip">${t(`eq_${e.type}` as Key)}</span>`).join('')}</div>
      <div style="padding:0 16px"><button class="btn" data-go="book:${r.id}">${t('book_room')}</button><button class="btn alt" data-go="avail:${r.id}">${t('availability')}</button><button class="btn alt" data-go="attendance:${r.id}">${t('attendance')}</button>${isAdmin() ? `<button class="btn alt" data-act="toggle-room" data-id="${r.id}">${r.status === 'closed' ? t('open_room') : t('close_room')}</button>` : ''}</div>`;
  },

  avail: async (p) => {
    const r = await db.tbl('classrooms').get(p.id); const wd = p.wd ?? S.weekdayOf(S.isoDate());
    const today = S.isoDate(); const date = S.addDays(today, ((Math.min(wd, 5) - S.weekdayOf(today)) + 7) % 7);
    const rows = await Promise.all(S.SLOTS.map(async ([a, b]) => `<div class="row"><b>${a} - ${b}</b>${pill(await S.slotStatus(db, r.id, date, a, b))}</div>`));
    return head('availability', true, roomName(r)) + `<div class="tabs">${[1, 2, 3, 4, 5].map((d) => `<button class="tab ${d === Math.min(wd, 5) ? 'on' : ''}" data-act="tab" data-k="wd" data-v="${d}">${dayName(d)}</button>`).join('')}</div><div class="card"><small class="muted">${date}</small>${rows.join('')}</div>`;
  },

  timetable: async (p) => {
    const tid = p.id ?? sec.session.teacherId; const teacher = tid ? await db.tbl('teachers').get(tid) : null; const wd = p.wd ?? Math.min(S.weekdayOf(S.isoDate()), 5);
    const m = await maps(); const list = (await S.entries(db, tid ? { teacherId: tid } : {})).filter((e) => e.weekday === wd);
    return head('my_timetable', true, teacher ? loc(teacher) : '') + `<div class="tabs">${[1, 2, 3, 4, 5].map((d) => `<button class="tab ${d === wd ? 'on' : ''}" data-act="tab" data-k="wd" data-v="${d}">${dayName(d)}</button>`).join('')}</div><div class="card">${list.map((e) => entryRow(e, m)).join('') || `<p class="muted center">${t('empty')}</p>`}</div>`;
  },

  book: async (p) => {
    const [R, Sb, G, T] = await Promise.all([all('classrooms'), all('subjects'), all('academic_groups'), all('teachers')]);
    const opt = (a: any[], f: (x: any) => string, sel?: string) => a.map((x) => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(f(x))}</option>`).join('');
    const tomorrow = S.addDays(S.isoDate(), 1);
    return head('book_title') + `<div class="card">${field('room', `<select id="f-room">${opt(R.sort((a, b) => a.no.localeCompare(b.no)), (r) => roomName(r), p.id)}</select>`)}${field('date', `<input id="f-date" type="date" value="${tomorrow}">`)}
      <div style="display:flex;gap:10px"><div style="flex:1">${field('start', '<input id="f-start" type="time" value="14:00">')}</div><div style="flex:1">${field('end', '<input id="f-end" type="time" value="16:00">')}</div></div>
      ${field('subject', `<select id="f-subj">${opt(Sb, (s) => loc(s))}</select>`)}${field('group', `<select id="f-group">${opt(G, (g) => `${g.name} (${g.size})`)}</select>`)}
      ${isAdmin() ? field('teacher', `<select id="f-teacher">${opt(T, (x) => loc(x))}</select>`) : ''}
      ${field('repeat', `<select id="f-weeks"><option value="1">${t('once')}</option>${[4, 8, 12].map((n) => `<option value="${n}">${n} ${t('weeks')}</option>`).join('')}</select>`)}
      <button class="btn" data-act="submit-book">${t('submit_request')}</button></div>`;
  },

  confirm: () => `<div class="alert"><div class="bigic ok">${ic('check')}</div><h2>${t('request_sent')}</h2><p>${t('request_sent_msg')}</p><button class="btn" data-act="home">${t('back')}</button></div>`,

  requests: async (p) => {
    const tab = p.tab ?? 'pending'; const m = await maps();
    let items: any[] = [...(await all('bookings')).map((b) => ({ ...b, kind: 'b' })), ...(await all('recurring_bookings')).map((b) => ({ ...b, kind: 'r' }))];
    if (!isAdmin()) items = items.filter((x) => x.teacherId === sec.session.teacherId);
    items = items.filter((x) => x.status === tab).sort((a, b) => b.createdAt - a.createdAt);
    const rows = items.map((x) => `<div class="row"><div class="t"><b>${esc(loc(m.S.get(x.subjectId)))}</b><small>${roomName(m.R.get(x.classroomId))} · ${x.kind === 'r' ? `↻ ${x.weeks} ${t('weeks')} · ${x.startDate}` : x.date} · ${x.start}-${x.end}${isAdmin() ? ` · ${esc(loc(m.T.get(x.teacherId)))}` : ''}</small></div>
      ${isAdmin() && tab === 'pending' ? `<button class="btn sm green" data-act="approve" data-kind="${x.kind}" data-id="${x.id}" aria-label="${t('approve')}">${ic('check')}</button><button class="btn sm red" data-act="reject" data-kind="${x.kind}" data-id="${x.id}" aria-label="${t('reject')}">${ic('x')}</button>` : pill(x.status)}</div>`).join('');
    return head(isAdmin() ? 'requests' : 'my_requests') + `<div class="tabs">${(['pending', 'approved', 'rejected'] as const).map((k) => `<button class="tab ${tab === k ? 'on' : ''}" data-act="tab" data-k="tab" data-v="${k}">${t(k)}</button>`).join('')}</div><div class="card">${rows || `<p class="muted center">${t('empty')}</p>`}</div>`;
  },

  attendance: async (p) => {
    const rooms = (await all('classrooms')).sort((a, b) => a.no.localeCompare(b.no)); const rid = p.id ?? rooms[0].id; const room = rooms.find((r) => r.id === rid)!;
    const { date, time } = nowDT(); const m = await maps(); const slots = (await S.occupied(db, rid, date)).filter((s) => s.src === 'lesson' || s.src === 'booking' || s.src === 'occurrence');
    const cur2 = slots.find((s) => S.toMin(s.start) <= S.toMin(time) && S.toMin(time) < S.toMin(s.end)) ?? slots.sort((a, b) => a.start.localeCompare(b.start))[0];
    const gid = cur2?.ref.groupId ?? 'g1'; const stu = (await db.tbl('students').where('groupId').equals(gid).toArray()).sort((a, b) => a.no.localeCompare(b.no));
    const marks = idx(await db.tbl('attendance').where('classroomId').equals(rid).filter((a) => a.date === date).toArray());
    const abs = stu.filter((s) => marks.get(`${rid}|${date}|${s.id}`)?.present === false).length;
    return head('attendance', true, `${roomName(room)}${cur2 ? ' - ' + loc(m.S.get(cur2.ref.subjectId)) : ''}`) +
      `<div class="sum2"><div class="cnt g"><b>${stu.length - abs}</b><span>${t('present')}</span></div><div class="cnt r"><b>${abs}</b><span>${t('absent')}</span></div></div><div class="card"><b>${t('students')}</b>` +
      stu.map((s) => { const pr = marks.get(`${rid}|${date}|${s.id}`)?.present !== false; return `<div class="row"><span>${t('student')} ${s.no}</span><button class="att ${pr ? '' : 'off'}" data-act="att" data-room="${rid}" data-date="${date}" data-id="${s.id}" data-v="${pr ? 0 : 1}" aria-label="${t('present')}">${ic(pr ? 'check' : 'x')}</button></div>`; }).join('') + '</div>';
  },

  notifs: async () => {
    const R = idx(await all('classrooms')); const list = (await all('notifications')).sort((a, b) => b.createdAt - a.createdAt);
    return head('notifications') + `<div class="card">${list.map((n) => { const [i, c] = NI[n.type] ?? ['bell', 'reserved']; return `<button class="row rowbtn" data-act="read" data-id="${n.id}"><span class="nrow"><span class="ico ${c}">${ic(i)}</span><span class="t"><b style="font-weight:${n.read ? 500 : 700}">${esc(t(n.type, { room: R.get(n.params.classroomId) ? roomName(R.get(n.params.classroomId)) : '' }))}</b><small>${new Date(n.createdAt).toLocaleString(getLang() === 'ar' ? 'ar-MA' : 'fr-FR')}</small></span></span>${n.read ? '' : '<span class="dot" style="background:var(--royal);margin:0"></span>'}</button>`; }).join('') || `<p class="muted center">${t('empty')}</p>`}<button class="btn alt" data-act="read-all">${t('clear_all')}</button></div>`;
  },

  stats: async (p) => {
    const month = p.tab === 'month'; const mon = S.mondayOf(S.isoDate());
    let vals: number[], labels: string[], overall: number;
    if (month) { const w = await Promise.all([0, 1, 2, 3].map((i) => S.utilization(db, S.addDays(mon, 7 * i)))); vals = w.map((x) => x.overall); labels = w.map((_, i) => t('week_short', { n: i + 1 })); overall = Math.round(vals.reduce((a, b) => a + b, 0) / 4); }
    else { const u = await S.utilization(db, mon); vals = u.perDay; labels = [1, 2, 3, 4, 5].map(dayName); overall = u.overall; }
    const max = Math.max(10, ...vals); const C = 2 * Math.PI * 22;
    return head('stats_title', false, '', `<span class="ib">${ic('calendar')}</span>`) + `<div class="tabs"><button class="tab ${month ? '' : 'on'}" data-act="tab" data-k="tab" data-v="week">${t('this_week')}</button><button class="tab ${month ? 'on' : ''}" data-act="tab" data-k="tab" data-v="month">${t('this_month')}</button></div>
      <div class="chart"><div class="bars">${vals.map((v) => `<div class="bar" style="height:${(100 * v) / max}%"><span>${v}%</span></div>`).join('')}</div><div class="lbl">${labels.map((l) => `<div>${l}</div>`).join('')}</div></div>
      <div class="card rate"><div><small>${t('utilization')}</small><b>${overall}%</b></div><svg width="64" height="64" viewBox="0 0 60 60"><circle cx="30" cy="30" r="22" fill="none" stroke="var(--line)" stroke-width="9"/><circle cx="30" cy="30" r="22" fill="none" stroke="var(--royal)" stroke-width="9" stroke-dasharray="${(C * overall) / 100} ${C}" transform="rotate(-90 30 30)"/></svg></div>`;
  },

  conflict: (p) => `<div class="alert"><div class="bigic bad">${ic('alert')}</div><h2 class="warn">${t('conflict_title')}</h2><p>${errMsg(p.code)}</p>${p.detail?.date ? `<p class="small">${p.detail.date}</p>` : ''}<button class="btn" data-act="back">${t('understood')}</button></div>`,

  history: async () => {
    const m = await maps(); let items: any[] = [...(await all('bookings')), ...(await all('recurring_bookings'))];
    if (!isAdmin()) items = items.filter((x) => x.teacherId === sec.session.teacherId);
    items.sort((a, b) => b.createdAt - a.createdAt);
    return head('history') + `<div class="card">${items.map((x) => `<div class="row"><div class="t"><b>${esc(loc(m.S.get(x.subjectId)))}</b><small>${x.date ?? `↻ ${x.startDate}`} · ${x.start}-${x.end} · ${roomName(m.R.get(x.classroomId))}</small></div>${pill(x.status)}</div>`).join('') || `<p class="muted center">${t('empty')}</p>`}</div>`;
  },

  search: async () => {
    const list = (await statuses()).filter(({ r, st }) => (flt.status === 'all' || st === flt.status) && r.capacity >= flt.cap);
    return head('search_rooms') + `<div class="searchbox">${ic('search')}<input data-filter placeholder="${esc(t('search'))}"></div><div class="card"><b>${t('filters')}</b><div class="tabs" style="padding:8px 0 0">${['all', ...ST].map((s) => `<button class="tab ${flt.status === s ? 'on' : ''}" data-act="flt" data-v="${s}">${t(s as Key)}</button>`).join('')}</div>
      <label style="margin-top:14px">${t('min_capacity')}: <b id="capv">${flt.cap}</b><input type="range" min="0" max="60" step="5" value="${flt.cap}" data-change="cap" data-input="cap"></label></div><div class="grid2">${list.map((x) => roomCard(x).replace('class="room', `data-q="${x.r.no} ${esc(roomName(x.r).toLowerCase())}" class="item room`)).join('') || `<p class="muted">${t('empty')}</p>`}</div>`;
  },

  settings: async () => {
    const dark = document.documentElement.dataset.theme === 'dark'; const nt = localStorage.getItem('roomix_notif') !== '0'; const lang = getLang();
    const pend = isAdmin() ? (await db.tbl('bookings').where('status').equals('pending').count()) + (await db.tbl('recurring_bookings').where('status').equals('pending').count()) : 0;
    const unread = nt ? await db.tbl('notifications').filter((x) => !x.read).count() : 0;
    const links = isAdmin()
      ? [mrow('users', 'manage', 'manage'), mrow('clock', 'occupancy', 'occupancy'), mrow('inbox', 'requests', 'requests', pend), mrow('users', 'teachers', 'teachers'), mrow('map', 'plan', 'plan'), mrow('check', 'attendance', 'attendance'), mrow('bell', 'notifications', 'notifs', unread), mrow('history', 'history', 'history'), mrow('search', 'search_rooms', 'search'), mrow('upload', 'export_title', 'export')]
      : [mrow('plus', 'book_title', 'book'), mrow('clock', 'occupancy', 'occupancy'), mrow('calendar', 'my_timetable', 'timetable'), mrow('map', 'plan', 'plan'), mrow('check', 'attendance', 'attendance'), mrow('bell', 'notifications', 'notifs', unread), mrow('history', 'history', 'history'), mrow('search', 'search_rooms', 'search'), mrow('user', 'my_profile', 'profile')];
    let dev = '';
    if (isAdmin()) { const D = await all('approved_devices'); dev = `<div class="card"><b>${t('devices')}</b>${D.map((d) => `<div class="row"><div class="t">${d.id === sec.getDeviceId() ? t('this_device') : esc(d.id.slice(0, 8).toUpperCase())}</div><button class="btn sm ${d.approved ? 'red' : 'green'}" data-act="dev" data-id="${d.id}" data-v="${d.approved ? 0 : 1}">${d.approved ? t('device_revoke') : t('device_approve')}</button></div>`).join('')}</div>`; }
    return head('settings', false) + `<div class="card"><div class="row"><b>${ic('globe')} ${t('language')}</b><span style="display:flex;gap:6px"><button class="tab ${lang === 'fr' ? 'on' : ''}" data-act="lang" data-v="fr">${tl('fr', 'lang_fr')}</button><button class="tab ${lang === 'ar' ? 'on' : ''}" data-act="lang" data-v="ar">${tl('ar', 'lang_ar')}</button></span></div>
      <div class="row"><b>${ic('moon')} ${t('dark_mode')}</b><button class="sw ${dark ? 'on' : ''}" data-act="theme" aria-label="${t('dark_mode')}"></button></div><div class="row"><b>${ic('bell')} ${t('notif_setting')}</b><button class="sw ${nt ? 'on' : ''}" data-act="notif" aria-label="${t('notif_setting')}"></button></div>
      <button class="row rowbtn" data-go="about"><b>${ic('info')} ${t('about')}</b><span class="chev">${ic('chev')}</span></button></div>
      <div class="h2">${t('shortcuts')}</div><div class="card">${links.join('')}</div>${dev}
      <div style="padding:0 16px"><button class="btn alt" data-act="logout">${t('logout')}</button></div>`;
  },

  plan: async () => head('plan') + `<p class="muted small pad" style="padding-bottom:0">${t('plan_hint')}</p><div class="plan">${(await statuses()).map(({ r, st }) => `<button class="room ${st}" data-go="room:${r.id}"><b>${r.no}</b><em>${t(st as Key)}</em></button>`).join('')}</div>`,

  export: () => {
    const fm: [string, Key, string][] = [['pdf', 'pdf', 'file'], ['csv', 'excel', 'file'], ['json', 'json_backup', 'share']];
    const scope = isAdmin() ? `<button class="opt ${exp.scope === 'all' ? 'on' : ''}" data-act="exp-scope" data-v="all"><span class="ico">${ic('building')}</span>${t('scope_all')}</button>` : '';
    return head('export_title') + `<div class="pad">${scope}<button class="opt ${exp.scope === 'mine' || !isAdmin() ? 'on' : ''}" data-act="exp-scope" data-v="mine"><span class="ico">${ic('calendar')}</span>${t('scope_mine')}</button>
      ${fm.map(([k, l, i]) => `<button class="opt ${exp.fmt === k ? 'on' : ''}" data-act="exp-fmt" data-v="${k}"><span class="ico">${ic(i)}</span>${t(l)}</button>`).join('')}<button class="btn" data-act="export">${t('export_btn')}</button>
      <label style="margin-top:18px">${t('import_json')}<input type="file" accept="application/json,.json" data-change="import"></label></div>`;
  },
};
Object.assign(V, VIEWS2);
V.about = () => head('about_title') + `<div class="alert">${logo(84)}<h2 style="margin-top:12px">ROOMIX</h2><p>${t('tagline')}</p><p>${t('version')} 1.0.0</p><p class="small">${t('offline_note')}</p><p class="small">${t('rights')}</p></div>`;

async function render() {
  const { screen, params } = cur;
  const html = await V[screen](params);
  navBadge = await badgeCount();
  app.innerHTML = screen === 'splash' ? html : `<div class="phone"><div class="screen">${html}</div>${TAB_SCREENS.includes(screen) ? navBar() : ''}</div>`;
}

const val = (id: string) => (document.getElementById(id) as HTMLInputElement).value;
const A: Record<string, (el: HTMLElement) => Promise<void> | void> = {
  back, home: () => reset('dashboard'),
  tab: (el) => { cur.params[el.dataset.k!] = el.dataset.k === 'wd' ? +el.dataset.v! : el.dataset.v; render(); },
  lang: (el) => { setLang(el.dataset.v as Lang); render(); },
  theme: () => { const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = d; localStorage.setItem('roomix_theme', d); render(); },
  notif: () => { localStorage.setItem('roomix_notif', localStorage.getItem('roomix_notif') === '0' ? '1' : '0'); render(); },
  logout: () => { sec.leave(); reset('role'); },
  'admin-show': () => { cur.params = { adminPin: true }; render(); },
  'teacher-show': () => { cur.params = { pick: true }; render(); },
  'pin-setup': async () => {
    const [a, b] = [val('pin1'), val('pin2')]; const msg = document.getElementById('msg')!;
    if (!/^\d{4,8}$/.test(a)) { msg.textContent = t('pin_invalid'); return; }
    if (a !== b) { msg.textContent = t('pin_mismatch'); return; }
    await sec.setupAdminPin(a); await sec.ensureDevice(db, true); render();
  },
  'admin-enter': async () => { if (await sec.enterAdmin(val('pin'))) reset('dashboard'); else document.getElementById('msg')!.textContent = t('pin_wrong'); },
  'teacher-pick': async (el) => { const r = await sec.enterTeacher(db, el.dataset.id!); reset('dashboard'); if (r.pending) toast(t('device_pending')); },
  'toggle-room': async (el) => { const r = await db.tbl('classrooms').get(el.dataset.id!); await S.setClassroomStatus(db, r.id, r.status === 'closed' ? 'open' : 'closed'); render(); },
  'submit-book': async () => {
    const input = { classroomId: val('f-room'), date: val('f-date'), start: val('f-start'), end: val('f-end'), subjectId: val('f-subj'), groupId: val('f-group'), teacherId: isAdmin() ? val('f-teacher') : sec.session.teacherId! };
    const weeks = +val('f-weeks');
    try {
      if (!isAdmin() && !(await sec.deviceApproved(db))) throw new S.RuleError('device');
      if (weeks > 1) await S.createRecurring(db, { ...input, weeks }); else await S.createBooking(db, input);
      go('confirm');
    } catch (e) { if (e instanceof S.RuleError) go('conflict', { code: e.code, detail: e.detail }); else throw e; }
  },
  approve: (el) => decide(el, true), reject: (el) => decide(el, false),
  att: async (el) => { await S.setAttendance(db, { classroomId: el.dataset.room!, date: el.dataset.date!, studentId: el.dataset.id!, present: el.dataset.v === '1' }); render(); },
  read: async (el) => { await db.tbl('notifications').update(el.dataset.id!, { read: true }); render(); },
  'read-all': async () => { await db.tbl('notifications').toCollection().modify({ read: true }); render(); },
  flt: (el) => { flt.status = el.dataset.v!; render(); },
  dev: async (el) => { await S.setDeviceApproval(db, el.dataset.id!, el.dataset.v === '1'); render(); },
  'exp-scope': (el) => { exp.scope = el.dataset.v!; render(); }, 'exp-fmt': (el) => { exp.fmt = el.dataset.v!; render(); },
  export: async () => {
    const lang = getLang(); const scope = !isAdmin() || exp.scope === 'mine' ? { teacherId: sec.session.teacherId } : {};
    try {
      if (exp.fmt === 'json') await saveFile('roomix-backup.json', 'application/json', { text: await exportJSON(db) });
      else {
        const { header, rows } = await buildTable(db, lang, scope);
        if (exp.fmt === 'csv') await saveFile('roomix-timetable.csv', 'text/csv', { text: toCSV(header, rows) });
        else await saveFile('roomix-timetable.pdf', 'application/pdf', { bytes: await renderPdf(header, rows, tl(lang, 'export_title'), lang) });
      }
      toast(t('exported'));
    } catch (e) { console.error(e); }
  },

  'teacher-add': async () => { try { await S.saveTeacher(db, { name: val('m-name'), subjectId: val('m-subj') }); toast(t('saved')); render(); } catch (e) { fail(e); } },
  'teacher-save': async (el) => { try { await S.saveTeacher(db, { ...readInfo(), subjectId: val('e-subj'), ...(draftPhoto ? { photo: draftPhoto } : {}) }, el.dataset.id); toast(t('saved')); back(); } catch (e) { fail(e); } },
  'teacher-del': async (el) => { try { await S.deleteTeacher(db, el.dataset.id!); toast(t('deleted')); back(); } catch (e) { fail(e); } },
  'subj-add': async () => { try { await S.saveSubject(db, val('m-sname')); toast(t('saved')); render(); } catch (e) { fail(e); } },
  'subj-save': async (el) => { try { await S.saveSubject(db, val(`sn-${el.dataset.id}`), el.dataset.id); toast(t('saved')); } catch (e) { fail(e); } },
  'subj-del': async (el) => { try { await S.deleteSubject(db, el.dataset.id!); toast(t('deleted')); render(); } catch (e) { fail(e); } },
  'lesson-add': async (el) => {
    try { await S.addLesson(db, { classroomId: val('l-room'), weekday: +el.dataset.wd!, start: val('l-start'), end: val('l-end'), subjectId: val('l-subj'), teacherId: val('l-teacher'), groupId: val('l-group') }); toast(t('saved')); render(); }
    catch (e) { if (e instanceof S.RuleError && e.code !== 'forbidden') go('conflict', { code: e.code, detail: e.detail }); else fail(e); }
  },
  'lesson-del': async (el) => { try { await S.deleteLesson(db, el.dataset.id!); render(); } catch (e) { fail(e); } },
  'clear-demo': async () => { if (!confirmClear) { confirmClear = true; render(); return; } confirmClear = false; try { await S.clearPeopleData(db); toast(t('deleted')); } catch (e) { fail(e); } render(); },
  'profile-save': async () => { try { await S.saveOwnProfile(db, { ...readInfo(), ...(draftPhoto ? { photo: draftPhoto } : {}) }); toast(t('saved')); back(); } catch (e) { fail(e); } },
  'occ-now': () => { delete cur.params.time; delete cur.params.date; render(); },
  'occ-slot': (el) => { cur.params.time = el.dataset.v; render(); },
};
function fail(e: unknown) { if (e instanceof S.RuleError) toast(errMsg(e.code)); else throw e; }
async function decide(el: HTMLElement, ok: boolean) {
  const { kind, id } = el.dataset;
  try {
    if (kind === 'r') await (ok ? S.approveRecurring(db, id!) : S.rejectRecurring(db, id!)); else await (ok ? S.approveBooking(db, id!) : S.rejectBooking(db, id!));
    render();
  } catch (e) { if (e instanceof S.RuleError) go('conflict', { code: e.code, detail: e.detail }); else throw e; }
}

app.addEventListener('click', async (e) => {
  const el = (e.target as HTMLElement).closest('[data-go],[data-act],[data-nav]') as HTMLElement | null;
  if (!el) return;
  if (el.dataset.nav) return reset(el.dataset.nav);
  if (el.dataset.go) { const [s, ...r] = el.dataset.go.split(':'); return go(s, r.length ? { id: r.join(':') } : {}); }
  try { await A[el.dataset.act!]?.(el); } catch (err) { console.error(err); }
});
app.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.dataset.filter !== undefined) document.querySelectorAll<HTMLElement>('.item[data-q]').forEach((i) => { i.hidden = !i.dataset.q!.includes(el.value.toLowerCase()); });
  if (el.dataset.input === 'cap') document.getElementById('capv')!.textContent = el.value;
});
app.addEventListener('change', async (e) => {
  const el = e.target as HTMLInputElement;
  if (el.dataset.change === 'cap') { flt.cap = +el.value; render(); }
  if (el.dataset.change === 'occ-date' && el.value) { cur.params.date = el.value; render(); }
  if (el.dataset.change === 'occ-time' && el.value) { cur.params.time = el.value; render(); }
  if (el.dataset.change === 'photo' && el.files?.[0]) {
    try { draftPhoto = await fileToPhoto(el.files[0]); const box = document.getElementById('ph-prev'); if (box) box.querySelector('img')?.remove(), box.insertAdjacentHTML('beforeend', `<img src="${draftPhoto}" alt="">`); } catch { toast(t('err_invalid')); }
  }
  if (el.dataset.change === 'import' && el.files?.[0]) {
    const ok = await importJSON(db, await el.files[0].text());
    if (ok) await backupToLocalStorage(db);
    toast(t(ok ? 'imported' : 'import_fail'));
  }
});

async function boot() {
  loadLang();
  const th = localStorage.getItem('roomix_theme'); if (th) document.documentElement.dataset.theme = th;
  if ((await db.tbl('classrooms').count()) === 0 && !(await restoreFromLocalStorage(db))) await seedIfEmpty(db, false);
  enableAutoBackup(db);
  if (sec.isAdminSetUp()) await sec.ensureDevice(db, true);
  CapApp.addListener('backButton', () => { if (stack.length) back(); else CapApp.exitApp(); }).catch(() => {});
  await render();
  setTimeout(() => reset(sec.isAdminSetUp() ? 'role' : 'device'), 2200);
}
boot();
