/* Reading tools: text size, light or dark, high contrast and read aloud. Choices stay on this device. */
{
  const KEY = 'app-list.reading', root = document.documentElement, SIZES = ['normal', 'large', 'xl', 'xxl'], MODES = ['auto', 'light', 'dark'], voice = window.speechSynthesis;
  let now = {}; try { now = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* starts plain */ }
  now = { text: SIZES.includes(now.text) ? now.text : 'normal', contrast: now.contrast === true, mode: MODES.includes(now.mode) ? now.mode : 'auto' };
  const show = () => { root.dataset.text = now.text; root.dataset.contrast = now.contrast ? 'high' : 'normal'; root.dataset.mode = now.mode; }; show();
  addEventListener('DOMContentLoaded', () => {
    const $ = q => document.querySelector(q), keep = () => { show(); try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* lasts until the page closes */ } };
    const open = $('#ease'), panel = $('#reading'), say = $('#aloud'), word = say.querySelector('span');
    open.onclick = () => { panel.hidden = !panel.hidden; open.setAttribute('aria-expanded', String(!panel.hidden)); };
    panel.querySelectorAll('[name=text]').forEach(r => { r.checked = r.value === now.text; r.onchange = () => { now.text = r.value; keep(); }; });
    panel.querySelectorAll('[name=mode]').forEach(r => { r.checked = r.value === now.mode; r.onchange = () => { now.mode = r.value; keep(); }; });
    const c = panel.querySelector('[name=contrast]'); c.checked = now.contrast; c.onchange = () => { now.contrast = c.checked; keep(); };
    // Reads what is on the page now, so a search or an open set of steps is what you hear.
    let run = 0; const plain = e => e.innerText.replace(/\s+/g, ' ').trim();
    const mark = e => { document.querySelectorAll('.reading').forEach(x => x.classList.remove('reading')); e?.classList.add('reading'); };
    const stop = () => { run++; voice?.cancel(); mark(); word.textContent = 'Read aloud'; };
    if (!voice || !window.SpeechSynthesisUtterance) { say.hidden = true; return; }
    say.onclick = () => {
      if (word.textContent === 'Stop reading') return stop();
      const parts = [], add = (e, text) => { const shut = e.closest('details:not([open])'); if (e.offsetHeight && (!shut || e.tagName === 'SUMMARY')) parts.push([e, text || plain(e)]); };
      const other = $('#find') ? null : [...$('main').querySelectorAll('h2, h3, summary, #list p, footer p, footer li')]; // the page with things to test has no search
      if (other || !$('#find').value.trim()) { add($('h1')); add($('header p')); }
      if (other) other.forEach(e => add(e)); else {
      $('#list').querySelectorAll('h2, summary, details > p, li').forEach(e => add(e, e.tagName === 'LI' ? `${plain(e.querySelector('h3')).replace(/ New$/, ', new this week').replace(/ TESTING\b/, ', in testing')}. ${plain(e.querySelector('h3 + p'))}` : ''));
      add($('#none')); if (!$('#find').value.trim()) $('main').querySelectorAll('.how h2, .how summary, .how li, footer h2, footer p, footer li').forEach(e => add(e)); }
      voice.cancel(); const mine = ++run; let i = 0; word.textContent = 'Stop reading';
      const next = () => {
        if (mine !== run) return; if (i >= parts.length) return stop();
        const [e, text] = parts[i++], u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.onend = next; u.onerror = () => { if (mine === run) stop(); };
        mark(e); e.scrollIntoView({ block: 'nearest' }); voice.speak(u);
      }; next();
    };
    ($('#find') || $('#list')).addEventListener($('#find') ? 'input' : 'moved', () => { if (word.textContent === 'Stop reading') stop(); }); addEventListener('pagehide', stop);
  });
}
/* Version 1.7.0 sent two apps' messages under the wrong name, so they got stuck, with everything after them. This corrects them, and both pages call it before anything is sent. */
self.fixWaiting = () => {
  try { const KEY = 'app-list.outbox', box = JSON.parse(localStorage.getItem(KEY)), names = self.APP.names; if (Array.isArray(box) && box.some(m => names[m?.app])) localStorage.setItem(KEY, JSON.stringify(box.map(m => (names[m?.app] ? { ...m, app: names[m.app] } : m)))); } catch { /* nothing is waiting */ }
};
