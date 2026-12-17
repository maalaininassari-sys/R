// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { webcrypto } from 'node:crypto';

Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const $ = (s: string) => document.querySelector(s) as HTMLElement;
const click = async (s: string) => { await waitFor(s); $(s).click(); await wait(); };
const waitFor = async (s: string, ms = 8000) => { const t0 = Date.now(); while (!$(s) && Date.now() - t0 < ms) await wait(50); expect($(s), `introuvable : ${s}`).toBeTruthy(); };
// Dimanche (jour 7) à ≥ 14 jours : aucun cours du seed (lundi-vendredi), aucun jour férié ni examen => jamais de conflit, quelle que soit la date d'exécution.
const safeSunday = () => { const d = new Date(); d.setUTCDate(d.getUTCDate() + 14); while (d.getUTCDay() !== 0) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const until = async (fn: () => boolean, what: string, ms = 8000) => { const t0 = Date.now(); while (!fn() && Date.now() - t0 < ms) await wait(40); expect(fn(), what).toBe(true); };
const seeText = (txt: string) => until(() => ($('#app')?.textContent ?? '').includes(txt), `texte attendu : ${txt}`);
// Clique puis attend l'écran suivant ; ré-essaie si le rendu asynchrone a remplacé l'élément cliqué entre-temps.
const clickThen = async (sel: string, next: string, tries = 5) => {
  for (let i = 0; i < tries; i++) { await click(sel); const t0 = Date.now(); while (!$(next) && Date.now() - t0 < 1500) await wait(40); if ($(next)) return; }
  expect($(next), `${sel} -> ${next}`).toBeTruthy();
};
const set = (s: string, v: string) => { ($(s) as HTMLInputElement).value = v; };

describe('interface : parcours complet sans erreur', () => {
  it("PIN, rôle administrateur, tous les écrans, bascule arabe/RTL et mode sombre", async () => {
    document.body.innerHTML = '<div id="app"></div>';
    const errors: any[] = []; const orig = console.error; console.error = (...a) => { errors.push(a); };
    await import('../src/main');
    await waitFor('#pin1'); // fin de l'écran de démarrage, sans délai fixe
    set('#pin1', '1234'); set('#pin2', '1234'); await click('[data-act=pin-setup]');
    await seeText('Appareil identifié');
    await click('[data-go=role]'); await click('[data-act=admin-show]');
    set('#pin', '0000'); await click('[data-act=admin-enter]'); await until(() => $('#msg')?.textContent === 'PIN incorrect.', 'PIN incorrect');
    set('#pin', '1234'); await click('[data-act=admin-enter]');
    await seeText('Bonjour Admin');
    // L'application démarre vide : l'administrateur saisit lui-même matière, enseignant et planning.
    await seeText('Commencez ici'); await click('[data-go=manage]');
    await click('[data-act=tab][data-v=subjects]'); await waitFor('#m-sname'); set('#m-sname', 'Matière A'); await click('[data-act=subj-add]');
    await until(() => document.querySelectorAll('[data-act=subj-del]').length === 1, 'matière ajoutée');
    await click('[data-act=tab][data-v=teachers]'); await waitFor('#m-name'); set('#m-name', 'Enseignant A'); await click('[data-act=teacher-add]');
    await until(() => ($('#app').textContent ?? '').includes('Enseignant A'), 'enseignant ajouté');
    await click('[data-act=tab][data-v=planning]'); await waitFor('#l-start'); set('#l-start', '08:00'); set('#l-end', '10:00'); await click('[data-act=lesson-add]');
    await until(() => document.querySelectorAll('[data-act=lesson-del]').length === 1, 'cours ajouté au planning');
    await click('[data-act=lesson-add]'); await seeText('Conflit'); await click('[data-act=back]'); // même salle/heure : refusé
    await click('[data-act=back]'); await seeText('Bonjour Admin');
    await click('[data-nav=settings]'); const n = document.querySelectorAll('.mrow').length; expect(n).toBe(10);
    for (let i = 0; i < n; i++) {
      document.querySelectorAll<HTMLElement>('.mrow')[i].click(); await wait(120);
      await until(() => ($('.screen')?.innerHTML.length ?? 0) > 100, 'écran rendu');
      if ($('[data-act=back]')) await click('[data-act=back]'); else await click('[data-nav=settings]');
    }
    for (const s of ['rooms', 'stats', 'settings', 'dashboard']) { await click(`[data-nav=${s}]`); await until(() => ($('.screen')?.innerHTML.length ?? 0) > 100, `onglet ${s}`); }
    await click('[data-nav=settings]'); await click('.mrow[data-go=occupancy]'); await seeText('Salles libres'); await seeText('Salles occupées');
    await click('[data-act=back]'); await click('[data-nav=rooms]'); await clickThen('.room', '[data-go^="book:"]'); await click('[data-go^="book:"]');
    set('#f-date', safeSunday()); set('#f-start', '14:00'); set('#f-end', '16:00'); await click('[data-act=submit-book]');
    await seeText('Demande envoyée');
    await click('[data-act=home]'); await click('[data-nav=settings]'); await click('[data-go=requests]'); await until(() => document.querySelectorAll('[data-act=approve]').length > 0, 'demandes en attente');
    await click('[data-act=back]'); await click('[data-nav=settings]'); await click('[data-act=lang][data-v=ar]');
    await until(() => document.documentElement.dir === 'rtl', 'rtl'); await seeText('الوضع الليلي');
    await click('[data-nav=rooms]'); await seeText('القاعة 01');
    await click('[data-nav=settings]'); await click('[data-act=theme]'); await until(() => document.documentElement.dataset.theme === 'dark', 'mode sombre');
    await click('[data-act=lang][data-v=fr]'); await until(() => document.documentElement.dir === 'ltr', 'ltr');
    console.error = orig; expect(errors).toEqual([]);
  }, 30000);
});
