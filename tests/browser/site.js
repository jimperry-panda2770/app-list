'use strict';
/* Gives every test its own copy of the page, in a folder like GitHub Pages uses. The apps on the list are pretend ones,
   and so are their versions, so a test never depends on the real list or the real day. */
const base = require('@playwright/test'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { serve } = require('../../scripts/serve.js');
const ROOT = path.join(__dirname, '..', '..'), FOLDER = 'app-list', NOON = '2027-01-06T12:00:00', SKIP = /^(node_modules|\.git|test-results|playwright-report|docs)([\\/]|$)/, { expect } = base;
// The day is Wednesday, January 6, 2027.
const LIST = [
  { slug: 'soup-maker', name: 'Soup Maker', group: 'Everyday help', about: 'Stirs a made-up soup.' }, { slug: 'new-lamp', added: '2027-01-04', name: 'New Lamp', group: 'Everyday help', about: 'Lights up a made-up room.' },
  { slug: 'rock-hop', added: '2027-01-02', testing: true, name: 'Rock Hop', group: 'Games', about: 'Hop over made-up rocks.' }, { slug: 'old-game', added: '2026-12-01', name: 'Old Game', group: 'Games', about: 'A made-up game from before.' }
];
const VERSIONS = { 'soup-maker': ['3.2.1', 'January 5, 2027'], 'new-lamp': ['1.0.0', 'January 4, 2027'], 'rock-hop': ['0.2.0', 'January 3, 2027'], 'old-game': ['2.0.0', 'December 2, 2026'] };
// Two pretend apps have things to test. The third version of Soup Maker isn't in its steps, and Old Game's file is missing on purpose.
const STEPS = {
  'soup-maker': [{ version: '1.0.0', date: 'January 1, 2026', about: 'The first soup.', tests: [{ id: 'stir-the-soup', do: 'Tap <b>Stir</b>.', see: 'The soup turns.', old: { by: '3.2.1', what: 'It was called Mix.' } }, { id: 'taste-it', do: 'Taste it.', see: 'It is warm.', needs: 'phones' }] }, { version: '1.1.0', date: 'May 1, 2026', about: '', none: 'The warning about spilled soup.', old: [{ by: '3.2.1', what: 'The spoon is gone.' }], tests: [] }, { version: '3.2.1', date: 'January 5, 2027', about: 'Salt.', tests: [{ id: 'add-salt', do: 'Add salt.', see: 'It tastes better.' }] }],
  'new-lamp': [{ version: '1.0.0', date: 'January 4, 2027', about: 'Light.', tests: [{ id: 'switch-it-on', do: 'Switch it on.', see: 'It shines.' }] }], 'chore-pay': [{ version: '1.0.0', date: 'May 1, 2026', about: 'Chores.', tests: [{ id: 'see-the-work', do: 'Open the work.', see: 'It is there.', who: 'parent' }] }], 'print-list': [{ version: '1.0.0', date: 'May 1, 2026', about: 'Prints.', tests: [{ id: 'see-the-prints', do: 'Open the prints.', see: 'They are there.', who: 'client' }] }],
  'old-game': [{ version: '1.0.0', date: 'May 1, 2026', about: 'Old.', tests: [{ id: 'play-it', do: 'Play it.', see: 'It plays.' }] }]
};
// An app in testing has its own list. This one has every kind of quote and comment that the reader has to understand.
const CHECKS = `'use strict';\n// A made-up list\nAPP.tests = {\n  '0.2.0': [ // the newest\n    ['hop', 'Tap <b>Hop</b>.', 'It doesn\\'t stop.'],\n  ],\n  "0.1.0": [["look", "Look, [at] {it}.", "You\\u2019ll see a rock."]]\n};`;
const versionFile = ([v, d]) => `self.APP = {\n  id: 'x',\n  version: '${v}',\n  notes: [\n    { version: '${v}', date: '${d}', items: [] }\n  ]\n};`;

// What the tester said before: which version they have. So most tests start with the question already answered.
const USING = JSON.stringify(Object.fromEntries([...Object.entries(VERSIONS).map(([slug, [v]]) => [slug, v]), ...['chore-pay', 'print-list', 'many-things', 'odd-one'].map(slug => [slug, '1.0.0']), ...['sb-timeline-mileage', 'family-chore-assignments'].map(slug => [slug, '3.2.1'])].map(([slug, v]) => [slug, { v, now: v, on: 'Computer' }])));

const test = base.test.extend({
  // Every page is watched for errors and blocked content. A test that expects some can empty the list.
  errors: [async ({ context }, use) => { const errors = [], watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); }; context.on('page', watch); await use(errors); expect(errors, 'errors in the page').toEqual([]); }, { auto: true }],
  site: async ({ context, errors }, use) => {
    void errors; const root = fs.mkdtempSync(path.join(os.tmpdir(), 'list-site-')), outside = [], asked = []; fs.cpSync(ROOT, root, { recursive: true, filter: from => !SKIP.test(path.relative(ROOT, from)) }); const server = await serve({ getRoot: () => root, folder: FOLDER }), top = new URL('/', server.url).href;
    await context.route(url => url.origin !== new URL(top).origin && /^https?:/.test(url.href), route => { outside.push(route.request().url()); return route.abort(); }); // nothing in a test may reach the internet
    const site = {
      url: server.url, top, outside, asked, checks: {}, answers: {}, // answers: what a pretend app gives back, instead of its version
      steps(all) { for (const [slug, versions] of Object.entries(all)) fs.writeFileSync(path.join(root, 'steps', `${slug}.json`), JSON.stringify({ app: slug, versions })); },
      // The page with things to test, with pretend apps. ask: what comes after the address, such as ?app=soup-maker
      async tests(page, { ask = '', apps = LIST, more = {}, ...rest } = {}) { site.steps(STEPS); await site.open(page, apps, { ...rest, more: { 'app-list.device': '"Computer"', 'app-list.using': USING, ...more } }); await page.goto(`${server.url}what-to-test.html${ask}`); await expect(page.locator('#list h2').first()).not.toHaveText(/Getting/); await page.waitForLoadState('networkidle'); },
      list(apps) { fs.writeFileSync(path.join(root, 'apps.js'), `self.APPS = ${JSON.stringify(apps)};`); },
      async open(page, apps = LIST, { at = NOON, more = {} } = {}) {
        if (apps) site.list(apps); await page.context().route(url => url.href.startsWith(top) && !url.href.startsWith(server.url), route => { const [, slug, file] = new URL(route.request().url()).pathname.split('/'); asked.push(`${slug}/${file}`); const own = site.answers[slug]; if (file === 'icon-192.png') return route.fulfill({ path: path.join(ROOT, 'icon.png') }); if (own === 'offline') return route.abort(); return route.fulfill({ contentType: 'text/javascript', body: file === 'checks.js' ? site.checks[slug] ?? CHECKS : own ?? versionFile(VERSIONS[slug] ?? ['1.0.0', 'January 1, 2026']).replace("id: 'x'", `id: '${slug}'`) }); });
        await page.clock.install({ time: new Date(at) }); await page.goto(`${server.url}icon.png`); await page.evaluate(m => { for (const [k, v] of Object.entries(m)) localStorage.setItem(k, v); }, more); await page.goto(server.url); await expect(page.locator('#list li').first()).toBeVisible(); await page.waitForLoadState('networkidle');
      }
    };
    await use(site); expect(outside, 'requests to other websites').toEqual([]); await server.close(); fs.rmSync(root, { recursive: true, force: true });
  }
});
const app = (page, name) => page.locator('#list li', { has: page.getByRole('heading', { name, exact: false }) });
module.exports = { test, expect, LIST, STEPS, app, versionFile };
