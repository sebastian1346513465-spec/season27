# Season 27

A strict daily plan, scored. Works as a phone web app and a PC app.

- `app/` is the whole app. No build step. Saves stay on the device.
- `pc/` is the PC helper: Windows notifications, phone reminders, a local AI coach (Ollama) and optional PC time counting.
- Install on Windows: `powershell -ExecutionPolicy Bypass -File pc/install.ps1`. Remove with `pc/uninstall.ps1`. Needs Node.
- Tests: `npm test`.
- `app/board.json` is the world leaderboard. The app shows it once it holds at least `open_at` players.
