# Apps by Jim Perry and Claude

The list of the public apps at https://jimperry-panda2770.github.io/app-list/

To add an app, add a line to `apps.js`, with the day it was added. It shows as New for 7 days. Add `testing: true` for an app that is early in development, and it gets a TESTING label until you take that off. Icons and version numbers come from each app by themselves. The private family and work apps are left off this page.

The page has four text sizes, high contrast and read aloud (`reading.js`). It has no color themes on purpose.

## Checks

GitHub runs `scripts/check-list.js` on every pull request, as **All checks**. It has to pass before a merge. It makes sure the list opens, every app has a name, group, address and description, no app is there twice, and no private app is on it. To run it yourself: `node scripts/check-list.js`.
