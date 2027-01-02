'use strict';
/* What to test: small things to try in each app, for every version, oldest first. The steps are in steps/, one file for each app.
   An app that is still in testing keeps its own list, in its checks.js. reader.js reads it from there.
   Answers are kept on this device, as app-list.tests, and sent when someone taps a button that says so. They go to App Feedback under the app they are about,
   with a random number used only for testing. So several answers can be seen as one tester's, in every app. */
{
  const { esc, store, icon, ACTIONS, open, whenClosed, allSafe, say, toast } = Kit, $ = (q, from = document) => from.querySelector(q), list = $('#list');
  // The way to Help in each app, because it isn't the same everywhere. Help starts with the version. Checked in the real apps with npm run check:steps
  const TOP = 'Tap the <b>question mark</b> at the top of the screen.', SIGN = 'Sign in first, if it asks. Then tap the <b>question mark</b> at the top of the screen.', PAUSED = 'On the first screen, tap <b>Help</b>. During a game, tap the <b>question mark</b> at the top.';
  const HELP = {
    'food-roulette': TOP, 'fun-roulette': TOP, 'needs-list': TOP, 'family-chore-assignments': TOP, 'sb-timeline-mileage': TOP, '3d-print-requests': TOP, 'jam-jar-tumble': TOP, 'post10-bingo': TOP, 'aj-math-path': TOP, 'eight-tile-huzzah': TOP,
    'huzzah-sudoku': PAUSED, 'stardust-2048': PAUSED,
    'my-happy-pet': 'Tap the <b>pause button</b>, the two bars near the top right. Then tap <b>Help</b>. If you’re still choosing a pet, tap the <b>question mark</b> instead.',
    'vroom-the-vacuum': 'On the first screen, tap <b>Help</b>. While you’re cleaning, tap <b>Rooms</b>, then <b>Help</b>.',
    'nd-life': 'If it says welcome, tap <b>Go straight to the street</b>. On the street, tap the <b>question mark</b> at the top.',
    'one-in-twelve': 'On the first screen, tap the <b>question mark</b> at the top. During a game, tap <b>Pause</b>, then <b>How to play</b>.'
  };
  // Our family's own apps, here only while they're being tested. Jim asked for it on January 2, 2027. To take one off: delete its line here, its file in steps/, and its name in VISITING in scripts/check-list.js.
  const FAMILY = [
    { slug: 'chore-pay', name: 'Chore Pay', family: true, help: SIGN },
    { slug: 'print-list', name: 'Print List', family: true, help: SIGN }
  ];
  const apps = [...APPS, ...FAMILY], steps = {}, live = {}, CHUNK = 100, names = { ...APP.names }; // live: the version people get today, read from the app itself
  // names: what an app calls itself in feedback, when that isn't its address. The known ones are in version.js, and askApp() reads it from the app too
  const GROUPS = [['Ready to use', a => !a.testing && !a.family, ''], ['Early in development', a => a.testing, 'These change often. Their tests come straight from each app, so they’re always the newest.'], ['Only for our family, for now', a => a.family, 'You need your own sign-in to open these.']];
  const WHO = { parent: 'For the parent', child: 'For a child', owner: 'For whoever runs the printers', client: 'For someone asking for a print' };
  const NEEDS = { camera: 'Needs a camera and a food package.', phones: 'Needs two phones.', voice: 'Needs a device with a voice, and its sound turned up.' };
  const SAID = { issue: 'You reported', changed: 'You said the steps changed', comment: 'Your comment' }, STATE = { good: ['tick', 'Looks good'], issue: ['flag', 'Issue reported'], changed: ['walk', 'Steps changed'] };
  const FORMS = {
    issue: { title: 'Report an issue', ask: 'What happened?', hint: 'What you saw, and what you expected', button: 'Send the issue', empty: 'Write a few words about what happened.' },
    changed: { title: 'The steps have changed', ask: 'What is different now? You can leave this empty.', hint: 'Such as a button with another name', button: 'Send' },
    comment: { title: 'Add a comment', ask: 'Your comment', hint: 'Anything you noticed, liked or didn’t', button: 'Send the comment', empty: 'Write a few words first.' }
  };
  APP.icons = { x: 'M6 6l12 12M18 6L6 18' };
  let at = '', shown = '', hide = false, folded = false;
  const nice = text => esc(text).replace(/&lt;(\/?)b&gt;/g, '<$1b>'), plain = text => String(text ?? '').replace(/<\/?b>/g, ''); // bold is the only look a step can have
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  /* ---------- Marks ---------- */
  const DEVICES = ['Android phone', 'iPhone or iPad', 'Computer'], number = v => (typeof v === 'string' && /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v) ? v : '');
  const isMap = x => !!x && typeof x === 'object' && !Array.isArray(x), all = () => { const m = store.get('tests'); return isMap(m) ? m : {}; }, marksOf = slug => { const m = all()[slug]; return isMap(m) ? m : {}; };
  // ver is the version the tester had, and on what they had it on, when they answered.
  // One answer: s is good, issue, changed or nothing. said is what they wrote: [kind, words, its own number, 1 once it was sent]. sent is true once all of it has arrived
  const read = m => (isMap(m) ? { s: Object.hasOwn(STATE, m.s) ? m.s : '', said: Array.isArray(m.said) ? m.said.filter(x => Array.isArray(x) && Object.hasOwn(SAID, x[0])) : [], sent: m.sent === true, ver: number(m.ver), on: DEVICES.includes(m.on) ? m.on : '' } : { s: '', said: [], sent: true, ver: '', on: '' });
  const mark = (slug, v, id) => read(marksOf(slug)[`${v}/${id}`]);
  function keep(slug, v, id, m) { if (store.set('tests', { ...all(), [slug]: { ...marksOf(slug), [`${v}/${id}`]: { s: m.s, said: m.said, ver: using(slug)?.v || '', on: device(), sent: false } } })) return true; toast(Kit.CANT_SAVE); return false; }
  // The answers that haven't arrived yet, in the order of the tests
  const unsent = slug => (steps[slug]?.versions || []).flatMap(v => v.tests.map(t => ({ v: v.version, t, m: mark(slug, v.version, t.id) })).filter(x => !x.m.sent));
  const device = () => (DEVICES.includes(store.get('device')) ? store.get('device') : '');
  // What the tester says their app's Help shows. v is that version, now the newest one on that day, and on what they were testing on. This page can't see it by itself: the app may be on another device, or not updated yet
  const latest = slug => live[slug] || newest(slug), using = slug => { const all = store.get('using'), u = isMap(all) ? all[slug] : null; return isMap(u) && number(u.v) && (!u.on || u.on === device()) ? { v: u.v, now: number(u.now) } : null; }; // said about another device: it doesn't count here
  const skipped = new Set(), mustAsk = slug => { const u = using(slug); return !u || (Kit.newer(latest(slug), u.now) && Kit.newer(latest(slug), u.v)); };
  const testerId = () => { let id = store.get('tester'); if (typeof id !== 'string' || !/^[\w-]{8,40}$/.test(id)) store.set('tester', id = Kit.newId()); return id; }, tester = () => testerId().replace(/-/g, '').slice(0, 5).toUpperCase(); // the Sheet shows the same five

  // Sends every answer for one app that hasn't arrived. Gives back how many are still waiting. Sending one twice does no harm: the newest answer replaces the one before.
  let sending = Promise.resolve();
  const sendAnswers = slug => (sending = sending.then(async () => {
    for (let waiting = unsent(slug); waiting.length; waiting = unsent(slug)) {
      const had = m => [m.ver || using(slug)?.v || 'Not said', m.on || device() || 'Not said'], [version, on] = had(waiting[0].m), some = waiting.filter(({ m }) => had(m).join() === `${version},${on}`).slice(0, CHUNK); // one message is about one version on one kind of device
      try {
        const marks = some.map(({ v, t, m }) => ({ v, i: t.id, label: plain(t.do).slice(0, 200), s: m.s, said: m.said.filter(x => x[2] && !x[3]).map(([kind, text, id]) => ({ kind, text, id })) }));
        const answer = await fetch(APP.inbox, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ app: names[slug] || slug, act: 'tests', phone: testerId(), device: on, version, marks }), signal: AbortSignal.timeout(30000) });
        const reply = await answer.json(); if (reply.ok !== true || !('saved' in reply)) return waiting.length;
      } catch { return waiting.length; } // no signal: they stay here
      const mine = { ...marksOf(slug) };
      for (const { v, t, m } of some) { const key = `${v}/${t.id}`, now = read(mine[key]); if (JSON.stringify(now) !== JSON.stringify(m)) continue; if (m.s || m.said.length) mine[key] = { ...mine[key], said: m.said.map(([k, text, id]) => [k, text, id, 1]), sent: true }; else delete mine[key]; } // changed meanwhile: it goes again
      if (!store.set('tests', { ...all(), [slug]: mine })) return unsent(slug).length;
    }
    return 0;
  }).catch(() => unsent(slug).length));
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
    return `<li class="one${m.s ? ` is-${m.s}` : ''}" data-key="${esc(v)}/${esc(t.id)}">${Object.hasOwn(WHO, t.who ?? '') ? `<p class="who">${WHO[t.who]}</p>` : ''}<div class="what"><p><b>${n}.</b> ${nice(t.do)}</p>${Kit.speech ? `<button class="tool" type="button" data-do="hear" aria-label="Read test ${n} aloud">${icon('aloud')}</button>` : ''}</div><p class="soft"><b>You should see:</b> ${nice(t.see)}</p>${t.old ? passed(t.old) : ''}${NEEDS[t.needs] ? `<p class="soft small">${NEEDS[t.needs]}</p>` : ''}${m.s ? `<p class="state">${icon(STATE[m.s][0])}${STATE[m.s][1]}</p>` : ''}${m.said.filter(x => x[1]).map(([k, text]) => `<p class="small" data-private><b>${SAID[k]}:</b> ${esc(text)}</p>`).join('')}<div class="four" role="group" aria-label="How did it go?">${btn('issue', 'Issue')}${btn('note', 'Comment')}${btn('changed', 'Steps changed')}${btn('good', 'Looks good')}</div></li>`;
  }
  const left = (slug, v) => v.tests.filter(t => !mark(slug, v.version, t.id).s);
  const nextText = (slug, v) => `${unsent(slug).length ? 'Send and go to' : 'Next:'} version ${esc(v)}`;
  const waitingText = slug => { const n = unsent(slug).length; return n ? `<p><b>${plural(n, 'answer')} not sent yet.</b></p><button class="btn second" type="button" data-do="sendnow">Send now</button>` : ''; };
  function block(slug, v, i) {
    const next = steps[slug].versions[i + 1], tests = hide ? left(slug, v) : v.tests;
    return `<details name="version" data-v="${esc(v.version)}" ${v.version === shown ? 'open' : ''}><summary>Version ${esc(v.version)}<small>${progress(count(slug, [v]))}</small></summary><div class="in"><p class="soft">${[v.about, v.date && `From ${v.date}.`].filter(Boolean).map(esc).join(' ')}</p>${v.none ? `<p class="soft">Not something to try by hand: ${esc(v.none[0].toLowerCase() + v.none.slice(1))}</p>` : ''}<ol class="all">${tests.map(t => one(slug, v.version, t, v.tests.indexOf(t) + 1)).join('')}</ol>${Array.isArray(v.old) && !hide ? v.old.map(passed).join('') : ''}${hide && v.tests.length && !tests.length ? '<p>You tried everything here.</p>' : ''}${next ? `<button class="btn" type="button" data-do="sendnext" data-v="${esc(next.version)}">${nextText(slug, next.version)}</button>` : `<p><b>That’s the newest version here. Thank you for testing!</b></p>`}</div></details>`;
  }
  const newest = slug => steps[slug].versions.at(-1).version;
  const behind = slug => (live[slug] && Kit.newer(live[slug], newest(slug)) ? `The steps go up to version ${newest(slug)}, so the newest ones aren’t here yet. ` : '');
  // The bar that stays at the top: the app and its version, how far you are, and four buttons
  const tool = (act, pic, name) => `<button class="tool" type="button" data-do="${act}" aria-label="${name}">${icon(pic)}</button>`;
  const bar = slug => `<div class="bar2" id="top"><div class="row1"><h2 tabindex="-1">${esc(nameOf(slug))}</h2><button id="live" type="button" data-do="version">${have(slug)}</button></div>
    <div class="row2"><p id="sum">${sum(slug)}</p><label class="hide"><input type="checkbox" id="hide" ${hide ? 'checked' : ''}>Hide what I’ve tried</label><span class="tools">${tool('how', 'help', 'Testing help')}<a class="tool" href="/${esc(slug)}/" target="_blank" rel="noopener" aria-label="Open ${esc(nameOf(slug))}"><img src="/${esc(slug)}/icon-192.png" alt="" width="34" height="34"></a>${tool('send', 'share', 'Share these steps')}${tool('pickapp', 'apps', 'Pick another app')}</span></div>
    ${folded ? '' : `<div class="tip"><p id="tip">${tip(slug)}</p><button class="tool" type="button" data-do="fold" aria-label="Close this note">${icon('x')}</button></div>`}</div>`;
  // The version the tester has, or the newest one until they say
  const have = slug => { const u = using(slug), top = latest(slug); return !u || mustAsk(slug) ? `Version ${esc(top)}. <u>Which one do you have?</u>` : `<u>Testing ${esc(u.v)}${device() ? ` on ${esc(device())}` : ''}</u>${Kit.newer(top, u.v) ? `. ${esc(top)} is out` : ''}`; };
  const sum = slug => { const c = count(slug); return `<b>${c.tried}/${c.of}</b> Tests`; };
  const tip = slug => `<b>Before you start:</b> ${apps.find(a => a.slug === slug).family ? 'this app has our family’s real records. Take out anything you add for a test, and don’t approve or pay something made up.' : 'if you already use this app, save a backup first. Use made-up names and things for the tests.'} Update to the latest version for testing. ${esc(behind(slug))}`;
  function app(slug) {
    if (!steps[slug]) return `<h2 tabindex="-1">${esc(nameOf(slug))}</h2><p>The steps couldn’t be loaded. Check your signal, then open this page again.</p><p><button class="btn second" type="button" data-do="apps">Pick another app</button></p>`;
    return `${bar(slug)}<div class="waits">${waitingText(slug)}</div><div class="vers">${steps[slug].versions.map((v, i) => block(slug, v, i)).join('')}</div><div class="waits">${waitingText(slug)}</div><div class="end"><button class="btn second" type="button" data-do="clear">Clear my answers for this app</button></div>`;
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
      names[slug] = /\bid:\s*'([a-z0-9-]+)'/.exec(text)?.[1] || names[slug]; live[slug] = v[1]; return text;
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
    if (slug && !live[slug]) { await askApp(slug); if (at === slug && $('#live') && live[slug]) { $('#live').innerHTML = have(slug); if ($('#tip')) $('#tip').innerHTML = tip(slug); measure(); } }
  }
  const find = button => { const { v, i } = button.dataset, version = steps[at].versions.find(x => x.version === v); return { v, version, t: version.tests.find(x => x.id === i) }; };
  // Everything on the screen that says whether something still has to be sent
  function tell() { if (!at || !steps[at]) return; for (const b of list.querySelectorAll('[data-do=sendnext]')) b.textContent = nextText(at, b.dataset.v); const [top, end] = list.querySelectorAll('.waits'); end.innerHTML = waitingText(at); if (top.innerHTML) top.innerHTML = waitingText(at); } // the one at the top never appears while someone is busy, because it would push the tests down
  // Changes one test in place, so the page never jumps
  function again(v, id, act) {
    const version = steps[at].versions.find(x => x.version === v), t = version.tests.find(x => x.id === id), el = list.querySelector(`[data-key="${CSS.escape(`${v}/${id}`)}"]`); if (!el) return;
    el.outerHTML = one(at, v, t, version.tests.indexOf(t) + 1); $(`details[data-v="${v}"] small`, list).textContent = progress(count(at, [version])); $('#sum').innerHTML = sum(at); tell();
    if (act) list.querySelector(`[data-key="${CSS.escape(`${v}/${id}`)}"] [data-do=${act}]`).focus({ preventScroll: true });
  }

  /* ---------- What the buttons do ---------- */
  ACTIONS.pickapp = () => { open('Pick an app', everyApp(), 'Close'); allSafe(); };
  ACTIONS.fold = () => { folded = true; $('.tip', list).remove(); measure(); $('[data-do=how]', list).focus({ preventScroll: true }); };
  ACTIONS.how = () => {
    open('Testing help', `<p>${at ? tip(at) : ''}</p><ul class="helps"><li><b>On a laptop and a phone:</b> keep this page open on one, and the app on the other.</li><li><b>Issue:</b> something went wrong. Say what happened, and it’s sent right away.</li><li><b>Comment:</b> anything else you noticed. It’s sent right away too.</li><li><b>Steps changed:</b> the app is fine, but it doesn’t work that way anymore.</li><li><b>Looks good:</b> it works as it says. These are sent together, when you go to the next version or tap <b>Send now</b>.</li><li><b>Superseded:</b> a later version changed this. The button goes there.</li></ul><p>The buttons at the top open the app, share these steps and list the other apps. The letter A beside a test reads it aloud.</p><p><b>Your tester number is ${tester()}.</b> It’s random, and only for testing. We see it with your answers, in every app you test on this device. It’s never your name.</p>${at && steps[at] ? `<p><b>Where to find the version:</b> ${nice(helpIn(at))} It’s at the top of Help.</p><p><b>Your version:</b> ${using(at)?.v || 'not said yet'}.</p><button class="btn" type="button" data-do="version">Change your version</button>` : ''}<p><b>You’re testing on:</b> ${device() || 'not said yet'}.</p><button class="btn" type="button" data-do="device">Change what you’re testing on</button>`, 'Back to the tests'); allSafe();
  };
  // Reads one test: who it's for, what to do, what should happen, and what a later version changed
  ACTIONS.hear = button => { const was = button.getAttribute('aria-pressed') === 'true'; Kit.hush(); for (const b of list.querySelectorAll('[data-do=hear][aria-pressed]')) b.removeAttribute('aria-pressed'); if (was) return; button.setAttribute('aria-pressed', 'true'); const started = Kit.speak([...button.closest('.one').querySelectorAll('p:not(.state, [data-private])')].map(p => p.textContent.trim()).join(' '), () => button.removeAttribute('aria-pressed')); if (!started) { button.removeAttribute('aria-pressed'); toast('This device has no voice of its own to read with.'); } };
  ACTIONS.app = button => { const slug = button.dataset.app; Kit.close(); if (slug === at) return; const then = async () => { const ready = go(slug); Back.need(depth()); if (!device() && steps[slug]) ACTIONS.device(); else { await ready; askVersion(slug); } }; if (at) leaving(then); else then(); };
  ACTIONS.apps = () => go('');
  ACTIONS.next = button => openVersion(button.dataset.v);
  function openVersion(v) { const d = $(`details[data-v="${CSS.escape(v)}"]`, list); if (!d) return; d.open = true; shown = v; const s = $('summary', d); s.focus({ preventScroll: true }); requestAnimationFrame(() => s.scrollIntoView({ block: 'start' })); }
  // Asked once. The page can't tell by itself: it may be open on a laptop, with the app on a phone
  ACTIONS.device = () => {
    open('What are you testing on?', `<p>Pick where you have the app open. This page can be on something else. It helps us find out why something works for one person and not for another.</p>${DEVICES.map(d => `<button class="btn${d === device() ? ' main' : ''}" type="button" data-do="pickdevice" data-d="${d}" aria-pressed="${d === device()}">${d}</button>`).join('')}`, 'Not now'); allSafe();
  };
  ACTIONS.pickdevice = button => { if (!store.set('device', button.dataset.d)) { toast(Kit.CANT_SAVE); return; } say(`Testing on: ${button.dataset.d}`); if (at && steps[at] && mustAsk(at)) ACTIONS.version(); else Kit.close(); showHave(); };
  // Asked when an app is opened: once for each new version, and again when someone tests on something else
  function askVersion(slug) { if (at === slug && steps[slug] && mustAsk(slug) && !skipped.has(slug) && !document.querySelector('dialog[open]')) ACTIONS.version(); }
  const showHave = () => { const b = $('#live'); if (b) { b.innerHTML = have(at); measure(); } };
  const helpIn = slug => apps.find(a => a.slug === slug)?.help || (Object.hasOwn(HELP, slug) ? HELP[slug] : 'Open <b>Help</b>. It’s often a question mark at the top of the screen.');
  // The example is never the real newest number: then people could copy it without looking
  ACTIONS.version = () => {
    const slug = at, known = [latest(slug), ...steps[slug].versions.map(v => v.version)]; let odd = '';
    open('Which version do you have?', `<form id="ver" data-saved><p>Look in the app you’re testing${device() ? `, on your ${device() === 'Android phone' ? 'Android phone' : device() === 'Computer' ? 'computer' : 'iPhone or iPad'}` : ''}:</p><ol class="helps"><li>Open <b>${esc(nameOf(slug))}</b>.</li><li>${nice(helpIn(slug))}${helpIn(slug).includes('question mark') ? ` ${icon('help')}` : ''}</li><li>The version is at the top of Help, such as <b>Version 1.2.3</b>.</li></ol><label class="field">Type the version you see<input name="v" inputmode="decimal" autocomplete="off" maxlength="20" placeholder="Such as 1.2.3"></label><p class="err" role="alert"></p><button class="btn main" type="submit">Continue</button></form>`, 'Not now'); allSafe(); skipped.add(slug);
    const form = $('#ver'), box = form.elements.v, problem = $('.err', form); box.focus({ preventScroll: true });
    form.addEventListener('submit', event => {
      event.preventDefault(); const v = number(box.value.trim().replace(/^v(ersion)?\.?\s*/i, '').replace(/[\s,.]+/g, '.').replace(/\.$/, ''));
      if (!v) { problem.textContent = 'Type all three numbers, such as 1.2.3.'; box.focus(); return; }
      if (!known.includes(v) && odd !== v) { odd = v; problem.textContent = `We don’t know version ${v}. Look again, please. If that’s really what it says, tap Continue again.`; box.focus(); return; }
      if (Kit.newer(latest(slug), v)) update(slug, v); else keepVersion(slug, v);
    });
  };
  function keepVersion(slug, v) {
    const all = store.get('using'); if (!store.set('using', { ...(isMap(all) ? all : {}), [slug]: { v, now: latest(slug), on: device() } })) { toast(Kit.CANT_SAVE); return; }
    skipped.delete(slug); Kit.close(); showHave(); toast(`Thank you. Your answers will say version ${v}.`);
  }
  // Someone has an older version: how to update, or carry on with the one they have
  function update(slug, v) {
    open('A newer version is out', `<p>You have version <b>${esc(v)}</b>. The newest is <b>${esc(latest(slug))}</b>. Please update before you test:</p><ol class="helps"><li>Open <b>${esc(nameOf(slug))}</b>, with a signal.</li><li>When it says <b>Update ready</b>, tap <b>Update now</b>.</li><li>If it doesn’t say that, close the app completely. Then open it again.</li><li>Look in Help again.</li></ol><button class="btn main" type="button" data-do="version">I updated it</button><button class="btn" type="button" id="stay">Test with ${esc(v)} anyway</button>`, 'Not now'); allSafe();
    $('#stay').onclick = () => keepVersion(slug, v);
  }
  ACTIONS.good = button => { const { v, t } = find(button), m = mark(at, v, t.id), off = m.s === 'good'; if (keep(at, v, t.id, { ...m, s: off ? '' : 'good' })) { again(v, t.id, 'good'); say(off ? 'Not tried yet' : 'Marked good'); } };
  ACTIONS.issue = button => write('issue', button);
  ACTIONS.changed = button => { const { v, t } = find(button), m = mark(at, v, t.id); if (m.s !== 'changed') { write('changed', button); return; } if (keep(at, v, t.id, { ...m, s: '' })) { again(v, t.id, 'changed'); say('Not tried yet'); } };
  ACTIONS.note = button => write('comment', button);

  const SENT = 'Sent. Thank you for testing!', STAYS = 'That didn’t go through. Your answers are kept here. Try Send now again later.';
  ACTIONS.sendnow = async () => { const slug = at; Working.show('Sending your answers…'); const n = await sendAnswers(slug); tell(); if (n) Working.fail(STAYS); else Working.done(SENT); };
  ACTIONS.sendnext = async button => { const slug = at, { v } = button.dataset; if (unsent(slug).length) { Working.show('Sending your answers…'); const n = await sendAnswers(slug); tell(); if (n) { Working.fail(STAYS, () => openVersion(v)); return; } Working.done(SENT, () => openVersion(v)); return; } openVersion(v); };
  // Before someone goes somewhere else on this page: asks about answers that weren't sent. They're kept either way
  function leaving(then) {
    const slug = at, n = unsent(slug).length; if (!n) { then(); return; }
    open('Send your answers?', `<p>You have <b>${plural(n, 'answer')}</b> for ${esc(nameOf(slug))} that ${n === 1 ? 'hasn’t' : 'haven’t'} been sent. Send now?</p><p class="err" role="alert"></p><button class="btn main" type="button" id="yes">Send now</button><button class="btn" type="button" id="no">Leave without sending</button><p class="soft small">${n === 1 ? 'It stays' : 'They stay'} on this device either way.</p>`, 'Stay here'); allSafe();
    $('#no').onclick = () => { Kit.close(); then(); };
    $('#yes').onclick = async () => { Working.show('Sending your answers…'); const left = await sendAnswers(slug); tell(); if (left) { Working.fail(STAYS); return; } Kit.close(); Working.done(SENT, then); };
  }
  function write(what, button) {
    const f = FORMS[what], { v, t } = find(button), slug = at, act = button.dataset.do;
    open(f.title, `<form id="word"><p class="soft">${esc(nameOf(slug))}, version ${esc(v)}</p><p>${nice(t.do)}</p><label class="field">${f.ask}<textarea name="said" rows="4" maxlength="500" placeholder="${f.hint}"></textarea></label><p class="err" role="alert"></p><button class="btn main" type="submit">${f.button}</button><p class="soft small">Sends this test, your words, the app’s name and version, what you’re testing on and your tester number. Please leave out names and anything private.</p></form>`, 'Back to the tests');
    const form = $('#word'), box = form.elements.said, problem = $('.err', form); let sent = false; whenClosed(() => { if (!sent) list.querySelector(`[data-key="${CSS.escape(`${v}/${t.id}`)}"] [data-do=${act}]`)?.focus({ preventScroll: true }); });
    form.addEventListener('submit', async event => {
      event.preventDefault(); if (sent) return; const said = box.value.trim().slice(0, 500); if (!said && f.empty) { problem.textContent = f.empty; box.focus(); return; }
      const m = mark(slug, v, t.id); if (!keep(slug, v, t.id, { s: what === 'comment' ? m.s : what, said: said || what === 'changed' ? [...m.said, [what, said, Kit.newId()]].slice(-5) : m.said })) { problem.textContent = Kit.CANT_SAVE; return; }
      sent = true; Working.show('Sending…'); const n = await sendAnswers(slug); Kit.close(); again(v, t.id, act); if (n) Working.fail('Saved here, but not sent yet. Tap Send now when you have a signal.'); else Working.done(SENT);
    });
  }
  ACTIONS.clear = () => Kit.ask('Clear your answers?', `This takes off every answer you gave for ${nameOf(at)} on this device. What you already sent stays sent.`, 'Clear them', () => { const now = all(); delete now[at]; if (store.set('tests', now)) { go(at); toast('Your answers are cleared.'); } else toast(Kit.CANT_SAVE); }, { danger: true });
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
  Back.start({ depth, back() { if (!$('#reading').hidden) { ease.click(); ease.focus(); return true; } if (at) { leaving(() => go('')); Back.need(depth()); return true; } return false; } });
  // Another page of ours: our own question. Closing the page or going elsewhere: the browser asks in its own words, and some phones don't ask at all
  let free = false; $('.acts a').addEventListener('click', e => { if (!at || !unsent(at).length) return; e.preventDefault(); const to = e.currentTarget.href; leaving(() => { free = true; location.href = to; }); });
  addEventListener('beforeunload', e => { if (!free && apps.some(a => unsent(a.slug).length)) e.preventDefault(); });
  addEventListener('online', () => { if (at) tell(); });
  ease.addEventListener('click', () => Back.need(depth()));
  (async () => {
    list.innerHTML = '<h2 tabindex="-1">Getting the steps…</h2>';
    await Promise.all(apps.map(async a => { try { const got = await getSteps(a); if (Array.isArray(got?.versions) && got.versions.length) steps[a.slug] = got; } catch { /* said on the page */ } }));
    const want = new URLSearchParams(location.search).get('app'); // only compared: the words in the address never reach the page
    go(apps.find(a => a.slug === want)?.slug ?? '', false).then(() => { if (at && steps[at] && !device()) ACTIONS.device(); else askVersion(at); });
    fixWaiting(); Kit.sendBox();
  })();
}
