// Family leaderboard: only initials and a time are sent. Scores wait on the device until there is internet.
const Family = (() => {
  const base = String(window.SCORES_URL || '').trim().replace(/\/+$/, ''), on = /^https:\/\/[\w.-]+$/.test(base);
  let busy = null;
  const at = path => `${base}/scores/${path}.json`;
  async function call(url, opt = {}) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 8000);
    try { const r = await fetch(url, { ...opt, signal: stop.signal }); return { ok: r.ok, status: r.status, data: await r.json().catch(() => null) }; }
    finally { clearTimeout(t); }
  }
  // Send everything waiting. Each score has its own id, so sending twice can't add it twice.
  async function flush(prefs, save) {
    for (const q of [...prefs.queue]) {
      const r = await call(at(`${q.k}/${q.id}`), { method: 'PUT', body: JSON.stringify({ n: q.n, t: q.t, at: { '.sv': 'timestamp' } }) });
      if (!r.ok) {
        const got = await call(at(`${q.k}/${q.id}`));       // refused: is it already there from an earlier try?
        if (!got.ok || !got.data) throw new Error('score refused: ' + r.status);
      }
      prefs.queue = prefs.queue.filter(x => x.id !== q.id); save();
    }
  }
  return {
    on,
    send(prefs, save) { if (!on || !prefs.queue.length) return Promise.resolve(); return busy = busy || flush(prefs, save).finally(() => { busy = null; }); },
    // Best score for each set of initials, top 5
    async top(k) {
      const r = await call(at(k) + '?orderBy=%22t%22&limitToLast=100'); if (!r.ok) throw new Error('no board: ' + r.status);
      const best = {};
      for (const [id, v] of Object.entries(r.data || {})) if (v && /^[A-Z]{3}$/.test(v.n) && v.t > 0 && !(best[v.n] && best[v.n].t >= v.t)) best[v.n] = { id, n: v.n, t: v.t };
      return Object.values(best).sort((a, b) => b.t - a.t).slice(0, 5);
    },
  };
})();
