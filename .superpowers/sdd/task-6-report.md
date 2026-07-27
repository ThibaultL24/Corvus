<!-- .superpowers/sdd/task-6-report.md -->
# Task 6 Report

✅ Split the public site and admin routes into independent layouts.

- Root layout now owns only global metadata, fonts, styles, and children.
- Public Header and CyanStarfield moved into the `(site)` layout.
- Home moved into `(site)` without changing its `/` URL.
- Admin uses a minimal dark shell without public navigation.
- `/admin` is protected by a server-side session check in a nested route-group layout.
- `/admin/login` remains outside that protected group for the Task 7 form.
- Typecheck: `npm run typecheck` — passed after clearing stale generated `.next` route types.
- Concern: none.
