# AI usage summary

Codex/Cursor added sleep, water, and exercise logging next to the original mood log. Sleep stores hours, a 1–5 quality rating, and the wake-up date, with one entry for each date; a duplicate is rejected and that night is changed by editing it. Water is logged as separate drinks in milliliters against a daily goal, and the page shows today's total, a progress bar, and the amount still left. Exercise stores an activity name and a duration in minutes. Entries in all three can be edited or deleted.

Codex/Cursor added an optional journal note on each mood entry, up to 2,000 characters. The note is saved with that mood and shown as plain text in the tracker and in History.

Codex/Cursor added a statistics view for a chosen date range, with shortcuts for this month and this year. The summary shows average mood, average sleep, water logged, and exercise minutes, and days with no entries stay out of the averages. A mood streak counts consecutive local calendar days ending today or yesterday, and several moods on one day count as one day. The same range feeds a daily or monthly mood trend, a calendar heatmap, and a sleep-versus-mood plot that pairs each night with the average mood on its wake-up date. Monthly averages weight each mood entry equally.

Codex/Cursor added email and password accounts, with guest mode still keeping logs in the browser. Passwords are stored as salted scrypt hashes, and a signed-in session lasts seven days in an HttpOnly cookie. Guest logs stay in the browser until the user confirms copying them into the signed-in account from Data Management. Accounts and tracker data are stored in a free Supabase Postgres database.

Codex/Cursor added JSON export and import for every tracker, and the import still accepts the original mood-only backup. A file that does not match the expected shape is rejected, and the logs already on the page stay as they are.

Codex/Cursor added a Light/Dark switch on the top bar and the sign-in screen. The knob shows which appearance is on, and the switch works from the keyboard. The choice is saved in this browser and then overrides the system color scheme; logging out leaves that choice in place. Until a choice is saved, the page follows the operating system.
