// The public list. To add an app, copy a line and change it. "slug" is the repository name.
// Icons and version numbers are read from each app, so they stay up to date by themselves.
// "added" is the day it joined this list, as year-month-day. It shows as New for 7 days, then stops by itself.
// Apps with private: true aren't open to everyone. They go in the closed section at the bottom, with no Open button. This page is public, so describe them in general words only.
self.APPS = [
  { slug: 'food-roulette', name: 'Food Roulette', group: 'Everyday help', about: 'Can’t decide what to eat? Spin, and it picks a food you already have and shows you how to make it.' },
  { slug: 'fun-roulette', added: '2026-12-26', name: 'Fun Roulette', group: 'Everyday help', about: 'Can’t decide what to do? Spin, and it picks something fun or relaxing and how long to do it. It can plan a whole hour too.' },
  { slug: 'needs-list', added: '2026-12-26', name: 'Needs List', group: 'Everyday help', about: 'What do I need today? Daily checklists for getting ready and going out, with a last check before you leave. They clear by themselves overnight.' },
  { slug: 'family-chore-assignments', added: '2026-12-26', name: 'Family Chore Assignments', group: 'Everyday help', about: 'Chores and rewards for the family on one shared phone. Children mark chores done, a parent approves them, and everything stays on the device.' },
  { slug: 'sb-timeline-mileage', name: 'Timeline Mileage', group: 'Everyday help', about: 'Turns your Google Maps Timeline into a mileage report. Your location history stays on your phone.' },
  { slug: 'huzzah-sudoku', name: 'Huzzah Sudoku', group: 'Games', about: 'Unlimited Sudoku in easy, medium, hard and mini, with trumpets when you finish.' },
  { slug: 'stardust-2048', name: 'Stardust 2048', group: 'Games', about: 'Swipe to merge matching worlds, from a speck of dust to a sun.' },
  { slug: 'jam-jar-tumble', name: 'Jam Jar Tumble', group: 'Games', about: 'Match falling jelly drops before the jar fills up.' },
  { slug: 'post10-bingo', name: 'Post 10 Bingo', group: 'Games', about: 'Bingo for watching drains get unclogged. Play along with a video, or be the caller.' },
  { slug: 'my-happy-pet', name: 'My happy pet', group: 'For young children', about: 'Feed, brush and play with a cat or dog that never gets sick or sad.' },
  { slug: 'vroom-the-vacuum', name: 'Vroom the vacuum', group: 'For young children', about: 'Clean each room with a smiling vacuum, and find letters, numbers and words along the way.' },
  { slug: 'chore-pay', private: true, name: 'Chore Pay', about: 'Log chores and see what you’ve been paid.' },
  { slug: 'print-list', private: true, name: 'Print List', about: 'Ask for a 3D print and see where it is, from request to finished.' },
  { slug: 'presence-billing', private: true, name: 'Presence Billing', about: 'Billing records, for the people who keep them.' }
];
