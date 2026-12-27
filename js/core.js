/* Penyimpanan, bahasa, suara, utilitas. (c) KIRANA CANTIK */
'use strict';
const KEY = 'kirana-crossmath-v1';
const DEFAULTS = () => ({
  lang: 'id', theme: 'pink', mode: 'light', numSize: 1, sfx: true, music: false, divSym: '÷', autoCheck: true,
  name: 'Pemain', avatar: 'mascot', onboarded: false, tutorialDone: false,
  coins: 50, xp: 0, hints: 3, chests: 0, winCounter: 0,
  levelsV: 2, inputV: 2, classic: {}, daily: {}, dailyStreak: { n: 0, last: '', best: 0 }, playStreak: { n: 0, last: '', best: 0 },
  login: { last: '', day: 0 },
  missions: { dayKey: '', day: {}, dayClaimed: [], weekKey: '', week: {}, weekClaimed: [] },
  ach: {},
  stats: { played: 0, wins: 0, losses: 0, correct: 0, wrong: 0, time: 0, winTime: 0, hints: 0, noHint: 0, bestEndless: 0, bestScore: 0, byMode: {}, byDiff: {} },
  history: [], saves: {}, account: null
});
const SETTING_KEYS = ['lang', 'theme', 'mode', 'numSize', 'sfx', 'music', 'divSym', 'autoCheck', 'onboarded', 'account'];

/* gabungkan data tersimpan dengan bawaan, tipe yang tidak cocok diabaikan */
function merge(def, src) {
  if (!src || typeof src !== 'object') return def;
  for (const k of Object.keys(src)) {
    const d = def[k], s = src[k];
    if (d && typeof d === 'object' && !Array.isArray(d)) {
      if (s && typeof s === 'object' && !Array.isArray(s)) def[k] = Object.keys(d).length ? merge(d, s) : s;
    } else if (d === undefined || d === null || (typeof d === typeof s && Array.isArray(d) === Array.isArray(s))) def[k] = s;
  }
  return def;
}
/* data lama (100 level per tingkat) dipindah ke penomoran 1.000 level per tingkat */
function load(data) {
  const s = merge(DEFAULTS(), data);
  if (data && !data.levelsV) {
    const conv = n => Math.floor((n - 1) / 100) * PER_CAT + (n - 1) % 100 + 1;
    s.classic = Object.fromEntries(Object.entries(s.classic).map(([n, v]) => [conv(+n), v]));
    if (s.saves.classic) s.saves.classic.key = conv(s.saves.classic.key);
    s.history.forEach(h => { if (h.m === 'classic') h.k = conv(+h.k); });
  }
  if (data && !data.inputV) s.saves = {}; // permainan setengah jalan versi lama memakai keping angka
  return s;
}
const PER_CAT = 1000, TOTAL = PER_CAT * 6;
let S = DEFAULTS();
try { S = load(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* data rusak / storage diblokir */ }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* penuh atau diblokir */ } }

const t = (id, en) => S.lang === 'en' ? en : id;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, el) => (el || document).querySelector(sel);
const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
const pad = n => String(n).padStart(2, '0');
const dkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => dkey(new Date());
const dayBefore = k => { const [y, m, d] = k.split('-').map(Number); return dkey(new Date(y, m - 1, d - 1)); };
const weekKey = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dkey(d); };
const fmtTime = s => { s = Math.max(0, Math.round(s)); return (s >= 3600 ? Math.floor(s / 3600) + ':' + pad(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + pad(s % 60); };
const DIFF_NAMES = { beginner: 'Beginner', easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert', master: 'Master' };
const DIFF_ICON = { beginner: '🌱', easy: '🌸', medium: '⭐', hard: '🔥', expert: '💎', master: '👑' };
const MODE_NAMES = () => ({ classic: 'Classic', daily: t('Harian', 'Daily'), endless: 'Endless', duel: t('Duel AI', 'AI Duel'), time: t('Lawan Waktu', 'Time Attack'), practice: t('Latihan', 'Practice'), tutorial: 'Tutorial' });

/* ---------- suara (disintesis, tanpa berkas audio) ---------- */
const Sound = (() => {
  let ctx = null, timer = null, step = 0;
  const ac = () => {
    try { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { ctx = null; }
    return ctx;
  };
  function tone(f, dur, when, type, vol) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), s = c.currentTime + (when || 0);
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(vol || .12, s); g.gain.exponentialRampToValueAtTime(.001, s + dur);
    o.connect(g); g.connect(c.destination); o.start(s); o.stop(s + dur + .05);
  }
  const fx = {
    tap: () => tone(520, .06), place: () => { tone(440, .07, 0, 'triangle'); tone(660, .09, .05, 'triangle'); },
    good: () => [660, 830, 990].forEach((f, i) => tone(f, .16, i * .07, 'triangle')),
    bad: () => { tone(200, .18, 0, 'square', .06); tone(160, .22, .1, 'square', .06); },
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .25, i * .11, 'triangle', .14)),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, .35, i * .18)),
    coin: () => { tone(988, .08, 0, 'square', .05); tone(1319, .2, .08, 'square', .05); }
  };
  const melody = [0, 4, 7, 12, 9, 7, 4, 7, 2, 5, 9, 14, 12, 9, 5, 9];
  return {
    play(n) { if (S.sfx && fx[n]) fx[n](); },
    music() {
      clearInterval(timer); timer = null;
      if (!S.music || document.hidden) return;
      timer = setInterval(() => {
        if (!ctx || ctx.state !== 'running') return;
        tone(261.63 * Math.pow(2, melody[step % 16] / 12), .5, 0, 'sine', .035);
        if (step % 4 === 0) tone(130.8 * Math.pow(2, melody[step % 16] / 12), 1.2, 0, 'sine', .03);
        step++;
      }, 360);
    },
    unlock() { if (S.sfx || S.music) ac(); }
  };
})();
