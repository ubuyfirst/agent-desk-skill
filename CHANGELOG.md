# Changelog

## 2026-12-03

### Added

- A Projects view beside the desk: every project in one list, in folders by area and topic, that you can group by lane, priority, stage or who has it, sort by what you worked on lately, and filter.
- Split and Map: the list beside a map of your projects (one dot each, bigger when you spent more time on it this week), or the map on its own.
- A card for every project: click it in the list or on the map to see what it is, where it stands, its goal and milestone, pick its priority, and leave a note.
- A count strip on the desk: to review, to hand off, people waiting, yours to move, out of your hands and stalled, each opening the list on those projects.
- A sessions panel: yesterday's agent sessions by project, with how heavy the day was and one sentence on each, and a tab for each of the last seven days.
- `desk/sessions.js`: counts your chats, time in session and commits per project and day from your Claude Code transcripts, git log and sessions table, with no model.
- Last 24 hours: one small control in the header that opens what changed since the last read, project by project.
- A short name, a few-word status and a lane for each project (`alias`, `status_line`, `lane`), shown in the left rail, the list and the map.
- Your own areas, topics and lanes in `desk.config.json` (`apps` with their `modules`, and `lanes`), so the folders and filters follow your courses, products or clients.
- A note button on any project, wherever it shows; your note goes out with Copy my answers.
- `desk/vault.js` and `/desk vault`: your projects as an Obsidian vault, filed by area and topic, open and closed apart, with a page per person and ready-made graph maps.
- A feature readiness table in the setup scan and in `SETUP-NOTES.md`: for each feature, what drives it, whether setup found it, and the one step that turns it on.
- A left rail that folds away, and that can list your projects by what moved last.

### Changed

- The week and sessions band opens compact, one or two lines a project; "Show the full band" opens it all, and the page remembers.
- A priority flag opens a menu of the four priorities instead of cycling on each click, and your pick stays on the page until the next read records it.
- How the read ran now sits inside Last 24 hours instead of under the page title.
- `refresh.js` and the morning scripts count your sessions before they draw the page (`--no-sessions`, or `"sessions": { "count": false }`, turns that off).
- The left rail shows each project's short name, finds it by its full name too, and nests topics under their area.
- The example desk has more made-up projects, so every new feature shows something.

### Not included

- Counting threads from another chat app's desktop: that reader depends on one app's local files, so the sessions panel counts Claude Code transcripts, commits and your sessions table only.
- A schedule for the vault: run `node desk/vault.js` when you want it fresh.

## 2026-11-17

- First public version: render, refresh, setup scan, scrub.
