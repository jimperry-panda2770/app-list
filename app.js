const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const list = document.querySelector('#list'), find = document.querySelector('#find'), none = document.querySelector('#none');
// What was here the last time someone looked, kept only on their device. Coming back within half an hour counts as the same look,
// so a highlight doesn't vanish on a reload. On a first visit nothing is marked New, because everything would be.
const KEY = 'app-list.seen', HALF_HOUR = 18e5, WEEK = 7 * 864e5, note = document.querySelector('#note');
let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* not saving here */ }
if (!saved || typeof saved !== 'object' || !saved.now) saved = null;
const before = !saved ? null : Date.now() - saved.at > HALF_HOUR ? saved.now : saved.before, now = {};
for (const a of APPS) now[a.slug] = saved?.now[a.slug] || '';
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ before, now, at: Date.now() })); } catch { /* not saving here */ } };
const isNew = slug => !!before && !Object.hasOwn(before, slug);
keep();
const groups = [...new Set(APPS.map(a => a.group))];
list.innerHTML = groups.map(g => `<section><h2>${esc(g)}</h2><ul>${APPS.filter(a => a.group === g).map(a => `<li data-slug="${esc(a.slug)}" ${isNew(a.slug) ? 'class="fresh"' : ''}><img src="../${esc(a.slug)}/icon-192.png" alt="" width="72" height="72" loading="lazy"><div><h3>${esc(a.name)}${isNew(a.slug) ? ' <span class="new">New</span>' : ''}</h3><p>${esc(a.about)}</p><p class="ver"></p></div><a class="btn" href="/${esc(a.slug)}/">Open<span class="sr"> ${esc(a.name)}</span></a></li>`).join('')}</ul></section>`).join('').replaceAll('src="../', 'src="/');
find.oninput = () => {
  const q = find.value.trim().toLowerCase(); let n = 0;
  list.querySelectorAll('li').forEach(li => { const a = APPS.find(x => x.slug === li.dataset.slug), hit = !q || (a.name + ' ' + a.about + ' ' + a.group).toLowerCase().includes(q); li.hidden = !hit; n += hit; });
  list.querySelectorAll('section').forEach(s => { s.hidden = !s.querySelector('li:not([hidden])'); }); none.hidden = n > 0;
};
// Each app's own files say which version is live. Read as text, never run.
const UPDATED = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M12 17.5V7M7.5 11.5L12 7l4.5 4.5" fill="none" stroke="var(--paper)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const changed = [];
const ready = Promise.all(APPS.map(async a => {
  try {
    const r = await fetch(`/${a.slug}/version.js`, { cache: 'no-cache' }); if (!r.ok) return;
    const t = await r.text(), v = /\bversion:\s*'([\d.]+)'/.exec(t), d = /\bdate:\s*'([^']{4,40})'/.exec(t); if (!v) return;
    const age = d ? Date.now() - new Date(d[1]) : NaN, recent = age > -864e5 && age < WEEK, since = !!before?.[a.slug] && before[a.slug] !== v[1];
    if (since) changed.push(a.name); now[a.slug] = v[1];
    list.querySelector(`[data-slug="${a.slug}"] .ver`).innerHTML = `${recent || since ? `<span class="up">${UPDATED}<span class="sr">Recently updated. </span></span>` : ''}Version ${esc(v[1])}${d ? ', updated ' + esc(d[1]) : ''}${since ? '. <b>Changed since you last looked</b>' : ''}`;
  } catch { /* the list still works without it */ }
}));
const names = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
ready.then(() => {
  keep(); const fresh = APPS.filter(a => isNew(a.slug)).map(a => a.name), order = changed.sort();
  const news = [fresh.length ? `New since you last looked: ${names(fresh)}.` : '', order.length ? `Updated: ${names(order)}.` : ''].filter(Boolean).join(' ');
  let asked = ''; try { asked = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch { /* fine */ }
  note.textContent = news || (asked ? 'Checked just now. Nothing new since you last looked.' : ''); note.hidden = !note.textContent;
});

/* Refresh: gets the newest copy of this page and its list, then opens it. */
const again = document.querySelector('#refresh');
async function refresh(asked) {
  if (again.disabled) return; again.disabled = true; again.classList.add('busy');
  try {
    const got = await Promise.all(['./', 'apps.js', 'app.js', 'styles.css'].map(f => fetch(f, { cache: 'reload', signal: AbortSignal.timeout(15000) }))); if (!got.every(r => r.ok)) throw 0;
    await Promise.allSettled(APPS.map(a => fetch(`/${a.slug}/icon-192.png`, { cache: 'no-cache' })));
    if (asked) try { sessionStorage.setItem(KEY, '1'); } catch { /* fine */ }
    location.reload(); return;
  } catch { if (asked) { note.textContent = 'Couldn’t check right now. Try again when you have a signal.'; note.hidden = false; } }
  again.disabled = false; again.classList.remove('busy');
}
again.onclick = () => refresh(true);
// Left open on a phone and came back later: check by itself, unless someone is searching.
let left = Date.now();
document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); else if (Date.now() - left > HALF_HOUR && !find.value) refresh(false); });
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
document.querySelector(ios ? '#ios' : /Android/.test(ua) ? '#android' : '#computer').open = true;
document.querySelector('#share').onclick = async e => {
  const url = location.origin + location.pathname; if (navigator.share) { try { await navigator.share({ title: document.title, text: 'Free apps and games by Jim Perry and Claude.', url }); } catch { /* closed */ } return; }
  try { await navigator.clipboard.writeText(url); e.target.textContent = 'Link copied'; } catch { e.target.textContent = url; }
};
