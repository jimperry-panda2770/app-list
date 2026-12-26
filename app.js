const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const list = document.querySelector('#list'), find = document.querySelector('#find'), none = document.querySelector('#none');
const groups = [...new Set(APPS.map(a => a.group))];
list.innerHTML = groups.map(g => `<section><h2>${esc(g)}</h2><ul>${APPS.filter(a => a.group === g).map(a => `<li data-slug="${esc(a.slug)}"><img src="../${esc(a.slug)}/icon-192.png" alt="" width="72" height="72" loading="lazy"><div><h3>${esc(a.name)}</h3><p>${esc(a.about)}</p><p class="ver" hidden></p></div><a class="btn" href="/${esc(a.slug)}/">Open<span class="sr"> ${esc(a.name)}</span></a></li>`).join('')}</ul></section>`).join('').replaceAll('src="../', 'src="/');
find.oninput = () => {
  const q = find.value.trim().toLowerCase(); let n = 0;
  list.querySelectorAll('li').forEach(li => { const a = APPS.find(x => x.slug === li.dataset.slug), hit = !q || (a.name + ' ' + a.about + ' ' + a.group).toLowerCase().includes(q); li.hidden = !hit; n += hit; });
  list.querySelectorAll('section').forEach(s => { s.hidden = !s.querySelector('li:not([hidden])'); }); none.hidden = n > 0;
};
// Each app's own files say which version is live. Read as text, never run.
for (const a of APPS) (async () => {
  try {
    const r = await fetch(`/${a.slug}/version.js`, { cache: 'no-cache' }); if (!r.ok) return;
    const t = await r.text(), v = /\bversion:\s*'([\d.]+)'/.exec(t), d = /\bdate:\s*'([^']{4,40})'/.exec(t); if (!v) return;
    const p = list.querySelector(`[data-slug="${a.slug}"] .ver`); p.textContent = `Version ${v[1]}${d ? ', updated ' + d[1] : ''}`; p.hidden = false;
  } catch { /* the list still works without it */ }
})();
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
document.querySelector(ios ? '#ios' : /Android/.test(ua) ? '#android' : '#computer').open = true;
document.querySelector('#share').onclick = async e => {
  const url = location.origin + location.pathname; if (navigator.share) { try { await navigator.share({ title: document.title, text: 'Free apps and games by Jim Perry and Claude.', url }); } catch { /* closed */ } return; }
  try { await navigator.clipboard.writeText(url); e.target.textContent = 'Link copied'; } catch { e.target.textContent = url; }
};
