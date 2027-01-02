# Apps by Jim Perry and Claude

The list of the public apps at https://jimperry-panda2770.github.io/app-list/

To add an app, add a line to `apps.js`, with the day it was added, and raise `version` in `version.js`. It shows as New for 7 days. Add `testing: true` for an app that is early in development, and it gets a TESTING label until you take that off. Icons and version numbers come from each app by themselves. The private family and work apps are left off this page.

**What to test** (`what-to-test.html`) has small things to try in each app, for every version from the first. People mark them, say when the steps have changed, and add comments. The steps are in `steps/`, one file for each app. An app in testing has its list in its own `checks.js`, and the page reads it from there. Every new version of an app adds its own, and marks the older ones it supersedes.

The page has four text sizes, high contrast, light or dark and read aloud (`reading.js`). It has no color themes on purpose. Feedback about the page comes from the shared kit, which is the same in every app and never edited here. `version.js` has the version and the kit's settings.

Every change goes on its own branch and through a pull request. Merging into `main` publishes the page.

## Checking it

With [Node.js](https://nodejs.org) 22 or newer: `npm ci`, then `npm run checks` for the quick checks, or `npm test` for everything. GitHub runs them on every pull request, as **All checks**, and they have to pass before a merge. They make sure the list opens, every app has a name, group, address and description, no app is there twice, and no private app is on it. See [Testing](docs/testing.md) and, for Claude, [CLAUDE.md](CLAUDE.md). The files in `scripts/`, `tests/`, `docs/`, `.github/` and `.claude/` are for the people working on it. The page never downloads them.
