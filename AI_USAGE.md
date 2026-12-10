# AI usage summary

## Tool and contribution

OpenAI Codex was used to read the assignment, select a bounded set of suggested features, implement them, review diffs, and write and run validation and browser tests. No other AI coding tool was used in this session.

The requested scope was the non-bonus rubric: sleep logging, water tracking and goals, exercise logging, mood journal notes, and statistics with date ranges and a logging streak. The starter mood logger, daily/weekly charts, history, JSON transfer, and browser persistence were retained. No hosting or native mobile app was added.

## Development and review process

1. Read the README and its AI Agent Shortcomings section before editing. The initial repository was clean and committed.
2. Kept the existing React Context and component structure. Initially added three entry arrays and one water-goal setting. Later added the explicitly requested local authentication backend, without service credentials or a new frontend framework.
3. Validated user-entered and imported data. Legacy mood backups are normalized from timestamps; imports are checked completely before saving. Failed browser writes leave the current in-memory data unchanged and show an error.
4. Reviewed the starter file-save flow. Removed unsolicited startup file dialogs, kept optional user-initiated file backups, and serialized writes to avoid out-of-order saves.
5. Tested actual user workflows on desktop and mobile-sized Chromium, plus malformed imports, duplicate sleep dates, date ranges, unsafe-looking journal text, storage failures, and long notes.
6. Used Git checkpoint commits and inspected diffs. Ran npm audit, upgraded affected dependencies, and verified the production build.

## Limitations and issues encountered

- The rubric gives qualitative criteria rather than a minimum feature count. AI cannot guarantee a grade or deliver the student's in-person presentation.
- Dependency installation initially failed because npm did not trust the local certificate chain. Using Node's system certificate store resolved it without disabling TLS verification.
- The starter dependency audit reported 12 vulnerabilities. Package updates and compatible audit fixes reduced that to zero at verification time.
- Review caught invalid calendar-date rollover in imported timestamps and potential horizontal overflow from long journal notes; both received fixes and regression checks.
- Playwright completed its initial browser assertions but its server cleanup stalled under the sandbox. The final run uses normal process permissions.
- Guest data remains local to a browser profile. Signed-in data is stored in the local SQLite backend. There is no cloud service, encryption at rest, email verification, password recovery, OAuth or MFA. Stale account saves from other tabs are rejected rather than overwriting newer data. Optional file auto-save needs a compatible browser and reconnecting after refresh or account changes.
- GitHub CLI authentication was unavailable. The student explicitly chose to handle pushing the repository and adding FYYFU.

The student should review the changes, rehearse the demo, and explain the design and AI-assisted process in their own words.

## Follow-up: better analytics

At the student's request, Codex added daily/monthly trend charts with month/year
shortcuts, a mood calendar, and sleep/mood correlation using the existing Recharts
dependency. Calculation tests cover weighted monthly averages, missing dates, leap
days, year boundaries, matched dates, sparse samples, and constant-value samples.
Browser checks cover the new views and existing statistics on desktop and mobile.

## Follow-up: user authentication

At the student's request, Codex added signup, login, logout, server-verified sessions,
and account-isolated tracker storage using built-in Node HTTP, crypto and SQLite.
Guest mode preserves existing logs, and copying them into an account requires an
explicit confirmation. No third-party auth credentials or packages were needed.
Server tests cover account isolation, cookie flags, wrong passwords, cross-origin
requests, stale writes, rate limits, persisted accounts and session expiration.
The browser suite tests the authentication flow and existing app on desktop/mobile.
Test accounts use a separate in-memory database; the user's active app is untouched.
