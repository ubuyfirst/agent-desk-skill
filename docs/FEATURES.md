# A tour of the desk

Everything on the page, section by section. The [README](../README.md) has the short version and the install. The data behind each part is in [`skill/CONTRACT.md`](../skill/CONTRACT.md).

## The home page

The top of the page says when the agent last read your sources. Once that read is a day old, a banner says so. Ages and pull request states stay current, because `refresh.js` updates them with no model.

| Section | What it shows |
|---|---|
| **Today** | Hard dates in the next five days, with who is involved. |
| **This week's two** | The two projects that matter most this week, each with a status mark (○ ◔ ◑ ◕ ➜ ✓) and a one-line note. |
| **Last week's two** | Where last week's two ended: what got worked on and what was left. |
| **Active with you** | The projects you're on now, three at most by default. Go over the cap and the page asks you to park or hand one off. |
| **Waiting on you** | What waits on you, ranked: someone blocked now, then a date this week, then the oldest. Each row has who waits, since when, and a default. |
| **Close out and hand off** | Things one step from done: a drafted message, a post, a sign-off, a package. |
| **Check this** | Two records that disagree, like two different due dates. |
| **Out of your hands** | Projects someone else has, with when they last moved. |
| **New work you didn't ask for** | Work others did that you didn't ask for, so you can take a look. |
| **Nothing moving: park these?** | Projects that look active where nothing has moved. |
| **Backlog** | A box to dump anything. It travels with your answers. The agent files it, and places it against a project when the fit is plain. |

Three more parts sit at the top:

- **Last 24 hours**, beside the read time in the header, opens what changed since the read before, by project. A second fold under it says how the read ran: what was read, what failed and what was not.
- **The count strip:** six counts of projects (to review, to hand off, with people waiting, yours to move, out of your hands, stalled). Each opens the Projects list filtered to those projects.
- **The top band:** this week's two over last week's two on the left, and the sessions panel (**Yesterday's sessions**) on the right. It opens compact; **more** opens one, and **Show the full band** opens them all.

## A project's page

Each project has its own page. Click it in the left rail, or open `index.html#p-<slug>`.

- At the top: the breadcrumb (area, topic, initiative), the priority flag and **Resume in a new chat**, which copies the first message for a fresh chat. The files to open sit beside it.
- The stage track. If the stage is wrong, pick the right one; your pick travels with your answers.
- **Review now:** the decision docs, prototypes and pull requests to look at, each one click away.
- Scope, goal, the current milestone and who it's on, and the project's age.
- **Parts:** the pieces of the project, each on its own stage.
- **Where it stands**, **Who has it** and **What people are asking**.
- **Changed since you last looked** and **Flagged earlier, still pending**.
- **Your decisions, in order:** each one says where it sits and why it matters now, asks one plain question, and gives the default.
- **Close out:** what is one step from done.
- **The cleanest path back in:** the steps to pick the project up again.

## The Projects view

Press **Projects** at the top of the left rail, or open `index.html#projects`. **Show: List · Split · Map** sits at the top, and the page remembers your pick. The three views are described in the [README](../README.md#views-list-split-and-map).

The left rail works in both views: a search box that finds a project by its short name or its full name, a filter by area and by topic, and the projects as folders (area › topic › project) or by what moved last (**Recent**). **«** folds the rail away.

## Answering from the page

Every row has a tick or a box. Your ticks and typing are kept in the browser while you work, so a reload doesn't lose them. **Copy my answers** copies one block, like this:

```
/desk answers (desk read 2026-03-11 07:45)
W1: go with what is on record
capstone-study-rooms.c2: ask the library, and cc the advisor
P1: park it
ds-assignment-4.priority: urgent
backlog: look into the campus GPU cluster
```

Paste it into the chat. The agent saves the block as you wrote it, acts on each line, and reports on each one: done, drafted and waiting for your "send it", or not done and why. The full table of what each line does is in `skill/CONTRACT.md`.

## What runs with no model

| Script | What it does |
|---|---|
| `desk/render.js` | Draws `index.html` from the records. |
| `desk/refresh.js` | Updates pull request states and ages, then re-renders. Use `--offline` without GitHub. |
| `desk/scan.js` | The read-only setup scan. |
| `desk/scrub.js` | The read-only check for keys and personal details before you share. |
| `desk/sessions.js` | Counts your agent sessions per project and day (chats, minutes, commits) for the sessions panel. `refresh.js` runs it first. |
| `desk/vault.js` | Writes the records as an Obsidian vault. |