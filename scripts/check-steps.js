'use strict';
/* Compares the things to test with the apps themselves: every version has to be there, and every name in bold has to exist in the app.
   It needs the apps' folders beside this one, so GitHub can't run it. Run with: npm run check:steps
   Or name the folder they are in: npm run check:steps -- ../somewhere */
const fs = require('node:fs'), path = require('node:path'), { read, readApp, report } = require('./project.js');
const ROOT = path.join(__dirname, '..');
// Only the app's own words count. The notes in version.js are left out, because they name old things too.
const wordsOf = app => fs.readdirSync(app).filter(f => /\.(js|html)$/.test(f)).map(f => { const t = read(app, f); return f === 'version.js' ? t.replace(/notes:[\s\S]*/, '') : t; }).join('\n').replace(/\\'|'/g, '’').toLowerCase();

function checkSteps(root, beside) {
  const passed = [], problems = [];
  for (const file of fs.readdirSync(path.join(root, 'steps')).filter(f => f.endsWith('.json'))) {
    const { app, versions } = JSON.parse(read(root, `steps/${file}`)), home = path.join(beside, app);
    if (!fs.existsSync(path.join(home, 'version.js'))) { passed.push(`Note: ${app} isn’t beside this folder, so it wasn’t compared`); continue; }
    const page = read(root, 'version.js'), id = readApp(home).id, have = versions.map(v => v.version), real = readApp(home).notes.map(n => n.version), missing = real.filter(v => !have.includes(v)), odd = have.filter(v => !real.includes(v)), words = wordsOf(home);
    const lost = versions.flatMap(v => v.tests.flatMap(t => [...`${t.do} ${t.see} ${t.old?.what || ''}`.matchAll(/<b>([^<]+)<\/b>/g)].filter(m => !words.includes(m[1].toLowerCase())).map(m => `${m[1]} (${v.version})`)));
    const wrongName = id !== app && !page.includes(`'${app}': '${id}'`); if (wrongName) problems.push(`${app} calls itself ${id} in feedback. Add that to names in version.js`);
    if (missing.length) problems.push(`${app} has no tests for ${missing.join(', ')}`); if (odd.length) problems.push(`${app} never had ${odd.join(', ')}`); if (lost.length) problems.push(`${app} doesn’t have these names anymore: ${lost.join(', ')}`);
    if (!wrongName && !missing.length && !odd.length && !lost.length) passed.push(`${app}: ${have.length} versions, and every name in bold is in the app`);
  }
  // The way to Help: every name in bold there has to be in the app too. An app without its own line gets general words
  for (const [slug, text] of Object.entries(helpLines(root))) {
    const home = [path.join(beside, slug), path.join(beside, 'jimperry-panda2770', slug)].find(d => fs.existsSync(path.join(d, 'version.js'))); if (!home) continue;
    const words = wordsOf(home), lost = [...text.matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1]).filter(n => !['question mark', 'pause button'].includes(n) && !words.includes(n.toLowerCase()));
    if (lost.length) problems.push(`The way to Help in ${slug} names ${lost.join(', ')}, which the app doesn’t have`); else passed.push(`${slug}: the way to Help names only what is in the app`);
  }
  return { passed, problems };
}
// The HELP list in testing.js, with the lines that several apps share filled in
function helpLines(root) {
  const text = read(root, 'testing.js'), shared = Object.fromEntries([...text.matchAll(/\b(TOP|SIGN|PAUSED) = '([^']+)'/g)].map(m => [m[1], m[2]])), list = /const HELP = \{([\s\S]*?)\n {2}\};/.exec(text)?.[1] ?? '';
  return Object.fromEntries([...list.matchAll(/'([a-z0-9-]+)': (?:'([^']+)'|(\w+))/g)].map(m => [m[1], m[2] ?? shared[m[3]] ?? '']));
}
module.exports = { checkSteps, helpLines };
if (require.main === module) report('What to test', checkSteps(ROOT, path.resolve(process.argv[2] || path.join(ROOT, '..'))));
