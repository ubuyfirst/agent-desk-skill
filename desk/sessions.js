#!/usr/bin/env node
// The desk's session counts: the numbers behind the sessions panel, with no model. Contract: skill/CONTRACT.md, "The sessions panel".
// Per day and per project: the chats, the minutes in session, the commits, the rows of your sessions table, the first and last time.
// It writes desk.json's auto.sessions and nothing else. refresh.js runs it every morning.
//
//   node desk/sessions.js                       data folder = the folder this script sits in; project root = its parent
//   node desk/sessions.js --data my-desk --root path/to/project
//   node desk/sessions.js --transcripts <dir>   where the chat transcripts are (default: Claude Code's folder for the root)
//   node desk/sessions.js --print               show the result and write nothing
//   node desk/sessions.js --chats               also list, on stderr, one line per chat and day (which chats a count rests on)
//   --today YYYY-MM-DD                          count as if it were that day (tests)
//
// What it reads, and only this:
//   - git log of the project root: each commit's time, subject and file names;
//   - your sessions table, if desk.config.json names one (lifecycle.sessions_table): its rows' time, project and stage;
//   - Claude Code's local transcripts for the root (~/.claude/projects/<the root's path with every other character a dash>/):
//     from each line only its time stamp, how often it names each project's folder, and the chat's own title. Never the text.
// Settings in desk.config.json, key "sessions" (all optional): count (false turns it off), root, transcripts, gap_minutes,
// days, min_mentions, shared_logs, skip_commits, unattended. See skill/CONTRACT.md.
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const readline = require("readline");
const { spawnSync } = require("child_process");

const args = process.argv.slice(2);
const arg = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const DIR = path.resolve(arg("--data") || process.env.DESK_DATA || __dirname);
const DATA = path.join(DIR, "desk.json");
const cfgFile = path.join(DIR, "desk.config.json");
const CFG = fs.existsSync(cfgFile) ? JSON.parse(fs.readFileSync(cfgFile, "utf8")) : {};
const SC = CFG.sessions || {};
const LC = CFG.lifecycle || {};
const PRINT = args.includes("--print");
const LIST = args.includes("--chats");

if (SC.count === false && !args.includes("--force")) { console.log("session counts are off (sessions.count is false in desk.config.json)"); process.exit(0); }
if (!fs.existsSync(DATA)) { console.error(`no desk.json in ${DIR}: run ${CFG.command || "/desk"} in a chat first`); process.exit(1); }

const ROOT = path.resolve(arg("--root") || (SC.root ? path.resolve(DIR, SC.root) : path.resolve(DIR, "..")));
const GAP = Number(SC.gap_minutes) > 0 ? Number(SC.gap_minutes) : 15; // a pause longer than this is not session time
const DAYS = Number(SC.days) > 0 ? Math.min(31, Number(SC.days)) : 7; // today and the days before it
const MIN_MENTIONS = Number(SC.min_mentions) > 0 ? Number(SC.min_mentions) : 3; // a chat must name a project's folder this often on a day to be that project's
const SKIP_COMMIT = new RegExp(SC.skip_commits || "\\(automated\\)\\s*$|\\[skip desk\\]", "i");
const UNATTENDED = new RegExp(SC.unattended || "^\\s*(Unattended |Started by the scheduled job)", "i");

