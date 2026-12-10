# Live presentation and submission guide

## Before presenting

Use Node 20.19+ or 22.12+ (Node 24 was used for verification), then run:

```sh
npm ci
npm test
npm run test:e2e
npm run build
npm run dev
```

The browser tests use locally installed Microsoft Edge in headless mode, with desktop and mobile-sized viewports. They are not native mobile apps. If Edge is unavailable, install Playwright Chromium with `npx playwright install chromium` and remove the two `channel: 'msedge'` settings in `playwright.config.js`.

Open http://localhost:5173. Use a separate browser profile for the demo so your personal logs are not replaced. The example-data.json file is the original mood-only backup and demonstrates backward compatibility. For current charts and goals, enter today's data live.

## Five-minute presentation script

### 0:00–0:40 — Problem and scope

“The starter recorded only mood. I extended it with sleep, hydration, exercise, journal notes, and statistics, so users can review several daily habits in one local app. I selected a manageable set from the assignment suggestions and focused on working workflows rather than bonus deployment or native apps.”

### 0:40–1:20 — Mood and journal

On Dashboard, select mood 4, write a short note, and save. Show the new point in today's chart and the note in History. Refresh and show persistence. Explain that notes are plain text and are never inserted as HTML.

### 1:20–2:20 — Trackers and goal

Open Wellness. Save 7.5 hours of sleep with quality 4. Try a second entry for the same wake-up date to show the duplicate-date error; edit the original to 8 hours instead. Set a demonstration water goal of 500 mL, log two 250 mL drinks, and show goal completion. Explain this is a user-chosen example, not a recommended intake. Save a 30-minute walk, edit it to 45 minutes, then demonstrate a delete confirmation.

### 2:20–3:00 — Statistics

Open Statistics. Show the selected range, mood average, sleep average, water total and exercise minutes. Show the daily mood table and streak. Explain: mood averages weight each entry equally; sleep averages include logged nights only; missing days are not zero. A streak ends today or yesterday, and duplicate mood entries do not add days.

### 3:00–3:40 — Backup safety

Export a JSON backup. Show the file in the download list. Paste `{"moodEntries":[{"id":1,"mood":99,"timestamp":"bad"}]}` and attempt import; show that it is rejected and current data remains. Select the exported file and restore it. Explain the replacement confirmation and support for the original mood-only format. Optional file auto-save is available on compatible browsers; ordinary JSON download/upload works without it.

### 3:40–4:30 — AI process and code quality

Open AI_USAGE.md and briefly describe Codex's planning, implementation, review, and testing role. Show the tests and Git commits. Discuss concrete corrections: startup file dialogs, input validation, invalid calendar dates, long-note layout, and dependency vulnerabilities. Explain the intentionally small data model and absence of API keys or services.

### 4:30–5:00 — Limits and conclusion

Show the app at a narrow browser width. State that this is a local web application with no cloud sync; users should export backups and use one tab. Explain what you learned from reviewing AI-generated changes. Take questions.

## Rubric evidence

| Category | Evidence to demonstrate |
| --- | --- |
| Feature Depth — 30% | End-to-end create/edit/delete on new trackers; validation; duplicate sleep handling; water goal progress; persistence; safe import and complete backup restoration. |
| Feature Breadth — 25% | Sleep, water, exercise, journal notes, date-range statistics, and logging streaks; responsive and keyboard-accessible controls. |
| Presentation & Demo — 20% | Rehearse the script above, perform the live demo, explain design choices and AI corrections. This portion requires the student. |
| Code Quality & Security — 15% | Small React modules, boundary validation, text rendering, environment-file ignore rules, dependency audit, unit and browser tests. |
| AI Tool Usage — 10% | AI_USAGE.md documents the actual tool, contributions, limitations and review process. |

These are evidence mappings, not a guarantee of a score. The README does not define a feature-count cutoff for full credit.

## Student submission steps

- Review the implementation and rehearse the live demo.
- Push the commits to your GitHub repository.
- In repository Settings → Collaborators, add FYYFU and confirm access/invitation status.
- Check the course syllabus for the deadline and attend the in-person presentation.
- No bonus hosting, Android, or iOS work is included.

## Verification record — December 10, 2026

- `npm test`: 5 tests passed, covering schema validation, migration, round trips, invalid dates/values and streak boundaries.
- Browser verification: 10 desktop/mobile workflow tests passed, followed by 2 optional file-backup tests. The file tests simulate the browser file-handle API and permission failure; native OS picker dialogs were not automated.
- `npm run build`: passed. Vite reports a non-blocking bundle-size warning for the existing chart library (about 544 kB minified / 154 kB gzip for the application JavaScript).
- `npm audit`: zero reported vulnerabilities.
- `git diff --check`: passed. Desktop and mobile wellness screenshots were visually inspected.

## Analytics demo extension

In Statistics, select This month or This year, then switch Chart grouping to Monthly
averages. Point out gaps where nothing was recorded. Use Calendar month to inspect
daily mood colors and exact values. Sleep and mood relationship matches wake-up dates
to daily mood averages; open View matched days to inspect its inputs. At least three
matched days with variation in both values are needed for Pearson correlation.
Explain that correlation describes association, not causation. The existing streak,
water goal, summary cards and daily table remain available.
