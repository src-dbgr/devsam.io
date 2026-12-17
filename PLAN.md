Approved: 2026-12-17 (reviewer)

# Plan: remember quiz progress in the browser (opt-in spaced repetition)

## Goal
The OAuth Flow Lab quizzes can, if the user switches it on, remember per learning objective
when it is due for review, in this browser only. On a later visit the lab shows which topics
are due and offers a review run. Off by default; without the switch the quiz stores nothing.
Nothing is ever sent.

## Limits
- **One localStorage key**, `oauthLabProgress`, JSON
  `{"v":1,"objectives":{"auth-code-pkce:L2":{"box":1,"due":"2026-12-18"}},"seen":{"PKCE-07":"2026-12-17"}}`.
  Objective keys are `<quizId>:<objectiveId>` (objective ids repeat across quizzes); question
  ids are unique across quizzes. No answers, no scores, no times of day, no identifier. The
  switch state is the presence of the key (no second entry). Entries with an unknown shape are
  dropped on read; well-formed entries for objectives that no longer exist are kept but ignored.
- **Boxes** (Leitner): 1–4 with intervals 1, 3, 7, 21 days; box 5 = consolidated, checked again
  after 60 days. An objective counts as missed in a run if any first attempt of a drawn question
  on it was wrong (`run.missed`); extra questions never count. At the end of a **normal or
  review** run, per objective that came up, the first matching rule applies:
  1. missed → box 1, due tomorrow;
  2. no entry yet → box 2, due in 3 days;
  3. not due yet (today < due) → unchanged;
  4. due (also late; lateness is not penalised) → one box up (from 4 or 5 → 5), due after that
     box's interval (box 5: 60 days).
  Intervals count from the day the run ends. **Retry runs** ("only the missed ones again")
  change nothing: they are immediate repetition, not spaced review.
- **Dates**: local calendar date as `YYYY-MM-DD` built from the local year, month and day
  (never `toISOString`); days are added on the calendar (DST-safe); a stored date more than
  60 days in the future counts as today.
- **Writing** happens once, when a run ends:
  - only if the key still exists (otherwise nothing is written and the switch shows off: a
    stale tab cannot re-create data after consent was withdrawn);
  - the stored record is read fresh and only this run's changes are applied to the objectives
    that came up; every other objective stays as stored (no whole-record merge, so a miss in
    one tab is never lost to another tab's older copy); `seen` takes the later date per
    question and drops entries older than 30 days;
  - invalid content or an unknown version under an existing key is replaced by an empty valid
    record before applying (accepted: an old cached tab could reset a future v2 record);
  - a failing `setItem` (quota, private mode) is caught: the run result stays in memory and a
    note says progress could not be saved.
- **Switching on** writes `{"v":1,"objectives":{},"seen":{}}` at once. **Switching off** or
  **"Delete progress"** removes the key. Blocked storage disables the switch with a note.
  Storage is read only in the browser after mount (like the layout choice), and the lab
  listens to the `storage` event so switch and due line follow other tabs.
- **Review**: the due line under the flow navigation covers all quizzes; it needs only the
  stored record (quiz id → title from the flow list, "Final quiz" for `cross`). Each entry
  jumps to that quiz. "Review now" works per quiz: one question per due objective of that quiz,
  preferring one not shown in the last 7 days; no grade; a miss brings the lesson with the
  worked example and, if available, another question (same rules as a normal run).
- **Notice and consent text** (EN and DE, in the quiz section): what is stored (review level and
  due date per topic, the date each question was last shown; no answers, no scores), where (this
  browser only), that nothing is sent, how to delete (switch off or "Delete progress"), with a
  link to the privacy page.
- **Privacy page** (`src/pages/privacy.js`, "Cookies and local storage"): the intro no longer
  claims only technically necessary preferences are stored; a new entry `oauthLabProgress`
  states purpose, content, that it never leaves the browser, legal basis consent
  (Art. 6(1)(a) GDPR) and withdrawal at any time via the switch or "Delete progress"; the
  preference keys `lang` and `oauthLabLayout`, in use but missing from the page, are added
  under the existing basis Art. 6(1)(f) (small addition beyond the task, to be named in the
  report).
- **Code boundary**: only `quiz/storage.js` touches localStorage. `quiz/engine.js`,
  `quiz/progress.js`, `quiz/index.js` and `ui/Quiz.js` stay free of storage and network APIs;
  `quiz/storage.js` uses no network API and no key other than `oauthLabProgress`; the existing
  "stores nothing" test is extended accordingly and renamed to what is true.

## Out of scope
Any server, account, sync between browsers, analytics.

## Slices
1. `quiz/progress.js`: pure functions (local dates, applying a run, due objectives per quiz and
   overall, choosing review questions, parsing and normalising a record, pruning `seen`).
   Tests first in a new file `quiz/progress.test.mjs`, added to `test:oauth-lab` in this slice.
   Check: `npm run test:oauth-lab`
2. `quiz/storage.js`: read, enable, write-after-run (fresh read, apply, only if the key exists),
   remove, availability; storage injectable. Tests first in `progress.test.mjs` with a fake
   storage: switch off leaves storage empty; on writes only the key; delete removes it; key
   removed by another tab then a write attempt leaves it absent; two tabs: tab A's miss
   survives tab B's stale state; invalid content; throwing `setItem`; blocked storage. Extend
   the boundary test in `quiz.test.mjs`.
   Check: `npm run test:oauth-lab`
3. UI: notice and switch, delete button, save-failure note, due line, "Review now", "Next review"
   in the result; engine mode "review" (no grade); lab state and `storage` event.
   Check: `npm run lint && npm run test:oauth-lab`, then a manual check in the production build:
   switch off → storage holds no quiz key after a run; on → only the key with the expected
   content; delete → key gone; edit a due date to today → due line and review run appear;
   network panel shows no request while answering; EN and DE; keyboard.
4. Privacy page as described.
   Check: `npm run lint`, page viewed in the production build.

## Acceptance
- Automated (`npm run test:oauth-lab`): box rules incl. order and box 4 not yet due, dates
  incl. DST and month ends, review selection, parsing; storage behaviour with fake storage (off,
  on, delete, stale tab after removal, two tabs, invalid content, failing write); code boundary.
- Manual (production build): the browser checks listed under slice 3.
- `npm run lint` and `npm run test:oauth-lab` pass.
- Privacy page: intro corrected; `oauthLabProgress` with purpose, content, browser-only, consent
  basis and withdrawal; `lang` and `oauthLabLayout` listed.