const pad = (n) => String(n).padStart(2, "0");
const dayOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const timeOf = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const forced = arg("--today") || CFG.today || null;
const now = forced ? (() => { const [y, m, d] = String(forced).split("-").map(Number); return new Date(y, m - 1, d, 23, 59); })() : new Date();
const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (DAYS - 1));
const posix = (p) => String(p).replace(/\\/g, "/");
const relToRoot = (p) => { const s = posix(p).replace(/^\.\//, ""); if (!path.isAbsolute(s)) return s; const r = posix(path.relative(ROOT, s)); return r.startsWith("..") ? null : r; };

// Where the transcripts are: the setting, else Claude Code's folder for this root (it names the folder after the path).
function transcriptsDir() {
  const set = arg("--transcripts") || process.env.DESK_TRANSCRIPTS || SC.transcripts;
  if (set) return path.resolve(DIR, String(set).replace(/^~(?=$|[\\/])/, os.homedir()));
  const base = path.join(os.homedir(), ".claude", "projects");
  const want = ROOT.replace(/[^A-Za-z0-9]/g, "-");
  if (fs.existsSync(path.join(base, want))) return path.join(base, want);
  try { const hit = fs.readdirSync(base).find((d) => d.toLowerCase() === want.toLowerCase()); if (hit) return path.join(base, hit); } catch (e) {}
  return path.join(base, want);
}
const CHATS = transcriptsDir();

// ---------------------------------------------------------------- the projects and their folders
const recDir = path.join(DIR, "projects");
const records = fs.existsSync(recDir) ? fs.readdirSync(recDir).filter((f) => f.endsWith(".json")).map((f) => { try { return JSON.parse(fs.readFileSync(path.join(recDir, f), "utf8")); } catch (e) { return null; } }).filter((r) => r && r.slug) : [];
// A record's `folder` is its own. `more_folders` (optional) names more that are its own: a folder ("notes/capstone/") or one file ("docs/plan.md").
const asFolder = (s) => { const r = relToRoot(s); return r ? r.replace(/\/?$/, "/") : null; };
const asEntry = (s) => { const r = relToRoot(s); if (!r) return null; return /\.[A-Za-z0-9]{1,6}$/.test(r) ? r : r.replace(/\/?$/, "/"); };
const owned = records.flatMap((r) => (r.folder ? [{ slug: r.slug, at: asFolder(r.folder) }] : []).concat((r.more_folders || []).map((s) => ({ slug: r.slug, at: asEntry(s) }))))
  .filter((s) => s.at && s.at !== "/" && s.at !== "./").sort((a, b) => b.at.length - a.at.length);
const placeFile = (f) => { const s = owned.find((x) => f === x.at || f.startsWith(x.at)); return s ? s.slug : null; };
// Shared logs: files every session appends to (a sessions table, a running log). A commit of nothing but these is no project's work.
const sharedLogs = [].concat(SC.shared_logs || [], LC.sessions_table ? [LC.sessions_table] : []).map(asEntry).filter(Boolean);
const isLog = (f) => sharedLogs.some((s) => f === s || f.startsWith(s));

// A session row names its project in words. Match the words to a record: its slug, its name, its alias, its folder, or its own session_names.
const words = (s) => String(s || "").toLowerCase().replace(/\([^)]*\)/g, " ").split(/[^a-z0-9]+/).filter((w) => w && !/^\d+$/.test(w) && !["the", "and", "of", "a"].includes(w)).map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));
const hay = records.map((r) => ({ slug: r.slug, names: (r.session_names || []).concat([r.slug]).map((n) => String(n).toLowerCase()), set: new Set(words([r.slug, r.name, r.alias, r.folder ? path.basename(posix(r.folder).replace(/\/$/, "")) : ""].join(" "))) }));
function placeName(name) {
  const lower = String(name || "").toLowerCase().trim();
  const pinned = hay.find((h) => h.names.includes(lower));
  if (pinned) return pinned.slug;
  const w = words(name);
  if (!w.length) return null;
  // First how many of the row's words the record has, then how much of the record those words are.
  const scored = hay.map((h) => { const hit = w.filter((x) => h.set.has(x)).length; return [h.slug, hit / w.length, hit / (h.set.size || 1)]; }).sort((a, b) => b[1] - a[1] || b[2] - a[2]);
  const [top, next] = scored;
  return top && top[1] >= 0.6 && (!next || next[1] < top[1] || next[2] < top[2]) ? top[0] : null;
}

// ---------------------------------------------------------------- the tally
const tally = {}; // day -> slug or "" -> counts
const cell = (day, slug) => { const d = (tally[day] = tally[day] || {}); const k = slug || ""; return (d[k] = d[k] || { slug: slug || null, chats: 0, minutes: 0, commits: 0, rows: 0, first: null, last: null, rung: null, titles: [] }); };
const span = (c, t) => { if (!t || !/^\d\d:\d\d$/.test(t)) return; if (!c.first || t < c.first) c.first = t; if (!c.last || t > c.last) c.last = t; };
const inWindow = (day) => day >= dayOf(start) && day <= dayOf(now);

