/* Koin, XP, streak, misi, peti, achievement. (c) KIRANA CANTIK */
'use strict';
const Meta = (() => {
  const need = l => 100 + 50 * (l - 1);
  function level(xp) { let l = 1; while (xp >= need(l)) { xp -= need(l); l++; } return { level: l, cur: xp, need: need(l) }; }
  function addXp(n) {
    const a = level(S.xp).level; S.xp += n;
    const up = level(S.xp).level - a; S.chests += up; return up;
  }
  function roll() {
    const m = S.missions;
    if (m.dayKey !== today()) { m.dayKey = today(); m.day = {}; m.dayClaimed = []; }
    if (m.weekKey !== weekKey()) { m.weekKey = weekKey(); m.week = {}; m.weekClaimed = []; }
  }
  function progress(k, n) { roll(); const m = S.missions; m.day[k] = (m.day[k] || 0) + (n || 1); m.week[k] = (m.week[k] || 0) + (n || 1); }
  const missions = () => ({
    day: [
      { id: 'd1', k: 'wins', goal: 3, coins: 50, name: t('Selesaikan 3 puzzle', 'Solve 3 puzzles') },
      { id: 'd2', k: 'eq', goal: 12, coins: 40, name: t('Buat 12 persamaan benar', 'Complete 12 equations') },
      { id: 'd3', k: 'nohint', goal: 1, coins: 30, hints: 1, name: t('Menang tanpa hint', 'Win without hints') }
    ],
    week: [
      { id: 'w1', k: 'wins', goal: 15, coins: 250, name: t('Selesaikan 15 puzzle', 'Solve 15 puzzles') },
      { id: 'w2', k: 'eq', goal: 80, coins: 200, hints: 2, name: t('Buat 80 persamaan benar', 'Complete 80 equations') },
      { id: 'w3', k: 'daily', goal: 3, coins: 300, name: t('Menang 3 Tantangan Harian', 'Win 3 Daily Challenges') }
    ]
  });
  function claim(scope, id) {
    roll();
    const q = missions()[scope].find(x => x.id === id), m = S.missions, done = m[scope + 'Claimed'];
    if (!q || done.includes(id) || (m[scope][q.k] || 0) < q.goal) return null;
    done.push(id); S.coins += q.coins; S.hints += q.hints || 0; save(); return q;
  }
  function claimable() {
    roll(); const M = missions(); let n = 0;
    for (const s of ['day', 'week']) for (const q of M[s]) if (!S.missions[s + 'Claimed'].includes(q.id) && (S.missions[s][q.k] || 0) >= q.goal) n++;
    return n;
  }
  const LOGIN = [{ c: 20 }, { c: 30 }, { c: 40 }, { h: 1 }, { c: 60 }, { c: 80 }, { chest: 1 }];
  const loginReady = () => S.login.last !== today();
  function claimLogin() {
    if (!loginReady()) return null;
    const day = S.login.last === dayBefore(today()) ? S.login.day % 7 : 0;
    const r = LOGIN[day];
    S.coins += r.c || 0; S.hints += r.h || 0; S.chests += r.chest || 0;
    S.login = { last: today(), day: day + 1 }; save(); return r;
  }
  function openChest() {
    if (S.chests < 1) return null;
    S.chests--;
    const r = { c: 30 + Math.floor(Math.random() * 91), h: Math.random() < .35 ? 1 : 0 };
    S.coins += r.c; S.hints += r.h; save(); return r;
  }
  function bump(st) {
    if (st.last === today()) return;
    st.n = st.last === dayBefore(today()) ? st.n + 1 : 1; st.last = today(); st.best = Math.max(st.best, st.n);
  }
  const liveStreak = st => st.last === today() || st.last === dayBefore(today()) ? st.n : 0;

  const classicDone = () => Object.keys(S.classic).length;
  const mode = m => S.stats.byMode[m] || 0;
  const ACH = () => [
    ['first', '🥉', t('Langkah Pertama', 'First Step'), t('Menang 1 kali', 'Win once'), () => [S.stats.wins, 1]],
    ['w10', '🥈', t('Pemikir Cerdas', 'Smart Thinker'), t('Menang 10 kali', 'Win 10 times'), () => [S.stats.wins, 10]],
    ['w50', '🥇', t('Jago Hitung', 'Math Whiz'), t('Menang 50 kali', 'Win 50 times'), () => [S.stats.wins, 50]],
    ['w200', '🏆', t('Legenda Angka', 'Number Legend'), t('Menang 200 kali', 'Win 200 times'), () => [S.stats.wins, 200]],
    ['eq100', '➕', t('Seratus Benar', 'Hundred Right'), t('100 persamaan benar', '100 correct equations'), () => [S.stats.correct, 100]],
    ['eq1000', '🧮', t('Sempoa Emas', 'Golden Abacus'), t('1000 persamaan benar', '1000 correct equations'), () => [S.stats.correct, 1000]],
    ['s3', '🔥', t('Semangat 3 Hari', '3-Day Spirit'), t('Streak main 3 hari', '3-day play streak'), () => [S.playStreak.best, 3]],
    ['s7', '🌟', t('Seminggu Penuh', 'Full Week'), t('Streak main 7 hari', '7-day play streak'), () => [S.playStreak.best, 7]],
    ['s30', '🌙', t('Istiqamah', 'Steadfast'), t('Streak main 30 hari', '30-day play streak'), () => [S.playStreak.best, 30]],
    ['daily7', '📅', t('Rajin Harian', 'Daily Regular'), t('7 tantangan harian', '7 daily challenges'), () => [Object.keys(S.daily).length, 7]],
    ['c100', '🗺️', t('Penjelajah', 'Explorer'), t('100 level Classic', '100 Classic levels'), () => [classicDone(), 100]],
    ['c500', '🏰', t('Penakluk Classic', 'Classic Conqueror'), t('500 level Classic', '500 Classic levels'), () => [classicDone(), 500]],
    ['c2000', '🚀', t('Penjelajah Jauh', 'Far Explorer'), t('2000 level Classic', '2000 Classic levels'), () => [classicDone(), 2000]],
    ['c6000', '🌌', t('Tamat Semua', 'Completed All'), t('6000 level Classic', '6000 Classic levels'), () => [classicDone(), 6000]],
    ['pure', '💡', t('Tanpa Bantuan', 'No Help Needed'), t('10 menang tanpa hint', '10 wins without hints'), () => [S.stats.noHint, 10]],
    ['end10', '♾️', t('Tak Terhentikan', 'Unstoppable'), t('10 puzzle satu Endless', '10 puzzles in one Endless run'), () => [S.stats.bestEndless, 10]],
    ['duel5', '⚔️', t('Juara Duel', 'Duel Champion'), t('Menang 5 duel', 'Win 5 duels'), () => [mode('duel'), 5]],
    ['time5', '⏱️', t('Secepat Kilat', 'Lightning Fast'), t('Menang 5 Lawan Waktu', 'Win 5 Time Attacks'), () => [mode('time'), 5]],
    ['master', '👑', t('Sang Master', 'The Master'), t('Menang di Master', 'Win on Master'), () => [S.stats.byDiff.master || 0, 1]]
  ];
  function checkAch() {
    const got = [];
    for (const a of ACH()) {
      const [v, g] = a[4]();
      if (!S.ach[a[0]] && v >= g) { S.ach[a[0]] = today(); S.coins += 25; got.push(a); }
    }
    return got;
  }
  return { level, addXp, progress, missions, claim, claimable, roll, LOGIN, loginReady, claimLogin, openChest, bump, liveStreak, ACH, checkAch };
})();
