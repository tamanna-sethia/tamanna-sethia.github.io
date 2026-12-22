/* Sign-in screen shown before the app. */
const Gate = (() => {
  const cfg = window.REP_CONFIG || {};
  const methods = cfg.signIn || ['email'];
  let state = { step: 'form', email: '', busy: false, error: '' };

  const googleBtn = methods.includes('google')
    ? `<button class="btn" data-act="gglogin" type="button"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.600-4.100H3.100v2.600A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.400 13.900a6 6 0 0 1 0-3.800V7.500H3.100a10 10 0 0 0 0 9z"/><path fill="#EA4335" d="M12 6c1.500 0 2.800.5 3.800 1.500l2.800-2.800A10 10 0 0 0 3.100 7.500l3.300 2.600C7.200 7.800 9.400 6 12 6z"/></svg>Continue with Google</button>` : '';

  function html() {
    if (!window.RepAuth.configured) {
      return `<div class="gate"><section class="card"><h2>Almost there</h2><p>This copy of My Fitness is not connected to a database yet. Follow the setup guide, paste your two Supabase values into <b>config.js</b>, and upload again.</p></section></div>`;
    }
    if (state.step === 'sent') {
      return `<div class="gate"><section class="card"><h2>Check your email</h2>
        <p>We sent a sign-in link to <b>${esc(state.email)}</b>. Open it on this device and you are in. It can take a minute, and it may land in spam.</p>
        <div class="row"><button class="btn ghost" data-act="gateback" type="button">Use a different email</button></div></section></div>`;
    }
    return `<div class="gate"><section class="card">
      <div class="head" style="padding:0"><div><h3>Workout and calorie log</h3><h1>My Fitness</h1></div></div>
      <p class="mute">Sign in to keep your plan, workouts and meals saved and in sync on every device. Your data is private to your account.</p>
      ${googleBtn}
      ${methods.includes('email') ? `${googleBtn ? '<p class="small mute" style="text-align:center">or use your email</p>' : ''}
      <form data-gate-form autocomplete="on" style="display:grid;gap:12px">
        <label class="f"><span>Email</span><input id="g-email" type="email" inputmode="email" autocomplete="email" required placeholder="you@example.com" value="${esc(state.email)}"></label>
        <button class="btn primary" type="submit" ${state.busy ? 'disabled' : ''}>${state.busy ? 'Sending' : 'Email me a sign-in link'}</button>
      </form>` : ''}
      ${state.error ? `<div class="note" role="alert">${esc(state.error)}</div>` : ''}
      <p class="small mute">No password to remember. By signing in you agree that this free app is provided as it is, and that its calorie and workout numbers are estimates, not medical advice.</p>
    </section></div>`;
  }

  const friendly = e => {
    const m = String((e && e.message) || '');
    if (/rate limit|too many|over_email_send_rate_limit/i.test(m) || (e && e.status === 429)) return 'Too many sign-in emails were requested. Wait a few minutes and try again, or use Google.';
    if (/invalid.*email|email.*invalid/i.test(m)) return 'That email address does not look right.';
    if (/provider is not enabled|unsupported provider/i.test(m)) return 'Google sign-in is not switched on yet. Use your email instead.';
    return 'Could not sign you in. Check your connection and try again.';
  };

  function draw() { const v = document.getElementById('view'); if (v) v.innerHTML = html(); }

  function show() {
    document.body.classList.add('gated');
    draw();
    document.addEventListener('submit', async e => {
      if (!e.target.matches('[data-gate-form]')) return;
      e.preventDefault();
      const email = (document.getElementById('g-email').value || '').trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) { state.error = 'Enter a valid email address.'; state.email = email; return draw(); }
      state = { ...state, email, busy: true, error: '' }; draw();
      try { await window.RepAuth.emailLink(email); state = { ...state, busy: false, step: 'sent' }; }
      catch (err) { state = { ...state, busy: false, error: friendly(err) }; }
      draw();
    });
    document.addEventListener('click', async e => {
      const el = e.target.closest('[data-act]'); if (!el) return;
      if (el.dataset.act === 'gateback') { state = { ...state, step: 'form', error: '' }; draw(); }
      if (el.dataset.act === 'gglogin') {
        try { await window.RepAuth.google(); } catch (err) { state = { ...state, error: friendly(err) }; draw(); }
      }
    });
  }
  return { show };
})();
