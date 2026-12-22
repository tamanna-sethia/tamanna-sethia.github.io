/* Storage and sign-in for the hosted version.
   Gives the app the same small document-database API it used on claude.ai
   (doc, collection, set, delete, onSnapshot) but stores everything in the
   Supabase table "docs". Row level security in setup.sql means every row can
   only be read or written by the person who owns it. */
(function () {
  const cfg = window.REP_CONFIG || {};
  const configured = !!(cfg.supabaseUrl && cfg.supabaseKey && !/^YOUR_/.test(cfg.supabaseUrl) && !/^YOUR_/.test(cfg.supabaseKey));
  const lib = window.supabase;
  const clone = o => JSON.parse(JSON.stringify(o));

  const Auth = {
    configured,
    sb: null,
    user: null,
    listeners: [],
    onChange(fn) { this.listeners.push(fn); },
    async init() {
      if (!configured || !lib) return null;
      this.sb = lib.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' }
      });
      const { data } = await this.sb.auth.getSession();
      this.user = (data && data.session && data.session.user) || null;
      this.sb.auth.onAuthStateChange((ev, session) => {
        const next = (session && session.user) || null;
        const changed = (next && next.id) !== (this.user && this.user.id);
        this.user = next;
        if (changed) this.listeners.forEach(fn => fn(next, ev));
      });
      return this.user;
    },
    redirectUrl() { return location.origin + location.pathname; },
    async emailLink(email) {
      const { error } = await this.sb.auth.signInWithOtp({ email, options: { emailRedirectTo: this.redirectUrl(), shouldCreateUser: true } });
      if (error) throw error;
    },
    async google() {
      const { error } = await this.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: this.redirectUrl() } });
      if (error) throw error;
    },
    async signOut() {
      try { await this.sb.auth.signOut(); } catch (e) { /* ignore */ }
      Store.reset();
      location.hash = '';
      location.reload();
    }
  };

  /* ---------- document store ---------- */
  const Store = {
    cache: new Map(),      // path -> { parent, data }
    pending: new Map(),    // path -> number of unsaved local writes
    subs: new Set(),       // active listeners
    channel: null,
    uid: null,

    reset() {
      this.cache.clear(); this.pending.clear();
      this.subs.forEach(s => { s.dead = true; });
      this.subs.clear();
      if (this.channel && Auth.sb) { try { Auth.sb.removeChannel(this.channel); } catch (e) { /* ignore */ } }
      this.channel = null; this.uid = null;
    },

    start(uid) {
      this.reset();
      this.uid = uid;
      this.channel = Auth.sb.channel('docs-' + uid)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: 'user_id=eq.' + uid }, p => this.onRemote(p))
        .subscribe(status => { if (status === 'SUBSCRIBED') this.refetchAll(); });
      const wake = () => { if (document.visibilityState !== 'hidden') this.refetchAll(); };
      if (!this._wired) {
        this._wired = true;
        document.addEventListener('visibilitychange', wake);
        window.addEventListener('online', wake);
        window.addEventListener('focus', wake);
      }
    },

    onRemote(p) {
      const row = p.eventType === 'DELETE' ? p.old : p.new;
      if (!row || !row.path) return;
      if (row.user_id && row.user_id !== this.uid) return;   // delete events are not filtered by the server
      if (this.pending.get(row.path)) return;           // our own write is in flight, it wins
      if (p.eventType === 'DELETE') this.cache.delete(row.path);
      else this.cache.set(row.path, { parent: row.parent, data: row.data });
      this.emit(row.path, row.parent);
    },

    /* Which listeners care about a change at (path, parent). */
    emit(path, parent) {
      this.subs.forEach(s => {
        if (s.dead) return;
        if (s.kind === 'doc' && s.path === path) s.fire();
        else if (s.kind === 'col' && s.path === parent) s.fire();
      });
    },

    async fetchDoc(path) {
      const { data, error } = await Auth.sb.from('docs').select('path,parent,data').eq('path', path).maybeSingle();
      if (error) throw error;
      if (this.pending.get(path)) return;
      if (data) this.cache.set(path, { parent: data.parent, data: data.data }); else this.cache.delete(path);
    },

    async fetchCol(sub) {
      let q = Auth.sb.from('docs').select('path,parent,data').eq('parent', sub.path);
      if (sub.order) q = q.order('data->' + sub.order.field, { ascending: sub.order.dir !== 'desc' });
      if (sub.lim) q = q.limit(sub.lim);
      const { data, error } = await q;
      if (error) throw error;
      const seen = new Set();
      (data || []).forEach(r => { seen.add(r.path); if (!this.pending.get(r.path)) this.cache.set(r.path, { parent: r.parent, data: r.data }); });
      /* Rows we hold for this collection that the server no longer returns were deleted elsewhere
         (only trust that when the query was not cut off by the limit). */
      if (!sub.lim || (data || []).length < sub.lim) {
        for (const [p, v] of this.cache) if (v.parent === sub.path && !seen.has(p) && !this.pending.get(p)) this.cache.delete(p);
      }
    },

    async refetchAll() {
      const subs = [...this.subs].filter(s => !s.dead);
      await Promise.all(subs.map(async s => {
        try { if (s.kind === 'doc') await this.fetchDoc(s.path); else await this.fetchCol(s); s.fire(); }
        catch (e) { s.err && s.err(codeOf(e)); }
      }));
    },

    async write(path, parent, data) {
      this.cache.set(path, { parent, data });
      this.pending.set(path, (this.pending.get(path) || 0) + 1);
      this.emit(path, parent);
      let lastErr;
      try {
        for (let i = 0; i < 4; i++) {
          try {
            const { error } = await Auth.sb.from('docs').upsert({ user_id: this.uid, path, parent, data, updated_at: new Date().toISOString() }, { onConflict: 'user_id,path' });
            if (error) throw error;
            return;
          } catch (e) {
            lastErr = e;
            if (/quota_exceeded/.test(String(e && (e.message || e.details || '')))) break;
            if (e && e.code && !/^(PGRST301|08|53|57)/.test(e.code)) break;   // a real rejection, not a network blip
            await new Promise(r => setTimeout(r, 600 * (i + 1) * (i + 1)));
          }
        }
        const err = new Error(String(lastErr && lastErr.message || 'write failed'));
        err.code = codeOf(lastErr);
        throw err;
      } finally {
        const n = (this.pending.get(path) || 1) - 1;
        if (n <= 0) this.pending.delete(path); else this.pending.set(path, n);
        this.emit(path, parent);
        if (lastErr && !n) this.refetchAll();   // failed write: go back to what the server has
      }
    },

    async remove(path, parent) {
      this.cache.delete(path);
      this.pending.set(path, (this.pending.get(path) || 0) + 1);
      this.emit(path, parent);
      let failed = false;
      try {
        const { error } = await Auth.sb.from('docs').delete().eq('path', path);
        if (error) { failed = true; const e = new Error(error.message); e.code = codeOf(error); throw e; }
      } catch (e) { failed = true; throw e; }
      finally {
        const n = (this.pending.get(path) || 1) - 1;
        if (n <= 0) this.pending.delete(path); else this.pending.set(path, n);
        this.emit(path, parent);
        if (failed) this.refetchAll();
      }
    }
  };

  const codeOf = e => (e && /quota_exceeded/.test(String(e.message || e.details || ''))) ? 'quota_exceeded' : (e && e.code) || 'unavailable';
  const parentOf = path => path.split('/').slice(0, -1).join('/');

  /* ---------- the small document API the app uses ---------- */
  function docRef(path) {
    const parent = parentOf(path);
    return {
      path, id: path.split('/').pop(),
      collection: name => colRef(path + '/' + name),
      set: data => Store.write(path, parent, clone(data)),
      delete: () => Store.remove(path, parent),
      get: async () => { await Store.fetchDoc(path); return snapOf(path); },
      onSnapshot(cb, err) {
        const sub = {
          kind: 'doc', path, dead: false, err,
          fire() { if (!this.dead) cb(snapOf(path)); }
        };
        Store.subs.add(sub);
        Store.fetchDoc(path).then(() => sub.fire(), e => err && err({ code: codeOf(e) }));
        return () => { sub.dead = true; Store.subs.delete(sub); };
      }
    };
  }
  function snapOf(path) {
    const hit = Store.cache.get(path);
    return {
      id: path.split('/').pop(), exists: !!hit,
      metadata: { fromCache: false, hasPendingWrites: !!Store.pending.get(path) },
      data: () => (hit ? clone(hit.data) : undefined)
    };
  }
  function colRef(path, order, lim) {
    const self = {
      path,
      doc: id => docRef(path + '/' + id),
      orderBy: (field, dir) => colRef(path, { field, dir: dir || 'asc' }, lim),
      limit: n => colRef(path, order, n),
      onSnapshot(cb, err) {
        const sub = {
          kind: 'col', path, order, lim, dead: false, err,
          fire() { if (!this.dead) cb(listOf(path, order, lim)); }
        };
        Store.subs.add(sub);
        Store.fetchCol(sub).then(() => sub.fire(), e => err && err({ code: codeOf(e) }));
        return () => { sub.dead = true; Store.subs.delete(sub); };
      },
      get: async () => { const sub = { path, order, lim }; await Store.fetchCol(sub); return listOf(path, order, lim); }
    };
    return self;
  }
  function listOf(path, order, lim) {
    let rows = [];
    for (const [p, v] of Store.cache) if (v.parent === path) rows.push({ id: p.split('/').pop(), p, data: v.data });
    if (order) {
      const f = order.field, sgn = order.dir === 'desc' ? -1 : 1;
      rows.sort((a, b) => { const x = a.data && a.data[f], y = b.data && b.data[f]; return (x < y ? -1 : x > y ? 1 : 0) * sgn; });
    }
    if (lim) rows = rows.slice(0, lim);
    return { size: rows.length, empty: !rows.length, metadata: { fromCache: false, hasPendingWrites: false }, docs: rows.map(r => ({ id: r.id, exists: true, data: () => clone(r.data) })) };
  }

  const db = { doc: docRef, collection: colRef };

  /* The app asks for 'db', 'user' and 'sample' the way it did on claude.ai.
     There is no AI helper in the hosted version, so 'sample' is refused. */
  window.claude = {
    use(name) {
      if (name === 'db' && Auth.user) return Promise.resolve(db);
      if (name === 'user' && Auth.user) return Promise.resolve({ id: () => Promise.resolve(Auth.user.id), email: () => Promise.resolve(Auth.user.email || '') });
      return Promise.reject(new Error('not available'));
    }
  };
  window.RepAuth = Auth;
  window.RepStore = Store;
})();
