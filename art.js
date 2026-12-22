/* Drawn equipment illustrations for gradient cards. Flat shapes tinted with translucent white and ink,
   so each one picks up the colour of the gradient behind it. */
const W = 'rgba(255,255,255,.82)', Wm = 'rgba(255,255,255,.5)', Wl = 'rgba(255,255,255,.3)', D = 'rgba(18,18,36,.34)', Dl = 'rgba(18,18,36,.2)';
const ART = {
  barbell: `<svg viewBox="0 0 240 240" aria-hidden="true"><g transform="rotate(-26 120 120)">
    <rect x="6" y="113" width="228" height="14" rx="7" fill="${W}"/>
    <rect x="30" y="64" width="26" height="112" rx="11" fill="${D}"/><rect x="34" y="70" width="6" height="100" rx="3" fill="${Wm}"/>
    <rect x="60" y="78" width="18" height="84" rx="8" fill="${Dl}"/>
    <rect x="184" y="64" width="26" height="112" rx="11" fill="${D}"/><rect x="188" y="70" width="6" height="100" rx="3" fill="${Wm}"/>
    <rect x="162" y="78" width="18" height="84" rx="8" fill="${Dl}"/>
    <rect x="82" y="108" width="10" height="24" rx="4" fill="${Wm}"/><rect x="148" y="108" width="10" height="24" rx="4" fill="${Wm}"/></g></svg>`,
  dumbbell: `<svg viewBox="0 0 240 240" aria-hidden="true"><g transform="rotate(-32 120 120)">
    <rect x="62" y="112" width="116" height="16" rx="8" fill="${W}"/>
    <rect x="30" y="72" width="38" height="96" rx="14" fill="${D}"/><rect x="36" y="80" width="7" height="80" rx="3.5" fill="${Wm}"/>
    <rect x="14" y="92" width="22" height="56" rx="9" fill="${Dl}"/>
    <rect x="172" y="72" width="38" height="96" rx="14" fill="${D}"/><rect x="178" y="80" width="7" height="80" rx="3.5" fill="${Wm}"/>
    <rect x="204" y="92" width="22" height="56" rx="9" fill="${Dl}"/></g></svg>`,
  kettlebell: `<svg viewBox="0 0 240 240" aria-hidden="true">
    <path d="M78 104C70 38 170 38 162 104" fill="none" stroke="${W}" stroke-width="18" stroke-linecap="round"/>
    <circle cx="120" cy="152" r="68" fill="${D}"/><circle cx="120" cy="152" r="52" fill="none" stroke="${Wl}" stroke-width="3"/>
    <path d="M78 134c8-22 30-34 52-30" fill="none" stroke="${Wm}" stroke-width="8" stroke-linecap="round"/>
    <rect x="86" y="208" width="68" height="12" rx="6" fill="${Dl}"/></svg>`,
  plates: `<svg viewBox="0 0 240 240" aria-hidden="true">
    <circle cx="146" cy="104" r="70" fill="${Dl}"/><circle cx="146" cy="104" r="52" fill="none" stroke="${Wl}" stroke-width="3"/><circle cx="146" cy="104" r="12" fill="${Wm}"/>
    <circle cx="104" cy="140" r="78" fill="${D}"/><circle cx="104" cy="140" r="58" fill="none" stroke="${Wm}" stroke-width="3"/>
    <circle cx="104" cy="140" r="14" fill="${W}"/><path d="M52 118a58 58 0 0 1 36-36" fill="none" stroke="${Wm}" stroke-width="7" stroke-linecap="round"/></svg>`,
  band: `<svg viewBox="0 0 240 240" aria-hidden="true">
    <rect x="34" y="62" width="172" height="120" rx="60" fill="none" stroke="${W}" stroke-width="18"/>
    <rect x="52" y="80" width="136" height="84" rx="42" fill="none" stroke="${D}" stroke-width="8"/>
    <rect x="18" y="104" width="30" height="34" rx="12" fill="${D}"/><rect x="192" y="104" width="30" height="34" rx="12" fill="${D}"/>
    <path d="M70 70h60" stroke="${Wm}" stroke-width="5" stroke-linecap="round"/></svg>`,
  rings: `<svg viewBox="0 0 240 240" aria-hidden="true">
    <circle cx="130" cy="120" r="96" fill="none" stroke="${Dl}" stroke-width="14"/><circle cx="130" cy="120" r="68" fill="none" stroke="${D}" stroke-width="14"/>
    <circle cx="130" cy="120" r="40" fill="${W}"/><path d="M62 70a96 96 0 0 1 60-44" fill="none" stroke="${Wm}" stroke-width="8" stroke-linecap="round"/></svg>`
};

/* Pick an illustration and a gradient for a plan day. */
function artFor(day, i) {
  const first = (day.items || []).find(it => typeof DEMOS !== 'undefined' && DEMOS[it.exId]);
  if (first && typeof Demo !== 'undefined') return { svg: Demo.poster(first.exId), g: 'g' + ((i % 4) + 1), fig: true };
  const kinds = (day.items || []).map(it => (Logic.exById(it.exId) || {}).kind);
  let k = 'rings';
  const legs = /leg|lower/i.test(day.name || '');
  if (legs && kinds.some(x => x === 'single' || x === 'db')) k = 'kettlebell';
  else if (kinds.includes('bar')) k = (i % 2 ? 'plates' : 'barbell');
  else if (kinds.some(x => x === 'db' || x === 'single')) k = 'dumbbell';
  else if (kinds.includes('band')) k = 'band';
  return { svg: ART[k], g: 'g' + ((i % 4) + 1) };
}
