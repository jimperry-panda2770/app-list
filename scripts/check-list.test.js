'use strict';
// Makes sure the check notices each kind of mistake: node --test scripts/
const test = require('node:test'), assert = require('node:assert/strict'), { problems } = require('./check-list.js');
const good = { slug: 'one', name: 'One', group: 'Games', about: 'A game.', added: '2026-12-31', testing: true }, list = (...apps) => `self.APPS = ${JSON.stringify(apps)};`;
test('a good list passes', () => assert.deepEqual(problems(list(good, { slug: 'two', name: 'Two', group: 'Games', about: 'Another.' })), []));
const mistakes = {
  'a typing mistake': 'self.APPS = [', 'an empty list': list(), 'no description': list({ ...good, about: '' }), 'a private app': list({ ...good, slug: 'chore-pay' }), 'an app listed twice': list(good, { ...good, name: 'Other' }),
  'a name used twice': list(good, { ...good, slug: 'other' }), 'a web address for a slug': list({ ...good, slug: 'https://example.com' }), 'a day that isn’t one': list({ ...good, added: '2026-13-45' }), 'a misspelled part': list({ ...good, testign: true }), 'testing: false': list({ ...good, testing: false })
};
for (const [name, text] of Object.entries(mistakes)) test(`${name} is noticed`, () => assert.ok(problems(text).length > 0));
