/* Semua halaman, navigasi, dan dialog. (c) KIRANA CANTIK */
'use strict';
const UI = (() => {
  let screen = 'splash', params = {}, stack = [], confirmFn = null, cal = null, pickDiff = 'easy', pickAi = 'normal', mapCat = null, mapPage = null, onbStep = 0, boardRows = null, boardErr = '';
  const NAV = () => [['home', '🏠', t('Beranda', 'Home')], ['levels', '🗺️', 'Level'], ['daily', '📅', t('Tantangan', 'Challenge')], ['stats', '📊', t('Statistik', 'Stats')], ['profile', '👤', t('Profil', 'Profile')]];
  const AVATARS = ['mascot', '🌸', '🦋', '🐱', '🐰', '🌙', '⭐', '🚀'];
  const avatar = (a, cls) => a === 'mascot' ? `<img class="ava ${cls || ''}" src="assets/mascot.png" alt="">` : `<span class="ava ${cls || ''}">${esc(a)}</span>`;
  const btn = (act, label, cls, extra) => `<button class="btn ${cls || ''}" data-act="${act}" ${extra || ''}>${label}</button>`;
  const head = (title, back) => `<header class="bar">${back === false ? '' : `<button class="icon" data-act="back" aria-label="${t('Kembali', 'Back')}">←</button>`}<div class="grow"><b>${title}</b></div><span class="pill">🪙 ${S.coins}</span></header>`;
  const chips = (act, items, cur) => `<div class="chips">${items.map(([v, l]) => `<button class="chip${String(v) === String(cur) ? ' on' : ''}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const bar = (v, max) => `<div class="prog"><i style="width:${Math.min(100, v / max * 100)}%"></i></div>`;
  const diffChips = () => chips('diff', Engine.DIFFS.map(d => [d, DIFF_ICON[d] + ' ' + DIFF_NAMES[d]]), pickDiff);
  const catDiff = n => Engine.DIFFS[Math.floor((n - 1) / PER_CAT)];
  const nextClassic = c => { let n = c * PER_CAT + 1; while (n < (c + 1) * PER_CAT && S.classic[n]) n++; return n; };
  const nextOverall = () => { let n = 1; while (n < TOTAL && S.classic[n]) n++; return n; };

  const views = {
    splash: () => `<div class="splash"><img src="assets/logo.png" alt="KIRANA CROSSMATH"><div class="prog load"><i></i></div><p>© KIRANA CANTIK</p></div>`,
    onboarding() {
      const pages = [
        ['assets/logo.png', t('Selamat datang!', 'Welcome!'), t('Asah otak dengan teka-teki matematika silang.', 'Train your brain with math crossword puzzles.')],
        ['assets/mascot.png', t('Isi kotak kosong', 'Fill the blanks'), t('Ketuk kotak, ketik angkanya, lalu OK. Setiap baris dan kolom harus benar. × dan ÷ dihitung lebih dulu.', 'Tap a box, type the number, then OK. Every row and column must be correct. × and ÷ come first.')],
        ['assets/mascot.png', t('Kumpulkan hadiah', 'Collect rewards'), t('Koin, bintang, medali, dan streak menantimu setiap hari.', 'Coins, stars, medals and streaks await you every day.')]];
      const p = pages[onbStep];
      return `<div class="center onb"><img src="${p[0]}" alt=""><h2>${p[1]}</h2><p>${p[2]}</p>
        <div class="dots">${pages.map((_, i) => `<i class="${i === onbStep ? 'on' : ''}"></i>`).join('')}</div>
        ${btn('onb', onbStep < 2 ? t('Lanjut', 'Next') : t('Coba Tutorial', 'Try the Tutorial'), 'big')}${btn('skip', t('Lewati', 'Skip'), 'ghostbtn')}</div>`;
    },
    home() {
      const lv = Meta.level(S.xp), n = nextOverall(), c = Meta.claimable();
      const cont = Object.values(S.saves).filter(g => !g.done || g.pending).map(g => btn('resume', `▶ ${t('Lanjutkan', 'Continue')} ${MODE_NAMES()[g.mode]}${g.mode === 'classic' ? ' ' + g.key : ''}`, 'soft', `data-v="${g.mode}"`)).join('');
      const card = (act, icon, name, sub, v) => `<button class="mode" data-act="${act}" ${v ? `data-v="${v}"` : ''}><span>${icon}</span><b>${name}</b><small>${sub}</small></button>`;
      return `<div class="scroll"><div class="top">
          <button class="who" data-act="nav" data-v="profile">${avatar(S.avatar)}<span><b>${esc(S.name)}</b><small>Lv ${lv.level}</small>${bar(lv.cur, lv.need)}</span></button>
          <span class="pill">🪙 ${S.coins}</span><button class="icon" data-act="open" data-v="settings" aria-label="${t('Pengaturan', 'Settings')}">⚙️</button></div>
        <div class="hero"><img src="assets/mascot.png" alt="Kirana"><div><h1>KIRANA<br><em>CROSSMATH</em></h1><p>${t('Halo! Siap berhitung?', 'Hi! Ready to count?')}</p></div></div>
        ${btn('classic', `▶ ${t('MAIN', 'PLAY')} · Level ${n}`, 'big', `data-v="${n}"`)}${cont}
        <div class="quick">
          <button data-act="login"><span>🎁</span>${Meta.loginReady() ? t('Hadiah Login!', 'Login Gift!') : t('Sudah diambil', 'Claimed')}</button>
          <button data-act="open" data-v="missions"><span>🎯</span>${t('Misi', 'Missions')}${c ? ` <i class="badge">${c}</i>` : ''}</button>
          <button data-act="chest"><span>🧰</span>${t('Peti', 'Chest')} ×${S.chests}</button>
          <button data-act="open" data-v="achievements"><span>🏅</span>${t('Medali', 'Medals')}</button></div>
        <h3>${t('Pilih Mode', 'Choose a Mode')}</h3><div class="modes">
          ${card('nav', '🗺️', 'Classic', '6.000 level', 'levels')}${card('nav', '📅', t('Harian', 'Daily'), `🔥 ${Meta.liveStreak(S.dailyStreak)} ${t('hari', 'days')}`, 'daily')}
          ${card('open', '♾️', 'Endless', t('3 nyawa', '3 lives'), 'endless')}${card('open', '⚔️', t('Duel AI', 'AI Duel'), t('Adu cepat', 'Race it'), 'duel')}
          ${card('open', '⏱️', t('Lawan Waktu', 'Time Attack'), t('Kejar waktu', 'Beat the clock'), 'time')}${card('open', '📝', t('Latihan', 'Practice'), t('Bebas salah', 'No penalty'), 'practice')}
        </div>${btn('tutorial', '❔ Tutorial', 'ghostbtn')}<p class="copy">© ${new Date().getFullYear()} KIRANA CANTIK</p></div>`;
    },
    levels() {
      if (mapCat === null) mapCat = Math.floor((nextOverall() - 1) / PER_CAT);
      const open = nextClassic(mapCat), base = mapCat * PER_CAT;
      if (mapPage === null) mapPage = Math.floor((open - base - 1) / 100);
      const done = Object.keys(S.classic).filter(k => catDiff(+k) === Engine.DIFFS[mapCat]).length;
      let grid = '';
      for (let i = 1; i <= 100; i++) {
        const n = base + mapPage * 100 + i, s = S.classic[n], ok = s || n <= open;
        grid += `<button class="lvl${s ? ' done' : ''}${n === open && !s ? ' cur' : ''}" data-act="classic" data-v="${n}" ${ok ? '' : 'disabled'}>${ok ? n : '🔒'}<small>${s ? '★'.repeat(s) + '☆'.repeat(3 - s) : ''}</small></button>`;
      }
      const arrow = (d, label, off) => `<button class="icon" data-act="page" data-v="${d}" ${off ? 'disabled' : ''}>${label}</button>`;
      return head(t('Peta Level', 'Level Map')) + `<div class="scroll">${chips('cat', Engine.DIFFS.map((d, i) => [i, DIFF_ICON[d] + ' ' + DIFF_NAMES[d]]), mapCat)}
        <p class="muted">${done}/${PER_CAT} ${t('selesai', 'done')}</p>
        <div class="calhead">${arrow(-10, '«', mapPage === 0)}${arrow(-1, '‹', mapPage === 0)}<b>Level ${base + mapPage * 100 + 1}–${base + mapPage * 100 + 100}</b>${arrow(1, '›', mapPage === 9)}${arrow(10, '»', mapPage === 9)}</div>
        <div class="map">${grid}</div></div>`;
    },
    daily() {
      const now = new Date();
      if (!cal) cal = { y: now.getFullYear(), m: now.getMonth(), d: today() };
      const first = new Date(cal.y, cal.m, 1).getDay(), days = new Date(cal.y, cal.m + 1, 0).getDate();
      const locale = S.lang === 'en' ? 'en-US' : 'id-ID';
      let g = (S.lang === 'en' ? ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] : ['Mg', 'Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb']).map(x => `<b>${x}</b>`).join('') + '<span></span>'.repeat(first);
      for (let i = 1; i <= days; i++) {
        const k = `${cal.y}-${pad(cal.m + 1)}-${pad(i)}`;
        g += `<button class="day${k === cal.d ? ' sel' : ''}${k === today() ? ' today' : ''}${S.daily[k] ? ' done' : ''}" data-act="day" data-v="${k}" ${k > today() ? 'disabled' : ''}>${i}<small>${S.daily[k] ? '★' : ''}</small></button>`;
      }
      const diff = dailyDiff(cal.d);
      return head(t('Tantangan Harian', 'Daily Challenge')) + `<div class="scroll">
        <div class="stats3"><div><b>🔥 ${Meta.liveStreak(S.dailyStreak)}</b><small>Streak</small></div><div><b>${S.dailyStreak.best}</b><small>${t('Terbaik', 'Best')}</small></div><div><b>${Object.keys(S.daily).length}</b><small>${t('Selesai', 'Done')}</small></div></div>
        <div class="card"><div class="calhead"><button class="icon" data-act="month" data-v="-1">‹</button><b>${new Date(cal.y, cal.m, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' })}</b><button class="icon" data-act="month" data-v="1" ${cal.y * 12 + cal.m >= now.getFullYear() * 12 + now.getMonth() ? 'disabled' : ''}>›</button></div><div class="cal">${g}</div></div>
        ${btn('playdaily', `▶ ${cal.d.split('-').reverse().join('/')} · ${DIFF_NAMES[diff]}`, 'big')}
        <p class="muted">${t('Puzzle tanggal yang sama identik untuk semua pemain. Streak bertambah bila puzzle hari ini selesai pada hari itu juga.', 'Each date gives every player the same puzzle. The streak grows when you finish today\'s puzzle today.')}</p></div>`;
    },
    endless: () => setup('♾️', 'Endless', t(`Puzzle tanpa batas dengan 3 nyawa. Persamaan salah mengurangi 1 nyawa.<br>Rekor: ${S.stats.bestEndless} puzzle, skor ${S.stats.bestScore}.`, `Unlimited puzzles with 3 lives. A wrong equation costs a life.<br>Best: ${S.stats.bestEndless} puzzles, score ${S.stats.bestScore}.`)),
    duel: () => setup('⚔️', t('Duel Melawan AI', 'Duel vs AI'), t('Kamu dan AI mengerjakan puzzle yang sama. Siapa selesai lebih dulu menang.', 'You and the AI solve the same puzzle. First to finish wins.'),
      `<h3>${t('Kekuatan AI', 'AI strength')}</h3>` + chips('ai', [['santai', '🐢 Santai'], ['normal', '🐇 Normal'], ['jago', '🚀 Jago']], pickAi)),
    time: () => setup('⏱️', t('Lawan Waktu', 'Time Attack'), t('Selesaikan sebelum waktu habis. Hadiah 1,5×.', 'Finish before time runs out. 1.5× reward.')),
    practice: () => setup('📝', t('Latihan', 'Practice'), t('Tanpa batas kesalahan dan tanpa koin. XP kecil.', 'Unlimited mistakes, no coins. Small XP.')),
    game: () => Game.view(),
    missions() {
      Meta.roll();
      const M = Meta.missions();
      const list = scope => M[scope].map(q => {
        const v = Math.min(q.goal, S.missions[scope][q.k] || 0), done = S.missions[scope + 'Claimed'].includes(q.id);
        return `<div class="card row"><div class="grow"><b>${q.name}</b>${bar(v, q.goal)}<small>${v}/${q.goal} · 🪙${q.coins}${q.hints ? ' · 💡' + q.hints : ''}</small></div>${btn('claim', done ? '✔' : t('Klaim', 'Claim'), 'small', `data-v="${scope}:${q.id}" ${done || v < q.goal ? 'disabled' : ''}`)}</div>`;
      }).join('');
      return head(t('Misi', 'Missions')) + `<div class="scroll"><h3>${t('Harian', 'Daily')}</h3>${list('day')}<h3>${t('Mingguan', 'Weekly')}</h3>${list('week')}</div>`;
    },
    achievements() {
      const A = Meta.ACH();
      return head(t('Achievement & Medali', 'Achievements & Medals')) + `<div class="scroll"><p class="muted">${Object.keys(S.ach).length}/${A.length} ${t('medali terkumpul · +25 koin tiap medali', 'medals collected · +25 coins each')}</p><div class="medals">${A.map(a => {
        const [v, g] = a[4](), got = S.ach[a[0]];
        return `<div class="medal${got ? ' got' : ''}"><span>${a[1]}</span><b>${a[2]}</b><small>${a[3]}</small>${bar(got ? g : v, g)}<small>${got ? '✔ ' + got : Math.min(v, g) + '/' + g}</small></div>`;
      }).join('')}</div></div>`;
    },
    stats() {
      const s = S.stats, tries = s.correct + s.wrong;
      const cell = (v, l) => `<div><b>${v}</b><small>${l}</small></div>`;
      const table = (obj, names) => Object.keys(names).map(k => `<li><span>${names[k]}</span><b>${obj[k] || 0}</b></li>`).join('');
      const modes = MODE_NAMES(); delete modes.tutorial;
      return head(t('Statistik', 'Statistics'), false) + `<div class="scroll">
        <div class="stats3">${cell(tries ? Math.round(s.correct / tries * 100) + '%' : '–', t('Akurasi', 'Accuracy'))}${cell(s.wins, t('Kemenangan', 'Wins'))}${cell(s.losses, t('Kalah', 'Losses'))}
        ${cell(fmtTime(s.time), t('Total waktu', 'Total time'))}${cell(s.wins ? fmtTime(s.winTime / s.wins) : '–', t('Rata-rata menang', 'Avg. win'))}${cell(Object.keys(S.classic).length, 'Level Classic')}
        ${cell(s.correct, t('Persamaan benar', 'Correct eq.'))}${cell(s.played, t('Puzzle dimulai', 'Started'))}${cell(s.hints, 'Hint')}</div>
        ${btn('open', '🏆 Leaderboard', 'soft', 'data-v="board"')}
        <div class="card"><b>${t('Menang per mode', 'Wins by mode')}</b><ul class="kv">${table(s.byMode, modes)}</ul></div>
        <div class="card"><b>${t('Menang per tingkat', 'Wins by difficulty')}</b><ul class="kv">${table(s.byDiff, DIFF_NAMES)}</ul></div>
        <div class="card"><b>${t('Riwayat', 'History')}</b><ul class="kv">${S.history.length ? S.history.map(h => `<li><span>${h.w ? '✅' : '❌'} ${MODE_NAMES()[h.m] || ''} ${h.m === 'classic' ? esc(h.k) : ''} · ${DIFF_NAMES[h.f] || ''}<br><small>${esc(h.d)}</small></span><b>${h.w ? '★'.repeat(h.s) + ' ' : ''}${fmtTime(h.t)}</b></li>`).join('') : `<li>${t('Belum ada permainan.', 'No games yet.')}</li>`}</ul></div></div>`;
    },
    board() {
      let body;
      if (!Online.enabled) body = `<div class="card"><b>${t('Mode offline', 'Offline mode')}</b><p>${t('Leaderboard online belum dikonfigurasi. Berikut rekor di perangkat ini.', 'The online leaderboard is not configured. These are the records on this device.')}</p>
        <ul class="kv"><li><span>XP</span><b>${S.xp}</b></li><li><span>${t('Kemenangan', 'Wins')}</span><b>${S.stats.wins}</b></li><li><span>${t('Skor Endless terbaik', 'Best Endless score')}</span><b>${S.stats.bestScore}</b></li><li><span>${t('Streak harian terbaik', 'Best daily streak')}</span><b>${S.dailyStreak.best}</b></li></ul></div>`;
      else body = (S.account ? '' : `<p class="muted">${t('Masuk lewat Pengaturan untuk ikut peringkat.', 'Sign in from Settings to join the ranking.')}</p>`) + (boardErr ? `<p class="muted">${esc(boardErr)}</p>` : boardRows === null ? `<p class="muted">${t('Memuat…', 'Loading…')}</p>` : `<div class="card"><ul class="kv">${boardRows.map((r, i) => `<li class="${S.account && r.user_id === S.account.uid ? 'me' : ''}"><span>${i + 1}. ${esc(r.name)}</span><b>${esc(r.xp)} XP</b></li>`).join('') || '<li>–</li>'}</ul></div>`) + btn('reload', t('Muat ulang', 'Reload'), 'soft');
      return head('Leaderboard') + `<div class="scroll">${body}</div>`;
    },
    profile() {
      const lv = Meta.level(S.xp);
      return head(t('Profil', 'Profile'), false) + `<div class="scroll"><div class="center">${avatar(S.avatar, 'xl')}
        <input id="name" maxlength="20" value="${esc(S.name)}" aria-label="${t('Nama', 'Name')}">
        <div class="chips">${AVATARS.map(a => `<button class="chip${S.avatar === a ? ' on' : ''}" data-act="avatar" data-v="${a}">${a === 'mascot' ? '🧕' : a}</button>`).join('')}</div></div>
        <div class="card"><b>Level ${lv.level}</b>${bar(lv.cur, lv.need)}<small>${lv.cur}/${lv.need} XP</small></div>
        <div class="stats3"><div><b>🪙 ${S.coins}</b><small>${t('Koin', 'Coins')}</small></div><div><b>💡 ${S.hints}</b><small>Hint</small></div><div><b>🧰 ${S.chests}</b><small>${t('Peti', 'Chests')}</small></div>
        <div><b>🔥 ${Meta.liveStreak(S.playStreak)}</b><small>Streak</small></div><div><b>★ ${Object.values(S.classic).reduce((a, b) => a + b, 0)}</b><small>${t('Bintang', 'Stars')}</small></div><div><b>🏅 ${Object.keys(S.ach).length}</b><small>${t('Medali', 'Medals')}</small></div></div>
        ${btn('buy', t('Beli 1 Hint (40 koin)', 'Buy 1 Hint (40 coins)'), 'soft')}${btn('chest', `🧰 ${t('Buka Peti', 'Open Chest')} (${S.chests})`, 'soft')}
        ${btn('open', '🎯 ' + t('Misi', 'Missions'), 'soft', 'data-v="missions"')}${btn('open', '🏅 Achievement', 'soft', 'data-v="achievements"')}${btn('open', '⚙️ ' + t('Pengaturan', 'Settings'), 'soft', 'data-v="settings"')}</div>`;
    },
    settings() {
      const row = (label, body) => `<div class="card"><b>${label}</b>${body}</div>`;
      const onoff = (k, label) => row(label, chips('set', [[k + ':true', t('Aktif', 'On')], [k + ':false', t('Mati', 'Off')]], k + ':' + S[k]));
      const acc = !Online.enabled ? `<p class="muted">${t('Belum dikonfigurasi. Isi js/config.js (lihat README) untuk mengaktifkan akun & cloud. Progres tersimpan di perangkat ini.', 'Not configured. Fill js/config.js (see README) to enable accounts and cloud. Progress is saved on this device.')}</p>`
        : S.account ? `<p>${esc(S.account.email)}</p>${btn('upload', '⬆ ' + t('Unggah ke cloud', 'Upload to cloud'), 'soft')}${btn('download', '⬇ ' + t('Unduh dari cloud', 'Download from cloud'), 'soft')}${btn('logout', t('Keluar', 'Sign out'), 'ghostbtn')}`
          : `<input id="email" type="email" placeholder="Email" autocomplete="email"><input id="pass" type="password" placeholder="Password (min. 6)">${btn('signin', t('Masuk', 'Sign in'), 'soft')}${btn('signup', t('Daftar', 'Sign up'), 'ghostbtn')}`;
      return head(t('Pengaturan', 'Settings')) + `<div class="scroll">
        ${row(t('Bahasa', 'Language'), chips('set', [['lang:id', '🇮🇩 Indonesia'], ['lang:en', '🇬🇧 English']], 'lang:' + S.lang))}
        ${row(t('Tema', 'Theme'), chips('set', ['pink', 'purple', 'ocean', 'mint', 'dark', 'galaxy'].map(x => ['theme:' + x, x[0].toUpperCase() + x.slice(1)]), 'theme:' + S.theme))}
        ${row(t('Tampilan', 'Appearance'), chips('set', [['mode:light', '☀️ Light'], ['mode:dark', '🌙 Dark']], 'mode:' + S.mode))}
        ${row(t('Ukuran angka', 'Number size'), chips('set', [['numSize:0.85', t('Kecil', 'Small')], ['numSize:1', t('Sedang', 'Medium')], ['numSize:1.18', t('Besar', 'Large')]], 'numSize:' + S.numSize))}
        ${row(t('Simbol bagi', 'Division symbol'), chips('set', [['divSym:÷', '÷'], ['divSym:/', '/']], 'divSym:' + S.divSym))}
        ${onoff('sfx', t('Suara', 'Sound'))}${onoff('music', t('Musik', 'Music'))}${onoff('autoCheck', 'Auto Check')}
        ${row(t('Akun & Cloud (opsional)', 'Account & Cloud (optional)'), acc)}
        ${btn('tutorial', '❔ ' + t('Ulangi tutorial', 'Replay tutorial'), 'soft')}${btn('reset', '🗑 ' + t('Reset progres', 'Reset progress'), 'danger')}
        <p class="copy">KIRANA CROSSMATH v1.2<br>Developer & © KIRANA CANTIK</p></div>`;
    }
  };
  function setup(icon, name, desc, extra) {
    return head(name) + `<div class="scroll"><div class="center"><div class="bigicon">${icon}</div><p>${desc}</p></div><h3>${t('Tingkat kesulitan', 'Difficulty')}</h3>${diffChips()}${extra || ''}${btn('playmode', '▶ ' + t('Mulai', 'Start'), 'big')}</div>`;
  }
  const dailyDiff = k => { const [y, m, d] = k.split('-').map(Number); return ['hard', 'easy', 'easy', 'medium', 'medium', 'hard', 'expert'][new Date(y, m - 1, d).getDay()]; };

  function theme() {
    const b = document.body;
    b.dataset.theme = S.theme; b.dataset.mode = S.mode;
    b.style.setProperty('--num', S.numSize);
    document.documentElement.lang = S.lang;
  }
  function render() {
    theme();
    const el = $('#screen'), old = $('.scroll', el), keep = el.dataset.s === screen && old ? old.scrollTop : 0;
    el.dataset.s = screen; el.innerHTML = views[screen]();
    if (keep) $('.scroll', el).scrollTop = keep;
    const nav = $('#nav'), show = NAV().some(n => n[0] === screen);
    nav.hidden = !show;
    nav.innerHTML = show ? NAV().map(n => `<button data-act="nav" data-v="${n[0]}" class="${n[0] === screen ? 'on' : ''}"><span>${n[1]}</span>${n[2]}</button>`).join('') : '';
    if (screen === 'game') Game.mount();
  }
  function go(name, push) {
    if (push && name !== screen) stack.push(screen);
    screen = name; render();
  }
  function back() {
    if (screen === 'game') Game.persist();
    go(stack.pop() || 'home');
  }
  function play(opts) {
    if (screen !== 'game') stack.push(screen);
    closeModal(); toast(t('Menyiapkan puzzle…', 'Preparing puzzle…'), 500);
    Game.start(opts);
  }

  /* ---------- dialog & efek ---------- */
  function modal(html, cls) { const m = $('#modal'); m.className = 'show ' + (cls || ''); m.innerHTML = `<div class="sheet" role="dialog">${html}</div>`; }
  function closeModal() { const m = $('#modal'); m.className = ''; m.innerHTML = ''; confirmFn = null; }
  const modalOpen = () => $('#modal').classList.contains('show');
  function confirm(title, text, fn) { modal(`<h2>${title}</h2><p>${text}</p>${btn('yes', t('Ya', 'Yes'), 'big')}${btn('close', t('Batal', 'Cancel'), 'ghostbtn')}`); confirmFn = fn; }
  let toastTimer;
  function toast(msg, ms) { const el = $('#toast'); el.textContent = msg; el.className = 'show'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.className = ''; }, ms || 2400); }
  function particles(chars, n, cls) {
    const fx = $('#fx');
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = cls; s.textContent = chars[i % chars.length];
      s.style.left = Math.random() * 100 + '%';
      s.style.color = ['#ff4fa3', '#8b5cf6', '#38bdf8', '#facc15', '#34d399'][i % 5];
      s.style.animationDelay = Math.random() * .6 + 's';
      fx.appendChild(s); setTimeout(() => s.remove(), 3200);
    }
  }
  function reward(title, r) {
    particles(['🪙'], 14, 'coinfx'); Sound.play('coin');
    modal(`<div class="bigicon pop">🎁</div><h2>${title}</h2><p class="loot">${[r.c && '🪙 +' + r.c, r.h && '💡 +' + r.h, r.chest && '🧰 +' + r.chest].filter(Boolean).join('   ')}</p>${btn('close', 'OK', 'big')}`);
  }
  function result(r) {
    const medals = (r.ach || []).map(a => `<p class="ach">${a[1]} <b>${a[2]}</b> +25🪙</p>`).join('');
    let body;
    if (r.won) {
      particles(['■', '●', '▲', '★', '+', '×'], 70, 'confetti'); if (r.coins) particles(['🪙'], 12, 'coinfx');
      const nextBtn = r.tutorial ? btn('home', t('Mulai Bermain', 'Start Playing'), 'big')
        : r.mode === 'endless' ? btn('next', t('Puzzle Berikutnya', 'Next Puzzle'), 'big')
          : r.mode === 'classic' && r.key < TOTAL ? btn('classic', 'Level ' + (r.key + 1), 'big', `data-v="${r.key + 1}"`)
            : r.mode === 'daily' ? btn('home', t('Selesai', 'Done'), 'big') : btn('again', t('Puzzle Baru', 'New Puzzle'), 'big');
      body = `<img class="win" src="assets/mascot.png" alt=""><h2>${r.mode === 'duel' ? t('Kamu Menang Duel!', 'You Won the Duel!') : t('Hebat! Level Selesai', 'Great! Puzzle Solved')}</h2>
        ${r.stars ? `<div class="stars">${[1, 2, 3].map(i => `<span class="${i <= r.stars ? 'on' : ''}" style="animation-delay:${i * .25}s">★</span>`).join('')}</div>` : ''}
        <p class="loot">🪙 +${r.coins}${r.xp !== undefined ? '   ✨ +' + r.xp + ' XP' : ''}</p>${r.time !== undefined ? `<p>⏱ ${fmtTime(r.time)}${r.mode === 'endless' ? ` · ${t('Skor', 'Score')} ${r.score}` : ''}</p>` : ''}
        ${r.up ? `<p class="ach">🎉 ${t('Naik level! Dapat 1 peti.', 'Level up! You got a chest.')}</p>` : ''}${medals}${nextBtn}${r.tutorial ? '' : btn('home', t('Beranda', 'Home'), 'ghostbtn')}`;
    } else {
      const why = r.reason === 'time' ? t('Waktu habis!', 'Time is up!') : r.reason === 'ai' ? t('AI selesai lebih dulu.', 'The AI finished first.') : t('Nyawa habis!', 'Out of lives!');
      body = `<img class="win sad" src="assets/mascot.png" alt=""><h2>${why}</h2><p>${r.mode === 'endless' ? t(`Puzzle ke-${r.n} · Skor ${r.score}`, `Puzzle #${r.n} · Score ${r.score}`) : t('Jangan menyerah, coba lagi!', 'Don\'t give up, try again!')}</p>${medals}${btn('again', t('Coba Lagi', 'Try Again'), 'big')}${btn('home', t('Beranda', 'Home'), 'ghostbtn')}`;
    }
    modal(body, 'result');
    modalInfo = r;
  }
  let modalInfo = null;

  async function cloud(fn, okMsg) {
    toast(t('Menghubungi server…', 'Contacting server…'), 12000);
    try { const r = await fn(); if (r === false) toast(t('Cek email untuk konfirmasi, lalu Masuk.', 'Check your email to confirm, then sign in.'), 5000); else toast(okMsg); render(); }
    catch (e) { toast(t('Gagal: ', 'Failed: ') + e.message, 4000); }
  }
  async function loadBoard() {
    boardRows = null; boardErr = '';
    try { if (S.account) await Online.submitScore(); boardRows = await Online.top(); }
    catch (e) { boardErr = t('Tidak dapat memuat (periksa internet).', 'Could not load (check your connection).'); }
    if (screen === 'board') render();
  }

  const acts = {
    nav: v => { stack = []; mapPage = null; go(v); },
    open: v => { go(v, true); if (v === 'board' && Online.enabled) loadBoard(); },
    back: () => back(),
    home: () => { closeModal(); stack = []; go('home'); },
    onb: () => { if (onbStep < 2) { onbStep++; render(); } else { S.onboarded = true; save(); stack = []; go('home'); acts.tutorial(); } },
    skip: () => { S.onboarded = true; save(); go('home'); },
    tutorial: () => play({ mode: 'tutorial', diff: 'beginner', key: 'tutorial', restart: true }),
    classic: v => play({ mode: 'classic', diff: catDiff(+v), key: +v }),
    cat: v => { mapCat = +v; mapPage = null; render(); },
    page: v => { mapPage = Math.max(0, Math.min(PER_CAT / 100 - 1, mapPage + +v)); render(); },
    day: v => { cal.d = v; render(); },
    month: v => { const d = new Date(cal.y, cal.m + +v, 1); cal.y = d.getFullYear(); cal.m = d.getMonth(); render(); },
    playdaily: () => play({ mode: 'daily', diff: dailyDiff(cal.d), key: cal.d }),
    diff: v => { pickDiff = v; render(); },
    ai: v => { pickAi = v; render(); },
    playmode: () => play({ mode: screen, diff: pickDiff, ai: pickAi }),
    resume: v => { const g = S.saves[v]; if (g) play({ mode: g.mode, diff: g.diff, key: g.key, ai: g.ai && g.ai.level }); },
    login: () => { const r = Meta.claimLogin(); if (r) { render(); reward(t(`Hadiah Hari ke-${S.login.day}`, `Day ${S.login.day} Gift`), r); } else toast(t('Kembali lagi besok!', 'Come back tomorrow!')); },
    chest: () => { const r = Meta.openChest(); if (r) { render(); reward(t('Peti Hadiah', 'Treasure Chest'), r); } else toast(t('Belum ada peti. Menang 5 kali untuk 1 peti.', 'No chest yet. Win 5 times to earn one.'), 3500); },
    claim: v => { const [s, id] = v.split(':'), q = Meta.claim(s, id); if (q) { render(); reward(q.name, { c: q.coins, h: q.hints }); } },
    buy: () => { if (S.coins < 40) return toast(t('Koin kurang', 'Not enough coins')); S.coins -= 40; S.hints++; save(); Sound.play('coin'); render(); },
    avatar: v => { S.avatar = v; save(); render(); },
    set: v => {
      const i = v.indexOf(':'), k = v.slice(0, i), x = v.slice(i + 1);
      S[k] = x === 'true' ? true : x === 'false' ? false : k === 'numSize' ? +x : x;
      if (k === 'theme' && (x === 'dark' || x === 'galaxy')) S.mode = 'dark';
      else if (k === 'theme' && (S.theme === 'pink' || S.theme === 'mint')) S.mode = 'light';
      save(); render(); Sound.unlock(); Sound.music(); Sound.play('tap');
    },
    reset: () => confirm(t('Reset semua progres?', 'Reset all progress?'), t('Level, koin, statistik, dan medali di perangkat ini akan dihapus permanen.', 'Levels, coins, stats and medals on this device will be permanently deleted.'), () => {
      const keep = {}; SETTING_KEYS.forEach(k => { keep[k] = S[k]; });
      S = Object.assign(DEFAULTS(), keep); save(); cal = null; mapCat = null; mapPage = null; stack = []; go('home'); toast(t('Progres direset', 'Progress reset'));
    }),
    signin: () => { const e = $('#email').value.trim(), p = $('#pass').value; cloud(() => Online.signIn(e, p), t('Berhasil masuk', 'Signed in')); },
    signup: () => { const e = $('#email').value.trim(), p = $('#pass').value; cloud(() => Online.signUp(e, p), t('Akun dibuat', 'Account created')); },
    logout: () => { Online.signOut(); render(); },
    upload: () => cloud(() => Online.upload(), t('Tersimpan di cloud', 'Saved to cloud')),
    download: () => confirm(t('Unduh dari cloud?', 'Download from cloud?'), t('Progres di perangkat ini akan diganti.', 'Progress on this device will be replaced.'), () => cloud(() => Online.download(), t('Progres dipulihkan', 'Progress restored'))),
    reload: () => { loadBoard(); render(); },
    yes: () => { const f = confirmFn; closeModal(); if (f) f(); },
    close: () => closeModal(),
    leave: () => { closeModal(); back(); },
    pause: () => modal(`<h2>⏸ ${t('Jeda', 'Paused')}</h2>${btn('close', t('Lanjutkan', 'Resume'), 'big')}${btn('restart', t('Ulangi', 'Restart'), 'soft')}${btn('home', t('Simpan & Keluar', 'Save & Quit'), 'ghostbtn')}`),
    restart: () => { closeModal(); Game.restart(); },
    again: () => { const r = modalInfo; closeModal(); Game.start({ mode: r.mode, diff: r.diff, key: r.key, ai: r.ai || (Game.state.ai && Game.state.ai.level), restart: true }); },
    next: () => { closeModal(); Game.next(); },
    undo: () => Game.undo(), redo: () => Game.redo(), notes: () => Game.notes(), hint: () => { closeModal(); Game.hint(); }, check: () => { closeModal(); Game.check(); }, solution: () => { closeModal(); Game.solution(); },
    key: v => Game.key(v), choices: () => { closeModal(); Game.showChoices(); },
    help: () => { const g = Game.state, cost = S.hints > 0 ? `💡 ${S.hints}` : '🪙 40'; if (g.done) return;
      modal(`<h2>💡 ${t('Menu Bantuan', 'Help Menu')}</h2>${g.showBank ? '' : btn('choices', `🔢 ${t('Tampilkan pilihan angka', 'Show number choices')} (${cost})`, 'soft')}${btn('hint', `✨ ${t('Ungkap 1 jawaban', 'Reveal 1 answer')} (${cost})`, 'soft')}${btn('check', '🔍 ' + t('Periksa jawaban', 'Check answers'), 'soft')}${btn('solution', '🔑 ' + t('Lihat solusi', 'Show solution'), 'soft')}${btn('close', t('Tutup', 'Close'), 'ghostbtn')}`); }
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    Sound.unlock();
    const f = acts[el.dataset.act];
    if (f) f(el.dataset.v);
  });
  document.addEventListener('change', e => { if (e.target.id === 'name') { S.name = e.target.value.trim().slice(0, 20) || 'Pemain'; save(); toast(t('Nama disimpan', 'Name saved')); } });

  /* dipanggil tombol Back Android; false = aplikasi boleh ditutup */
  window.appBack = () => {
    if (modalOpen()) { if ($('#modal').classList.contains('result')) acts.home(); else closeModal(); return true; }
    if (screen === 'home' || screen === 'splash') return false;
    if (screen === 'onboarding') return false;
    back(); return true;
  };

  return { go, back, render, modal, confirm, toast, result, modalOpen, acts, views, get screen() { return screen; }, dailyDiff };
})();
