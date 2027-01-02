'use strict';
/* Checks the page and the list: every app's line is complete, no private app is on it, the security policy is strict,
   nothing secret or unsafe is here, and the shared files weren't changed. Run with: npm run check:list */
const path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto');
const { allFiles, read, exists, report } = require('./project.js');

// What the page downloads. The Refresh button has to ask for all of them again.
const SHIPPED = ['index.html', 'apps.js', 'version.js', 'app.js', 'reading.js', 'styles.css', 'kit.js', 'kit.css', 'working.js', 'working.css', 'back.js', 'back.css', 'snapshot.js', 'what-to-test.html', 'reader.js', 'testing.js', 'testing.css'];
const PAGES = ['index.html', 'what-to-test.html'];
const SHARED = ['kit.js', 'kit.css', 'working.js', 'working.css', 'back.js', 'back.css', 'snapshot.js']; // the same in every app, from PWA-Template
const PRIVATE = ['chore-pay', 'print-list', 'presence-billing']; // family and work apps. This page is public, so not even their names
// Jim asked for these two on What to test while his family tries them, on January 2, 2027. They may be named only there, and never on the list itself.
const VISITING = ['chore-pay', 'print-list'], mayName = (f, p) => VISITING.includes(p) && ['testing.js', `steps/${p}.json`].includes(f);
const GROUPS = ['Everyday help', 'Games', 'For young children'], FIELDS = ['slug', 'name', 'group', 'about', 'added', 'testing'];
// Only feedback may leave this website. The two addresses are one Google script: it answers from the second one. data: is for the small picture in the feedback form.
const POLICY = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' https://script.google.com https://script.googleusercontent.com; base-uri 'none'; form-action 'none'";
const SECRETS = [
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ['a GitHub token', /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})/], ['a Google key', /\b(AIza[0-9A-Za-z_-]{35}|GOCSPX-[0-9A-Za-z_-]{20,}|ya29\.[0-9A-Za-z_-]{20,})/],
  ['an Anthropic or OpenAI key', /\bsk-[A-Za-z0-9_-]{20,}/], ['an Amazon key', /\bAKIA[0-9A-Z]{16}\b/], ['the address of a private script', /script\.google\.com\/macros\/s\/[\w-]{20,}/], ['a password in code', /\b(password|passwd|secret|api_?key|access_?token)\s*[:=]\s*['"][^'"\s]{8,}['"]/i]
];

// Runs apps.js by itself, and returns its list.
function readList(root) { const box = {}; box.self = box; vm.createContext(box); vm.runInContext(read(root, 'apps.js'), box, { filename: 'apps.js' }); return JSON.parse(JSON.stringify(box.APPS ?? null)); }
const realDay = d => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;

// What is wrong with one list of tests. check-steps.js compares it with the app itself.
const NEEDS = ['camera', 'phones', 'voice'], WHO = ['parent', 'child', 'owner', 'client'], parts = v => v.split('.').map(Number), later = (a, b) => { const [x, y] = [parts(a), parts(b)], i = x.findIndex((n, k) => n !== y[k]); return i >= 0 && x[i] > y[i]; };
function stepProblems(root, f) {
  let data; try { data = JSON.parse(read(root, f)); } catch (error) { return [`it can’t be read: ${error.message}`]; }
  const out = [], versions = data.versions, words = t => typeof t === 'string' && t.trim().length > 4 && t.length <= 260 && !/[<>]/.test(t.replace(/<b>[^<>]+<\/b>/g, ''));
  if (`steps/${data.app}.json` !== f) out.push('"app" isn’t the name of the file'); if (!Array.isArray(versions) || !versions.length) return [...out, 'it has no versions'];
  const all = versions.map(v => v.version), noted = (v, o, where) => { if (!words(o?.what) || !all.includes(o.by) || !later(o.by, v.version)) out.push(`${where} says it was superseded, but not by a later version and how`); };
  versions.forEach((v, i) => {
    if (!/^\d+\.\d+\.\d+$/.test(v.version || '')) { out.push('a version has no number'); return; }
    if (i && !later(v.version, versions[i - 1].version)) out.push(`${v.version} isn’t after ${versions[i - 1].version}`); if (!Array.isArray(v.tests) || (!v.tests.length && !v.none)) out.push(`${v.version} has no tests, and doesn’t say why`);
    for (const o of v.old || []) noted(v, o, v.version);
    for (const t of v.tests || []) if (t.old) noted(v, t.old, `${v.version}/${t.id}`);
    const ids = (v.tests || []).map(t => t.id); if (new Set(ids).size !== ids.length || ids.some(id => !/^[a-z0-9-]+$/.test(id || ''))) out.push(`${v.version} has an id that is missing or used twice`);
    for (const t of v.tests || []) { if (!words(t.do) || !words(t.see)) out.push(`${v.version}/${t.id} has words that are missing, too long, or more than bold`); if (t.needs !== undefined && !NEEDS.includes(t.needs)) out.push(`${v.version}/${t.id} needs something the page doesn’t know`); if (t.who !== undefined && !WHO.includes(t.who)) out.push(`${v.version}/${t.id} is for someone the page doesn’t know`); }
  });
  return out;
}

