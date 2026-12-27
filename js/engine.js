/* KIRANA CROSSMATH - mesin puzzle (generator + solver). (c) KIRANA CANTIK
   Deterministik: seed sama => puzzle sama di semua perangkat. */
(function (root) {
'use strict';

function hashSeed(s) {
  let h = 2166136261 >>> 0;
  s = String(s);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function makeRng(seed) {
  let a = hashSeed(seed);
  const f = function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; };
  return f;
}

const LEVELS = {
  beginner: { eqs: [3, 3],   ops: ['+', '-'],           max: 15,  blank: .50, p3: 0,   w: 9,  h: 9,  spb: 35 },
  easy:     { eqs: [4, 4],   ops: ['+', '-', '*'],      max: 30,  blank: .55, p3: 0,   w: 9,  h: 11, spb: 35 },
  medium:   { eqs: [5, 6],   ops: ['+', '-', '*', '/'], max: 50,  blank: .60, p3: 0,   w: 11, h: 11, spb: 40 },
  hard:     { eqs: [7, 8],   ops: ['+', '-', '*', '/'], max: 100, blank: .65, p3: .2,  w: 11, h: 13, spb: 45 },
  expert:   { eqs: [8, 10],  ops: ['+', '-', '*', '/'], max: 150, blank: .70, p3: .3,  w: 11, h: 15, spb: 55 },
  master:   { eqs: [10, 12], ops: ['+', '-', '*', '/'], max: 200, blank: .75, p3: .4,  w: 11, h: 17, spb: 60 }
};
const DIFFS = Object.keys(LEVELS);

/* Hitung ekspresi dengan prioritas × ÷ sebelum + −. null bila tidak sah
   (bagi nol, hasil bagi tidak bulat, atau nilai antara negatif). */
function evaluate(nums, ops) {
  const terms = [nums[0]], adds = [];
  for (let i = 0; i < ops.length; i++) {
    const o = ops[i], n = nums[i + 1];
    if (o === '*') terms[terms.length - 1] *= n;
    else if (o === '/') {
      const t = terms[terms.length - 1];
      if (n === 0 || t % n !== 0) return null;
      terms[terms.length - 1] = t / n;
    } else { adds.push(o); terms.push(n); }
  }
  let v = terms[0];
  for (let i = 0; i < adds.length; i++) { v = adds[i] === '+' ? v + terms[i + 1] : v - terms[i + 1]; if (v < 0) return null; }
  return v;
}

/* Isi angka satu persamaan dengan sebagian nilai sudah tetap. */
function fillEquation(rng, cfg, len, fixed) {
  const nOps = len - 2;
  for (let attempt = 0; attempt < 60; attempt++) {
    const ops = [];
    for (let i = 0; i < nOps; i++) ops.push(rng.pick(cfg.ops));
    const nums = [];
    const free = [];
    for (let i = 0; i <= nOps; i++) {
      if (fixed[i] !== undefined) { nums[i] = fixed[i]; continue; }
      const mulish = ops[i] === '*' || ops[i] === '/' || ops[i - 1] === '*' || ops[i - 1] === '/';
      const hi = mulish ? Math.min(12, cfg.max) : Math.min(cfg.max, cfg.max > 60 ? 75 : cfg.max);
      nums[i] = rng.int(1, hi);
      free.push(i);
    }
    const target = fixed[len - 1];
    const ok = v => v !== null && v >= 1 && v <= cfg.max && (target === undefined || v === target);
    const nice = () => {
      for (let i = 0; i < nOps; i++) if ((ops[i] === '*' && (nums[i] === 1 || nums[i + 1] === 1)) || (ops[i] === '/' && nums[i + 1] === 1)) return rng() < .08;
      return true;
    };
    // bagi: coba buat pembagian bulat lebih sering
    for (let i = 0; i < nOps; i++) {
      if (ops[i] === '/' && fixed[i] === undefined && ops[i - 1] === undefined) {
        const d = nums[i + 1];
        if (d) nums[i] = d * rng.int(1, Math.max(1, Math.floor(Math.min(cfg.max, 144) / d / (cfg.max < 60 ? 2 : 3))));
      }
    }
    if (free.length && (target !== undefined || ops.includes('/'))) {
      const k = rng.pick(free);
      const start = rng.int(0, cfg.max - 1);
      for (let s = 0; s < cfg.max; s++) {
        nums[k] = 1 + (start + s) % cfg.max;
        const v = evaluate(nums, ops);
        if (ok(v) && nice()) return { nums: nums.concat(v), ops };
      }
    } else {
      const v = evaluate(nums, ops);
      if (ok(v) && nice()) return { nums: nums.concat(v), ops };
    }
  }
  return null;
}

/* Sel persamaan: posisi genap = angka, ganjil = operator / '='. */
const cellsOf = (r, c, dir, len) => Array.from({ length: len * 2 - 1 }, (_, i) => dir === 'h' ? [r, c + i] : [r + i, c]);

function buildOnce(rng, cfg) {
  const H = cfg.h, W = cfg.w;
  const grid = new Map(); // "r,c" -> {t:'n'|'o', v, h, v}
  const eqs = [];
  const want = rng.int(cfg.eqs[0], cfg.eqs[1]);
  const key = (r, c) => r + ',' + c;

  function tryPlace(r, c, dir, len) {
    const cells = cellsOf(r, c, dir, len);
    const [er, ec] = cells[cells.length - 1];
    if (r < 0 || c < 0 || er >= H * 2 || ec >= W * 2) return false;
    // batas lebar/tinggi total papan
    let minR = r, minC = c, maxR = er, maxC = ec;
    for (const e of eqs) for (const [y, x] of [e.cells[0], e.cells[e.cells.length - 1]]) { minR = Math.min(minR, y); maxR = Math.max(maxR, y); minC = Math.min(minC, x); maxC = Math.max(maxC, x); }
    if (maxR - minR + 1 > H || maxC - minC + 1 > W) return false;
    const before = dir === 'h' ? key(r, c - 1) : key(r - 1, c);
    const after = dir === 'h' ? key(er, ec + 1) : key(er + 1, ec);
    if (grid.has(before) || grid.has(after)) return false;
    const fixed = {};
    let crossings = 0;
    for (let i = 0; i < cells.length; i++) {
      const g = grid.get(key(cells[i][0], cells[i][1]));
      if (!g) continue;
      if (i % 2 || g.t !== 'n' || g[dir]) return false;
      fixed[i / 2] = g.val; crossings++;
    }
    if (eqs.length && (!crossings || crossings === len)) return false;
    const f = fillEquation(rng, cfg, len, fixed);
    if (!f) return false;
    const eq = { dir, cells, ops: f.ops };
    cells.forEach(([y, x], i) => {
      const k = key(y, x);
      let g = grid.get(k);
      if (!g) {
        g = i % 2 ? { t: 'o', val: i === cells.length - 2 ? '=' : f.ops[(i - 1) / 2] } : { t: 'n', val: f.nums[i / 2] };
        g.r = y; g.c = x; grid.set(k, g);
      }
      g[dir] = true;
    });
    eqs.push(eq);
    return true;
  }

  // koordinat awal di tengah area kerja; selalu genap agar persilangan hanya di sel angka
  const len0 = rng() < cfg.p3 ? 4 : 3;
  if (!tryPlace(H - (H % 2), W - (W % 2), 'h', len0)) return null;
  for (let guard = 0; guard < 700 && eqs.length < want; guard++) {
    const nums = [...grid.values()].filter(g => g.t === 'n' && !(g.h && g.v));
    if (!nums.length) break;
    const g = rng.pick(nums);
    const dir = g.h ? 'v' : 'h';
    const len = rng() < cfg.p3 ? 4 : 3;
    const k = rng.int(0, len - 1) * 2;
    tryPlace(dir === 'h' ? g.r : g.r - k, dir === 'h' ? g.c - k : g.c, dir, len);
  }
  if (eqs.length < cfg.eqs[0]) return null;

  // normalisasi koordinat
  const all = [...grid.values()];
  const mr = Math.min(...all.map(g => g.r)), mc = Math.min(...all.map(g => g.c));
  const rows = Math.max(...all.map(g => g.r)) - mr + 1, cols = Math.max(...all.map(g => g.c)) - mc + 1;
  const index = new Map();
  const cells = all.sort((a, b) => a.r - b.r || a.c - b.c).map((g, i) => {
    index.set(key(g.r, g.c), i);
    return { r: g.r - mr, c: g.c - mc, t: g.t, v: g.val, blank: false };
  });
  return {
    rows, cols, cells,
    eqs: eqs.map(e => ({
      dir: e.dir,
      all: e.cells.map(([y, x]) => index.get(key(y, x))),
      nums: e.cells.filter((_, i) => i % 2 === 0).map(([y, x]) => index.get(key(y, x))),
      ops: e.ops
    }))
  };
}

/* true jika persamaan (nilai lengkap) benar */
function eqHolds(vals, ops) {
  return evaluate(vals.slice(0, -1), ops) === vals[vals.length - 1];
}

/* Hitung jumlah solusi (maks `limit`) bila pemain BEBAS mengetik angka 1..max
   (tanpa daftar pilihan jawaban). Mengembalikan {count, solutions, aborted}. */
function solve(puzzle, limit, maxNodes) {
  limit = limit || 2; maxNodes = maxNodes || 20000;
  const max = LEVELS[puzzle.diff].max;
  const vals = puzzle.cells.map(c => c.t === 'n' && !c.blank ? c.v : null);
  let count = 0, nodes = 0, aborted = false;
  const solutions = [];
  const holds = e => eqHolds(e.nums.map(j => vals[j]), e.ops);
  const unknown = e => e.nums.filter(j => vals[j] === null);

  /* semua nilai yang membuat persamaan dengan satu kotak kosong jadi benar */
  function candidates(e, i) {
    const out = [];
    for (let v = 1; v <= max; v++) { vals[i] = v; if (holds(e)) out.push(v); }
    vals[i] = null;
    return out;
  }
  (function rec() {
    if (count >= limit || aborted) return;
    let pick = -1, list = null, pair = null;
    for (const e of puzzle.eqs) {
      const u = unknown(e);
      if (!u.length) { if (!holds(e)) return; continue; }
      if (u.length === 1) {
        const c = candidates(e, u[0]);
        if (!list || c.length < list.length) { pick = u[0]; list = c; }
        if (c.length < 2) break;
      } else if (!pair || u.length < pair.length) pair = u;
    }
    if (!list) {
      if (!pair) { count++; solutions.push(vals.slice()); return; }
      pick = pair[0]; list = Array.from({ length: max }, (_, k) => k + 1);
    }
    for (const v of list) {
      if (++nodes > maxNodes) { aborted = true; return; }
      vals[pick] = v; rec(); vals[pick] = null;
      if (count >= limit || aborted) return;
    }
  })();
  return { count, solutions, aborted };
}

/* Kosongkan sel satu per satu selama solusi tetap tunggal. */
function makeBlanks(rng, puzzle, ratio) {
  const nums = rng.shuffle(puzzle.cells.map((c, i) => [c, i]).filter(x => x[0].t === 'n').map(x => x[1]));
  const target = Math.max(2, Math.round(nums.length * ratio));
  let made = 0;
  const tryBlank = i => {
    const c = puzzle.cells[i];
    if (c.blank) return false;
    c.blank = true;
    const s = solve(puzzle, 2, 600);
    if (s.count === 1 && !s.aborted) { made++; return true; }
    c.blank = false; return false;
  };
  // tahap 1: setiap persamaan wajib punya kotak kosong; tahap 2: tambah sampai target
  for (const e of rng.shuffle(puzzle.eqs.slice())) {
    if (e.nums.some(i => puzzle.cells[i].blank)) continue;
    rng.shuffle(e.nums.slice()).some(tryBlank);
  }
  for (const i of nums) { if (made >= target) break; tryBlank(i); }
  puzzle.bank = puzzle.cells.filter(c => c.blank).map(c => c.v).sort((a, b) => a - b);
  return made;
}

function generate(seed, diff) {
  const cfg = LEVELS[diff] || LEVELS.beginner;
  const rng = makeRng(diff + '|' + seed);
  let best = null;
  for (let i = 0; i < 80; i++) {
    const p = buildOnce(rng, cfg);
    if (!p) continue;
    if (!best || p.eqs.length > best.eqs.length) best = p;
    if (i >= 6 || p.eqs.length >= cfg.eqs[0] + (cfg.eqs[1] - cfg.eqs[0] >> 1)) break;
  }
  if (!best) throw new Error('generator gagal: ' + seed);
  best.diff = diff;
  makeBlanks(rng, best, cfg.blank);
  const check = solve(best, 2, 200000);
  if (check.count !== 1) throw new Error('puzzle tidak unik: ' + seed);
  best.seed = String(seed); best.diff = diff;
  return best;
}

const Engine = { makeRng, hashSeed, evaluate, eqHolds, solve, generate, LEVELS, DIFFS };
if (typeof module !== 'undefined') module.exports = Engine; else root.Engine = Engine;
})(this);
