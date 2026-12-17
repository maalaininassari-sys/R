// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { DICT, setLang, loadLang, t, tl, getLang, isRTL } from '../src/i18n';

describe('i18n fr/ar et RTL', () => {
  it('chaque clé française existe en arabe et inversement, sans valeur vide', () => {
    expect(Object.keys(DICT.ar).sort()).toEqual(Object.keys(DICT.fr).sort());
    for (const l of ['fr', 'ar'] as const) for (const v of Object.values(DICT[l])) expect(v.trim().length).toBeGreaterThan(0);
  });
  it("l'arabe active dir=rtl et lang=ar, le français dir=ltr et lang=fr", () => {
    setLang('ar');
    expect(document.documentElement.dir).toBe('rtl'); expect(document.documentElement.lang).toBe('ar'); expect(isRTL()).toBe(true);
    setLang('fr');
    expect(document.documentElement.dir).toBe('ltr'); expect(document.documentElement.lang).toBe('fr'); expect(isRTL()).toBe(false);
  });
  it('le choix de langue est conservé dans localStorage et rechargé', () => {
    setLang('ar');
    expect(localStorage.getItem('roomix_lang')).toBe('ar');
    setLang('fr'); localStorage.setItem('roomix_lang', 'ar');
    expect(loadLang()).toBe('ar'); expect(getLang()).toBe('ar'); expect(document.documentElement.dir).toBe('rtl');
  });
  it('les statuts et alertes sont traduits', () => {
    expect([tl('fr', 'free'), tl('fr', 'occupied'), tl('fr', 'reserved'), tl('fr', 'closed')]).toEqual(['Libre', 'Occupée', 'Réservée', 'Fermée']);
    expect([tl('ar', 'free'), tl('ar', 'occupied'), tl('ar', 'reserved'), tl('ar', 'closed')]).toEqual(['متاحة', 'مشغولة', 'محجوزة', 'مغلقة']);
    expect(tl('fr', 'conflict_title')).toBe("Conflit d'horaire !"); expect(tl('ar', 'conflict_title')).toBe('تعارض في التوقيت!');
  });
  it('interpole les paramètres', () => {
    setLang('fr'); expect(t('hello_teacher', { name: 'Ali' })).toBe('Bonjour Ali !');
  });
});
