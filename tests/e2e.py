# Uji browser: pip install playwright && python3 tests/e2e.py
import http.server, threading, functools, sys, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/'
SHOTS = sys.argv[1] if len(sys.argv) > 1 else None
errors = []

SOLVE = """(n)=>{const G=Game.state,p=G.puzzle;const out=[];const used=new Set(Object.values(G.place));
 p.cells.forEach((c,i)=>{if(c.blank&&G.place[i]===undefined){const k=p.bank.findIndex((v,k)=>v===c.v&&!used.has(k));used.add(k);out.push([k,i])}});return out.slice(0,n)}"""

def act(pg, a, v=None):
    pg.locator(f'[data-act="{a}"]' + (f'[data-v="{v}"]' if v is not None else '')).first.click()
def fill(pg, n=999):
    for k, i in pg.evaluate(SOLVE, n):
        pg.click(f'[data-tile="{k}"]'); pg.click(f'[data-cell="{i}"]')
def shot(pg, name):
    if SHOTS: pg.wait_for_timeout(700); pg.screenshot(path=f'{SHOTS}/{name}.png')
def state(pg, expr): return pg.evaluate(expr)

with sync_playwright() as pw:
    b = pw.chromium.launch()
    cx = b.new_context(viewport={'width': 390, 'height': 780}, has_touch=True)
    pg = cx.new_page()
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    pg.goto(URL); shot(pg, '01-splash')
    pg.wait_for_selector('[data-act="onb"]'); act(pg, 'onb'); act(pg, 'onb'); act(pg, 'onb')
    pg.wait_for_selector('#board'); shot(pg, '02-tutorial')
    fill(pg); pg.wait_for_selector('#modal.result'); act(pg, 'home')
    assert state(pg, 'S.tutorialDone'); shot(pg, '03-home')

    # classic: undo, redo, drag, catatan, hint, menang
    act(pg, 'classic', 1); pg.wait_for_selector('#board'); shot(pg, '04-game')
    (k, i), = pg.evaluate(SOLVE, 1)
    pg.click(f'[data-tile="{k}"]'); pg.click(f'[data-cell="{i}"]')
    assert state(pg, f'Game.state.place[{i}]') == k
    act(pg, 'undo'); assert state(pg, f'Game.state.place[{i}]') is None
    act(pg, 'redo'); assert state(pg, f'Game.state.place[{i}]') == k
    act(pg, 'undo')
    a = pg.locator(f'[data-tile="{k}"]').bounding_box(); c = pg.locator(f'[data-cell="{i}"]').bounding_box()
    pg.mouse.move(a['x']+20, a['y']+20); pg.mouse.down(); pg.mouse.move(c['x']+c['width']/2, c['y']+c['height']/2+36, steps=8); pg.mouse.up()
    assert state(pg, f'Game.state.place[{i}]') == k, 'drag gagal'
    # seret kembali ke bank
    c = pg.locator(f'[data-cell="{i}"]').bounding_box(); bk = pg.locator('#bank').bounding_box()
    pg.mouse.move(c['x']+10, c['y']+10); pg.mouse.down(); pg.mouse.move(bk['x']+bk['width']-8, bk['y']+bk['height']/2+36, steps=8); pg.mouse.up()
    assert state(pg, f'Game.state.place[{i}]') is None, 'seret ke bank gagal'
    act(pg, 'notes'); pg.click(f'[data-cell="{i}"]'); pg.click(f'[data-tile="{k}"]')
    assert state(pg, f'(Game.state.notes[{i}]||[]).length') == 1; act(pg, 'notes')
    h = state(pg, 'S.hints'); act(pg, 'hint'); assert state(pg, 'S.hints') == h - 1
    # muat ulang: progres tersimpan
    saved = state(pg, 'JSON.stringify(Game.state.place)')
    pg.reload(); pg.wait_for_selector('[data-act="resume"]'); act(pg, 'resume', 'classic')
    assert state(pg, 'JSON.stringify(Game.state.place)') == saved, 'simpan otomatis gagal'
    if pg.evaluate(SOLVE, 999): fill(pg)
    pg.wait_for_selector('#modal.result'); shot(pg, '05-win')
    assert state(pg, 'S.classic[1]') >= 1
    act(pg, 'home')

    # semua halaman
    for v in ['levels', 'daily', 'stats', 'profile']:
        act(pg, 'nav', v); shot(pg, '06-' + v)
    for v in ['missions', 'achievements', 'settings']:
        act(pg, 'nav', 'profile'); act(pg, 'open', v); shot(pg, '07-' + v); act(pg, 'back')
    act(pg, 'open', 'settings'); act(pg, 'set', 'theme:galaxy'); act(pg, 'set', 'lang:en'); act(pg, 'set', 'divSym:/'); act(pg, 'set', 'music:true'); shot(pg, '08-galaxy')
    act(pg, 'set', 'theme:pink'); act(pg, 'set', 'lang:id'); act(pg, 'set', 'music:false')
    act(pg, 'back'); act(pg, 'nav', 'stats'); act(pg, 'open', 'board'); shot(pg, '09-board'); act(pg, 'back')
    act(pg, 'nav', 'home'); act(pg, 'login'); act(pg, 'close'); act(pg, 'chest')

    # peta level dan migrasi data lama
    act(pg, 'nav', 'levels'); act(pg, 'cat', 5); assert pg.locator('[data-act="classic"]').first.get_attribute('data-v') == '5001'
    act(pg, 'page', 10); assert pg.locator('[data-act="classic"]').first.get_attribute('data-v') == '5901'; shot(pg, '17-levels')
    assert state(pg, "Object.keys(load({classic:{1:3,101:2,500:1}}).classic).join()") == '1,1001,4100'
    # harian
    act(pg, 'nav', 'daily'); act(pg, 'playdaily'); fill(pg); pg.wait_for_selector('#modal.result'); act(pg, 'home')
    assert state(pg, 'S.dailyStreak.n') == 1

    def start(mode, diff, ai=None):
        pg.evaluate('UI.acts.home()')
        act(pg, 'nav', 'home'); act(pg, 'open', mode); act(pg, 'diff', diff)
        if ai: act(pg, 'ai', ai)
        act(pg, 'playmode'); pg.wait_for_selector('#board')
    # endless: menang lalu lanjut, lalu salah sampai nyawa habis
    start('endless', 'easy'); fill(pg); pg.wait_for_selector('#modal.result'); act(pg, 'next')
    assert state(pg, 'Game.state.n') == 2; shot(pg, '10-endless')
    lost = pg.evaluate("""()=>{for(let a=0;a<400&&!Game.state.done;a++){const G=Game.state,p=G.puzzle;
      const free=p.bank.map((v,k)=>k);const blanks=p.cells.map((c,i)=>c.blank?i:-1).filter(i=>i>=0);
      const tile=free[Math.floor(Math.random()*free.length)],cell=blanks[Math.floor(Math.random()*blanks.length)];
      if(p.bank[tile]===p.cells[cell].v) continue;
      const q=s=>document.querySelector(s);
      for(const s of [`[data-tile="${tile}"]`,`[data-cell="${cell}"]`]){const e=q(s);if(!e||e.disabled)break;e.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:0}))}}
      return [Game.state.done,Game.state.lives]}""")
    assert lost == [True, 0], lost
    pg.wait_for_selector('#modal.result'); shot(pg, '11-lose'); act(pg, 'home')
    # duel
    start('duel', 'medium', 'jago'); shot(pg, '12-duel'); fill(pg); pg.wait_for_selector('#modal.result'); act(pg, 'home')
    start('duel', 'beginner', 'jago'); state(pg, 'Game.state.ai.filled=Game.state.ai.order.length-1, Game.state.ai.next=0.1')
    pg.wait_for_selector('#modal.result'); act(pg, 'home')
    # waktu habis
    start('time', 'hard'); shot(pg, '13-time-hard'); state(pg, 'Game.state.time=Game.state.limit-0.2'); pg.wait_for_selector('#modal.result'); act(pg, 'home')
    # latihan master + solusi
    start('practice', 'master'); shot(pg, '14-master')
    act(pg, 'solution'); act(pg, 'yes')
    assert state(pg, "Game.state.puzzle.eqs.every(e=>Engine.eqHolds(e.nums.map(i=>{const c=Game.state.puzzle.cells[i];return c.blank?Game.state.puzzle.bank[Game.state.place[i]]:c.v}),e.ops))")
    act(pg, 'leave')
    # landscape
    pg.set_viewport_size({'width': 780, 'height': 390}); start('practice', 'medium'); shot(pg, '15-landscape'); act(pg, 'leave')
    pg.set_viewport_size({'width': 360, 'height': 640}); start('practice', 'master'); shot(pg, '16-small'); act(pg, 'leave')
    pg.evaluate('UI.acts.home()'); act(pg, 'nav', 'profile'); act(pg, 'open', 'settings'); act(pg, 'reset'); act(pg, 'yes'); assert state(pg, 'S.xp') == 0; pg.evaluate('UI.acts.home()')
    # offline
    pg.evaluate('navigator.serviceWorker.ready'); pg.wait_for_timeout(1000)
    cx.set_offline(True); pg.reload(); pg.wait_for_selector('[data-act="classic"]'); act(pg, 'classic', 1); pg.wait_for_selector('#board')
    b.close()
srv.shutdown()
print('ERRORS:', errors)
assert not errors
print('E2E LULUS')
