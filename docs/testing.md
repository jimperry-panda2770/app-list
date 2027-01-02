# Testing

This page is small, so its checks are lighter than an app's. There is nothing to install, no offline copy and no saved information except the reading choices, a star rating, a tester's marks and messages that are waiting to be sent.

| Command | What it checks | Time |
| --- | --- | --- |
| `npm run check:syntax` | Every JavaScript and JSON file can be read | Seconds |
| `npm run lint` | Common code mistakes and unsafe habits (ESLint) | Seconds |
| `npm run check:list` | Each app's line, no private apps, the security policy, secrets, and the shared files | Seconds |
| `npm run check:steps` | Every version of every app has things to test, and the names in bold exist, also on the way to Help. Needs the apps' folders beside this one, so it isn't part of the others | Seconds |
| `npm run test:unit` | That the check really notices each kind of mistake | Seconds |
| `npm run checks` | All of the above | A few seconds |
| `npm run test:browser` | The page in Chromium, at computer and phone sizes | About six minutes |
| `npm test` | Everything | About six minutes |

First run `npm ci`, with [Node.js](https://nodejs.org) 22 or newer. `npm start` opens the page on your computer. The other apps aren't there, so their icons and versions are missing.

| File | Covers |
| --- | --- |
| `list.spec.js` | Names, labels, versions, New, search, Refresh, Share, reading tools, and harmful words |
| `standards.spec.js` | Feedback with a pretend script, the Back button, and System, Light and Dark |
| `testing.spec.js` | What to test: marks, which version someone has, what is sent, Back, read aloud, harmful words and how it looks |
| `layout.spec.js` | Five screen sizes, the largest words, wide letters, accessibility, button size |

The browser tests use four pretend apps with pretend versions. One test, and the screen sizes, open the real list. The clock is set to Wednesday, January 6, 2027. Nothing reaches the internet, so **the tests don't notice when a real app is gone or its address changed.**

## Known and not fixed yet

- On the smallest phones, 320 wide, the largest words in wide letters make the page scroll sideways by up to 44 pixels. `layout.spec.js` has the limit. When you fix it, take the limit out.

## What automatic tests can't show

- [ ] After publishing, open the live page and tap Refresh. Every app shows its icon and version, and Open works
- [ ] Whether the way to Help fits each app, on a real phone and on a computer
- [ ] Whether each step in What to test is easy to follow on a real phone
- [ ] Read aloud with a phone's own voice
- [ ] Sharing from a phone
- [ ] The phone's own Back button, and sending feedback for real

The tests run in **Chromium**, the engine inside Chrome and Edge, and the only one our apps support. Firefox, Safari and iPhones aren't tested.
