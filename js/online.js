/* Akun, sinkron cloud, leaderboard via REST Supabase (tanpa SDK/CDN). Opsional. (c) KIRANA CANTIK */
'use strict';
const Online = (() => {
  const cfg = window.KCM_CONFIG || {};
  const enabled = !!(cfg.supabaseUrl && cfg.supabaseKey);
  async function call(path, opt) {
    opt = opt || {};
    if (!enabled) throw new Error('offline');
    const headers = Object.assign({ apikey: cfg.supabaseKey, 'Content-Type': 'application/json' }, opt.headers);
    if (opt.auth && S.account) headers.Authorization = 'Bearer ' + S.account.token;
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(cfg.supabaseUrl.replace(/\/$/, '') + path, { method: opt.method || 'GET', headers, body: opt.body ? JSON.stringify(opt.body) : undefined, signal: ctl.signal });
      const text = await r.text(), data = text ? JSON.parse(text) : null;
      if (!r.ok) throw new Error((data && (data.msg || data.message || data.error_description)) || 'HTTP ' + r.status);
      return data;
    } finally { clearTimeout(timer); }
  }
  function session(d) {
    if (!d || !d.access_token) return false;
    S.account = { token: d.access_token, refresh: d.refresh_token, uid: d.user.id, email: d.user.email, exp: Date.now() + (d.expires_in - 60) * 1000 };
    save(); return true;
  }
  async function fresh() {
    if (!S.account) throw new Error(t('Belum masuk', 'Not signed in'));
    if (Date.now() > S.account.exp) session(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: S.account.refresh } }));
  }
  const upsert = (table, body) => call('/rest/v1/' + table + '?on_conflict=user_id', { method: 'POST', auth: true, body, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
  return {
    enabled,
    signUp: async (email, password) => session(await call('/auth/v1/signup', { method: 'POST', body: { email, password } })),
    signIn: async (email, password) => session(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } })),
    signOut() { S.account = null; save(); },
    async submitScore() {
      await fresh();
      await upsert('scores', { user_id: S.account.uid, name: S.name.slice(0, 20), xp: S.xp, wins: S.stats.wins, updated_at: new Date().toISOString() });
    },
    top: () => call('/rest/v1/scores?select=user_id,name,xp,wins&order=xp.desc&limit=50'),
    async upload() {
      await fresh();
      const data = Object.assign({}, S); delete data.account;
      await upsert('saves', { user_id: S.account.uid, data, updated_at: new Date().toISOString() });
    },
    async download() {
      await fresh();
      const rows = await call('/rest/v1/saves?select=data&user_id=eq.' + S.account.uid, { auth: true });
      if (!rows.length) throw new Error(t('Belum ada data di cloud', 'No cloud data yet'));
      const account = S.account;
      S = merge(DEFAULTS(), rows[0].data); S.account = account; save();
    }
  };
})();
