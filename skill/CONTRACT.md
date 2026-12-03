# The desk: contract

What the data looks like and what each answer does. The skill (`SKILL.md`) says when to write it, and `desk/render.js` draws it.

## Two kinds of fact

| Kind | Examples | Who writes it | When |
|---|---|---|---|
| **Judged** | a project's stage, its decisions, the ranked list, who waits and why, what is parked | the agent running `/desk` | when you ask, or in the morning run |
| **Mechanical** | the state of each named pull request, feature pull requests merged in 7 days, every age in days, the session counts per day and project | `refresh.js`, `sessions.js` and `render.js`, with no model | every morning, and at each `/desk` |

`refresh.js` writes only `auto` and the `state` fields on a `pr`; `sessions.js` writes only `auto.sessions`. The page's header says how old the judged read is, and shows a banner once it is a day old.

## The scripts

| Script | What it does |
|---|---|
| `render.js` | draws the page from the data folder; needs `projects-view.js` beside it |
| `projects-view.js` | the Projects view: the list and the map (required by `render.js`) |
| `refresh.js` | the morning check: pull request states, then `sessions.js`, then `render.js` |
| `sessions.js` | the counts behind the sessions panel, with no model |
| `vault.js` | the same records as an Obsidian vault (optional) |
| `scan.js` | the read-only setup scan and its feature readiness table |
| `scrub.js` | the privacy check before you share a folder |

## Files (all in the data folder, default `desk/`)

| File | What |
|---|---|
| `desk.config.json` | your stages, areas, sources and labels (see `desk.config.example.json`) |
| `desk.json` | the board's rows |
| `projects/<slug>.json` | one record per project |
| `backlog.json` | things you dumped in the backlog box, once filed |
| `answers/` | your pasted answer blocks, verbatim |
| `index.html` · `refresh.log` | the page and the morning log |
| `scan.json` · `scan.md` | what `scan.js` found in your harness at setup (names, counts and paths; no secrets), ending with the feature readiness table |
| `vault/` | the Obsidian vault, if you run `vault.js` (`vault.path` moves it) |
| `SETUP-NOTES.md` | the agent's reading of your setup: what it found, what it thinks you are, how it will read your work, suggestions |

The data names people and what they wait for, and the setup files describe your harness. Keep them local: they should not go in git.

## desk.config.json

Every key is optional; `render.js` has a default for each. Setup writes only the keys it has a value for.

| Key | What |
|---|---|
| `title` `owner` `command` | the page title, your name as it appears in `on` fields (default `you`), the command the page tells you to type |
| `profile` | `user_type`, `project_types` (a list), `notes` (one line): who setup thinks you are; read by the agent only |
| `stages` `stage_short` `closeout_stage` | the ladder, optional short labels for narrow screens, the "one step from done" stage |
| `apps` | your areas (products, courses, clients) in the order the rail and the list show them, each with its topics: `[{ "name": "School", "modules": ["Capstone", "Coursework"] }]`. A plain list of names works too. Without it, folders follow the records, alphabetically |
| `areas` | the older form of `apps`: a list of names, no topics. `apps` wins when both are set |
| `lanes` | workstreams that cut across areas: `[{ "code": "grades", "label": "Grades" }]`. A record's `lane` holds a code. Without lanes the page hides every lane control |
| `review_stages` | the stages that mean "a version waits for your review"; default: any stage named like Review, Walk, Feedback or Check |
| `labels` | section titles, and the words for area (`area`), topic (`subarea`) and lane (`lane`) |
| `max_active` `date_style` `tracker_label` `page` `today` | the active cap; `m/d`, `d/m` or `iso`; the word before a task id; where the page is written; a frozen today for demos |
| `github` | `repos`, `people` (login to first name), `feature_pattern`: used by `refresh.js` only |
| `scrub` | `names`: people, clients or products `scrub.js` should flag before you share; it also checks `github.people`, your computer's user name and your git identity |
| `lifecycle` | `status_file_names`, `kickoffs_glob`, `sessions_table`, `session_end`: where status, "where it left off" and activity come from |
| `sources` | a list; each has `kind` (`local` `github` `tracker` `calendar` `mail` `meetings` `board` `goals`), plus `path`, `repos` or `via`, `access` (`read`, `read-only by policy`, `not authorized`) and `read` (what to read) |
| `sessions` | for `sessions.js`, all optional: `count` (`false` turns the counts off), `root` (the project folder, default the data folder's parent), `transcripts` (where the chat transcripts are, default Claude Code's folder for the root), `gap_minutes` (15), `days` (7), `min_mentions` (3), `shared_logs` (files every session appends to), `skip_commits` (a pattern for commit subjects to leave out), `unattended` (a pattern for the first message of a scheduled run) |
| `vault` | for `vault.js`, all optional: `path` (default `vault/` in the data folder), `notes_dir` (a folder of notes your agent keeps, copied beside their projects), `notes_map` (note file name to project slug, or to `{ "area", "topic" }`) |

