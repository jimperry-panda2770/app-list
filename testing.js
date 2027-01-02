'use strict';
/* What to test: small things to try in each app, for every version, oldest first. The steps are in steps/, one file for each app.
   An app that is still in testing keeps its own list, in its checks.js. reader.js reads it from there.
   Marks stay on this device, as app-list.tests. Only what someone sends goes to App Feedback, under the app it is about. */
{
  const { esc, store, icon, ACTIONS, open, whenClosed, allSafe, say, toast, sheet } = Kit, $ = (q, from = document) => from.querySelector(q), list = $('#list');
  // Our family's own apps, here only while they're being tested. Jim asked for it on January 2, 2027. To take one off: delete its line here, its file in steps/, and its name in VISITING in scripts/check-list.js.
  const FAMILY = [
    { slug: 'chore-pay', name: 'Chore Pay', family: true },
    { slug: 'print-list', name: 'Print List', family: true }
  ];
  const apps = [...APPS, ...FAMILY], steps = {}, live = {}, lasting = {}, FULL = 20, names = { ...APP.names }; // live: the version people get today, read from the app itself
  // names: what an app calls itself in feedback, when that isn't its address. The known ones are in version.js, and askApp() reads it from the app too
  const GROUPS = [['Ready to use', a => !a.testing && !a.family, ''], ['Early in development', a => a.testing, 'These change often. Their tests come straight from each app, so they’re always the newest.'], ['Only for our family, for now', a => a.family, 'You need your own sign-in to open these.']];
  const WHO = { parent: 'For the parent', child: 'For a child', owner: 'For whoever runs the printers', client: 'For someone asking for a print' };
  const NEEDS = { camera: 'Needs a camera and a food package.', phones: 'Needs two phones.', voice: 'Needs a device with a voice, and its sound turned up.' };
  const SAID = { issue: 'You reported', changed: 'You said the steps changed', comment: 'Your comment' }, STATE = { good: ['tick', 'Looks good'], issue: ['flag', 'Issue reported'], changed: ['walk', 'Steps changed'] };
  const FORMS = {
    issue: { title: 'Report an issue', ask: 'What happened?', hint: 'What you saw, and what you expected', tag: 'What happened', kind: 'Problem', button: 'Send the issue', empty: 'Write a few words about what happened.' },
    changed: { title: 'The steps have changed', ask: 'What is different now? You can leave this empty.', hint: 'Such as a button with another name', tag: 'The steps have changed', kind: 'Comment', button: 'Send' },
    comment: { title: 'Add a comment', ask: 'Your comment', hint: 'Anything you noticed, liked or didn’t', tag: 'Comment', kind: 'Comment', button: 'Send the comment', empty: 'Write a few words first.' }
  };
  APP.icons = { x: 'M6 6l12 12M18 6L6 18' };
  let at = '', shown = '', hide = false, folded = false;
  const nice = text => esc(text).replace(/&lt;(\/?)b&gt;/g, '<$1b>'), plain = text => String(text ?? '').replace(/<\/?b>/g, ''); // bold is the only look a step can have
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  /* ---------- Marks ---------- */
  const isMap = x => !!x && typeof x === 'object' && !Array.isArray(x), all = () => { const m = store.get('tests'); return isMap(m) ? m : {}; }, marksOf = slug => { const m = all()[slug]; return isMap(m) ? m : {}; };
  const mark = (slug, v, id) => { const m = marksOf(slug)[`${v}/${id}`]; return isMap(m) ? { s: Object.hasOwn(STATE, m.s) ? m.s : '', said: Array.isArray(m.said) ? m.said.filter(x => Array.isArray(x) && Object.hasOwn(SAID, x[0])) : [] } : { s: '', said: [] }; };
  function keep(slug, v, id, m) { const now = all(), mine = { ...marksOf(slug) }; if (m.s || m.said.length) mine[`${v}/${id}`] = { ...m, in: live[slug] || '' }; else delete mine[`${v}/${id}`]; if (store.set('tests', { ...now, [slug]: mine })) return true; toast(Kit.CANT_SAVE); return false; }
  function count(slug, versions = steps[slug]?.versions || []) { const c = { of: 0, good: 0, issue: 0, changed: 0 }; for (const v of versions) for (const t of v.tests) { c.of++; const { s } = mark(slug, v.version, t.id); if (s) c[s]++; } c.tried = c.good + c.issue + c.changed; return c; }
  const progress = c => !c.of ? 'Nothing to try by hand' : c.tried === c.of ? 'All tried' : c.tried ? `${c.tried} of ${c.of} tried` : plural(c.of, 'test');

  /* ---------- Screens ---------- */
  const nameOf = slug => apps.find(a => a.slug === slug)?.name || slug, depth = () => 1 + !!at + !$('#reading').hidden;
  const pick = a => `<li><button type="button" data-do="app" data-app="${esc(a.slug)}"><img src="/${esc(a.slug)}/icon-192.png" alt="" width="56" height="56"><span><b>${esc(a.name)}</b><small>${steps[a.slug] ? `${plural(steps[a.slug].versions.length, 'version')}. ${progress(count(a.slug))}.` : 'Its steps couldn’t be loaded.'}</small></span></button></li>`;
  const everyApp = () => GROUPS.map(([name, mine, about]) => [name, apps.filter(mine), about]).filter(g => g[1].length).map(([name, mine, about]) => `<h3>${name}</h3>${about ? `<p class="soft">${about}</p>` : ''}<ul class="pick">${mine.map(pick).join('')}</ul>`).join('');
  const first = () => `<h2 tabindex="-1">Pick an app</h2><p>For each test, tap <b>Looks good</b> or <b>Issue</b>. Tap <b>Steps changed</b> if the app doesn’t work that way anymore. You can add a comment to any of them.</p><p>Some old things say <b>Superseded</b>, because a later version changed them. Their steps still fit the app as it is now.</p>${everyApp()}`;

  // What a later version changed about this, and a way to go there
  const passed = o => `<div class="past"><p><b>Superseded by version ${esc(o.by)}.</b> ${nice(o.what)}</p><button class="btn second" type="button" data-do="next" data-v="${esc(o.by)}">Go to version ${esc(o.by)}</button></div>`;
  function one(slug, v, t, n) {
    const m = mark(slug, v, t.id), data = `data-v="${esc(v)}" data-i="${esc(t.id)}"`, name = `<span class="sr">: ${esc(plain(t.do))}</span>`, btn = (act, text) => `<button class="btn" type="button" data-do="${act}" ${data} ${act === 'note' ? '' : `aria-pressed="${m.s === act}"`}>${text}${name}</button>`;
    return `<li class="one${m.s ? ` is-${m.s}` : ''}" data-key="${esc(v)}/${esc(t.id)}">${Object.hasOwn(WHO, t.who ?? '') ? `<p class="who">${WHO[t.who]}</p>` : ''}<div class="what"><p><b>${n}.</b> ${nice(t.do)}</p>${Kit.speech ? `<button class="tool" type="button" data-do="hear" aria-label="Read test ${n} aloud">${icon('aloud')}</button>` : ''}</div><p class="soft"><b>You should see:</b> ${nice(t.see)}</p>${t.old ? passed(t.old) : ''}${NEEDS[t.needs] ? `<p class="soft small">${NEEDS[t.needs]}</p>` : ''}${m.s ? `<p class="state">${icon(STATE[m.s][0])}${STATE[m.s][1]}</p>` : ''}${m.said.map(([k, text]) => `<p class="small" data-private><b>${SAID[k]}:</b> ${esc(text)}</p>`).join('')}<div class="four" role="group" aria-label="How did it go?">${btn('good', 'Looks good')}${btn('issue', 'Issue')}${btn('changed', 'Steps changed')}${btn('note', 'Comment')}</div></li>`;
  }
  const left = (slug, v) => v.tests.filter(t => !mark(slug, v.version, t.id).s);
  function block(slug, v, i) {
    const next = steps[slug].versions[i + 1], tests = hide ? left(slug, v) : v.tests;
    return `<details name="version" data-v="${esc(v.version)}" ${v.version === shown ? 'open' : ''}><summary>Version ${esc(v.version)}<small>${progress(count(slug, [v]))}</small></summary><div class="in"><p class="soft">${[v.about, v.date && `From ${v.date}.`].filter(Boolean).map(esc).join(' ')}</p>${v.none ? `<p class="soft">Not something to try by hand: ${esc(v.none[0].toLowerCase() + v.none.slice(1))}</p>` : ''}<ol class="all">${tests.map(t => one(slug, v.version, t, v.tests.indexOf(t) + 1)).join('')}</ol>${Array.isArray(v.old) && !hide ? v.old.map(passed).join('') : ''}${hide && v.tests.length && !tests.length ? '<p>You tried everything here.</p>' : ''}${next ? `<button class="btn" type="button" data-do="next" data-v="${esc(next.version)}">Next: version ${esc(next.version)}</button>` : '<p><b>That’s the newest version here. Thank you for testing!</b></p>'}</div></details>`;
  }
  const newest = slug => steps[slug].versions.at(-1).version;
  const behind = slug => (live[slug] && Kit.newer(live[slug], newest(slug)) ? `The steps go up to version ${newest(slug)}, so the newest ones aren’t here yet. ` : '');
  // The bar that stays at the top: the app and its version, how far you are, and four buttons
  const tool = (act, pic, name) => `<button class="tool" type="button" data-do="${act}" aria-label="${name}">${icon(pic)}</button>`;
  const bar = slug => `<div class="bar2" id="top"><div class="row1"><h2 tabindex="-1">${esc(nameOf(slug))}</h2><span id="live">Version ${esc(live[slug] || newest(slug))}</span></div>
    <div class="row2"><p id="sum">${sum(slug)}</p><label class="hide"><input type="checkbox" id="hide" ${hide ? 'checked' : ''}>Hide what I’ve tried</label><span class="tools">${tool('how', 'help', 'Testing help')}<a class="tool" href="/${esc(slug)}/" target="_blank" rel="noopener" aria-label="Open ${esc(nameOf(slug))}"><img src="/${esc(slug)}/icon-192.png" alt="" width="34" height="34"></a>${tool('send', 'share', 'Share these steps')}${tool('pickapp', 'apps', 'Pick another app')}</span></div>
    ${folded ? '' : `<div class="tip"><p id="tip">${tip(slug)}</p><button class="tool" type="button" data-do="fold" aria-label="Close this note">${icon('x')}</button></div>`}</div>`;
  const sum = slug => { const c = count(slug); return `<b>${c.tried}/${c.of}</b> Tests`; };
  const tip = slug => `<b>Before you start:</b> ${apps.find(a => a.slug === slug).family ? 'this app has our family’s real records. Take out anything you add for a test, and don’t approve or pay something made up.' : 'if you already use this app, save a backup first. Use made-up names and things for the tests.'} The app’s Help shows which version you have. Update to the latest version for testing. ${esc(behind(slug))}`;
  function app(slug) {
    if (!steps[slug]) return `<h2 tabindex="-1">${esc(nameOf(slug))}</h2><p>The steps couldn’t be loaded. Check your signal, then open this page again.</p><p><button class="btn second" type="button" data-do="apps">Pick another app</button></p>`;
    return `${bar(slug)}<div class="vers">${steps[slug].versions.map((v, i) => block(slug, v, i)).join('')}</div><div class="end"><button class="btn" type="button" data-do="results">Send my results</button><button class="btn second" type="button" data-do="clear">Clear my marks for this app</button></div>`;
  }
  // What opens below the bar has to start under it, not behind it
  const measure = () => {
    const top = $('#top'), tall = top ? top.getBoundingClientRect().height : 0, stuck = tall > 0 && tall < innerHeight * .45; // very large words on a small screen: the bar would leave no room for the tests
    top?.classList.toggle('loose', !stuck); document.documentElement.style.scrollPaddingTop = stuck ? `${Math.ceil(tall) + 8}px` : '';
  };
  addEventListener('resize', measure); new MutationObserver(measure).observe(document.documentElement, { attributeFilter: ['data-text'] });
  function draw(focus = true) {
    document.documentElement.dataset.view = at && steps[at] ? 'app' : 'list'; list.innerHTML = at ? app(at) : first(); measure(); list.dispatchEvent(new Event('moved')); document.title = `${at ? `${nameOf(at)}: w` : 'W'}hat to test`;
    for (const d of list.querySelectorAll('details')) d.addEventListener('toggle', () => { if (d.open) shown = d.dataset.v; else if (shown === d.dataset.v) shown = ''; });
    if (focus) { const h = $('h2', list); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start' }); }
  }
  /* ---------- What an app says about itself. Its files are read as text, and never run ---------- */
  const getText = async url => { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(String(r.status)); return r.text(); };
  async function askApp(slug) {
    try {
      const text = await getText(`/${slug}/version.js`), v = /\bversion:\s*'([\d.]+)'/.exec(text); if (!v) return '';
      names[slug] = /\bid:\s*'([a-z0-9-]+)'/.exec(text)?.[1] || names[slug]; live[slug] = v[1]; lasting[slug] = !/\blastingNumber:\s*false\b/.test(text); return text;
    } catch { return ''; } // the steps work without it
  }
  async function getSteps({ slug, testing }) {
    if (!testing) return JSON.parse(await getText(`steps/${slug}.json`));
    const [checks, about] = await Promise.all([getText(`/${slug}/checks.js`), askApp(slug)]), notes = new Map();
    for (const [, version, date, main = ''] of about.matchAll(/\{\s*version:\s*'([\d.]+)',\s*date:\s*'([^'\\]*)'(?:,\s*main:\s*'((?:[^'\\]|\\.)*)')?/g)) notes.set(version, { date, about: main.replace(/\\(.)/g, '$1') });
    return { versions: readChecks(checks).map(([version, rows]) => ({ version, date: '', about: '', ...notes.get(version), tests: rows.filter(r => r.length >= 3).map(([id, what, see]) => ({ id, do: what, see })) })).filter(v => v.tests.length).reverse() };
  }
  async function go(slug, focus = true) {
    at = slug; shown = slug && steps[slug] ? (steps[slug].versions.find(v => left(slug, v).length) || steps[slug].versions.at(-1)).version : ''; draw(focus);
    if (slug && !live[slug]) { await askApp(slug); if (at === slug && $('#live') && live[slug]) { $('#live').textContent = `Version ${live[slug]}`; if ($('#tip')) $('#tip').innerHTML = tip(slug); measure(); } }
  }
  const find = button => { const { v, i } = button.dataset, version = steps[at].versions.find(x => x.version === v); return { v, version, t: version.tests.find(x => x.id === i) }; };
  // Changes one test in place, so the page never jumps
  function again(v, id, act) {
    const version = steps[at].versions.find(x => x.version === v), t = version.tests.find(x => x.id === id), el = list.querySelector(`[data-key="${CSS.escape(`${v}/${id}`)}"]`); if (!el) return;
    el.outerHTML = one(at, v, t, version.tests.indexOf(t) + 1); $(`details[data-v="${v}"] small`, list).textContent = progress(count(at, [version])); $('#sum').innerHTML = sum(at);
    if (act) list.querySelector(`[data-key="${CSS.escape(`${v}/${id}`)}"] [data-do=${act}]`).focus({ preventScroll: true });
  }

  /* ---------- What the buttons do ---------- */
  ACTIONS.pickapp = () => { open('Pick an app', everyApp(), 'Close'); allSafe(); };
  ACTIONS.fold = () => { folded = true; $('.tip', list).remove(); measure(); $('[data-do=how]', list).focus({ preventScroll: true }); };
  ACTIONS.how = () => {
    open('Testing help', `<p>${at ? tip(at) : ''}</p><ul class="helps"><li><b>On a laptop and a phone:</b> keep this page open on one, and the app on the other.</li><li><b>Looks good:</b> it works as it says. This stays on this device.</li><li><b>Issue:</b> something went wrong. Say what happened, and it’s sent to us.</li><li><b>Steps changed:</b> the app is fine, but it doesn’t work that way anymore.</li><li><b>Comment:</b> anything else you noticed.</li><li><b>Superseded:</b> a later version changed this. The button goes there.</li></ul><p>The buttons at the top open the app, share these steps and list the other apps. The letter A beside a test reads it aloud.</p><p>When you stop, tap <b>Send my results</b> at the end, so we know how far you got.</p>`, 'Back to the tests'); allSafe();
  };
  // Reads one test: who it's for, what to do, what should happen, and what a later version changed
  ACTIONS.hear = button => { const was = button.getAttribute('aria-pressed') === 'true'; Kit.hush(); for (const b of list.querySelectorAll('[data-do=hear][aria-pressed]')) b.removeAttribute('aria-pressed'); if (was) return; button.setAttribute('aria-pressed', 'true'); const started = Kit.speak([...button.closest('.one').querySelectorAll('p:not(.state, [data-private])')].map(p => p.textContent.trim()).join(' '), () => button.removeAttribute('aria-pressed')); if (!started) { button.removeAttribute('aria-pressed'); toast('This device has no voice of its own to read with.'); } };
  ACTIONS.app = button => { Kit.close(); go(button.dataset.app); Back.need(depth()); };
  ACTIONS.apps = () => go('');
  ACTIONS.next = button => { const d = $(`details[data-v="${CSS.escape(button.dataset.v)}"]`, list); if (!d) return; d.open = true; shown = button.dataset.v; const s = $('summary', d); s.focus({ preventScroll: true }); requestAnimationFrame(() => s.scrollIntoView({ block: 'start' })); };
  ACTIONS.good = button => { const { v, t } = find(button), m = mark(at, v, t.id), off = m.s === 'good'; if (keep(at, v, t.id, { ...m, s: off ? '' : 'good' })) { again(v, t.id, 'good'); say(off ? 'Not tried yet' : 'Marked good'); } };
  ACTIONS.issue = button => write('issue', button);
  ACTIONS.changed = button => { const { v, t } = find(button), m = mark(at, v, t.id); if (m.s !== 'changed') { write('changed', button); return; } if (keep(at, v, t.id, { ...m, s: '' })) { again(v, t.id, 'changed'); say('Not tried yet'); } };
  ACTIONS.note = button => write('comment', button);

  // Puts a message in line under the app it is about, and says how it ended. Some apps promise that feedback has no number that stays the same.
  // So a message gets a new number each time, unless the app was asked and allows a lasting one.
  async function post(slug, kind, comment, about, kept) {
    if ((store.get('outbox') || []).length >= FULL) return 'Many messages are still waiting for a signal. Try again when you’re online.';
    if (!Kit.queue({ app: names[slug] || slug, version: live[slug] || newest(slug), kind, comment: comment.slice(0, 1000), ...(lasting[slug] ? {} : { phone: Kit.newId() }) })) return Kit.CANT_SAVE;
    Working.show(about); const waiting = await Kit.sendBox(); kept(); Working.done(waiting ? 'Saved. It will be sent later, by itself.' : 'Sent. Thank you for testing!'); return '';
  }
  function write(what, button) {
    const f = FORMS[what], { v, t } = find(button), slug = at, act = button.dataset.do;
    open(f.title, `<form id="word"><p class="soft">${esc(nameOf(slug))}, version ${esc(v)}</p><p>${nice(t.do)}</p><label class="field">${f.ask}<textarea name="said" rows="4" maxlength="500" placeholder="${f.hint}"></textarea></label><p class="err" role="alert"></p><button class="btn main" type="submit">${f.button}</button><p class="soft small">Sends this test, your words, and the app’s name and version. Please leave out names and anything private.</p></form>`, 'Back to the tests');
    const form = $('#word'), box = form.elements.said, problem = $('.err', form); let sent = false; whenClosed(() => { if (!sent) list.querySelector(`[data-key="${CSS.escape(`${v}/${t.id}`)}"] [data-do=${act}]`)?.focus({ preventScroll: true }); });
    form.addEventListener('submit', async event => {
      event.preventDefault(); if (sent) return; const said = box.value.trim().slice(0, 500); if (!said && f.empty) { problem.textContent = f.empty; box.focus(); return; }
      sent = true; const wrong = await post(slug, f.kind, `Test for version ${v}: ${plain(t.do)}\n${f.tag}${said ? `: ${said}` : '.'}`, 'Sending…', () => {
        const m = mark(slug, v, t.id); keep(slug, v, t.id, { s: what === 'comment' ? m.s : what, said: said ? [...m.said, [what, said.slice(0, 200)]].slice(-5) : m.said }); Kit.close(); again(v, t.id, act);
      }); if (wrong) { sent = false; problem.textContent = wrong; }
    });
  }
  ACTIONS.results = () => {
    const slug = at, c = count(slug); if (!c.tried) { toast('Try at least one test first.'); return; }
    const todo = steps[slug].versions.map(v => [v.version, left(slug, v).length]).filter(x => x[1]).map(([v, n]) => `${v} (${n})`).join(', ');
    const text = `Test results: ${c.tried} of ${c.of} tried. Looks good: ${c.good}. Issues: ${c.issue}. Steps changed: ${c.changed}.${todo ? ` Not tried, by version: ${todo}.` : ''}`;
    open('Send my results', `<p>This tells us how far you got. Issues and comments were already sent.</p><p><b>${esc(text)}</b></p><p class="err" role="alert"></p><button class="btn main" type="button" id="sendit">Send</button><p class="soft small">Sends these words, and the app’s name and version. No name or email.</p>`, 'Back to the tests');
    $('#sendit').onclick = async e => { e.target.disabled = true; const wrong = await post(slug, 'Comment', text, 'Sending…', () => Kit.close()); if (wrong) { e.target.disabled = false; $('.err', sheet).textContent = wrong; } };
  };
  ACTIONS.clear = () => Kit.ask('Clear your marks?', `This takes off every mark and comment you made for ${nameOf(at)} on this device. What you already sent stays sent.`, 'Clear them', () => { const now = all(); delete now[at]; if (store.set('tests', now)) { go(at); toast('Your marks are cleared.'); } else toast(Kit.CANT_SAVE); }, { danger: true });
  ACTIONS.send = async () => {
    const url = `${location.origin}${location.pathname}?app=${encodeURIComponent(at)}`;
    if (navigator.share) { try { await navigator.share({ title: document.title, text: `What to test in ${nameOf(at)}.`, url }); } catch { /* closed */ } return; }
    try { await navigator.clipboard.writeText(url); toast('Link copied.'); } catch { open('The link', `<p>${esc(url)}</p>`); }
  };
  list.addEventListener('change', e => { if (e.target.id === 'hide') { hide = e.target.checked; draw(false); $('#hide').focus({ preventScroll: true }); } });

  /* ---------- Feedback, the phone's Back button, and the start ---------- */
  APP.context = () => { const d = document.documentElement.dataset; return `Screen: What to test${at ? `, ${nameOf(at)}` : ''}. Light or dark: ${Kit.MODES[d.mode]}. Text: ${Kit.TEXTS[d.text]}.${d.contrast === 'high' ? ' High contrast.' : ''}`; };
  APP.careful = 'This is about the page with things to test. For a test, use its own buttons.';
  const ease = $('#ease');
  Back.start({ depth, back() { if (!$('#reading').hidden) { ease.click(); ease.focus(); return true; } if (at) { go(''); return true; } return false; } });
  ease.addEventListener('click', () => Back.need(depth()));
  (async () => {
    list.innerHTML = '<h2 tabindex="-1">Getting the steps…</h2>';
    await Promise.all(apps.map(async a => { try { const got = await getSteps(a); if (Array.isArray(got?.versions) && got.versions.length) steps[a.slug] = got; } catch { /* said on the page */ } }));
    const want = new URLSearchParams(location.search).get('app'); go(apps.some(a => a.slug === want) ? want : '', false);
    fixWaiting(); Kit.sendBox();
  })();
}
