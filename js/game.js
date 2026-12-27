/* Papan permainan dan semua mode. (c) KIRANA CANTIK */
'use strict';
const Game = (() => {
  let G = null, sel = null, selCell = null, draft = '', notesMode = false, drag = null, ticker = null, lastTick = 0, saveAcc = 0;
  const COINS = [10, 15, 20, 30, 40, 60], XP = [20, 30, 45, 65, 90, 120];
  const AI_SPEED = { santai: 30, normal: 20, jago: 12 };
  const sym = o => o === '*' ? '×' : o === '/' ? S.divSym : o === '-' ? '−' : o;

  function tutorialPuzzle() {
    const n = (r, c, v, blank) => ({ r, c, t: 'n', v, blank: !!blank }), o = (r, c, v) => ({ r, c, t: 'o', v, blank: false });
    const cells = [n(0, 0, 3), o(0, 1, '+'), n(0, 2, 4, true), o(0, 3, '='), n(0, 4, 7), o(1, 4, '-'), n(2, 4, 2, true), o(3, 4, '='), n(4, 4, 5)];
    return { rows: 5, cols: 5, cells, bank: [2, 4], seed: 'tutorial', diff: 'beginner',
      eqs: [{ dir: 'h', all: [0, 1, 2, 3, 4], nums: [0, 2, 4], ops: ['+'] }, { dir: 'v', all: [4, 5, 6, 7, 8], nums: [4, 6, 8], ops: ['-'] }] };
  }

  /* opts: {mode, diff, key, ai, restart} */
  function start(opts) {
    const old = S.saves[opts.mode];
    if (!opts.restart && old && (!old.done || old.pending) && old.key === opts.key && (opts.mode !== 'duel' || (old.diff === opts.diff && old.ai.level === opts.ai)) && (!['endless', 'time', 'practice'].includes(opts.mode) || old.diff === opts.diff)) return open(old);
    const g = { mode: opts.mode, diff: opts.diff, key: opts.key, n: 1, score: 0, lives: 3 };
    newPuzzle(g, opts);
    if (opts.mode !== 'tutorial') { S.stats.played++; }
    open(g);
  }
  function newPuzzle(g, opts) {
    const rnd = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    let seed = rnd();
    if (g.mode === 'classic') seed = 'classic-' + g.key;
    if (g.mode === 'daily') seed = 'daily-' + g.key;
    g.puzzle = g.mode === 'tutorial' ? tutorialPuzzle() : Engine.generate(seed, g.diff);
    Object.assign(g, { place: {}, notes: {}, locked: {}, undo: [], redo: [], time: 0, mistakes: 0, hints: 0, counted: [], showBank: false, solutionUsed: false, done: false });
    if (g.mode === 'time') g.limit = g.puzzle.bank.length * Engine.LEVELS[g.diff].spb;
    if (g.mode === 'duel') {
      const level = (opts && opts.ai) || (g.ai && g.ai.level) || 'normal';
      const order = Engine.makeRng(seed + 'ai').shuffle(g.puzzle.cells.map((c, i) => c.blank ? i : -1).filter(i => i >= 0));
      g.ai = { level, order, filled: 0, acc: 0 };
      g.ai.next = aiDelay(g);
    }
  }
  const aiDelay = g => AI_SPEED[g.ai.level] * [.8, .9, 1, 1.2, 1.4, 1.6][Engine.DIFFS.indexOf(g.diff)] * (.7 + Math.random() * .6);

  function open(g) {
    G = g; sel = selCell = null; draft = ''; notesMode = false;
    if (g.mode !== 'tutorial') S.saves[g.mode] = g;
    save();
    UI.go('game');
  }
  function persist() { if (G && G.mode !== 'tutorial') save(); }

  const valOf = i => { const c = G.puzzle.cells[i]; return c.blank ? (G.place[i] === undefined ? null : G.place[i]) : c.v; };
  function status(e) {
    const v = e.nums.map(valOf);
    if (v.some(x => x === null)) return '';
    return Engine.eqHolds(v, e.ops) ? 'ok' : 'bad';
  }
  const maxNum = () => Engine.LEVELS[G.diff].max;
  /* pilihan angka (bantuan) yang sudah terpakai */
  function usedTiles() {
    const vals = Object.values(G.place), used = new Set();
    G.puzzle.bank.forEach((v, k) => { const j = vals.indexOf(v); if (j >= 0) { used.add(k); vals.splice(j, 1); } });
    return used;
  }

  /* ---------- tampilan ---------- */
  function title() {
    const m = MODE_NAMES()[G.mode];
    if (G.mode === 'classic') return 'Level ' + G.key;
    if (G.mode === 'daily') return m + ' ' + G.key.slice(8) + '/' + G.key.slice(5, 7);
    if (G.mode === 'endless') return m + ' #' + G.n;
    return m;
  }
  function view() {
    const tut = G.mode === 'tutorial', duel = G.mode === 'duel';
    const tool = (act, icon, label, extra) => `<button class="tool" data-act="${act}" ${extra || ''}><span>${icon}</span><small>${label}</small></button>`;
    return `<div class="game">
      <header class="bar"><button class="icon" data-act="leave" aria-label="${t('Kembali', 'Back')}">←</button>
        <div class="grow"><b>${esc(title())}</b><small>${tut ? t('Belajar cara main', 'Learn to play') : DIFF_ICON[G.diff] + ' ' + DIFF_NAMES[G.diff]}</small></div>
        <span class="pill" id="timer"></span><button class="icon" data-act="pause" aria-label="${t('Jeda', 'Pause')}">❚❚</button></header>
      <div id="info"></div>
      <div class="boardwrap" id="wrap"><div id="board"></div></div>
      <div class="controls">
        <div class="tools">${tool('undo', '↶', 'Undo', 'id="bUndo"')}${tool('redo', '↷', 'Redo', 'id="bRedo"')}${tool('notes', '✏️', t('Catatan', 'Notes'), 'id="bNotes"')}
          ${duel || tut ? '' : tool('help', '💡', t('Bantuan', 'Help'))}</div>
        <div id="bank"></div>
        <div id="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => `<button class="key" data-act="key" data-v="${d}">${d}</button>`).join('')}<button class="key alt" data-act="key" data-v="del" aria-label="${t('Hapus', 'Delete')}">⌫</button><button class="key ok" data-act="key" data-v="ok">✔ OK</button></div>
      </div></div>`;
  }
  function fit() {
    const wrap = $('#wrap'), b = $('#board');
    if (!wrap || !G) return;
    const p = G.puzzle;
    const size = Math.max(26, Math.min(56, Math.floor((wrap.clientWidth - 12) / p.cols), Math.floor((wrap.clientHeight - 12) / p.rows)));
    b.style.setProperty('--cell', size + 'px');
  }
  let showCheck = false, popped = null, glow = [];
  function draw() {
    if (!G || !$('#board')) return;
    const p = G.puzzle, st = p.eqs.map(status), visible = S.autoCheck || showCheck || G.done || G.mode === 'endless';
    const cls = p.cells.map(() => '');
    if (visible) p.eqs.forEach((e, k) => { if (st[k]) e.all.forEach(i => { if (!cls[i].includes('bad')) cls[i] = st[k]; }); });
    const tutCell = G.mode === 'tutorial' ? (valOf(2) !== 4 ? 2 : 6) : -1;
    const b = $('#board');
    b.style.gridTemplateColumns = `repeat(${p.cols},var(--cell))`;
    b.style.gridTemplateRows = `repeat(${p.rows},var(--cell))`;
    b.innerHTML = p.cells.map((c, i) => {
      const pos = `style="grid-area:${c.r + 1}/${c.c + 1}"`;
      if (c.t === 'o') return `<div class="c op ${cls[i]}" ${pos}>${sym(c.v)}</div>`;
      const typing = selCell === i && draft !== '', v = typing ? +draft : valOf(i);
      if (!c.blank) return `<div class="c num ${cls[i]}${String(v).length > 2 ? ' long' : ''}" ${pos}>${v}</div>`;
      const notes = v === null && G.notes[i] ? `<span class="notes">${G.notes[i].join(' ')}</span>` : '';
      return `<button class="c blank ${cls[i]}${v !== null ? ' filled' : ''}${typing ? ' typing' : ''}${selCell === i ? ' sel' : ''}${G.locked[i] ? ' locked' : ''}${popped === i ? ' pop' : ''}${glow.includes(i) ? ' glow' : ''}${tutCell === i ? ' guide' : ''}${String(v).length > 2 ? ' long' : ''}" data-cell="${i}" ${pos}>${v === null ? notes : v}</button>`;
    }).join('');
    popped = null; glow = [];
    const used = usedTiles();
    $('#bank').hidden = !G.showBank;
    $('#bank').innerHTML = G.showBank ? p.bank.map((v, k) => `<button class="tile${used.has(k) ? ' used' : ''}" data-tile="${k}" ${used.has(k) ? 'disabled' : ''}>${v}</button>`).join('') : '';
    $('#bUndo').disabled = !G.undo.length; $('#bRedo').disabled = !G.redo.length;
    $('#bNotes').classList.toggle('on', notesMode);
    drawInfo(); drawTime();
  }
  function drawInfo() {
    const el = $('#info'); if (!el) return;
    let h = '';
    if (G.mode === 'endless') h = `<span class="hearts">${'❤️'.repeat(G.lives)}${'🤍'.repeat(3 - G.lives)}</span><span>${t('Skor', 'Score')} <b>${G.score}</b></span>`;
    else if (G.mode === 'duel') {
      const n = G.ai.order.length, me = G.puzzle.cells.reduce((a, c, i) => a + (c.blank && G.place[i] !== undefined ? 1 : 0), 0);
      const row = (label, v) => `<div class="race"><span>${label}</span><div class="prog"><i style="width:${v / n * 100}%"></i></div><b>${v}/${n}</b></div>`;
      h = `<div class="grow">${row('😊 ' + t('Kamu', 'You'), me)}${row('🤖 AI ' + G.ai.level, G.ai.filled)}</div>`;
    } else if (G.mode === 'tutorial') {
      const msg = valOf(2) !== 4 ? t('1) 3 + ? = 7. Ketuk kotak berkedip, ketik 4, lalu tekan OK.', '1) 3 + ? = 7. Tap the blinking box, type 4, then press OK.')
        : t('2) 7 − ? = 5. Ketuk kotak berkedip, ketik 2, lalu OK.', '2) 7 − ? = 5. Tap the blinking box, type 2, then OK.');
      h = `<div class="coach"><img src="assets/mascot.png" alt=""><p>${msg}</p></div>`;
    }
    else h = `<span class="muted">${t('Isi kotak dengan angka', 'Fill the boxes with numbers')} 1–${maxNum()}</span>`;
    el.innerHTML = h;
  }
  function drawTime() {
    const el = $('#timer'); if (!el) return;
    const left = G.mode === 'time' ? G.limit - G.time : G.time;
    el.textContent = '⏱ ' + fmtTime(left);
    el.classList.toggle('warn', G.mode === 'time' && left <= 20);
  }

  /* ---------- aksi ---------- */
  const snap = () => JSON.stringify([G.place, G.notes]);
  const restore = s => { [G.place, G.notes] = JSON.parse(s); };
  function record(before) { if (before === snap()) return false; G.undo.push(before); if (G.undo.length > 100) G.undo.shift(); G.redo = []; return true; }

  /* isi sel `cell` dengan angka `v`; `from` = sel asal bila digeser */
  function put(v, cell, from) {
    if (G.done || G.locked[cell] || (from !== undefined && G.locked[from])) return;
    const before = snap(), bad0 = badKeys();
    if (from !== undefined && from !== cell) {
      delete G.place[from];
      if (G.place[cell] !== undefined) G.place[from] = G.place[cell];
    }
    G.place[cell] = v; delete G.notes[cell];
    draft = ''; sel = selCell = null;
    if (!record(before)) return draw();
    popped = cell; showCheck = false;
    Sound.play('place');
    judge(bad0);
  }
  const badKeys = () => G.puzzle.eqs.map(e => status(e) === 'bad' ? e.nums.map(valOf).join() : '');
  function judge(bad0) {
    let newBad = false, newOk = false;
    G.puzzle.eqs.forEach((e, k) => {
      const s = status(e);
      if (s === 'ok' && !G.counted.includes(k)) {
        G.counted.push(k); newOk = true; glow.push(...e.all.filter(i => G.puzzle.cells[i].blank));
        if (G.mode !== 'tutorial') { S.stats.correct++; Meta.progress('eq'); }
      }
      if (s === 'bad' && e.nums.map(valOf).join() !== bad0[k]) newBad = true;
    });
    if (newBad && !['practice', 'tutorial'].includes(G.mode)) {
      G.mistakes++; S.stats.wrong++;
      if (G.mode === 'endless') G.lives--;
    }
    if (S.autoCheck || G.mode === 'endless') { if (newBad) { Sound.play('bad'); if (navigator.vibrate) navigator.vibrate(60); } else if (newOk) Sound.play('good'); }
    persist(); draw();
    if (G.mode === 'endless' && G.lives <= 0) return lose('lives');
    if (G.puzzle.eqs.every(e => status(e) === 'ok')) win();
  }
  function remove(cell, keep) {
    if (G.done || G.locked[cell] || G.place[cell] === undefined) return;
    const before = snap(); delete G.place[cell]; record(before);
    if (!keep) selCell = null; draft = ''; Sound.play('tap'); persist(); draw();
  }
  function toggleNote(cell, v) {
    if (G.place[cell] !== undefined) return;
    const before = snap(), a = G.notes[cell] ? G.notes[cell].slice() : [];
    const k = a.indexOf(v); if (k >= 0) a.splice(k, 1); else a.push(v);
    a.sort((x, y) => x - y);
    if (a.length) G.notes[cell] = a; else delete G.notes[cell];
    record(before); persist(); draw();
  }
  /* simpan angka yang sedang diketik */
  function commit() {
    if (draft === '' || selCell === null) return;
    const v = +draft, cell = selCell;
    draft = ''; selCell = null;
    if (v < 1 || v > maxNum()) { UI.toast(t(`Angka harus 1–${maxNum()}`, `Numbers must be 1–${maxNum()}`)); selCell = cell; return draw(); }
    if (notesMode && G.place[cell] === undefined) { toggleNote(cell, v); selCell = cell; return draw(); }
    put(v, cell);
  }
  function key(k) {
    if (!G || G.done) return;
    if (k === 'ok') return commit();
    if (selCell === null) return UI.toast(t('Ketuk kotak kosong dulu', 'Tap an empty box first'));
    if (k === 'del') { if (draft) draft = draft.slice(0, -1); else return remove(selCell, true); }
    else if (draft.length < String(maxNum()).length && !(draft === '' && k === '0')) draft += k;
    Sound.play('tap'); draw();
  }
  function tapTile(k) {
    if (G.done || usedTiles().has(k)) return;
    if (selCell === null) return UI.toast(t('Ketuk kotak kosong dulu', 'Tap an empty box first'));
    draft = String(G.puzzle.bank[k]); commit();
  }
  function tapCell(i) {
    if (G.done || G.locked[i]) return;
    if (selCell !== i && draft !== '') { commit(); if (G.done || draft !== '') return; }
    if (selCell === i && draft !== '') return commit();
    selCell = selCell === i ? null : i; Sound.play('tap'); draw();
  }
  function step(from, to) {
    if (G.done || !from.length) return;
    to.push(snap()); restore(from.pop());
    sel = selCell = null; draft = ''; showCheck = false; Sound.play('tap'); persist(); draw();
  }
  function hint() {
    if (G.done) return;
    const p = G.puzzle, wrong = p.cells.map((c, i) => i).filter(i => p.cells[i].blank && valOf(i) !== p.cells[i].v);
    if (!wrong.length) return;
    if (S.hints > 0) S.hints--; else if (S.coins >= 40) S.coins -= 40; else return UI.toast(t('Koin tidak cukup. Selesaikan misi atau buka peti.', 'Not enough coins. Finish missions or open chests.'));
    const i = wrong.includes(selCell) ? selCell : wrong[0];
    const bad0 = badKeys();
    /* hint bersifat permanen: terapkan juga ke seluruh riwayat undo/redo */
    const apply = (place, notes) => { place[i] = p.cells[i].v; delete notes[i]; };
    apply(G.place, G.notes);
    const fix = s => { const [a, b] = JSON.parse(s); apply(a, b); return JSON.stringify([a, b]); };
    G.undo = G.undo.map(fix); G.redo = G.redo.map(fix);
    G.locked[i] = true; G.hints++; S.stats.hints++; popped = i; sel = selCell = null; draft = '';
    Sound.play('coin'); judge(bad0);
  }
  function solution() {
    UI.confirm(t('Tampilkan solusi?', 'Show the solution?'), t('Puzzle ini tidak akan memberi hadiah.', 'This puzzle will give no reward.'), () => {
      const p = G.puzzle;
      G.place = {}; G.notes = {}; draft = ''; selCell = null;
      p.cells.forEach((c, i) => { if (c.blank) G.place[i] = c.v; });
      G.solutionUsed = true; G.done = true; G.undo = []; G.redo = [];
      delete S.saves[G.mode];
      if (G.mode === 'endless') { endEndless(); }
      else if (G.mode !== 'practice') { S.stats.losses++; log(false, 0); }
      save(); draw();
      UI.toast(t('Ini penyelesaiannya. Ketuk ← untuk kembali.', 'Here is the solution. Tap ← to go back.'));
    });
  }
  function check() {
    showCheck = true;
    const st = G.puzzle.eqs.map(status);
    UI.toast(t(`Benar ${st.filter(x => x === 'ok').length}, salah ${st.filter(x => x === 'bad').length}, belum lengkap ${st.filter(x => !x).length}`, `Correct ${st.filter(x => x === 'ok').length}, wrong ${st.filter(x => x === 'bad').length}, incomplete ${st.filter(x => !x).length}`));
    draw();
  }

  function showChoices() {
    if (G.done || G.showBank) return;
    if (S.hints > 0) S.hints--; else if (S.coins >= 40) S.coins -= 40; else return UI.toast(t('Koin tidak cukup. Selesaikan misi atau buka peti.', 'Not enough coins. Finish missions or open chests.'));
    G.showBank = true; G.hints++; S.stats.hints++; Sound.play('coin'); persist(); draw(); fit();
  }

  /* ---------- akhir permainan ---------- */
  function log(won, stars) {
    S.history.unshift({ d: today(), m: G.mode, f: G.diff, k: G.key || '', w: won, s: stars, t: Math.round(G.time) });
    S.history.length = Math.min(S.history.length, 50);
  }
  function win() {
    G.done = true; sel = selCell = null;
    Sound.play('win');
    if (G.mode === 'tutorial') {
      const first = !S.tutorialDone; S.tutorialDone = true; if (first) S.coins += 20; save();
      return setTimeout(() => UI.result({ won: true, tutorial: true, coins: first ? 20 : 0 }), 600);
    }
    const d = Engine.DIFFS.indexOf(G.diff);
    const stars = G.hints === 0 && G.mistakes <= 1 ? 3 : G.hints <= 1 && G.mistakes <= 3 ? 2 : 1;
    let factor = [0, .6, .8, 1][stars];
    if (G.mode === 'classic' && S.classic[G.key]) factor *= .2;
    if (G.mode === 'daily' && S.daily[G.key]) factor = 0;
    if (G.mode === 'duel') factor *= { santai: .8, normal: 1.2, jago: 1.8 }[G.ai.level];
    if (G.mode === 'time' || G.mode === 'daily') factor *= 1.5;
    const coins = G.mode === 'practice' ? 0 : Math.round(COINS[d] * factor), xp = Math.round(XP[d] * factor * (G.mode === 'practice' ? .25 : 1));
    S.coins += coins; const up = Meta.addXp(xp);
    S.stats.wins++; S.stats.winTime += G.time;
    S.stats.byMode[G.mode] = (S.stats.byMode[G.mode] || 0) + 1;
    S.stats.byDiff[G.diff] = (S.stats.byDiff[G.diff] || 0) + 1;
    Meta.bump(S.playStreak); Meta.progress('wins');
    if (!G.hints) { S.stats.noHint++; Meta.progress('nohint'); }
    if (G.mode === 'classic') S.classic[G.key] = Math.max(stars, S.classic[G.key] || 0);
    if (G.mode === 'daily') {
      if (!S.daily[G.key]) Meta.progress('daily');
      S.daily[G.key] = Math.max(stars, S.daily[G.key] || 0);
      if (G.key === today()) Meta.bump(S.dailyStreak);
    }
    if (G.mode !== 'practice' && ++S.winCounter % 5 === 0) S.chests++;
    if (G.mode === 'endless') {
      G.score += stars * 100 * (d + 1);
      S.stats.bestEndless = Math.max(S.stats.bestEndless, G.n); S.stats.bestScore = Math.max(S.stats.bestScore, G.score);
    }
    log(true, stars);
    const ach = Meta.checkAch();
    const res = { won: true, stars, coins, xp, up, ach, time: G.time, mode: G.mode, diff: G.diff, key: G.key, score: G.score, n: G.n };
    if (G.mode === 'endless') { /* simpan jeda antar puzzle agar nyawa tidak bisa diulang */ G.pending = true; }
    else delete S.saves[G.mode];
    save();
    if (Online.enabled && S.account) Online.submitScore().then(() => Online.upload()).catch(() => {});
    const current = G;
    setTimeout(() => { if (G === current) UI.result(res); }, 800);
  }
  function endEndless() { S.stats.losses++; log(false, 0); delete S.saves.endless; }
  function lose(reason) {
    G.done = true; Sound.play('lose');
    if (G.mode === 'endless') endEndless(); else { S.stats.losses++; log(false, 0); delete S.saves[G.mode]; }
    const ach = Meta.checkAch(); save();
    const res = { won: false, reason, mode: G.mode, diff: G.diff, key: G.key, score: G.score, n: G.n, time: G.time, ai: G.ai && G.ai.level, ach };
    const current = G;
    setTimeout(() => { if (G === current) UI.result(res); }, 700);
  }
  function next() {
    if (G.mode === 'endless') { G.n++; G.pending = false; newPuzzle(G); S.stats.played++; return open(G); }
  }
  function restart() {
    if (G.mode === 'endless') { endEndless(); save(); return start({ mode: 'endless', diff: G.diff, restart: true }); }
    start({ mode: G.mode, diff: G.diff, key: G.key, ai: G.ai && G.ai.level, restart: true });
  }

  function tick() {
    const now = Date.now(), dt = Math.min(1, (now - lastTick) / 1000); lastTick = now;
    if (!G || G.done || UI.screen !== 'game' || document.hidden || UI.modalOpen()) return;
    G.time += dt; S.stats.time += dt;
    if (G.mode === 'duel') {
      G.ai.acc += dt;
      if (G.ai.acc >= G.ai.next) {
        G.ai.acc = 0; G.ai.next = aiDelay(G); G.ai.filled++; drawInfo();
        if (G.ai.filled >= G.ai.order.length) return lose('ai');
      }
    }
    drawTime();
    if (G.mode === 'time' && G.time >= G.limit) return lose('time');
    saveAcc += dt; if (saveAcc > 5) { saveAcc = 0; persist(); }
  }
  function mount() {
    showCheck = false;
    if (G.pending) return next();
    fit(); draw();
    requestAnimationFrame(() => { fit(); });
    clearInterval(ticker); lastTick = Date.now(); ticker = setInterval(tick, 250);
  }

  /* ---------- sentuh & seret ---------- */
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-tile],[data-cell]');
    if (!el || !G || G.done || drag || e.button > 0) return;
    const cell = el.dataset.cell !== undefined ? +el.dataset.cell : undefined;
    const tile = cell === undefined ? +el.dataset.tile : undefined;
    const value = cell === undefined ? G.puzzle.bank[tile] : G.place[cell];
    drag = { el, cell, tile, value, x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null };
    if (cell === undefined && usedTiles().has(tile)) drag = null;
  });
  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9 || drag.value === undefined || notesMode || draft !== '' || G.locked[drag.cell]) return;
      drag.ghost = document.createElement('div'); drag.ghost.className = 'ghost'; drag.ghost.textContent = drag.value;
      document.body.appendChild(drag.ghost); drag.el.classList.add('dragging');
    }
    drag.ghost.style.transform = `translate(${e.clientX - 28}px,${e.clientY - 64}px)`;
    $$('.over').forEach(x => x.classList.remove('over'));
    const tg = target(e); if (tg) tg.classList.add('over');
  });
  /* titik jatuh sedikit di atas jari, mengikuti posisi keping bayangan */
  const target = e => {
    for (const dy of [-36, 0]) { const el = document.elementFromPoint(e.clientX, e.clientY + dy); const c = el && el.closest('.blank,#bank'); if (c) return c; }
    return null;
  };
  function endDrag(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    d.el.classList.remove('dragging');
    $$('.over').forEach(x => x.classList.remove('over'));
    if (d.ghost) {
      d.ghost.remove();
      const tg = cancel ? null : target(e);
      if (tg && tg.id === 'bank') { if (d.cell !== undefined) remove(d.cell); }
      else if (tg) put(d.value, +tg.dataset.cell, d.cell);
      return;
    }
    if (cancel || Math.hypot(e.clientX - d.x, e.clientY - d.y) >= 9) return;
    if (d.cell === undefined) tapTile(d.tile); else tapCell(d.cell);
  }
  document.addEventListener('pointerup', e => endDrag(e, false));
  document.addEventListener('pointercancel', e => endDrag(e, true));
  document.addEventListener('click', e => { /* keyboard */
    if (e.detail !== 0 || !G) return;
    const el = e.target.closest('[data-tile],[data-cell]');
    if (el) el.dataset.cell !== undefined ? tapCell(+el.dataset.cell) : tapTile(+el.dataset.tile);
  });
  document.addEventListener('keydown', e => { /* keyboard fisik */
    if (!G || UI.screen !== 'game' || UI.modalOpen()) return;
    const k = /^[0-9]$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'del' : e.key === 'Enter' && !e.target.closest('button') ? 'ok' : null;
    if (k) { e.preventDefault(); key(k); }
  });
  window.addEventListener('resize', () => { fit(); });

  return {
    start, view, mount, restart, next, sym,
    undo: () => step(G.undo, G.redo), redo: () => step(G.redo, G.undo),
    notes() { notesMode = !notesMode; sel = selCell = null; draw(); UI.toast(notesMode ? t('Mode catatan: pilih kotak, lalu ketuk angka', 'Notes mode: pick a box, then tap numbers') : t('Mode isi', 'Fill mode')); },
    hint, solution, key, showChoices,
    check,
    persist, get state() { return G; }
  };
})();
