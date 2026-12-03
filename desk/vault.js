#!/usr/bin/env node
// The desk as an Obsidian vault: a generated, local copy of the project records. No dependencies, no model.
// Contract: skill/CONTRACT.md, "The vault".
//
//   node desk/vault.js                      data folder = the folder this script sits in; vault = <data>/vault
//   node desk/vault.js --data my-desk --out "~/Obsidian/My desk"
//   node desk/vault.js --graph              also rewrite the vault's graph settings (Obsidian reads them when it starts)
//
// What goes in: one page per project record, filed area › topic (done and parked projects under Closed/), a page per
// area, per topic and per person who holds something or was asked something, five views (What's next, By person,
// To review, Handed off, Closed), a projects table (Projects.base) and a Home page. Optionally a copy of each note in a
// folder of notes your agent keeps (vault.notes_dir), beside the project it is about.
// Every file this script wrote is listed in .generated.json and replaced on the next run; anything else in the vault
// (My notes/, the .obsidian settings you change) is left alone. The notes folder itself is only read.
"use strict";
const fs = require("fs"), path = require("path"), os = require("os");

const args = process.argv.slice(2);
const arg = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const DIR = path.resolve(arg("--data") || process.env.DESK_DATA || __dirname);
const cfgFile = path.join(DIR, "desk.config.json");
const CFG = fs.existsSync(cfgFile) ? JSON.parse(fs.readFileSync(cfgFile, "utf8")) : {};
const VC = CFG.vault || {};
const home = (p) => String(p).replace(/^~(?=$|[\\/])/, os.homedir());
const VAULT = path.resolve(DIR, home(arg("--out") || process.env.DESK_VAULT || VC.path || "vault"));
const NOTES_DIR = VC.notes_dir ? path.resolve(DIR, home(VC.notes_dir)) : null;
const NOTES_MAP = VC.notes_map || {};
const TITLE = CFG.title || "The desk";
const OWNER = String(CFG.owner || "you");

const STAGES = Array.isArray(CFG.stages) && CFG.stages.length ? CFG.stages : ["Intake", "Prototype", "Review", "Hand off", "Build", "Done"];
const REVIEW = Array.isArray(CFG.review_stages) ? CFG.review_stages : STAGES.filter((s) => /review|walk|feedback|check/i.test(s));
const PRI = ["urgent", "high", "normal", "low"];
const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const AREA_ORDER = (list(CFG.apps).length ? list(CFG.apps) : list(CFG.areas)).map((a) => (typeof a === "string" ? a : String((a && (a.name || a.label)) || ""))).filter(Boolean);

// ---- small helpers -------------------------------------------------------------------------------------
const areasOf = (p) => String(p.area || p.app || "Other").split("·").map((s) => s.trim()).filter(Boolean);
const safe = (s) => String(s).replace(/ \/ /g, " and ").replace(/[\\/:*?"<>|#^\[\]]/g, " ").replace(/\s+/g, " ").trim().replace(/\.+$/, "") || "Untitled";
const slugTag = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "none";
const one = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const yaml = (o) => "---\n" + Object.entries(o).filter(([, v]) => v != null && v !== "" && !(Array.isArray(v) && !v.length))
  .map(([k, v]) => k + ": " + (Array.isArray(v) ? "[" + v.map((x) => JSON.stringify(String(x))).join(", ") + "]" : typeof v === "boolean" || /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : JSON.stringify(String(v)))).join("\n") + "\n---\n";
const fileUrl = (abs) => "file:///" + abs.replace(/\\/g, "/").replace(/^\//, "").split("/").map((s, i) => (i === 0 ? s : encodeURIComponent(s))).join("/");
const Lk = (name) => "[[" + name + "]]";
const cap = (w) => (/^[a-z][A-Z]/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1));
const whoAll = (s) => String(s || "").split(/·| and |,/).map((x) => x.trim()).filter(Boolean);
const isYou = (s) => /^you$/i.test(s) || String(s).toLowerCase() === OWNER.toLowerCase();

// ---- read ----------------------------------------------------------------------------------------------
const pdir = path.join(DIR, "projects");
if (!fs.existsSync(pdir)) { console.error(`no projects/ folder in ${DIR}: run ${CFG.command || "/desk"} in a chat first`); process.exit(1); }
const projects = fs.readdirSync(pdir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(pdir, f), "utf8"))).filter((p) => p && p.slug);
const bySlug = Object.fromEntries(projects.map((p) => [p.slug, p]));

