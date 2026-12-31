---
name: prepare-release
description: Get a finished branch ready for Jim to review, and open a pull request. Use when work on a branch is done. It never merges or publishes.
---

# Prepare a pull request

1. **Commit what belongs.** `git status` should hold only this task's files.
2. **Bring in main.** Run `git fetch origin`, then `git merge origin/main`. Follow `/start-change` for conflicts.
3. **Version.** This page has no version file. When people will see something new, the title starts with the next number after the newest one in `git log origin/main`: a higher last number for a new or changed app, a higher middle number for something new on the page. If `main` already took that number, use the next one.
4. **The list.** Open each app that was added or changed, and check that its name and description are still true.
5. **Read everything:** `git diff origin/main...HEAD`. Look for secrets, names, leftovers, unrelated changes, new outside addresses, and Help that no longer matches.
6. **Test again** with `npm test`, because `main` was brought in. Fix problems, then repeat.
7. **Tell Jim** the title (`v1.2.0: What changed`), a short summary and the branch, then push: `git push -u origin the-branch`. Never use force. If GitHub refuses, stop and report the exact message.
8. **Open the pull request** into `main`, with every part of the template filled in and real test results.
9. **Watch the checks** if you can see them. Otherwise ask Jim to open the pull request's **Checks** tab. Don't say they passed until someone has seen it.
10. **Stop.** Give Jim the link, what to try by hand, and that merging publishes the app. Wait for his yes to merge.

After a merge that Jim approved: open the live page, tap Refresh, and check that every app shows its icon and version and that Open works.
