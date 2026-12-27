// Jalankan: node tests/test-engine.js
const E = require('../js/engine.js');
const assert = require('assert');

assert.strictEqual(E.evaluate([2, 3, 4], ['+', '*']), 14);
assert.strictEqual(E.evaluate([20, 8, 4], ['-', '/']), 18);
assert.strictEqual(E.evaluate([8, 4, 2], ['/', '*']), 4);
assert.strictEqual(E.evaluate([7, 2], ['/']), null);
assert.strictEqual(E.evaluate([7, 0], ['/']), null);
assert.strictEqual(E.evaluate([2, 5], ['-']), null);

// pemeriksa solusi independen (brute force, tanpa memakai solver)
function calc(nums, ops) {
  const s = nums.map((n, i) => n + (ops[i] ? ops[i] : '')).join('');
  return Function('return ' + s)();
}
let stats = {}, total = 0, t0 = Date.now(), slowest = 0;
function check(seed, diff) {
  const t = Date.now();
  const p = E.generate(seed, diff);
  slowest = Math.max(slowest, Date.now() - t);
  const cfg = E.LEVELS[diff];
  for (const e of p.eqs) {
    const v = e.nums.map(i => p.cells[i].v);
    assert(v.every(n => Number.isInteger(n) && n >= 1 && n <= cfg.max), 'rentang');
    assert.strictEqual(calc(v.slice(0, -1), e.ops), v[v.length - 1], 'persamaan salah ' + seed);
    e.all.forEach((ci, k) => {
      const c = p.cells[ci], first = p.cells[e.all[0]];
      assert.strictEqual(e.dir === 'h' ? c.c - first.c : c.r - first.r, k);
      assert.strictEqual(c.t, k % 2 ? 'o' : 'n');
    });
  }
  assert(p.eqs.every(e => e.nums.some(i => p.cells[i].blank)), 'persamaan tanpa kotak kosong ' + seed);
  const pos = new Set(p.cells.map(c => c.r + ',' + c.c));
  assert.strictEqual(pos.size, p.cells.length);
  assert(p.cols <= cfg.w && p.rows <= cfg.h);
  const blanks = p.cells.filter(c => c.blank);
  assert(blanks.length >= 2);
  assert.deepStrictEqual(blanks.map(c => c.v).sort((a, b) => a - b), p.bank);
  const s = E.solve(p, 2, 2000000); // tanpa daftar pilihan: semua angka 1..max
  assert(s.count === 1 && !s.aborted, 'tidak unik ' + seed);
  const st = stats[diff] || (stats[diff] = { n: 0, eq: 0, blank: 0, div: 0, three: 0 });
  st.n++; st.eq += p.eqs.length; st.blank += blanks.length;
  st.div += p.eqs.filter(e => e.ops.includes('/')).length; st.three += p.eqs.filter(e => e.ops.length > 1).length;
  total++;
  return p;
}
// semua 6000 level Classic, tidak boleh ada yang kembar
const seen = new Set();
for (let n = 1; n <= 6000; n++) { const p = check('classic-' + n, E.DIFFS[Math.floor((n - 1) / 1000)]); seen.add(JSON.stringify(p.cells)); }
console.log('Level Classic berbeda:', seen.size, 'dari 6000');
// harian 2 tahun
for (let i = 0; i < 730; i++) { const d = new Date(Date.UTC(2026, 0, 1 + i)); check('daily-' + d.toISOString().slice(0, 10), E.DIFFS[1 + i % 4]); }
// acak semua tingkat
for (const diff of E.DIFFS) for (let i = 0; i < 300; i++) check('rnd-' + i, diff);
assert.deepStrictEqual(E.generate('daily-2026-12-27', 'medium'), E.generate('daily-2026-12-27', 'medium'));
for (const k in stats) { const s = stats[k]; console.log(k.padEnd(9), 'n=' + s.n, 'persamaan=' + (s.eq / s.n).toFixed(1), 'kosong=' + (s.blank / s.n).toFixed(1), 'bagi=' + (s.div / s.n).toFixed(2), '3suku=' + (s.three / s.n).toFixed(2)); }
console.log(`LULUS: ${total} puzzle, valid & solusi tunggal. ${(Date.now() - t0) / 1000}s, terlambat ${slowest}ms`);
