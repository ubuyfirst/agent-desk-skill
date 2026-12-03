# The desk

One page for everything you work on with an AI coding agent. It shows what you worked on lately and where your sessions went, every project and where it stands, and what waits on you. Each project also has the files you need and a prompt ready to pick it back up.

![The desk's home page: counts across the top, this week's two, yesterday's sessions by project, and today's dates](docs/screenshot.png)

## Made to fit how you already work

The core is the same for everyone: a record per project, one page, a few scripts. The wiring is yours.

- **Setup reads your folder first and hands you a wiring guide.** The first run looks at how you already work: your status files, next-session prompts, session logs, tracker, calendar, GitHub and scheduled jobs. It tells you which features work today. For each of the rest, it says what that feature runs on and the one step that turns it on. [More below.](#setup-a-light-install-and-a-wiring-guide)
- **It runs every morning on its own.** Say yes at setup, and it schedules a morning run that refreshes the page and opens it before you sit down.
- **It works in the editor you already use.** That can be Claude Code in the terminal, VS Code, JetBrains or the desktop app, or Codex, Cursor, or any agent that can follow a `SKILL.md`. The page is one HTML file and the scripts are plain Node, so nothing ties it to one tool. Session counts read Claude Code's transcripts; with another agent they come from your git log and your sessions table.

## What you get

### A dashboard of your recent work

The top of the page shows where your time went and where each thing stands.

- **Yesterday's sessions**, by project: how many chats, how long, how many commits. A bar shows how heavy the day was, and a mark shows where the project stands. Each project gets one sentence on what got done and what's left. Tabs go back seven days. `desk/sessions.js` counts them with no model. From a transcript it keeps only the times, how often each project's folder is named, and the chat's title, never the text.
- **This week's two:** the two projects that matter most this week, each with a status: ○ not started, ◔ started, ◑ partly, ◕ done and waiting to be handed off, ➜ handed off, ✓ completed. Last week's two stay beside them with where they ended.
- **Last 24 hours:** what changed since the last read, project by project.
- **Active with you:** the projects you're on right now, three at most (you can change the number).

### A projects board that keeps things organized

Each project has one record: its goal, the current milestone, where it stands, a few-word status ("Waiting on your layout pick"), who has it, and what waits on you. The agent keeps the records up to date. They are plain JSON files you can open yourself.

Every project carries a **priority** (urgent, high, normal, low), a **stage** on your own ladder (the default is Intake → Prototype → Review → Hand off → Build → Done, and a project you set aside is parked), a **lane** for its workstream if you use lanes, and a **short name** so the list stays easy to scan.

Below the top band, the home page ranks what waits on you:

- **Waiting on you:** who waits, since when, and the default (what happens if you say nothing). Whatever blocks someone now comes first, then dates this week, then the oldest.
- **Close out and hand off:** things one step from done, like a message drafted and not sent, a post or a sign-off.
- **Check this:** two records that disagree, like two different due dates.
- **Nothing moving:** stalled projects you can park. Parking one writes a note with the way back in.

### Views: List, Split and Map

The Projects view shows your projects three ways.

**List** opens first. Projects sit in folders: area, then topic, then project. An area can be a product, a course or a client, and its topics can be modules. You can group them another way (by lane, priority, stage or who has it), sort them (worked on lately, priority, stage, name) and filter them. Click a project to open a small card with its status, goal and milestone, and a box for a note.

![The Projects view as a list, grouped in folders by area and topic](docs/projects-list.png)

**Map** draws every project as a dot. The size of the dot is the time you spent on it in agent sessions. Each dot is tied to its area and topic, its lane or the person who has it; you pick which. By default the map shows only the projects on the list. Switch to **Everything** to see them all.

![The Projects view as a map: one dot per project, sized by session time](docs/projects-map.png)

**Split** puts the scrolling list beside the map, for a wide screen.

![The Projects view split: the list on the left, the map on the right](docs/projects-split.png)

### Quick actions

You can act from the page without starting a chat:

- **Leave a quick update** on any project with its note button, wherever it shows.
- **Change a priority** with a click on its flag.
- **Answer what waits on you:** tick **go with that** to take the default, or type your own answer.
- **Drop anything in the backlog box.** The agent files it against the right project when the fit is plain.

Then press **Copy my answers** and paste the block into your chat. The agent acts on each line and tells you what it did: done, drafted and waiting for your "send it", or not done and why.

### Your files one click away, and the next session ready

You don't have to open a chat to find a project's files. Each project's page puts them in front of you:

- **Review now:** what waits for your look, one click each. That can be a prototype, a research write-up that needs your notes, or a pull request.
- **Close out:** what's one step from done and where it goes next, like the hand-off email to send or the assignment to submit.
- **Resume in a new chat:** a ready first message that puts a fresh chat back where the project left off. Copy it, paste it, and you're working again. The files to open sit beside it.

### Also: your projects in Obsidian

If you use Obsidian, `node desk/vault.js` writes the same records as a vault in `desk/vault/` (or wherever `vault.path` points). You get a page per project filed by area and topic, a page per area, topic and person, a few views (What's next, By person, To review, Handed off, Closed) and a Home page. It rewrites only the files it wrote, so your own notes in the vault stay.

For the full tour of the page, see [docs/FEATURES.md](docs/FEATURES.md).

## Setup: a light install and a wiring guide

There is no form to fill in. The first time you type `/desk`, the agent looks at the folder you run it in and works out how you already work.

### What the first run does

1. **It scans your folder, read-only.** `desk/scan.js` lists your agent harness (Claude Code, Codex, Cursor and others) with its skills, agents and hooks, and the names of your MCP servers. It finds your project folders, status files, kickoff and resume files, session logs, boards, goals files and git repos. It records names, counts and paths.
2. **It checks what it can reach now.** A server that is set up but signed out counts as present and not ready.
3. **It reads the top of a few files**, eight at most, to learn their shape: your instruction file, a few status files, the newest kickoff file and your sessions table.
4. **It writes `desk/SETUP-NOTES.md`.** The notes say what it found, what kind of user it takes you for (a student, a team lead, a solo developer…) and how the desk will read your work. They have a **Feature readiness** table and end with your **wiring guide**: the steps that turn on everything not yet on, in order, each with who does it and about how long it takes.
5. **It sends you one message** of up to ten numbered guesses, each with a default. Fix any of them by number, or reply "go". There is no second round of questions.
6. **It writes a light config** (`desk/desk.config.json`), does the first read and opens the page. If you said yes to the morning run, it schedules it then. It shows you the command first and tells you how to remove it.

### What it never does

- It writes only inside `desk/`. The one thing it adds outside that folder is the morning run, and only after your yes.
- The scan never records a token, an environment value or a full command. It opens no network connection.
- The scan and the notes stay on your machine. The `.gitignore` lines in the quick start keep them out of git.

Two rules hold on every run:

1. **It only reads your sources.** It never comments, changes a status, commits or pushes on its own.
2. **Anything that reaches a person waits for you to say "send it".** It shows you the full text and who gets it first. A tick on the page records your decision. Sending still waits for your "send it".

### The readiness table and your wiring guide

Each feature runs on something in your setup. The readiness table has one row per feature: projects and their records, priority flags and lanes, the list and its folders, the map, this week's two, Last 24 hours, the sessions panel, the waiting-on-you rows, resume prompts and review links, the vault, and the morning run. Each row says what drives the feature, what the scan found, a status (**on**, **ready**, or **needs a step**) and the one step that turns it on. For example:

| Feature | What drives it | What it found | Status | The one step that turns it on |
|---|---|---|---|---|
| Projects and their records | a status file and a kickoff file in each project folder | 3 project folders, each with both | ready | Nothing: the first read writes the records. |
| Priority flags and lanes | `priority` on each record; `lanes` in the config | no lanes yet | ready | Flags work from the first read. Lanes are optional. |
| This week's two | a goals file, due dates, the calendar | `goals.md` | ready | Say yes, or swap one, when the first read proposes them. |
| The sessions panel | your Claude Code transcripts, the git log, a sessions table | a sessions table; no git repo | ready | Nothing. Commits count too once the folder is a git repo. |
| Resume prompts and review links | a next-session prompt in each project folder | 3 of 3 folders | ready | Nothing: each read turns the newest prompt into **Resume in a new chat**. |
| The vault | `node desk/vault.js` | Obsidian not found | needs a step | Run `node desk/vault.js` and open `desk/vault/` in Obsidian, if you use it. |
| The morning run | a scheduled job running `schedule/desk-morning` | no desk job found | needs a step | Say yes at setup and it schedules it. |

The wiring guide puts those steps in order:

```
1. Say "go" to the steering message (you, a minute). The first read fills the board.
2. The morning run: say "yes 10" (you, a word; the agent, two minutes).
3. The vault, if you use Obsidian: run node desk/vault.js after the first read (you, two minutes).
```

To see a whole first run, look at `example/harness/` (a made-up project) and `example/harness-scan/` (its scan, the notes, the steering message and the config that came out).

## Quick start (5 minutes)

You need [Node.js](https://nodejs.org) 16 or newer. The [GitHub CLI](https://cli.github.com) (`gh`) is optional.

**1. See the example.** It is one made-up student's projects.

```bash
git clone https://github.com/ubuyfirst/agent-desk-skill.git
cd agent-desk-skill
node desk/render.js --data example
```

Open `example/index.html` in a browser. Click a project and try **Resume in a new chat**. Press **Projects** at the top of the left rail and switch between List, Split and Map. Then tick a few boxes and press **Copy my answers**.

**2. Install the skill.**

| Harness | Where `skill/` goes |
|---|---|
| Claude Code | `.claude/skills/desk/` in your project, or `~/.claude/skills/desk/` for all projects. Type `/desk`. |
| Codex, Cursor and others that read `SKILL.md` folders | That harness's skills folder (many read `.agents/skills/desk/`). Check your harness's docs for the exact path. |
| A harness without skills | Put the folder anywhere. Add one line to `AGENTS.md` (Codex) or a rule in `.cursor/rules/` (Cursor): *When I say "desk", follow `skill/SKILL.md`.* |

`disable-model-invocation: true` in `SKILL.md` is a Claude Code setting: the skill runs only when you call it. Other harnesses ignore it. If your harness doesn't know `/desk`, type "run the desk" instead.

**3. Copy the scripts.** Copy the `desk/` folder to your project's root. Your data will live next to the scripts.

**4. Run it.** Type `/desk`. The first run is the setup above. It ends by opening `desk/index.html`.

**5. Keep your data out of git.** The data names people and what they wait for. Add these lines to your `.gitignore`:

```
desk/desk.json
desk/projects/
desk/answers/
desk/backlog.json
desk/index.html
desk/*.log
desk/scan.json
desk/scan.md
desk/SETUP-NOTES.md
desk/vault/
```

## Every day

| You want | Do |
|---|---|
| A fresh read | `/desk` |
| To pick a project back up | `/desk resume capstone`, or press **Resume in a new chat** on its page |
| To answer what waits on you | Tick and type on the page, press **Copy my answers**, paste the block into the chat |
| New ages, pull request states and session counts, with no agent | `node desk/refresh.js` (add `--offline` without GitHub, `--no-sessions` to skip the count) |
| Your projects in Obsidian | `node desk/vault.js` |
| To run the assessment again | `/desk setup` |
| To check a folder before you share it | `/desk scrub`, or `node desk/scrub.js path/to/folder` |

## Make it run every morning

Have the page refreshed and open on your screen before you sit down. Setup offers to schedule this for you; say yes and it does. To do it by hand, each script below runs the agent headless, with no chat open. The agent may read, and it may write only inside `desk/`. If the agent run fails, the script falls back to `refresh.js`. The page still opens, with current ages.

| Where | How |
|---|---|
| **Windows** (Task Scheduler) | `schedule/desk-morning.ps1`. Try it by hand with `-ProjectDir "C:\path\to\your-project"`. The commands to schedule it are at the top of the file. |
| **macOS** (launchd) | `schedule/local.desk.morning.plist` runs `schedule/desk-morning.sh`. The steps are in the file. |
| **Linux** (cron) | `schedule/crontab.txt` has the line to add with `crontab -e`. |
| **Claude Code in the cloud** | `/schedule` sets up a cloud routine with `schedule/morning-prompt.md` as its prompt. It runs on a copy of your repo in the cloud. It can't open a page on your screen, and your desk data would have to live in a private repo. For most people the local run is simpler. |
| **Another agent** | Swap the `claude -p ...` call in the script for your harness's headless mode (Codex: `codex exec`), with its own read-only settings. |

The local scripts run `claude -p` with a short allow list: read tools, writes inside `desk/`, `node desk/*.js` and `gh pr`. Add your tracker's and calendar's read-only MCP tools to that list.

## Before you share: scrub

Your desk names people, and your harness holds keys. Before you push or share anything the agent wrote, or your own changed copy of this skill, run:

```bash
node desk/scrub.js path/to/folder --names my-names.txt
```

It only reads, and it opens no network connection. It flags:

- **High:** API keys and tokens, private keys, signed tokens, and passwords written into settings or links. The output masks them.
- **Medium:** email addresses, phone numbers, home-folder paths, your computer's user name, your git name and email, the names in your list and in your config, and desk data that git tracks.
- **Low** (with `--all`): IP addresses and files too big to read.

It also checks images and PDFs for names and emails in their metadata. It exits 1 when there is something to look at. That lets you use it in a pre-push hook. To accept a finding you have checked, add it to `.scrubignore` as `path-glob:regex`. Keep `my-names.txt` outside the folder you scan. If a key was ever pushed, revoke it and make a new one. Deleting it doesn't remove it from git history.

## Adapt it

Everything lives in `desk/desk.config.json`. Start from `skill/desk.config.example.json`.

- **Stages:** any ladder of any length. A course ladder could be `Reading → Assignment → Draft → Feedback → Submitted`. Set `closeout_stage` to the stage that means "one step from done".
- **Areas and topics:** `apps` lists your top-level groups (products, courses, clients) in the order you want them, each with its `modules` (topics). A record's `area` and `subarea` name them. A plain list of names works too.
- **Lanes:** `lanes`, optional workstreams that cut across areas, as `[{ "code": "grades", "label": "Grades" }]`. With no lanes, the page hides every lane control.
- **Review stages:** `review_stages`, the stages that mean a version waits for your review.
- **Sessions and vault:** `sessions` (turn the count off, set the transcripts folder or the gap that ends a session) and `vault` (where the vault goes).
- **Sources:** where the agent reads. Use any mix of `local` folders, `github`, a `tracker` (Linear, Jira, Trello or anything you reach through an MCP server) and a `calendar`. Plain markdown folders are enough.
- **Labels:** the section titles, the words for area, topic and lane, the word for a task ("Card", "Issue"), the date style (`m/d`, `d/m`, `iso`) and the cap on active projects (`max_active`).

The data shapes are in `skill/CONTRACT.md`: a project record, the board's rows and the answers block. If you change what the agent writes, change the contract first.

## What's in the folder

```
skill/      SKILL.md (the modes), SETUP.md (the first run), CONTRACT.md (the data), desk.config.example.json
desk/       render.js (draws the page), projects-view.js (the Projects view: list, split, map),
            refresh.js (the no-model refresh), sessions.js (the session counts), vault.js (the Obsidian vault),
            scan.js (the setup scan), scrub.js (the check before you share)
example/    a made-up student's desk; render it with --data example
  harness/        a made-up project for the setup scan
  harness-scan/   what setup produced for it
schedule/   morning-run examples for Windows, macOS, Linux and Claude Code
docs/       the screenshots and FEATURES.md
CHANGELOG.md  what changed in each release
```

## License

MIT. See [LICENSE](LICENSE).

## Changelog

What changed in each release: [CHANGELOG.md](CHANGELOG.md).
