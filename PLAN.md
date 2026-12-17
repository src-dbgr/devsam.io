# Plan: remember quiz progress in the browser (opt-in spaced repetition)

## Goal
The OAuth Flow Lab quizzes can, if the user switches it on, remember per learning objective
when it is due for review, in this browser only. On a later visit the lab shows which topics
are due and offers a review run. Off by default; without the switch the quiz stores nothing.
Nothing is ever sent.

## Limits
- One localStorage key, `oauthLabProgress`, JSON
  `{"v":1,"objectives":{"PKCE-L2":{"box":1,"due":"2026-12-18"}},"seen":{"PKCE-07":"2026-12-17"}}`.
  No answers, no scores, no times of day, no identifier. The switch state is the presence of
  the key.
- Leitner boxes 1–4 with intervals 1, 3, 7, 21 days; box 5 = consolidated, checked again after
  60 days. At the end of every run, per objective that came up (first attempts decide):
  missed → box 1, due tomorrow; right and new → box 2, due in 3 days; right and due (late is
  fine) → one box up; right in box 4 or 5 → box 5, due in 60 days; right but not due →
  unchanged. Intervals count from the day the run ends.
- Dates: local calendar date (never `toISOString`), days added on the calendar; a stored date
  more than 60 days in the future counts as today.
- Switching on writes an empty valid record at once; invalid content or an unknown version is
  replaced by an empty record (not removed); before each write the record is read again and
  merged (later due date per objective, later seen date per question), for two open tabs;
  `seen` entries older than 30 days are dropped on write. Switching off or "Delete progress"
  removes the key. Blocked storage disables the switch with a note.
- Review run: one question per due objective, preferring one not shown in the last 7 days;
  no grade. A missed one brings the lesson with the worked example and, if available, another
  question (same rules as in a normal run).
- Privacy page lists `oauthLabProgress` (purpose, consent, withdrawal via the switch) and the
  preference keys `lang` and `oauthLabLayout`, which are already in use but not listed.
- Quiz code outside the storage module keeps no storage or network calls (existing test).

## Out of scope
Any server, account, sync between browsers, analytics.

## Slices
1. `quiz/progress.js`: pure functions (dates, applying a run, due objectives, choosing review
   questions, parsing, merging, pruning). Tests first.
   Check: `npm run test:oauth-lab`
2. `quiz/storage.js`: the only module that touches localStorage (read, write with merge,
   remove, availability), with an injectable storage for tests (fake storage, blocked storage,
   invalid content, two tabs). Tests first.
   Check: `npm run test:oauth-lab`
3. UI: notice text, switch and delete button, due line under the flow navigation, "Review now"
   in the quiz, "Next review" in the result; state kept in the lab. Engine: a "review" mode.
   Check: `npm run lint && npm run test:oauth-lab`, then the production build in the browser
   (switch off: storage empty; on: only the key; delete: empty; due line after changing the
   stored dates; no network request while answering).
4. Privacy page entries.
   Check: `npm run lint`, page viewed in the production build.

## Acceptance
- Switch off: nothing in storage or cookies (test); switch on: only the one key with the
  specified content (test).
- Due dates follow 1, 3, 7, 21 days, a miss resets to box 1 (unit tests with fixed dates).
- Delete and switching off remove the key; a network capture shows no request by the quiz.
- `npm run lint` and `npm run test:oauth-lab` pass.
- Privacy page names `oauthLabProgress`, `lang` and `oauthLabLayout`.