// 1. Commits: each belongs to the project whose folders hold most of its files.
function commits() {
  if (!fs.existsSync(path.join(ROOT, ".git")) && spawnSync("git", ["-C", ROOT, "rev-parse", "--git-dir"], { encoding: "utf8" }).status !== 0) return `no git repo at the project root`;
  const r = spawnSync("git", ["-c", "core.quotepath=off", "-C", ROOT, "log", `--since=${dayOf(start)}T00:00:00`, "--date=format-local:%Y-%m-%d %H:%M", "--name-only", "--format=%x1e%h%x1f%ad%x1f%s"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.error || r.status !== 0) return `git log failed: ${String((r.error && r.error.message) || r.stderr || "").trim().split("\n")[0]}`;
  for (const block of r.stdout.split("\x1e")) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const [, when, subject] = lines[0].split("\x1f");
    if (!when || !inWindow(when.slice(0, 10)) || SKIP_COMMIT.test(subject || "")) continue;
    const files = lines.slice(1).map(posix);
    const votes = {};
    for (const f of files) { const s = placeFile(f); if (s) votes[s] = (votes[s] || 0) + 1; }
    const slug = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0] || null;
    if (!slug && files.length && files.every(isLog)) continue;
    const c = cell(when.slice(0, 10), slug);
    c.commits += 1; span(c, when.slice(11, 16));
  }
  return null;
}

// 2. Chats: time stamps only. A chat belongs, day by day, to the project whose folder it names most (at least min_mentions times).
async function chats() {
  const placed = {}; // conversation id -> day -> slug
  if (!fs.existsSync(CHATS)) return { placed, error: "no Claude Code transcripts folder for this project root" };
  const files = fs.readdirSync(CHATS).filter((f) => f.endsWith(".jsonl")).map((f) => path.join(CHATS, f)).filter((f) => fs.statSync(f).mtime >= start);
  for (const file of files) {
    const id = path.basename(file, ".jsonl");
    const days = {}; // day -> { stamps, votes }
    let title = null, unattended = false, sawUser = false;
    // The chat's own file, then its helper agents' files: while a helper works, the chat is in session.
    const helperDir = path.join(CHATS, id, "subagents");
    const helpers = fs.existsSync(helperDir) ? fs.readdirSync(helperDir).filter((f) => f.endsWith(".jsonl")).map((f) => path.join(helperDir, f)).filter((f) => fs.statSync(f).mtime >= start) : [];
    for (const part of [file].concat(helpers)) {
      const main = part === file;
      const rl = readline.createInterface({ input: fs.createReadStream(part, { encoding: "utf8" }), crlfDelay: Infinity });
      for await (const line of rl) {
        if (main && (line.includes('"aiTitle"') || line.includes('"type":"summary"'))) {
          const m = line.match(/"aiTitle":"((?:[^"\\]|\\.)*)"/) || line.match(/"summary":"((?:[^"\\]|\\.)*)"/);
          if (m) { try { title = JSON.parse(`"${m[1]}"`); } catch (e) {} }
          continue;
        }
        const isUser = line.includes('"type":"user"'), isAsst = line.includes('"type":"assistant"');
        if ((!isUser && !isAsst) || !line.includes('"timestamp"')) continue;
        let o; try { o = JSON.parse(line); } catch (e) { continue; }
        if ((o.type !== "user" && o.type !== "assistant") || !o.timestamp) continue;
        if (main && o.type === "user" && !sawUser) {
          sawUser = true;
          const c = o.message && o.message.content;
          const text = typeof c === "string" ? c : Array.isArray(c) ? c.map((x) => (x && x.text) || "").join(" ") : "";
          if (UNATTENDED.test(text)) { unattended = true; break; } // a scheduled run, not a chat with you
        }
        const t = new Date(o.timestamp);
        if (isNaN(t) || t < start || t > now) continue;
        const d = (days[dayOf(t)] = days[dayOf(t)] || { stamps: [], votes: {} });
        d.stamps.push(t.getTime());
        if (o.type === "assistant") {
          const flat = line.replace(/\\\\/g, "/");
          for (const s of owned) { let n = 0, i = flat.indexOf(s.at); while (i >= 0) { n += 1; i = flat.indexOf(s.at, i + s.at.length); } if (n) d.votes[s.slug] = (d.votes[s.slug] || 0) + n; }
        }
      }
      rl.close();
      if (unattended) break;
    }
    if (unattended) continue;
    for (const [day, d] of Object.entries(days)) {
      d.stamps.sort((a, b) => a - b);
      let ms = 0; for (let i = 1; i < d.stamps.length; i += 1) { const g = d.stamps[i] - d.stamps[i - 1]; if (g <= GAP * 60000) ms += g; }
      const minutes = Math.max(1, Math.round(ms / 60000));
      const best = Object.keys(d.votes).sort((a, b) => d.votes[b] - d.votes[a])[0];
      const slug = best && d.votes[best] >= MIN_MENTIONS ? best : null;
      (placed[id] = placed[id] || {})[day] = slug;
      const c = cell(day, slug);
      c.chats += 1; c.minutes += minutes;
      span(c, timeOf(new Date(d.stamps[0]))); span(c, timeOf(new Date(d.stamps[d.stamps.length - 1])));
      if (title && c.titles.length < 8 && !c.titles.includes(title)) c.titles.push(title);
      if (LIST) console.error(`${day} ${id.slice(0, 8)} ${String(slug || "(not placed)").padEnd(30)} ${String(minutes).padStart(4)} min ${timeOf(new Date(d.stamps[0]))}-${timeOf(new Date(d.stamps[d.stamps.length - 1]))} ${title || ""}`);
    }
  }
  return { placed, error: null };
}

