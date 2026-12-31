'use strict';
// Checks the app list before it is published: node scripts/check-list.js
// It only reads files. GitHub runs it on every pull request, as "All checks".
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..'), read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const PRIVATE = ['chore-pay', 'print-list', 'presence-billing'], KNOWN = ['slug', 'name', 'group', 'about', 'added', 'testing'];

function problems(text) {
  const found = [], bad = words => found.push(words), box = { self: {} };
  try { vm.runInNewContext(text, box, { timeout: 1000 }); } catch (e) { return [`apps.js doesn’t open: ${e.message}`]; }
  const apps = box.self.APPS; if (!apps || typeof apps.length !== 'number' || !apps.length) return ['apps.js has no list of apps.'];
  const seen = { slug: new Set(), name: new Set() };
  for (const app of Array.from(apps)) {
    const who = app?.name || app?.slug || 'An app with no name';
    for (const part of ['slug', 'name', 'group', 'about']) if (typeof app?.[part] !== 'string' || !app[part].trim()) bad(`${who}: "${part}" is missing.`);
    for (const part of Object.keys(app || {})) if (!KNOWN.includes(part)) bad(`${who}: "${part}" isn’t something the list uses.`);
    if (!/^[a-z0-9-]+$/i.test(app?.slug || '')) bad(`${who}: the slug has to be the repository name.`);
    if (PRIVATE.includes(String(app?.slug).toLowerCase())) bad(`${who}: this app is private, and can’t be on the public list.`);
    if (app?.testing !== undefined && app.testing !== true) bad(`${who}: "testing" is true, or left out.`);
    if (app?.added !== undefined && (!/^\d{4}-\d\d-\d\d$/.test(app.added) || Number.isNaN(Date.parse(app.added)))) bad(`${who}: "added" has to be a day, such as 2026-12-31.`);
    for (const part of ['slug', 'name']) { const value = String(app?.[part]).toLowerCase(); if (seen[part].has(value)) bad(`${who}: the ${part} is in the list twice.`); seen[part].add(value); }
  }
  return found;
}

// The page itself: every file it opens is here, scripts open without mistakes, and nothing comes from another site.
function page() {
  const found = [], html = read('index.html');
  for (const [, file] of html.matchAll(/(?:src|href)="([^"#:?]+\.(?:js|css|png))"/g)) if (!file.startsWith('/') && !fs.existsSync(path.join(ROOT, file))) found.push(`index.html needs ${file}, and it isn’t here.`);
  if (!html.includes("script-src 'self'") || /unsafe-/.test(html)) found.push('The security policy in index.html was changed.');
  if (/<script(?![^>]*\ssrc="(?!https?:|\/\/))/i.test(html)) found.push('Scripts have to be files in this repository.');
  for (const file of fs.readdirSync(ROOT).filter(f => f.endsWith('.js'))) try { execFileSync(process.execPath, ['--check', path.join(ROOT, file)], { stdio: 'pipe' }); } catch { found.push(`${file} has a mistake in it, and won’t run.`); }
  return found;
}

module.exports = { problems };
if (require.main === module) {
  const found = [...problems(read('apps.js')), ...page()];
  for (const words of found) console.error(`✗ ${words}`);
  if (found.length) process.exitCode = 1; else console.log('The list and the page are ready.');
}