function checkList(root) {
  const passed = [], problems = [], check = (good, text, why) => { if (good) passed.push(text); else problems.push(why ? `${text}: ${why}` : text); return !!good; };

  /* The list */
  let apps = null; try { apps = readList(root); } catch (error) { problems.push(`apps.js can’t be read: ${error.message}`); }
  if (check(Array.isArray(apps) && apps.length, 'apps.js has a list')) {
    const bad = f => apps.filter(a => !f(a)).map(a => a?.name || a?.slug || 'a line without a name').join(', '), every = (f, text) => check(!bad(f), text, bad(f));
    every(a => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.slug || ''), 'Every app has the name of its repository, in small letters'); every(a => a.name?.trim() && a.name.length <= 40, 'Every app has a name'); every(a => a.about?.trim().endsWith('.') && a.about.length <= 260, 'Every app has a short description'); every(a => GROUPS.includes(a.group), `Every app is in a group: ${GROUPS.join(', ')}`);
    every(a => a.added === undefined || realDay(a.added), 'Every "added" is a real day, as year-month-day'); every(a => a.testing === undefined || a.testing === true, '"testing" is true or left out'); every(a => Object.keys(a).every(k => FIELDS.includes(k)), `No line has a part the page doesn’t know. Known: ${FIELDS.join(', ')}`);
    check(new Set(apps.map(a => a.slug)).size === apps.length && new Set(apps.map(a => String(a.name).toLowerCase())).size === apps.length, 'No app is listed twice');
  }
  const lists = allFiles(root).filter(f => f.startsWith('steps/')), named = [...SHIPPED, ...lists].filter(f => exists(root, f) && PRIVATE.some(p => !mayName(f, p) && (read(root, f).toLowerCase().includes(p) || read(root, f).toLowerCase().includes(p.replaceAll('-', ' '))))); check(!named.length, 'No private app is named where it shouldn’t be', named.join(', '));

  /* The page */
  const gone = SHIPPED.filter(f => !exists(root, f)); if (!check(!gone.length, 'Every file of the page is here', gone.join(', '))) return { passed, problems };
  const code = SHIPPED.filter(f => f.endsWith('.js'));
  for (const page of PAGES) {
    const html = read(root, page), meta = n => new RegExp(`<meta\\s+(?:name|property|http-equiv)="${n}"\\s+content="([^"]*)"`).exec(html)?.[1];
    check(meta('Content-Security-Policy') === POLICY, `${page}: The security policy is the strict one`, 'only this website’s own files are allowed');
    check(!/<script(?![^>]*\ssrc=)[^>]*>\s*\S/i.test(html) && !/<style\b/i.test(html) && !/\s(on\w+|style)\s*=\s*["']/i.test(html), `${page}: The page has no code or styles written inside it`);
    check(/<html lang="en">/.test(html), `${page}: The page says its language`); check(/width=device-width/.test(meta('viewport') || '') && !/user-scalable\s*=\s*(no|0)|maximum-scale/.test(meta('viewport') || ''), `${page}: The page fits a phone, and people can zoom in`);
    for (const n of ['description', 'theme-color', 'og:title', 'og:image']) check(meta(n), `${page} has ${n}`);
    const used = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m => m[1]).filter(a => !/^https:/.test(a)), lost = used.filter(a => a.startsWith('/') || (a !== './' && !exists(root, a))); check(!lost.length, `${page}: Every file the page asks for exists, with an address that works in a folder`, lost.join(', '));
  }
  const again = /Promise\.all\(\[([^\]]*)\]\.map/.exec(read(root, 'app.js'))?.[1] ?? '', left = SHIPPED.filter(f => !again.includes(f === 'index.html' ? "'./'" : `'${f}'`)); check(!left.length, 'Refresh gets every file again', left.join(', '));

  /* The things to test: one file in steps/ for each app that isn't in testing */
  const wanted = (Array.isArray(apps) ? apps : []).filter(a => !a.testing).map(a => a.slug).concat(VISITING.filter(p => read(root, 'testing.js').includes(`'${p}'`))), bare = wanted.filter(w => !lists.includes(`steps/${w}.json`)), extra = lists.filter(f => !wanted.includes(f.replace(/^steps\/|\.json$/g, '')));
  check(!extra.length, 'Every list of tests belongs to an app that isn’t in testing', extra.join(', ')); if (bare.length) passed.push(`Note: no tests yet for ${bare.join(', ')}. The page says so`); else passed.push('Every app that isn’t in testing has its tests');
  for (const f of lists) { const wrong = stepProblems(root, f); check(!wrong.length, `${f} is complete`, wrong.slice(0, 3).join('; ')); }

  /* Safety */
  const look = (pattern, text) => { const hits = code.filter(f => pattern.test(read(root, f))); check(!hits.length, text, hits.join(', ')); };
  look(/\beval\(|new Function\(|document\.write\(/, 'The page never runs text as code'); look(/localStorage\.clear\(|sessionStorage\.clear\(|indexedDB\.deleteDatabase\(/, 'The page never clears storage, which our apps share'); look(/\bdebugger\b|console\.(log|debug|dir|table)\(|\b(TODO|FIXME|XXX)\b/, 'No leftovers in the page'); for (const f of code.filter(f => f !== 'version.js')) check(!/['"`]https?:\/\//.test(read(root, f)), `${f} has no outside address`);
  const files = allFiles(root), found = files.filter(f => !/\.(png|svg)$/.test(f) && f !== 'package-lock.json').flatMap(f => SECRETS.filter(([what, p]) => p.test(read(root, f)) && !(f === 'version.js' && /private script/.test(what))).map(([what]) => `${f} may hold ${what}`)); check(!found.length, 'No passwords, keys or private addresses were found', found.join('; '));
  const risky = files.filter(f => /(^|\/)(\.env(\..*)?|client_secret.*\.json|credentials.*\.json|.*\.(pem|p12|key|gs|csv|xlsx?))$/.test(f)); check(!risky.length, 'No private files are here', risky.join(', '));

  /* The shared files */
  const kits = JSON.parse(read(root, 'scripts/kit-versions.json')), print = f => crypto.createHash('sha256').update(read(root, f).replace(/\r\n/g, '\n')).digest('hex');
  for (const f of SHARED) check(Object.values(kits).some(k => k[f] === print(f)), `${f} is the shared one`, 'it was changed here. Copy it again from PWA-Template');

  /* The version and the feedback address */
  const box = {}; box.self = box; try { vm.createContext(box); vm.runInContext(read(root, 'version.js'), box, { filename: 'version.js' }); } catch { /* said below */ } const app = box.APP || {};
  check(app.id === 'app-list' && /^\d+\.\d+\.\d+$/.test(app.version || ''), 'version.js has the page’s id and a version such as 1.6.1'); check(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(app.inbox || ''), 'Feedback has an address the policy allows');
  check([...read(root, 'version.js').matchAll(/https?:\/\/[^'"\s]+/g)].every(m => m[0] === app.inbox || m[0] === app.url), 'version.js has no other outside address');
  return { passed, problems };
}
module.exports = { checkList, readList, SHIPPED, PRIVATE };
if (require.main === module) report('App list', checkList(path.resolve(process.argv[2] || path.join(__dirname, '..'))));