const used = new Set(["home", "projects", "what's next", "by person", "to review", "handed off", "closed"]);
const uniq = (n) => { let k = n, i = 2; while (used.has(k.toLowerCase())) k = n + " " + i++; used.add(k.toLowerCase()); return k; };

// The agent's notes (optional): a copy of each, beside its project. A note says which project it is about in its
// frontmatter (project: <slug>), or vault.notes_map says so (file name -> slug, or { "area": …, "topic": … }).
const notes = NOTES_DIR && fs.existsSync(NOTES_DIR) ? fs.readdirSync(NOTES_DIR).filter((f) => f.endsWith(".md") && !/^(memory|index|readme)\.md$/i.test(f)).map((f) => {
  const raw = fs.readFileSync(path.join(NOTES_DIR, f), "utf8");
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const fm = m ? m[1] : "";
  const pick = (k) => { const x = fm.match(new RegExp("^\\s*" + k + ":\\s*(.*)$", "m")); return x ? x[1].trim().replace(/^["']|["']$/g, "") : ""; };
  return { id: f.replace(/\.md$/, ""), type: pick("type") || "project", description: pick("description"), project: pick("project"), body: m ? raw.slice(m[0].length) : raw };
}) : [];
notes.forEach((n) => used.add(n.id.toLowerCase()));

// ---- derive --------------------------------------------------------------------------------------------
for (const p of projects) {
  p._areas = areasOf(p);
  p._mod = p.subarea || p.module || p._areas[0];
  p._on = one((p.milestone && p.milestone.on) || "");
  p._closed = p.state === "done" || p.state === "parked";
  p._out = p.state === "out of your hands";
  p._yours = !!p._on && isYou(p._on) && !p._out && !p._closed;
  p._toReview = REVIEW.includes(p.stage) && !p._closed;
  p._person = p._on && !isYou(p._on) ? cap(p._on) : "";
  p._note = uniq(safe(one(p.alias || p.name || p.slug)));
  p._areaFolder = safe(p._areas.join(" and "));
  p._folder = p._closed ? path.join("Closed", p._areaFolder) : p._mod === p._areas[0] && p._areas.length === 1 ? p._areaFolder : path.join(p._areaFolder, safe(p._mod));
  p._who = p._on ? (isYou(p._on) ? "you" : cap(p._on)) : "nobody named";
  p._whoTag = "who/" + slugTag(p._who);
  p._product = p._areas.join(" and ");
  p._notes = [];
}
const group = (p) => "g/" + (p._areas.length > 1 ? "several-areas" : slugTag(p._areas[0]));
const modHub = (area, mod) => (mod === area ? safe(area) : safe(area) + " - " + safe(mod));
const order = (a, b) => PRI.indexOf(a.priority || "normal") - PRI.indexOf(b.priority || "normal") || String((a.milestone || {}).due || "9").localeCompare(String((b.milestone || {}).due || "9")) || a._note.localeCompare(b._note);
const line = (p) => `${Lk(p._note)} · ${p.stage || "no stage"}, ${p.state || "no state"}${p.priority ? ", " + p.priority : ""}`;
const next = (p) => { const m = p.milestone || {}; return one(m.what) + (m.due ? ` (due ${m.due})` : ""); };

for (const n of notes) {
  const mapped = NOTES_MAP[n.id];
  const slug = n.project || (typeof mapped === "string" ? mapped : mapped && mapped.project) || "";
  n.proj = slug && bySlug[slug] ? bySlug[slug] : null;
  if (n.proj) { n.area = n.proj._areas[0]; n.folder = n.proj._folder; n.tag = group(n.proj); n.up = [Lk(n.proj._note)]; n.proj._notes.push(n); }
  else {
    n.area = (mapped && typeof mapped === "object" && (mapped.area || mapped.app)) || (/^(feedback|reference|user)$/i.test(n.type) ? "How I work" : "Not sorted yet");
    n.mod = (mapped && typeof mapped === "object" && (mapped.topic || mapped.subarea || mapped.module)) || "";
    n.folder = n.mod ? path.join(safe(n.area), safe(n.mod)) : safe(n.area);
    n.tag = "g/" + slugTag(n.area);
    n.up = [Lk(n.mod ? modHub(n.area, n.mod) : safe(n.area))];
  }
}

// ---- write ---------------------------------------------------------------------------------------------
const out = new Map();
const put = (rel, text) => out.set(rel.replace(/\\/g, "/"), text.replace(/\n{3,}/g, "\n\n").trimEnd() + "\n");
const sec = (title, rows) => (rows && rows.length ? `\n## ${title}\n\n` + rows.join("\n") + "\n" : "");
const pad = (n) => String(n).padStart(2, "0");
const d0 = new Date();
const stamp = `${d0.getFullYear()}-${pad(d0.getMonth() + 1)}-${pad(d0.getDate())}`;
const page = path.resolve(DIR, CFG.page || "index.html");

// projects
for (const p of projects) {
  const m = p.milestone || {};
  const tags = ["project", group(p), "stage/" + slugTag(p.stage || "none"), "status/" + slugTag(p.state || "none"), p.priority && "pri/" + p.priority, p._yours && "yours", p._toReview && "to-review", p._out && "handed-off", p._closed ? "closed" : "open", p._whoTag].concat(String(p.lane || "").split("·").map((s) => s.trim()).filter(Boolean).map((l) => "lane/" + slugTag(l))).filter(Boolean);
  const ups = [];
  for (const a of p._areas) { ups.push(Lk(modHub(a, p._mod))); if (p._mod !== a) ups.push(Lk(safe(a))); }
  const views = [p._yours && Lk("What's next"), p._toReview && Lk("To review"), (p._out || p._person) && !p._closed && Lk("Handed off"), !p._closed && Lk("By person"), p._closed && Lk("Closed")].filter(Boolean);
  const hrefAbs = (h) => (/^[a-z]+:/i.test(h || "") ? h : fileUrl(path.resolve(path.dirname(page), h || "")));
  put(path.join(p._folder, p._note + ".md"),
    yaml({ aliases: [one(p.name)], kind: "project", slug: p.slug, open: !p._closed, product: p._product, area: p._areas, topic: p._mod, lane: p.lane, stage: p.stage, status: p.state, status_line: p.status_line, priority: p.priority, who_has_it: p._who, due: m.due, last_activity: p.last_activity, next: one(m.what), tags }) +
    `\n${[...new Set(ups)].join(" · ")}${views.length ? "  \nViews: " + views.join(" · ") : ""}${p._person ? "  \nWith: " + Lk(safe(p._person)) : ""}\n` +
    (p.status_line ? `\n**${one(p.status_line)}**\n` : "") +
    sec("Goal", p.goal ? [one(p.goal)] : []) +
    sec("What's next", m.what ? [`${one(m.what)}`, "", `On **${p._who}**${m.due ? ", due " + m.due : ""}.${m.note ? " " + one(m.note) : ""}`] : []) +
    sec("Where it stands", list(p.stands).map((s) => "- " + one(s))) +
    sec("Who has it", p.who_has ? [one(p.who_has)] : []) +
    sec("Waiting on people", list(p.asking).map((a) => `- ${whoAll(a.who).map((w) => Lk(safe(cap(w)))).join(" · ")}: ${one(a.what)}${a.since ? " (since " + a.since + ")" : ""}`)) +
    sec("To review", list(p.review).map((r) => `- [${one(r.label)}](${hrefAbs(r.href)})${r.dated ? " · " + r.dated : ""}${r.note ? " · " + one(r.note) : ""}`)) +
    sec("Still to go out", list(p.closeout).map((c) => `- ${one(c.what)}${c.to ? " → " + one(c.to) : ""}${c.since ? " (since " + c.since + ")" : ""}`)) +
    sec("Notes the agent keeps", p._notes.map((n) => `- ${Lk(n.id)}${n.description ? " · " + one(n.description) : ""}`)) +
    `\n[The full record on the desk](${fileUrl(page)}#p-${p.slug})\n`);
}

// the agent's notes (copies)
for (const n of notes) {
  put(path.join(n.folder, n.id + ".md"),
    yaml({ kind: "agent note", note_type: n.type, description: n.description, area: n.proj ? n.proj._areas : [n.area], topic: n.proj ? n.proj._mod : n.mod, tags: ["agent-note", n.tag, n.proj && (n.proj._closed ? "closed" : "open")].filter(Boolean) }) +
    `\n${n.proj ? "Project" : "Up"}: ${n.up.join(" · ")}\n\n` + n.body.trim() + "\n");
}

// areas and topics
const tree = new Map(); // area -> topic -> { projects, notes }
const slot = (area, mod) => { if (!tree.has(area)) tree.set(area, new Map()); const t = tree.get(area); if (!t.has(mod)) t.set(mod, { projects: [], notes: [] }); return t.get(mod); };
for (const p of projects) for (const a of p._areas) slot(a, p._mod).projects.push(p);
for (const n of notes) if (!n.proj) slot(n.area, n.mod || n.area).notes.push(n);
const areaList = [...AREA_ORDER.filter((a) => tree.has(a)), ...[...tree.keys()].filter((a) => !AREA_ORDER.includes(a)).sort()];
const people = new Map();
const person = (who) => { const k = safe(cap(who)); if (!people.has(k)) people.set(k, { has: [], asked: [] }); return people.get(k); };
for (const p of projects) { if (p._person) person(p._person).has.push(p); for (const a of list(p.asking)) for (const w of whoAll(a.who)) if (!isYou(w)) person(w).asked.push({ p, a }); }

for (const area of areaList) {
  const mods = [...tree.get(area).entries()].sort((a, b) => (a[0] === area ? -1 : b[0] === area ? 1 : a[0].localeCompare(b[0])));
  const all = [...new Set(mods.flatMap(([, v]) => v.projects))];
  const rows = [];
  for (const [mod, v] of mods) {
    if (mod !== area) rows.push(`\n### ${Lk(modHub(area, mod))}\n`);
    v.projects.filter((p) => !p._closed).sort(order).forEach((p) => rows.push("- " + line(p)));
    v.notes.forEach((n) => rows.push(`- ${Lk(n.id)}${n.description ? " · " + one(n.description) : ""}`));
    if (mod !== area) {
      put(path.join(safe(area), safe(mod), modHub(area, mod) + ".md"),
        yaml({ kind: "topic", area: [area], topic: mod, tags: ["hub", "g/" + slugTag(area)] }) + `\nUp: ${Lk(safe(area))}\n` +
        sec("Open", v.projects.filter((p) => !p._closed).sort(order).map((p) => "- " + line(p) + (p.milestone && p.milestone.what ? "  \n  Next, on " + p._who + ": " + next(p) : ""))) +
        sec("Closed", v.projects.filter((p) => p._closed).sort(order).map((p) => "- " + line(p))) +
        sec("Notes", v.notes.map((n) => `- ${Lk(n.id)}${n.description ? " · " + one(n.description) : ""}`)));
    }
  }
  const count = (f) => all.filter(f).length;
  put(path.join(safe(area), safe(area) + ".md"),
    yaml({ kind: "area", tags: ["hub", "g/" + slugTag(area)] }) + `\nUp: ${Lk("Home")}\n` +
    (all.length ? `\n${all.length} project${all.length === 1 ? "" : "s"}: ${count((p) => p._yours)} yours now, ${count((p) => p._toReview)} to review, ${count((p) => p._out)} out of your hands, ${count((p) => p.state === "stalled")} stalled, ${count((p) => p._closed)} done or parked.\n` : "") +
    "\n" + rows.join("\n") + "\n" + sec("Closed", all.filter((p) => p._closed).sort(order).map((p) => "- " + line(p))));
}

for (const [name, v] of people) {
  put(path.join("People", name + ".md"), yaml({ kind: "person", tags: ["person", "g/person", "who/" + slugTag(name)] }) + `\nUp: ${Lk("By person")}\n` +
    sec("Has now", v.has.filter((p) => !p._closed).sort(order).map((p) => `- ${line(p)}  \n  ${next(p)}`)) +
    sec("Closed", v.has.filter((p) => p._closed).sort(order).map((p) => "- " + line(p))) +
    sec("Asked, waiting on an answer", v.asked.map(({ p, a }) => `- ${Lk(p._note)}: ${one(a.what)}${a.since ? " (since " + a.since + ")" : ""}`)));
}

// views
const view = (name, intro, body) => put(path.join("Views", name + ".md"), yaml({ kind: "view", tags: ["view", "g/view"] }) + `\nUp: ${Lk("Home")}\n\n${intro}\n` + body);
const yours = projects.filter((p) => p._yours).sort(order);
const open = projects.filter((p) => !p._closed), shut = projects.filter((p) => p._closed);
view("What's next", "The next step on every open project, yours first. From the desk's records, " + stamp + ".",
  PRI.map((pr) => sec(cap(pr) + ", yours", yours.filter((p) => (p.priority || "normal") === pr && p.state !== "stalled").map((p) => `- ${Lk(p._note)}: ${next(p)}`))).join("") +
  sec("Stalled, yours", yours.filter((p) => p.state === "stalled").map((p) => `- ${Lk(p._note)}: ${next(p)}`)) +
  sec("With someone else", open.filter((p) => !p._yours).sort(order).map((p) => `- ${p._person ? Lk(safe(p._person)) : p._who} · ${Lk(p._note)}: ${next(p)}`)));
view("To review", `A version waits for your look (stage ${REVIEW.join(" or ") || "none set"}).`,
  REVIEW.map((st) => sec(st, projects.filter((p) => p._toReview && p.stage === st).sort(order).map((p) => { const r = list(p.review)[0]; return `- ${line(p)}${r ? "  \n  First: " + one(r.label) : ""}`; }))).join("") || "\nNothing to review.\n");
view("Handed off", "What someone else holds, by person, and what still has to go out from you.",
  [...people.entries()].map(([name, v]) => [name, v.has.filter((p) => !p._closed).sort(order)]).filter(([, has]) => has.length).sort((a, b) => b[1].length - a[1].length).map(([name, has]) => sec(Lk(name), has.map((p) => `- ${line(p)}: ${next(p)}`))).join("") +
  sec("Still to go out from you", open.filter((p) => list(p.closeout).length).sort(order).flatMap((p) => list(p.closeout).map((c) => `- ${Lk(p._note)}: ${one(c.what)}${c.to ? " → " + one(c.to) : ""}`))));
const holders = [...new Set(open.map((p) => p._who))].sort((a, b) => (a === "you" ? -1 : b === "you" ? 1 : open.filter((p) => p._who === b).length - open.filter((p) => p._who === a).length || a.localeCompare(b)));
view("By person", "Every open project under who has it now. The table folds by person; the same list is written out below it.",
  "\n![[Projects.base#Open, by person]]\n" +
  holders.map((w) => sec((people.has(safe(w)) ? Lk(safe(w)) : cap(w)) + " · " + open.filter((p) => p._who === w).length, open.filter((p) => p._who === w).sort(order).map((p) => `- ${line(p)}: ${next(p)}`))).join(""));
view("Closed", "Done or parked. They sit in the Closed folder, out of the area folders.",
  "\n![[Projects.base#Closed]]\n" +
  ["done", "parked"].map((st) => sec(cap(st), shut.filter((p) => p.state === st).sort(order).map((p) => `- ${Lk(p._note)} · ${p._product}${p._person ? " · " + Lk(safe(p._person)) : ""}: ${next(p)}`))).join(""));

// the table: one file, a tab per toggle
const cols = ["file.name", "note.product", "note.topic", "note.stage", "note.status", "note.priority", "note.who_has_it", "note.due", "note.next"];
const tab = (name, filter, groupBy, drop) => ["  - type: table", "    name: " + JSON.stringify(name)]
  .concat(filter ? ["    filters:", "      and:"].concat(filter.map((x) => "        - '" + x + "'")) : [])
  .concat(groupBy ? ["    groupBy:", "      property: note." + groupBy, "      direction: ASC"] : [])
  .concat(["    order:"], cols.filter((c) => c !== "note." + (drop || groupBy)).map((c) => "      - " + c)).join("\n");
put("Projects.base", ["filters:", "  and:", "    - 'kind == \"project\"'", "properties:",
  ...Object.entries({ "file.name": "Project", product: "Area", topic: "Topic", stage: "Stage", status: "Status", priority: "Priority", who_has_it: "Who has it", due: "Due", next: "What's next", last_activity: "Last activity" }).flatMap(([k, v]) => ["  " + k + ":", "    displayName: " + JSON.stringify(v)]),
  "views:",
  tab("Open, by person", ["open == true"], "who_has_it"),
  tab("Open, by area", ["open == true"], "product"),
  tab("Open, by stage", ["open == true"], "stage"),
  tab("Yours", ["open == true", 'who_has_it == "you"'], "priority", "who_has_it"),
  tab("Closed", ["open == false"], "product"),
  tab("Everything", null, "status")].join("\n"));

put("Home.md", yaml({ kind: "home", tags: ["hub", "g/view"] }) +
  `\n${TITLE}: the projects${notes.length ? " and the agent's notes" : ""}, filed by area and topic. Written ${stamp} from ${projects.length} project records${notes.length ? ` and ${notes.length} notes` : ""}.\n` +
  sec("Views", ["What's next", "By person", "To review", "Handed off", "Closed"].map((v) => "- " + Lk(v)).concat("- [[Projects.base|The projects table]]: tabs for open by person, by area, by stage, yours, closed, everything")) +
  sec("Areas", areaList.map((a) => { const t = tree.get(a); const n = new Set([...t.values()].flatMap((v) => v.projects)).size; const mods = [...t.keys()].filter((m) => m !== a); return `- ${Lk(safe(a))}${n ? " · " + n + " project" + (n === 1 ? "" : "s") : ""}${mods.length ? " · " + mods.map((m) => Lk(modHub(a, m))).join(", ") : ""}`; })) +
  sec("People", [...people.keys()].sort().map((n) => "- " + Lk(n))) +
  `\n## About this vault\n\nIt is a copy, written by \`node desk/vault.js\`. Run it again to refresh it; every page it wrote is replaced. Notes of your own go in the \`My notes\` folder, which a refresh never touches.${NOTES_DIR ? " The agent's real notes stay where they are." : ""}\n`);

// replace what the last run wrote, keep everything else
fs.mkdirSync(VAULT, { recursive: true });
const manifest = path.join(VAULT, ".generated.json");
if (fs.existsSync(manifest)) { let old = []; try { old = JSON.parse(fs.readFileSync(manifest, "utf8")); } catch (e) {} for (const rel of old) { const f = path.join(VAULT, rel); if (!out.has(rel) && !/\.\./.test(rel) && fs.existsSync(f)) fs.unlinkSync(f); } }
for (const [rel, text] of out) { const f = path.join(VAULT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text, "utf8"); }
fs.writeFileSync(manifest, JSON.stringify([...out.keys()], null, 0), "utf8");
fs.mkdirSync(path.join(VAULT, "My notes"), { recursive: true });
const prune = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) if (e.isDirectory() && !/^(\.obsidian|My notes)$/.test(e.name)) { const d = path.join(dir, e.name); prune(d); if (!fs.readdirSync(d).length) fs.rmdirSync(d); } };
prune(VAULT);

// the graph opens as a tree (Home, areas, topics, open projects), and saved maps go in the Bookmarks pane as one group, replaced on each run
{
  const palette = ["3B6FB6", "2E9E8F", "D9822B", "7A5CC2", "C2577A", "B8A01E", "5A9BD5", "8E6B3E", "5E9E3E", "B07AA1", "D14B4B", "7F8794"];
  const groups = (o, pre) => Object.entries(o).map(([k, hex]) => ({ query: "tag:#" + pre + k, color: { a: 1, rgb: parseInt(hex, 16) } }));
  const areaTags = [...new Set(areaList.map(slugTag).concat(projects.some((p) => p._areas.length > 1) ? ["several-areas"] : []))];
  const byArea = groups(Object.assign(Object.fromEntries(areaTags.map((t, i) => [t, palette[i % palette.length]])), { person: "D14B4B", view: "2B2F36" }), "g/");
  const whoTags = [...new Set(projects.map((p) => p._whoTag.slice(4)))];
  const byWho = groups(Object.fromEntries(whoTags.map((t, i) => [t, palette[i % palette.length]])), "who/");
  const t = Date.now();
  const map = (title, search, colorGroups) => ({ type: "graph", ctime: t, title, options: { "collapse-filter": false, search, showTags: false, showAttachments: false, hideUnresolved: true, showOrphans: true, "collapse-color-groups": false, colorGroups, "collapse-display": true, showArrow: false, textFadeMultiplier: -1.6, nodeSizeMultiplier: 1.4, lineSizeMultiplier: 1, "collapse-forces": true, centerStrength: 0.45, repelStrength: 14, linkStrength: 1, linkDistance: 160, scale: 0.75, close: true } });
  const TREE = "(tag:#project OR tag:#hub) -tag:#closed";
  const GROUP = "Desk maps";
  const ours = { type: "group", ctime: t, title: GROUP, items: [
    map("The tree: areas, topics, open projects", TREE, byArea),
    map("The tree, coloured by person", TREE, byWho),
    map("Open work with people" + (notes.length ? " and the agent's notes" : ""), "-tag:#closed", byArea),
    map("Yours now", "(tag:#who/you OR tag:#hub) -tag:#closed -tag:#agent-note", byArea),
    { type: "group", ctime: t, title: "One person", items: holders.filter((w) => w !== "you" && w !== "nobody named").map((w) => map(cap(w), "(tag:#who/" + slugTag(w) + " OR tag:#hub) -tag:#closed -tag:#agent-note", byArea)) },
    map("Closed", "tag:#closed", byArea),
    map("Everything, closed too", "", byArea),
    { type: "file", ctime: t, path: "Projects.base", title: "The projects table" },
  ] };
  const graph = path.join(VAULT, ".obsidian", "graph.json");
  if (args.includes("--graph") || !fs.existsSync(graph)) {
    fs.mkdirSync(path.dirname(graph), { recursive: true });
    fs.writeFileSync(graph, JSON.stringify(Object.assign({}, ours.items[0].options, { close: false }), null, 2), "utf8");
    console.log("graph settings written (Obsidian reads them when it starts: reload it to see them)");
  }
  const bm = path.join(VAULT, ".obsidian", "bookmarks.json");
  let items = [];
  try { items = JSON.parse(fs.readFileSync(bm, "utf8")).items || []; } catch (e) {}
  fs.mkdirSync(path.dirname(bm), { recursive: true });
  fs.writeFileSync(bm, JSON.stringify({ items: [ours].concat(items.filter((x) => !(x.type === "group" && x.title === GROUP))) }, null, 2), "utf8");
}

const nOf = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
console.log(`vault written: ${path.relative(process.cwd(), VAULT) || VAULT}\n${out.size} pages: ${nOf(projects.length, "project")}, ${nOf(notes.length, "note")}, ${nOf(areaList.length, "area")}, ${nOf(people.size, "person").replace(/persons$/, "people")}, 5 views, the projects table`);