// 3. Session rows: one per chat, written by your session gate. The columns are found by their headers:
//    when (When, Date, Time, Started), project (Project, else Title or Name), stage (Stage, Rung, Status, Step), and the chat id (Session, Conversation, Chat id, Id).
function rows(placed) {
  if (!LC.sessions_table) return null;
  const file = path.resolve(ROOT, LC.sessions_table);
  if (!fs.existsSync(file)) return `no sessions table at ${LC.sessions_table}`;
  let cols = null;
  const find = (hdr, res) => { for (const re of res) { const i = hdr.findIndex((h) => re.test(h)); if (i >= 0) return i; } return -1; };
  for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!/^\|.*\|$/.test(line)) { cols = null; continue; }
    const cells = line.slice(1, -1).split("|").map((x) => x.trim());
    if (cells.every((c) => /^:?-{2,}:?$/.test(c) || c === "")) continue;
    const dated = cells.findIndex((c) => /^20\d\d-\d\d-\d\d/.test(c));
    if (dated < 0) { const hdr = cells.map((c) => c.toLowerCase()); cols = { when: Math.max(0, find(hdr, [/^(when|date|time|start)/])), project: find(hdr, [/^project/, /title|name/]), rung: find(hdr, [/stage|rung|status|step/]), conv: find(hdr, [/conversation|chat ?id|session ?id|^session$|^id$/]) }; continue; }
    if (!cols) cols = { when: dated, project: -1, rung: -1, conv: -1 };
    const when = /^20\d\d-\d\d-\d\d/.test(cells[cols.when] || "") ? cells[cols.when] : cells[dated];
    if (!/^20\d\d-\d\d-\d\d/.test(when)) continue;
    const day = when.slice(0, 10);
    if (!inWindow(day)) continue;
    const project = cols.project >= 0 ? cells[cols.project] : "", rung = cols.rung >= 0 ? cells[cols.rung] : "", conv = cols.conv >= 0 ? cells[cols.conv] : "";
    const slug = placeName(project) || (placed[conv] && placed[conv][day]) || null;
    const c = cell(day, slug);
    c.rows += 1; c.rung = rung || c.rung; span(c, when.slice(11, 16));
    if (LIST) console.error(`${day} row      ${String(slug || "(not placed)").padEnd(30)} ${when.slice(11)} ${project} · ${rung}`);
  }
  return null;
}

(async () => {
  const errors = [];
  const e1 = commits(); if (e1) errors.push(e1);
  let placed = {};
  try { const r = await chats(); placed = r.placed; if (r.error) errors.push(r.error); } catch (e) { errors.push(`transcripts not read: ${e.message}`); }
  const e3 = rows(placed); if (e3) errors.push(e3);

  const days = Object.keys(tally).sort().reverse().map((day) => {
    const all = Object.values(tally[day]);
    const projects = all.filter((c) => c.slug).sort((a, b) => b.minutes + b.commits * 20 - (a.minutes + a.commits * 20));
    const other = all.find((c) => !c.slug) || null;
    return { day, projects, other };
  });
  const out = { built_at: `${dayOf(new Date())} ${timeOf(new Date())}`, gap_minutes: GAP, days };
  if (errors.length) out.error = errors.join("; ");

  if (PRINT) { console.log(JSON.stringify(out, null, 2)); return; }
  const fresh = JSON.parse(fs.readFileSync(DATA, "utf8")); // re-read: a chat may have written since this run began
  fresh.auto = fresh.auto || {};
  fresh.auto.sessions = out;
  fs.writeFileSync(DATA, JSON.stringify(fresh, null, 2) + "\n");
  const n = days.reduce((s, d) => s + d.projects.length, 0);
  console.log(`sessions counted ${out.built_at}: ${days.length} day(s), ${n} project-day(s)${errors.length ? "; " + errors.join("; ") : ""}`);
})();
