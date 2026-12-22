/* demo.js: animated stick-figure demonstrations (side view, figure faces right).
   A pose is a set of segment angles. Angles are measured from straight down, clockwise:
   0 = down, 90 = forward, 180 = up, 270 = backward. */
const Demo = (() => {
  const GY = 156, VX = 14, VY = 6, VW = 212, VH = 166;   // visible window of the drawing
  const L = { t: 36, ua: 21, fa: 20, th: 28, sh: 27, ft: 9 };
  const HL = '#7BE4F7', FG = '#ECECF1', FAR = '#8A8A95', BG = '#26262A', FLOOR = '#44444B';
  const rad = d => d * Math.PI / 180;
  const vec = (a, l) => [Math.sin(rad(a)) * l, Math.cos(rad(a)) * l];
  const plus = (p, v) => [p[0] + v[0], p[1] + v[1]];
  const mix = (a, b, e) => a + (b - a) * e;
  const f1 = n => Math.round(n * 10) / 10;
  const DEF = { t: 180, ua: 0, fa: 0, th: 0, sh: 0, ft: 90, h: 0, au: 1, af: 1, fr: null, hand: 0, hx: 0, bend: 1, f2: null, kb: -1 };
  const ANG = ['t', 'ua', 'fa', 'th', 'sh', 'ft', 'h', 'ua2', 'fa2', 'th2', 'sh2'];
  const NUM = ['t', 'ua', 'fa', 'th', 'sh', 'ft', 'h', 'au', 'af', 'ua2', 'fa2', 'th2', 'sh2', 'fr', 'hx', 'hx2'];

  function ik(S, T, a, b, bend) {
    const dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy) || 0.01;
    const dd = Math.min(a + b - 0.4, Math.max(Math.abs(a - b) + 0.4, d));
    const ux = dx / d, uy = dy / d;
    const al = Math.acos(Math.max(-1, Math.min(1, (a * a + dd * dd - b * b) / (2 * a * dd))));
    const c = Math.cos(al), s = Math.sin(al) * bend;
    return [[S[0] + (ux * c - uy * s) * a, S[1] + (uy * c + ux * s) * a], [S[0] + ux * dd, S[1] + uy * dd]];
  }

  function norm(f, ex) {
    const q = Object.assign({}, DEF, ex.base || {}, f);
    ['ua', 'fa', 'th', 'sh'].forEach(k => { if (q[k + '2'] == null) q[k + '2'] = q[k]; });
    if (q.hx2 == null) q.hx2 = q.hx;
    if (!q.pin) q.pin = ex.pin;
    return q;
  }

  /* Solve one pose to world joint positions. */
  function solve(p) {
    const J = {};
    J.pelvis = [0, 0];
    J.shoulder = plus(J.pelvis, vec(p.t, L.t));
    J.head = plus(J.shoulder, vec(p.t + p.h, 13));
    J.knee = plus(J.pelvis, vec(p.th, L.th)); J.ankle = plus(J.knee, vec(p.sh, L.sh)); J.toe = plus(J.ankle, vec(p.ft, L.ft));
    const armFK = (ua, fa) => {
      if (p.fr != null) {
        const c = Math.cos(rad(p.fr)), s = Math.sin(rad(p.fr));
        const E = plus(J.shoulder, [3 * s, L.ua * c]);
        return [E, plus(E, [5 * s, L.fa * c])];
      }
      const E = plus(J.shoulder, vec(ua, L.ua * p.au)); return [E, plus(E, vec(fa, L.fa * p.af))];
    };
    if (!p.hand) { [J.elbow, J.wrist] = armFK(p.ua, p.fa); [J.elbow2, J.wrist2] = armFK(p.ua2, p.fa2); }
    J.knee2 = plus(J.pelvis, vec(p.th2, L.th)); J.ankle2 = plus(J.knee2, vec(p.sh2, L.sh)); J.toe2 = plus(J.ankle2, vec(p.ft, L.ft));
    // pin: translate so the named joint sits at the target
    const pn = p.pin, off = [pn[1] - J[pn[0]][0], pn[2] - J[pn[0]][1]];
    Object.keys(J).forEach(k => { J[k] = [J[k][0] + off[0], J[k][1] + off[1]]; });
    if (p.hand) {
      const gy = GY - 4;
      [J.elbow, J.wrist] = ik(J.shoulder, [p.hx, gy], L.ua, L.fa, p.bend);
      [J.elbow2, J.wrist2] = ik(J.shoulder, [p.hx2, gy], L.ua, L.fa, p.bend);
    }
    if (p.f2) {
      const T = [J.ankle[0] + p.f2[0], J.ankle[1] + p.f2[1]];
      [J.knee2, J.ankle2] = ik(J.pelvis, T, L.th, L.sh, p.kb);
      J.toe2 = plus(J.ankle2, vec(p.ft, L.ft));
    }
    return J;
  }

  const P = a => `${f1(a[0])} ${f1(a[1])}`;
  const line = (pts, w, col, op) => `<path d="M${pts.map(P).join('L')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op ? ` opacity="${op}"` : ''}/>`;
  const sub = (a, b, f0, f1_, off) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * off, ny = dx / l * off;
    return [[a[0] + dx * f0 + nx, a[1] + dy * f0 + ny], [a[0] + dx * f1_ + nx, a[1] + dy * f1_ + ny]];
  };

  function scene(sc) {
    return (sc || []).map(o => {
      if (o[0] === 'bench') return `<rect x="${o[1]}" y="${o[3]}" width="${o[2] - o[1]}" height="8" rx="3" fill="#5A5A64"/><path d="M${o[1] + 8} ${o[3] + 8}V${GY}M${o[2] - 8} ${o[3] + 8}V${GY}" stroke="#4A4A53" stroke-width="3"/>`;
      if (o[0] === 'box') return `<rect x="${o[1]}" y="${o[3]}" width="${o[2] - o[1]}" height="${GY - o[3]}" rx="3" fill="#4A4A53"/>`;
      if (o[0] === 'bar') return `<circle cx="${o[1]}" cy="${o[2]}" r="3.5" fill="#BDBDC6"/><path d="M${o[1]} ${o[2]}V0" stroke="#4A4A53" stroke-width="2" stroke-dasharray="3 3"/>`;
      if (o[0] === 'rack') return `<path d="M${o[1]} ${GY}V${o[2]}" stroke="#5A5A64" stroke-width="5" stroke-linecap="round"/><path d="M${o[1]} ${o[3]}h9" stroke="#8A8A95" stroke-width="3" stroke-linecap="round"/>`;
      if (o[0] === 'dot') return `<circle cx="${o[1]}" cy="${o[2]}" r="4" fill="#FFB38A"/>`;
      return '';
    }).join('');
  }

  function figure(J, ex, p) {
    let s = '';
    // far limbs
    s += line([J.shoulder, J.elbow2, J.wrist2], 6, FAR, 0.85);
    s += line([J.pelvis, J.knee2, J.ankle2, J.toe2], 8, FAR, 0.85);
    // band behind figure
    const pr = ex.prop || {};
    if (pr.k === 'band') {
      const to = pr.to === 'ankle' ? [J.ankle[0] + 3, J.ankle[1]] : pr.to;
      s += line([to, J.wrist], 3, '#FFB38A') + `<circle cx="${f1(to[0])}" cy="${f1(to[1])}" r="3.5" fill="#FFB38A"/>`;
    }
    // body
    s += line([J.pelvis, J.shoulder], 12, FG);
    s += line([J.pelvis, J.knee, J.ankle, J.toe], 8.5, FG);
    s += line([J.shoulder, J.elbow, J.wrist], 6.5, FG);
    s += `<circle cx="${f1(J.head[0])}" cy="${f1(J.head[1])}" r="8.5" fill="${FG}"/>`;
    // highlights
    (ex.hi || []).forEach(h => {
      if (h === 'chest' || h === 'back') { const q = sub(J.pelvis, J.shoulder, 0.45, 1, 0); s += line(q, 12, HL); }
      else if (h === 'abs') { const q = sub(J.pelvis, J.shoulder, 0.02, 0.55, 0); s += line(q, 12, HL); }
      else if (h === 'delts') s += `<circle cx="${f1(J.shoulder[0])}" cy="${f1(J.shoulder[1])}" r="7.5" fill="${HL}"/>`;
      else if (h === 'arms') { s += line([J.shoulder, J.elbow], 6.5, HL) + line([J.shoulder, J.elbow2], 6.5, HL, 0.6); }
      else if (h === 'forearms') s += line([J.elbow, J.wrist], 6.5, HL);
      else if (h === 'glutes') s += `<circle cx="${f1(J.pelvis[0])}" cy="${f1(J.pelvis[1])}" r="8" fill="${HL}"/>`;
      else if (h === 'quads') { s += line([J.pelvis, J.knee], 8.5, HL) + line([J.pelvis, J.knee2], 8.5, HL, 0.5); }
      else if (h === 'calves') { const q = sub(J.knee, J.ankle, 0.1, 0.8, 0); s += line(q, 8.5, HL) + line(sub(J.knee2, J.ankle2, 0.1, 0.8, 0), 8.5, HL, 0.5); }
    });
    // props
    if (pr.k === 'plate' || pr.k === 'db') {
      const at = J[pr.at || 'wrist'];
      const o = pr.o || [0, 0];
      const r = pr.k === 'plate' ? 10 : 5.5;
      s += `<circle cx="${f1(at[0] + o[0])}" cy="${f1(at[1] + o[1])}" r="${r}" fill="${pr.k === 'plate' ? 'rgba(80,80,90,.55)' : '#6A6A76'}" stroke="#D8D8E0" stroke-width="2.5"/><circle cx="${f1(at[0] + o[0])}" cy="${f1(at[1] + o[1])}" r="1.6" fill="#D8D8E0"/>`;
    }
    return s;
  }

  const body = (J, ex, p) => `<rect x="${VX}" y="${VY}" width="${VW}" height="${VH}" rx="16" fill="${BG}"/><path d="M${VX + 8} ${GY + 1}H${VX + VW - 8}" stroke="${FLOOR}" stroke-width="2.5" stroke-linecap="round"/>${scene(ex.sc)}${figure(J, ex, p)}`;
  const wrap = (inner, extra) => `<svg viewBox="${VX} ${VY} ${VW} ${VH}" xmlns="http://www.w3.org/2000/svg" role="img" ${extra || ''}>${inner}</svg>`;

  /* ---------- timeline ---------- */
  const cache = {};
  function prep(id) {
    if (cache[id]) return cache[id];
    const ex = DEMOS[id]; if (!ex) return null;
    const frames = ex.f.map(f => norm(f, ex));
    const anyF2 = frames.some(f => f.f2), anyFr = frames.some(f => f.fr != null);
    frames.forEach(f => { if (anyF2 && !f.f2) f.f2 = [-8, 0]; });
    const n = frames.length;
    const seq = ex.seq || (ex.cyc ? frames.map((_, i) => i) : n === 2 ? [0, 1] : [...frames.keys(), ...[...frames.keys()].slice(1, -1).reverse()]);
    return (cache[id] = { ex, frames, seq, T: ex.T || 1.15, H: 0.25, anyFr });
  }
  function blend(a, b, e) {
    const q = Object.assign({}, a);
    NUM.forEach(k => {
      const x = a[k], y = b[k];
      if (x == null || y == null) q[k] = x == null ? y : x;
      else if (ANG.includes(k)) q[k] = x + (((y - x + 540) % 360) - 180) * e;   // shortest way round
      else q[k] = mix(x, y, e);
    });
    q.hand = a.hand; q.bend = a.bend; q.kb = a.kb;
    q.f2 = a.f2 && b.f2 ? [mix(a.f2[0], b.f2[0], e), mix(a.f2[1], b.f2[1], e)] : a.f2 || b.f2;
    if (a.pin[0] === b.pin[0]) q.pin = [a.pin[0], mix(a.pin[1], b.pin[1], e), mix(a.pin[2], b.pin[2], e)];
    else {  // pins differ: pin the pelvis between the two solved positions
      const ja = solve(a), jb = solve(b); q.pin = ['pelvis', mix(ja.pelvis[0], jb.pelvis[0], e), mix(ja.pelvis[1], jb.pelvis[1], e)];
    }
    return q;
  }
  const ease = x => x * x * (3 - 2 * x);
  function poseAt(m, t) {
    const per = m.T + m.H, n = m.seq.length, u = ((t % (per * n)) + per * n) % (per * n);
    const k = Math.floor(u / per), r = u - k * per;
    const a = m.frames[m.seq[k]], b = m.frames[m.seq[(k + 1) % n]];
    if (r >= m.T) return a === b ? a : blend(a, b, 1);
    return blend(a, b, ease(r / m.T));
  }
  function timeSVG(id, t) { const m = prep(id); const p = poseAt(m, t); return wrap(body(solve(p), m.ex, p)); }
  function frameSVG(id, i) { const m = prep(id); const p = m.frames[i]; return wrap(body(solve(p), m.ex, p)); }

  /* ---------- page integration ---------- */
  function html(id) {
    const m = prep(id); if (!m) return '';
    const p = m.frames[0];
    return `<figure class="demo" data-demo="${id}">
      <button type="button" class="dv" data-act="demopause" aria-label="${esc(m.ex.n || 'Exercise')} demonstration. Tap to ${reduce ? 'switch between start and end positions' : 'pause or play'}">${wrap(`<g class="dg">${body(solve(p), m.ex, p)}</g>`, 'aria-hidden="true"')}</button>
      <figcaption><p class="cue">${esc(m.ex.cue)}</p><p class="work"><b>Works</b> ${esc(m.ex.m)}</p><button type="button" class="btn sm ghost" data-act="demotoggle">Hide demos</button></figcaption></figure>`;
  }
  let raf = 0, last = 0;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop(now) {
    raf = 0;
    if (typeof document === 'undefined') return;
    const els = document.querySelectorAll('figure.demo');
    if (!els.length) return;
    if (now - last > 32) {
      last = now;
      const vh = window.innerHeight || 800;
      els.forEach(el => {
        const r = el.getBoundingClientRect(); if (r.bottom < -40 || r.top > vh + 40 || el.dataset.paused === '1') return;
        const m = prep(el.dataset.demo); if (!m) return;
        const p = poseAt(m, (el.dataset.off ? 0 : 0) + now / 1000);
        const g = el.querySelector('.dg'); if (g) g.innerHTML = body(solve(p), m.ex, p);
      });
    }
    raf = requestAnimationFrame(loop);
  }
  function mount() {
    if (reduce || typeof requestAnimationFrame !== 'function') return;
    if (!raf && document.querySelector('figure.demo')) raf = requestAnimationFrame(loop);
  }
  function toggle(el) {
    const f = el.closest('figure.demo'); if (!f) return;
    if (reduce) {   // no motion: tap to flip between the start and end positions
      const m = prep(f.dataset.demo), i = f.dataset.fr === '1' ? 0 : 1; f.dataset.fr = String(i);
      const p = m.frames[Math.min(i, m.frames.length - 1)], g = f.querySelector('.dg'); if (g) g.innerHTML = body(solve(p), m.ex, p);
      return;
    }
    f.dataset.paused = f.dataset.paused === '1' ? '0' : '1';
  }
  /* A still picture of an exercise for workout cards: no background, colours come from the card. */
  const SWAP = { '#ECECF1': 'var(--ink)', '#8A8A95': 'var(--soft)', '#7BE4F7': 'var(--hl)', '#5A5A64': 'var(--soft)', '#4A4A53': 'var(--soft)', '#BDBDC6': 'var(--ink)', '#D8D8E0': 'var(--ink)', '#6A6A76': 'var(--soft)' };
  function poster(id) {
    const m = prep(id); if (!m) return '';
    const p = m.frames[m.frames.length > 1 ? 1 : 0];
    let g = scene(m.ex.sc) + figure(solve(p), m.ex, p);
    g = g.replace(/#[0-9A-Fa-f]{6}/g, c => SWAP[c.toUpperCase()] || c);
    return `<svg viewBox="${VX} ${VY} ${VW} ${VH}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M${VX + 6} ${GY + 1}H${VX + VW - 6}" stroke="var(--soft)" stroke-width="2.5" stroke-linecap="round"/>${g}</svg>`;
  }
  return { html, poster, mount, toggle, frameSVG, timeSVG, prep, poseAt, solve, ids: () => Object.keys(DEMOS) };
})();
