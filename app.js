const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const list = document.querySelector('#list'), find = document.querySelector('#find'), none = document.querySelector('#none');
// An app is New for 7 days after the "added" date in apps.js. Everyone sees the same thing.
const HALF_HOUR = 18e5, ASKED = 'app-list.asked', note = document.querySelector('#note');
const thisWeek = date => { const age = Date.now() - new Date(date); return age > -864e5 && age < 7 * 864e5; };
const isNew = a => !!a.added && thisWeek(a.added + 'T00:00');
try { localStorage.removeItem('app-list.seen'); } catch { /* an older version kept this */ }
const item = a => `<li data-slug="${esc(a.slug)}" ${isNew(a) ? 'class="fresh"' : ''}><img src="/${esc(a.slug)}/icon-192.png" alt="" width="72" height="72" loading="lazy"><div><h3>${esc(a.name)}${a.testing ? ' <span class="test">TESTING</span>' : ''}${isNew(a) ? ' <span class="new">New</span>' : ''}</h3><p>${esc(a.about)}${a.testing ? ' This is an early version, so things may still change.' : ''}</p>${a.private ? '</div>' : `<p class="ver"></p></div><a class="btn" href="/${esc(a.slug)}/">Open<span class="sr"> ${esc(a.name)}</span></a>`}</li>`;
const everyone = APPS.filter(a => !a.private), invited = APPS.filter(a => a.private), groups = [...new Set(everyone.map(a => a.group))];
list.innerHTML = groups.map(g => `<section><h2>${esc(g)}</h2><ul>${everyone.filter(a => a.group === g).map(item).join('')}</ul></section>`).join('')
  + (invited.length ? `<section><details id="invited"><summary>Other apps we’ve made</summary><p>These were made for family and work, so they aren’t open to everyone.</p><ul>${invited.map(item).join('')}</ul></details></section>` : '');
const more = document.querySelector('#invited'); let opened = false;
find.oninput = () => {
  const q = find.value.trim().toLowerCase(); let n = 0;
  list.querySelectorAll('li').forEach(li => { const a = APPS.find(x => x.slug === li.dataset.slug), hit = !q || (a.name + ' ' + a.about + (a.testing ? ' testing ' : ' ') + (a.group || 'Other apps we’ve made for family and work')).toLowerCase().includes(q); li.hidden = !hit; n += hit; });
  list.querySelectorAll('section').forEach(s => { s.hidden = !s.querySelector('li:not([hidden])'); }); none.hidden = n > 0;
  // A search opens the closed section when something in it matches, and closes it again afterwards.
  if (more) { if (q && !more.open && more.querySelector('li:not([hidden])')) more.open = opened = true; else if (!q && opened) more.open = opened = false; }
};
// Each app's own files say which version is live. Read as text, never run.
const UPDATED = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M12 17.5V7M7.5 11.5L12 7l4.5 4.5" fill="none" stroke="var(--paper)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
for (const a of everyone) (async () => {
  try {
    const r = await fetch(`/${a.slug}/version.js`, { cache: 'no-cache' }); if (!r.ok) return;
    const t = await r.text(), v = /\bversion:\s*'([\d.]+)'/.exec(t), d = /\bdate:\s*'([^']{4,40})'/.exec(t); if (!v) return;
    list.querySelector(`[data-slug="${a.slug}"] .ver`).innerHTML = `${d && thisWeek(d[1]) && !isNew(a) ? `<span class="up">${UPDATED}<span class="sr">Recently updated. </span></span>` : ''}Version ${esc(v[1])}${d ? ', updated ' + esc(d[1]) : ''}`;
  } catch { /* the list still works without it */ }
})();
const names = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
const fresh = everyone.filter(isNew).map(a => a.name);
let asked = ''; try { asked = sessionStorage.getItem(ASKED); sessionStorage.removeItem(ASKED); } catch { /* fine */ }
note.textContent = [asked ? 'Checked just now.' : '', fresh.length ? `New this week: ${names(fresh)}.` : asked ? 'Nothing new this week.' : ''].filter(Boolean).join(' '); note.hidden = !note.textContent; if (asked) Working.done(note.textContent);

/* Refresh: gets the newest copy of this page and its list, then opens it. */
const again = document.querySelector('#refresh');
async function refresh(asked) {
  if (again.disabled) return; again.disabled = true; if (asked) Working.show('Checking for new apps…');
  try {
    const got = await Promise.all(['./', 'apps.js', 'version.js', 'app.js', 'working.js', 'working.css', 'back.js', 'back.css', 'kit.js', 'kit.css', 'snapshot.js', 'reading.js', 'styles.css', 'what-to-test.html', 'reader.js', 'testing.js', 'testing.css'].map(f => fetch(f, { cache: 'reload', signal: AbortSignal.timeout(15000) }))); if (!got.every(r => r.ok)) throw 0;
    await Promise.allSettled(APPS.map(a => fetch(`/${a.slug}/icon-192.png`, { cache: 'no-cache' })));
    if (asked) try { sessionStorage.setItem(ASKED, '1'); } catch { /* fine */ }
    location.reload(); return;
  } catch { if (asked) Working.fail('Couldn’t check right now. Try again when you have a signal.'); }
  again.disabled = false;
}
again.onclick = () => refresh(true);
// Left open on a phone and came back later: check by itself, unless someone is searching or writing feedback.
let left = Date.now();
document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); else if (Date.now() - left > HALF_HOUR && !find.value && !document.querySelector('dialog[open]')) refresh(false); });
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
document.querySelector(ios ? '#ios' : /Android/.test(ua) ? '#android' : '#computer').open = true;
document.querySelector('#share').onclick = async e => {
  const url = location.origin + location.pathname; if (navigator.share) { try { await navigator.share({ title: document.title, text: 'Free apps and games by Jim Perry and Claude.', url }); } catch { /* closed */ } return; }
  try { await navigator.clipboard.writeText(url); e.target.textContent = 'Link copied'; } catch { e.target.textContent = url; }
};

/* Feedback. The form is the shared kit's. It can say how the page looked, never what someone searched for. */
APP.context = () => { const d = document.documentElement.dataset; return `Screen: App list. Light or dark: ${Kit.MODES[d.mode]}. Text: ${Kit.TEXTS[d.text]}.${d.contrast === 'high' ? ' High contrast.' : ''}`; };
fixWaiting(); Kit.sendBox(); // anything that had no signal last time

/* The phone's Back button: closes feedback, clears a search, closes the reading choices, then needs a second press to leave. */
const ease = document.querySelector('#ease'), choices = document.querySelector('#reading'), depth = () => 1 + (find.value !== '') + !choices.hidden;
Back.start({ depth, back() {
  if (find.value) { find.value = ''; find.oninput(); return true; }
  if (!choices.hidden) { ease.click(); ease.focus(); return true; }
  return false;
} });
for (const [part, what] of [[find, 'input'], [ease, 'click']]) part.addEventListener(what, () => Back.need(depth()));