## Stages

The ladder comes from `stages` in the config. The default is:

`Intake` → `Prototype` → `Review` → `Hand off` → `Build` → `Done`

| Stage | Means |
|---|---|
| Intake | An idea or brief is forming; nothing is built yet. |
| Prototype | A version is being built or revised and is not ready for your review. |
| Review | A version waits for your review. Decisions are open. |
| Hand off | Your decisions are made. What is left is finishing: a send, a post, a sign-off, a package. |
| Build | Someone else (a teammate, a contractor) is building it. |
| Done | Shipped, submitted, closed or retired. |

A course ladder works the same way: `Reading` → `Assignment` → `Draft` → `Feedback` → `Submitted`. `closeout_stage` in the config names the stage that means "one step from done", and projects in it sort first in Close out.

**`state`** is one of these:
- `active`: worked on with you in the last 7 days.
- `out of your hands`: someone else has it.
- `stalled`: the next step is yours and nothing has moved for 7 days.
- `parked`
- `done`

**`priority`** is one of these:
- `urgent`: someone is blocked now, or there is a date within 7 days.
- `high`: due this month, or someone has waited more than 7 days.
- `normal`
- `low`

Click a flag anywhere on the page (or use a project's card) and pick one of the four. The pick shows everywhere at once, travels in the answers block as `<slug>.priority`, and stays in this browser across reads until the record carries it (Clear drops it).

## A project record

`projects/<slug>.json`. Every key is present, set to `null` or `[]` when unknown. All dates are `YYYY-MM-DD`. The page computes the ages.

| Key | What |
|---|---|
| `slug` `name` | id (letters, digits, dashes) and display name |
| `alias` | the short name, two to four words, the way you say it. The rail, the list and the map show it; the full `name` stays in the card and on the project's page |
| `area` `subarea` `initiative` | where it sits, shown as a breadcrumb. `area` can hold two areas joined by ` · `; the rail and the list file it under the first. `subarea` is its topic, a folder under the area where the area has more than one. `app` and `module` are read as other names for `area` and `subarea` |
| `lane` | the code of the lane it sits in (from the config's `lanes`); two joined with ` · `, the first being where it is filed. `null` when you use no lanes |
| `status_line` | where it is now, in five words at most ("Waiting on your layout pick", "Theo building CSV export"). Every fresh read keeps it current |
| `scope` `goal` | one or two lines each |
| `milestone` | `what` `due` `on` `note`. `on` is `you` (the config's `owner`) or a first name. |
| `stage` `state` `stage_evidence` `priority` `priority_why` | as above. The evidence says why this stage is right. |
| `opened` `last_activity` `people` `folder` | dates, the people involved, and the project's own folder |
| `task` | `id` `name` `url`: its card in your tracker, if it has one |
| `parts` | `name` `stage` `on` `note`: the pieces, each on its own stage |
| `stands` | three lines on where it stands |
| `who_has` | one line |
| `asking` | `who` `what` `since`: questions people have put to you |
| `calls` | your decisions, in order: `lead` `call` `default` `since` `doc` |
| `closeout` | `what` `kind` `to` `since` `file` `href`. `kind` is `send` · `post` · `task` · `sign-off` · `approve` · `package`. |
| `pending` `changed` | lists of lines |
| `review` | what you have to look at now, newest first: `label` `kind` `href` `version` `dated` `note` |
| `links` | `repo` `branch` `next_doc` (`label` `href`), and `other` (a list of `label` `href`) |
| `resume` | `minutes`, `steps`, `open` (a list of `label` `href`), and `kickoff`: the first message of a resume chat |
| `notes` | your own notes on it, newest first: `when` `text` (from `<slug>.note` answers) |
| `session_names` | optional: the names this project goes by in your sessions table, when the counts miss it |
| `more_folders` | optional: further folders or single files that are this project's own, besides `folder`, so its commits and chats are counted to it |
| `sources` | where the facts came from |

- **`href`s are relative to the page** (`index.html`), or full URLs. A decision doc in markdown or a prototype in HTML opens in a new tab.
- **A decision (`calls`) must make sense read cold.** `lead` gives area · thing · why now. `call` is one plain question. `default` is what happens if you say nothing. `doc` is where it is explained.
- **`closeout` needs no new decision:** a drafted text not sent, a post not made, a sign-off, a package to hand over.
- **`alias`, `lane` and `status_line`:** a new record gets all three. A read keeps `alias` and `lane` as they are unless you changed them, and rewrites `status_line` every time. The status line names the project's own next thing, never where the time went instead.
- **A project's lines are about that project only.** `status_note`, `stands`, `worked` and `left` never say where the time went instead ("Wednesday went to the club site"); that is the sessions panel's job.
- **`resume.kickoff` puts a new chat in position on its first turn.** Use this shape: "Resume <project>. Read <folder>/STATUS.md and <next_doc>. On your first turn, before anything else, give me: where it stands in five lines, the decisions I owe in order with the default on each, and what changed since <date>. The thing I need to review is <label> at <path>: open it for me. Then <the next thing>."

## desk.json

| Key | Rows | Fields |
|---|---|---|
| `read_at` · `note` | | when the agent read (`YYYY-MM-DD HH:MM`), and how the read ran: what was read, what failed, what was not read. The page shows `note` only inside Last 24 hours |
| `last_day` | what changed since the read before, by project | `window` (e.g. "Tue 07:45 to Wed 07:45"), `headline` (one line of counts, e.g. "1 closed · 3 new · 1 to send"), `items`: `slug` `project` `bullets` (at most four, 16 words each; a bullet may open with Closed, New, To send or Check) |
| `sessions` | the roll-up of each day's sessions, newest day first, seven days at most | `day` (`YYYY-MM-DD`), `items`: `slug` `project` `status` `summary` `left` `lines` (`when` `line`), and optionally `other`: `project` `summary` for work outside any record that someone has to act on |
| `today` | hard dates in the next five days | `when` `what` `who` |
| `week_two` · `week_two_week` · `week_start` · `week_note` | the week's two priorities; the week as a label; its Monday (`YYYY-MM-DD`); how they were set and your word on them | `slug` `project` `why` `status` `status_note` |
| `week_two_last` | last week's two and where they ended | `week` `set`, and `items` with `slug` `project` `was` `status` `worked` `left` |
| `week_status_scale` | the scale below, in order | |
| `active` · `active_note` | at most `max_active` (default 3) projects in rounds with you | `slug` `project` `next` |
| `waiting` | what waits on you, ranked | `id` (W1, W2…) `slug` `project` `what` `who` `since` `default` `default_ok` `pr` |
| `check` | a record that disagrees with another | `id` (C…) `title` `text` `pr` |
| `out` | projects someone else has | `slug` `project` `who` `last` `prs` |
| `new_work` | work others did that you did not ask for | `window`, and `items` with `id` (N…) `who` `what` |
| `park` | active-looking projects where nothing has moved | `id` (P…) `slug` `project` `waiting` `since` |
| `auto` | written by `refresh.js` and `sessions.js` only | `refreshed_at` `error` `features` · `sessions`: `built_at` `gap_minutes` `error` `days` (`day`, `projects`: `slug` `chats` `minutes` `commits` `rows` `first` `last` `rung` `titles`, and `other` for work no record owns) |

A `pr` is `{ "repo": "owner/name", "number": 12 }`, and `refresh.js` adds `state`, `mergedAt` and `updatedAt`. Set `default_ok: false` when there is no safe default; the "go with that" tick is then hidden.

**Ranking `waiting`:** someone is blocked now; then a date this week; then age, oldest first. The page groups the rows by project in rank order.

**The week status scale.** One scale for both week panels, in this order. A missing `status` shows as `not started`.

| `status` | Mark | Means |
|---|---|---|
| `not started` | ○ | no work on it this week |
| `started` | ◔ | work began |
| `partly` | ◑ | some of it is done |
| `done, to hand off` | ◕ | your part is finished; a send, a post or a package is owed |
| `handed off` | ➜ | it reached the person |
| `completed` | ✓ | nothing is left |

**A new week.** On the first read once `week_start` is more than 6 days ago, move this week's two into `week_two_last`, with their `status`, `worked` and `left`. Then propose the new two.

## The page

Two views share one left rail: **Desk** (the board, what opens first) and **Projects** (`#projects`: the list and the map).

- **The rail:** a search box (it finds a project by its short name or its full name), a filter by area and by topic, and the projects as folders, area › topic › project (a topic folder shows only where an area has more than one), or by what moved last (**Recent**). A project shows by its `alias`. The filters act on both views. **«** folds the rail away, **☰** brings it back; the page remembers.
- **The header:** when the agent read, when pull requests were checked, when the page was built; beside it, **Last 24 hours** opens `last_day` and, under a second fold, `note`.
- **The count strip:** six counts of projects (to review · to hand off · with people waiting · yours to move · out of your hands · stalled), each opening the list on those projects.
- **The top band:** this week's two over last week's two on the left, the sessions panel on the right. It opens compact (a name, a mark and a line or two); "more" opens one, **Show the full band** opens all, and the page remembers.
- **A note on any project,** wherever it shows: the "note" button opens a box; the note travels as `<slug>.note`.

## The Projects view

Built by `projects-view.js` from the same records, with no model.

**Show: List · Split · Map.** List opens first. Split puts the list on the left and keeps the map in view on the right. Map is the map alone, with a card beside it. The page remembers the pick.

**What the records say about a project** (derived when the page is drawn; the strip, the list and the map use the same rules):

| Word on the page | Rule |
|---|---|
| to review | `stage` is one of `review_stages`, and `state` is not done or parked |
| to hand off | it has `closeout` items |
| people waiting on you | `desk.json` `waiting` has rows with its `slug` |
| yours to move | `milestone.on` is `you` (or the config's `owner`), and it is not out of your hands, done or parked |
| out of your hands · stalled | `state` says so |
| who has it | `milestone.on`, as written |
| worked on this week | it has minutes or commits in `auto.sessions` (seven days at most) |
| last activity | the later of `last_activity` and the last day `auto.sessions` has work on it |
| lane | `lane`; a project with two is filed under the first and found under both |

**The list.** One row per project: priority flag · short name with its area › topic, its lane and a note button · status (`status_line`, then the stage) · last activity (and your session time this week) · who has it · yours now (review, items to hand off, people waiting, open decisions) · the goal and the current milestone.

- **Folders** by default: area › topic. Each carries its count and how many in it were worked on this week; a click opens or closes it, **Close all folders** closes them all, and the page remembers. A folder with nothing to show is not drawn.
- **Group by** area › topic, lane (when you have lanes), priority, stage, who has it, or nothing. **Sort** by worked on lately (the default), priority, stage or name.
- **Filters:** all · worked on this week (when there are session counts) · yours to move · to review · to hand off · people waiting on you · out of your hands · stalled; a priority row; a lane row (when you have lanes); the done-and-parked tick (when anything is closed); and the rail's filters.
- **A click on a project opens its card:** area › topic and lane, the short and full name, the status, what it is (`scope`), where it stands (the first of `stands`), the goal and the milestone, who has it, what is yours, last activity, the four priorities, a note box, **Open the project** and **Open what to review**. Escape or a click elsewhere closes it.

**The map.** One dot per project, labelled with its short name. It shows what's on the list (or **Everything**, with the rest faded). Dots are tied to their area and topic, their lane, or who has it. Size is your session time on it this week (minutes, plus 20 a commit). Colour is priority, or stage, or whose move it is. A solid ring: the next step is on you; a dashed ring: out of your hands. A dot fades after 14 days with nothing moving. Drag a dot and it stays (in this browser); **Reset the layout** puts them back.

## The sessions panel

The right side of the top band: a day's agent sessions by project, yesterday first (or the last day with sessions), with a tab for each of the other days of the last seven.

**The counts** come from `sessions.js`, with no model, into `auto.sessions`:

- A **commit** belongs to the project whose folders (`folder`, and `more_folders`) hold most of its files. Commits whose subject matches `sessions.skip_commits` are left out, and so is a commit of nothing but shared logs (`sessions.shared_logs` and your sessions table).
- A **chat** is one Claude Code transcript for the project folder. It belongs, day by day, to the project whose folder it names most (at least `min_mentions` times). Time counts between two lines 15 minutes apart or less; a helper agent's lines count as the chat's. A scheduled run is not a chat. Only time stamps, folder names and the chat's own title are read.
- A **session row** is a row of your sessions table (`lifecycle.sessions_table`), placed by the project it names (slug, name, alias, folder or `session_names`).
- Work no record owns is counted under `other`, and the panel says so in one line.
- Another agent's transcripts are not read yet: point `sessions.transcripts` at a folder of Claude Code–style `.jsonl` files, or rely on commits and your sessions table.

**The weight of a day,** from the counts alone: **heavy** is three hours or more in session, or five or more commits; **steady** is 45 minutes or more, or two or more commits; **light** is anything less. The page draws three, two or one bars.

**The roll-up** is judged: the read writes `sessions`, one item per project with counts that day.

1. `summary` is one sentence, 30 words at most, that tells the arc of the day: the kind of work, the thing, what it was aimed at, how far it got.
2. It opens with the weight when the day was heavy or light ("A heavy build day on…", "One light pass on…"). The weight is the counts' weight, never a feeling.
3. It names things the way you say them: no version numbers, ids, commit hashes or file names.
4. `status` is where the project stood at the end of that day, on the week status scale. `handed off` only when it reached the person.
5. `left` is one line, 20 words at most: what is owed next and by whom, your part first.
6. `lines` is one line per session row of that day: its time, then 16 words at most on what it did.
7. Only that project. What another project did that day is that project's item.
8. Every fact has a source the read can name: the day's rows, commits, chat titles.
9. A day is written once it is over and corrected when it is wrong. The read writes yesterday, and fills any of the last seven days that has counts and no item. A day with counts and no item shows the counts and "No summary yet".

## The vault

`node desk/vault.js` writes the same records as an Obsidian vault, by default `vault/` in the data folder (`vault.path` or `--out` moves it). It is a copy and stays local.

| In the vault | From |
|---|---|
| A folder per area, a folder per topic under it; done and parked projects under `Closed/<area>/` | `area`, `subarea`, `state` |
| One page per project: goal, what's next and on whom, where it stands, waiting on people, to review, still to go out | the record; its properties (`open`, `who_has_it`, `stage`, `lane`, `next` …) and tags (`stage/…`, `status/…`, `pri/…`, `who/…`, `lane/…`, `yours`, `to-review`) |
| A page per area, per topic and per person who holds or was asked something | derived |
| Views: What's next, By person, To review, Handed off, Closed; `Projects.base`, a table with a tab per view | derived |
| A copy of each note your agent keeps, beside its project | `vault.notes_dir`; a note names its project in its frontmatter (`project: <slug>`) or in `vault.notes_map`. Unmatched feedback notes go under "How I work", the rest under "Not sorted yet" |
| Saved maps in the Bookmarks pane, group "Desk maps"; the graph opens as a tree of areas, topics and open projects | `.obsidian/bookmarks.json` (only that group is replaced) and `.obsidian/graph.json` (written when missing, or with `--graph`) |

A re-run replaces every page the script wrote (listed in `.generated.json`) and nothing else. Your own notes go in `My notes/`. The notes folder is only read.

## The backlog

The page has a box where you dump anything. It travels in the answers block as `backlog: <your words>`. Filed rows live in `backlog.json`: `added` `text` `status` (`filed` · `placed: <slug>` · `done`) `project`.

## The answers block

Every row on the page has a box or a tick. **Copy my answers** copies a block like this:

```
/desk answers (desk read 2026-03-11 07:45)
W1: go with what is on record
capstone-study-rooms.c2: ask the library, and cc the advisor
robotics-club-site.x1: show me, then do it
P1: park it
N1: take a look
budget-app.stage: Done
ds-assignment-4.priority: urgent
club-build-night.note: Leo can take the sign-ups; its short name should be "Build night"
backlog: look into the campus GPU cluster
```

| Line | The agent does |
|---|---|
| `W…` or `<slug>.c<n>` with words | Records your words verbatim in the project, takes the decision out of `calls`, notes it in `changed`, and drafts any message that carries it. It shows you the draft. |
| `… : go with what is on record` | The same, with the row's `default` as the decision. |
| `<slug>.x<n>: show me, then do it` | Shows the drafted text and who gets it. It sends, posts or creates on your "send it". |
| `<slug>.x<n>: drop it` | Marks the draft dropped and removes the row. |
| `P…: park it` | Writes a park note in the project's folder (open items, decisions left, the way back in) and sets `state` to `parked`. |
| `P…: keep it active` | Leaves it. If that makes more than `max_active`, it asks which one gives up its place. |
| `N…: take a look` or `review session` | Reads what was built and gives you a short review, or sets up a review session. |
| `<slug>.stage: …` · `<slug>.priority: …` · `<slug>.alias: …` · `<slug>.lane: …` · `<slug>.status_line: …` | Writes it into the record. Your word outranks the agent's reading. |
| `<slug>.note: …` | Records your words verbatim in the project (its folder, or `answers/` when it has none), puts the note at the top of the record's `notes` with the time, and says what in it is an instruction and what it will do about it. A note that corrects the short name, the lane or the status line is acted on like the lines above. |
| `backlog: …` | Appends it to `backlog.json` verbatim, places it against a project when the fit is plain, and says where it went. |
| `C…` with words | Does what the words say. |

A tick is your decision. It is not a send. Anything that reaches a person still shows you the text first and waits for "send it".

The answers are done when every line has been acted on, or named as not done with the reason; the closed rows are gone from the data; and the page has been re-rendered.

## What the desk does not do

- It only reads your sources. It writes only the data folder, plus your project folders through the answers block.
- It never sends, posts, comments or creates a task without your "send it".
- The session counts take only time stamps, how often each project's folder is named, and the chat's own title from a transcript: never what was said. The vault is a copy; your notes folder is only read.
