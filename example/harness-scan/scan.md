# Harness scan (2026-12-03 17:08)

Read-only inventory by desk/scan.js v2. Root: `harness`. User level: skipped. 6 folders in 46 ms.

## Harness
- Detected: claude-code
- Instruction files: CLAUDE.md (15 lines)
- Skills: 2 (session-gate, study-notes)
- Skill packs (lock file): 0
- Agents: 0 (none) · commands: 0 · Cursor rules: 0 · plugins enabled: 0
- Hooks: SessionEnd ×1

## Session lifecycle
- End of session: SessionEnd → session-end-marker.js
- Start of session: no hook
- Session-gate-looking skills or rules: session-gate
- Close-step-looking skills: none
- Sessions tables: sessions.md (3 rows)
- Kickoff / resume files: 3 · memory files: 0

## Work structure
- Project folders: 3 (3 top-level), 3 with a status file, 3 with a kickoff file
- Boards: none
- Goals / lanes: goals.md · weekly roll-ups: 0 · ADR folders: 0 · glossary: none
- Decision sheets: 1 · open-items files: 0 · ledgers/queues: 0 · exchange folders: 0 · intake folders: 0

## Data sources
- MCP servers: 2
  - tracker: trello (writes denied)
  - calendar: school-calendar
- Permission rules: allow 2 · deny 3 · ask 0
- Git repos: 0 (no remotes) · gh on PATH: yes
- Scheduled jobs: not checked (pass --schedulers)

## Cues
- User type signals: student 2
- Stage words in status files: Prototype 1 · Assignment 1 · Hand off 1
- Project type words: capstone 1 · assignment 1 · site 1

## Feature readiness

on: the desk shows it now · ready: what drives it is here, the next read fills it · needs a step: see the last column. The agent copies this table into SETUP-NOTES.md and corrects it with what it can reach at runtime.

| Feature | What drives it | What the scan found | Status | The one step that turns it on |
|---|---|---|---|---|
| Projects and their records | one record per project in desk/projects/, written by each read from your project folders (status file, newest kickoff, decision sheets) | 0 records on the desk; 3 project folders, 3 with a status file | ready | Run /desk: the first read writes a record per project folder. |
| Priority flags and lanes | priority on each record (the read sets it, you change it from the page); lanes in desk.config.json, and lane on each record | 0 lanes in the config; 0 of 0 records with a lane; goals or lanes files: goals.md | ready | Flags work from the first read. For lanes, add "lanes": [{ "code": …, "label": … }] to desk.config.json; goals.md looks like where they come from. |
| The list and its folders | apps (or areas) in desk.config.json, each with its modules (topics); area and subarea on each record | 0 areas in the config, 0 with topics; 0 of 0 records with a topic; project folders sit under: projects | ready | The list works with one folder per area. For topic folders, name them in desk.config.json: "apps": [{ "name": …, "modules": [ … ] }]. |
| The map | the same records; a dot's size is your session time on it this week (the sessions panel's counts) | 0 records; session counts: not yet | ready | It draws as soon as there are records; dots get their size once the sessions panel counts. |
| This week's two | week_two in desk.json, proposed by the read on a new week from your goals, deadlines and calendar; your yes is kept in week_note | not set; goals files: 1; calendar servers: school-calendar | ready | Say yes (or swap one) when the read proposes the two. |
| Last 24 hours | last_day and note in desk.json, written by every read: what changed since the read before | no desk.json yet | ready | Nothing: it fills from the second read on. |
| The sessions panel | sessions.js counts, with no model, the Claude Code transcripts for this folder, the git log and your sessions table; the read writes one sentence per project and day | transcripts not checked (--no-home); git repo at the root: no; sessions table: sessions.md | ready | refresh.js counts them every morning; run node desk/sessions.js to count now. |
| The waiting-on-you board rows | the read's sources: decision sheets and open-items files in your project folders, your tracker (an MCP server, read only), GitHub pull requests (gh), mail and calendar | decision sheets: 1; open-items files: 0; tracker servers: trello; gh: yes; mail servers: none | ready | Check at setup which of these you can reach now; a server that needs sign-in is not a source yet. |
| Resume prompts and review links | a next-session prompt in each project folder (the newest becomes the project's Resume in a new chat, a first message to copy); review, closeout and resume.open on each record, the files and links one click away | 3 of 3 project folders with a next-session prompt (3 prompts in all); 0 of 0 records with a resume prompt; 0 with review links | ready | Nothing: each read copies the newest prompt into the record and links what waits for your review. |
| The vault | node desk/vault.js writes the same records as an Obsidian vault (default desk/vault/); vault.notes_dir adds the notes your agent keeps | Obsidian: not checked (--no-home); agent memory: none found | needs a step | It needs records first: run /desk, then node desk/vault.js. |
| The morning run | a scheduled job that runs schedule/desk-morning (Task Scheduler on Windows, launchd on macOS, cron on Linux) so the page is fresh and open before you sit down; it falls back to refresh.js when the agent run fails | not checked (pass --schedulers) | needs a step | Say yes at setup and the agent registers schedule/desk-morning.ps1 (the commands are at the top of that file); or run them yourself. |

This file and scan.json stay local. The agent reads them, samples a few files, and writes SETUP-NOTES.md.
