'use strict';
/* Checks the page and the list: every app's line is complete, no private app is on it, the security policy is strict,
   nothing secret or unsafe is here, and the shared files weren't changed. Run with: npm run check:list */
const path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto');
const { allFiles, read, exists, report } = require('./project.js');

// What the page downloads. The Refresh button has to ask for all of them again.
const SHIPPED = ['index.html', 'apps.js', 'version.js', 'app.js', 'reading.js', 'styles.css', 'kit.js', 'kit.css', 'working.js', 'working.css', 'back.js', 'back.css', 'snapshot.js'];
const SHARED = ['kit.js', 'kit.css', 'working.js', 'working.css', 'back.js', 'back.css', 'snapshot.js']; // the same in every app, from PWA-Template
const PRIVATE = ['chore-pay', 'print-list', 'presence-billing']; // family and work apps. This page is public, so not even their names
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
  const named = SHIPPED.filter(f => exists(root, f) && PRIVATE.some(p => read(root, f).toLowerCase().includes(p) || read(root, f).toLowerCase().includes(p.replaceAll('-', ' ')))); check(!named.length, 'No private app is named on the page', named.join(', '));

  /* The page */
  const gone = SHIPPED.filter(f => !exists(root, f)); if (!check(!gone.length, 'Every file of the page is here', gone.join(', '))) return { passed, problems };
  const html = read(root, 'index.html'), code = SHIPPED.filter(f => f.endsWith('.js')), meta = n => new RegExp(`<meta\\s+(?:name|property|http-equiv)="${n}"\\s+content="([^"]*)"`).exec(html)?.[1];
  check(meta('Content-Security-Policy') === POLICY, 'The security policy is the strict one', 'only this website’s own files are allowed');
  check(!/<script(?![^>]*\ssrc=)[^>]*>\s*\S/i.test(html) && !/<style\b/i.test(html) && !/\s(on\w+|style)\s*=\s*["']/i.test(html), 'The page has no code or styles written inside it');
  check(/<html lang="en">/.test(html), 'The page says its language'); check(/width=device-width/.test(meta('viewport') || '') && !/user-scalable\s*=\s*(no|0)|maximum-scale/.test(meta('viewport') || ''), 'The page fits a phone, and people can zoom in');
  for (const n of ['description', 'theme-color', 'og:title', 'og:image']) check(meta(n), `The page has ${n}`);
  const used = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m => m[1]).filter(a => !/^https:/.test(a)), lost = used.filter(a => a.startsWith('/') || !exists(root, a)); check(!lost.length, 'Every file the page asks for exists, with an address that works in a folder', lost.join(', '));
  const again = /Promise\.all\(\[([^\]]*)\]\.map/.exec(read(root, 'app.js'))?.[1] ?? '', left = SHIPPED.filter(f => !again.includes(f === 'index.html' ? "'./'" : `'${f}'`)); check(!left.length, 'Refresh gets every file again', left.join(', '));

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
