/* Boot, timers and reload safety. */
function fmtClock(s) { s = Math.max(0, s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
function tick() {
  if (!S.active) return;
  const el = $('#elapsed');
  if (el) el.textContent = fmtClock(Math.floor((Date.now() - S.active.startedAt) / 1000));
  const r = S.ui.rest, re = $('#rest');
  if (r && re) { const left = Math.ceil((r.end - Date.now()) / 1000); re.textContent = left > 0 ? fmtClock(left) : 'Go'; }
}
function afterPaint() { tick(); }
setInterval(tick, 1000);

function start(data) {
  if (data && data.route && !location.hash) location.hash = data.route;
  bindEvents();
  route();
  setTimeout(() => { if (S.mode === 'loading') { S.slow = true; render(); } }, 10000);
  connect();
}

async function boot() {
  const A = window.RepAuth;
  if (!A.configured || !window.supabase) { Gate.show(); return; }
  try { await A.init(); } catch (e) { /* offline: fall through to the sign-in screen */ }
  A.onChange((user) => { location.hash = ''; location.reload(); });
  if (!A.user) { Gate.show(); return; }
  window.RepStore.start(A.user.id);
  start({});
}
boot();
