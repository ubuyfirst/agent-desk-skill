# Setup notes

Written by `/desk setup` from `scan.json` (in this folder) and five sampled files. Made up, like everything in `example/`. In a real setup this file is `desk/SETUP-NOTES.md` and stays local.

## What I found

- **Harness:** Claude Code at the project level (`CLAUDE.md`, 15 lines; `.claude/settings.json`). No user level was read for this example (`--no-home`).
- **Skills:** 2. `session-gate` names each chat and appends a row to `sessions.md`; `study-notes` turns lecture slides into a study sheet. No agents, commands or plugins.
- **Hooks:** one SessionEnd hook, `session-end-marker.js`, which drops a marker file. Nothing reads the markers yet.
- **Session lifecycle:** a sessions table (`sessions.md`, 3 rows: when, title, project, stage), written by the session gate. Every project has a `NEXT-SESSION-PROMPT.md`.
- **Work structure:** 3 project folders under `projects/`, each with a `STATUS.md` whose first block carries a status, a stage and a date. One decision sheet (`projects/capstone-study-rooms/decisions.md`, two questions with defaults). A goals file (`goals.md`, G1 to G3, one per project).
- **Sources:** two MCP servers in `.mcp.json`: `trello` (stdio; its create, update and comment tools are denied in settings, so it is read-only by policy) and `school-calendar` (http, one read tool allowed). No git repos; `gh` is on PATH.

## What I think you are

A **student**. The cues: a capstone and a numbered course assignment among three projects, a due date in a status block, a study-notes skill, and goals written per term. The third project, a club site, is club work rather than school work.

Project types: capstone, assignment, club site.

## How the desk will read your work

| Source | What I read | When |
|---|---|---|
| `projects/*/STATUS.md` | the first block: status, stage, updated, due | every read |
| `projects/*/NEXT-SESSION-PROMPT.md` | the newest one per project: where it left off, and the seed of "Resume in a new chat" | every read |
| `projects/*/decisions.md` | open questions with their defaults, as decisions you owe | every read |
| `sessions.md` | rows since the last read: which project you worked on, so I can tell active from stalled | every read |
| `goals.md` | G1 to G3, to propose this week's two | on a new week |
| Trello (`trello` server) | cards assigned to you and comments since the last read, read only | every read |
| School calendar (`school-calendar` server) | the next five days | every read |

## Feature readiness

From the table in `scan.md`, corrected with what I could reach at runtime. **on**: the desk shows it now. **ready**: what drives it is here, and the first read fills it. **needs a step**: the last column says what.

| Feature | What drives it | What I found | Status | The one step that turns it on |
|---|---|---|---|---|
| Projects and their records | a record per project in `desk/projects/`, from each project's `STATUS.md`, `NEXT-SESSION-PROMPT.md` and `decisions.md` | 3 project folders, each with a status file and a kickoff | ready | Nothing: the first read writes the three records. |
| Priority flags and lanes | `priority` on each record; `lanes` in `desk.config.json` and `lane` on each record | no lanes yet; `goals.md` has G1 to G3, one per project | ready | Flags work from the first read. Lanes are optional: ask, and I'll make G1 to G3 your lanes. |
| The list and its folders | `apps` (or `areas`) with their topics in the config; `area` and `subarea` on each record | two areas, School and Club, no topics | ready | Nothing: the list shows one folder per area. Topics can wait until an area has more projects. |
| The map | the same records; dot size from the session counts | no records yet | ready | Nothing: it draws after the first read. |
| This week's two | `week_two` in `desk.json`, proposed from `goals.md`, the due dates and the calendar | `goals.md`; `school-calendar` answers | ready | Say yes (or swap one) when the first read proposes them. |
| Last 24 hours | `last_day` in `desk.json`, written by every read | no read yet | ready | Nothing: it fills from the second read on. |
| The sessions panel | `sessions.js`: your Claude Code transcripts for this folder, the git log, `sessions.md` | `sessions.md` (3 rows); no git repo; transcripts not checked (the example skips the user folder) | ready | Nothing: the morning refresh counts them. Commits count too once the folder is a git repo. |
| The waiting-on-you board rows | decision sheets, Trello cards, the calendar | the capstone's `decisions.md`; `trello` answers, read only | ready | Nothing. A "yours to decide" file in the other two projects would add their questions (see suggestion 2). |
| Resume prompts and review links | a `NEXT-SESSION-PROMPT.md` in each project folder; review and close-out links on each record | all three projects have a next-session prompt; the capstone's prototype v2 waits for your review | ready | Nothing: each read turns the newest prompt into **Resume in a new chat** and links what waits for you. |
| The vault | `node desk/vault.js`, from the records | no records yet; Obsidian not checked | needs a step | After the first read, run `node desk/vault.js` and open `desk/vault/` in Obsidian, if you use it. |
| The morning run | a scheduled job running `schedule/desk-morning.ps1` | no desk job among your scheduled tasks | needs a step | Say "yes 10" and I'll schedule it for 6:30 on weekdays, after the first read. |

## Your wiring guide

What turns on the rest, in order. Everything else is on after the first read.

1. **Say "go"** to the steering message (you, a minute). The first read writes the three records, this week's two and the board.
2. **The morning run:** say "yes 10" (you, a word; me, two minutes). I show the Task Scheduler command before I run it, and how to remove it.
3. **The vault**, if you use Obsidian: run `node desk/vault.js` after the first read and open `desk/vault/` as a vault (you, two minutes).
4. **Questions for the other two projects:** a "yours to decide" file in each (me, on your yes to suggestion 2).

## Gaps and suggestions

Offers only. Nothing here is built without your yes.

1. **A close step for your SessionEnd markers.** The hook drops markers that nothing reads. A small close step could turn each marker into one row of a ledger (date, project, no prompt text). Your sessions table already covers most of this, so it is optional.
2. **A decision sheet per project.** Only the capstone has one. A "yours to decide" file in the other two would keep a question from being asked twice.

## What I won't touch

- Trello and the calendar: read only, as your settings already require.
- `CLAUDE.md`, `.claude/`, `.mcp.json`, your hooks and your skills: read once at setup, never changed.
- Your project folders: read on every desk read; written only when you answer from the page (a decision recorded verbatim, a park note).
- No commits, pushes, posts or messages. Anything that reaches a person waits for "send it".

## Open after setup

Nothing.
