// The desk's Projects view: the list (one row per project, in folders by area › topic, opening first) and the map
// (one dot per project, tied to its area and topic, its lane, or who has it), shown as List, Split or Map.
// Required by render.js. No dependencies, no data of its own. Contract: skill/CONTRACT.md, "The Projects view".
"use strict";

module.exports = function projectsView(ctx) {
  const { projects, desk, h } = ctx;
  const { esc, list, md, ageN, dueChip, flag, flagIcon, pri, crumb, attrs, areasOf, subOf, lanesOf, firstReview, noteBtn, STAGES, PRI, AREAS, LANES, REVIEW, OWNER, L } = h;
  const laneName = (code) => { const l = LANES.find((x) => x.code === code); return l ? l.label : code; };
  const hasLanes = LANES.length > 0;
  const laneWord = String(L.lane || "Lane");
  const noLane = `No ${laneWord.toLowerCase()}`;

  // ---------------------------------------------------------------- what the records say about each project
  // your session time and commits over the days the counts hold (seven at most), and the last day with any work on it
  const act = {};
  const sessionDays = list(((desk.auto || {}).sessions || {}).days);
  for (const d of sessionDays) for (const c of list(d.projects)) {
    const a = act[c.slug] || (act[c.slug] = { minutes: 0, commits: 0, chats: 0, day: "" });
    a.minutes += c.minutes || 0; a.commits += c.commits || 0; a.chats += c.chats || 0;
    if ((c.minutes || c.commits || c.chats || c.rows) && String(d.day) > a.day) a.day = String(d.day);
  }
  const hasSessions = Object.keys(act).length > 0;
  const waitingBy = {}; for (const w of list(desk.waiting)) if (w.slug) waitingBy[w.slug] = (waitingBy[w.slug] || 0) + 1;
  const cap = (s) => { s = String(s || ""); return /^[a-z][A-Z]/.test(s) ? s : s.charAt(0).toUpperCase() + s.slice(1); };
  const inSession = (m) => (m >= 60 ? `${(m / 60).toFixed(1).replace(/\.0$/, "")} h` : `${m} min`);
  const isYou = (on) => /^you$/i.test(on) || on.toLowerCase() === String(OWNER).toLowerCase();

  function derive(p) {
    const on = String((p.milestone || {}).on || "").trim();
    const closed = p.state === "done" || p.state === "parked";
    const out = p.state === "out of your hands";
    const yoursOn = !!on && isYou(on);
    const a = act[p.slug] || { minutes: 0, commits: 0, chats: 0, day: "" };
    const last = [String(p.last_activity || ""), a.day].sort().pop();
    const d = {
      on, onLabel: yoursOn ? "You" : on ? cap(on) : "No one named", closed, out,
      stalled: p.state === "stalled",
      yours: !closed && !out && yoursOn,
      review: !closed && REVIEW.includes(p.stage),
      handoff: closed ? 0 : list(p.closeout).length,
      decisions: closed ? 0 : list(p.calls).length,
      waiting: waitingBy[p.slug] || 0,
      last, age: ageN(last || null), a, score: a.minutes + a.commits * 20, week: !!(a.minutes || a.commits),
    };
    d.f = ["all", d.week && "week", d.yours && "yours", d.review && "review", d.handoff && "handoff", d.waiting && "waiting", d.out && "out", d.stalled && "stalled"].filter(Boolean);
    return d;
  }
  const rows = projects.map((p) => ({ p, d: derive(p) }));
  const open = rows.filter((r) => !r.d.closed);
  const count = (k) => open.filter((r) => r.d.f.includes(k)).length;
  const FILTERS = [["all", "All", ""], hasSessions && ["week", "Worked on this week", "Your sessions or commits on it in the last seven days"], ["yours", "Yours to move", ""], ["review", "To review", ""], ["handoff", "To hand off", ""], ["waiting", "People waiting on you", ""], ["out", "Out of your hands", ""], ["stalled", "Stalled", ""]].filter(Boolean);

  // ---------------------------------------------------------------- the count strip on the desk
  // every number is a count of projects, the same number the list's filter shows
  const items = open.reduce((n, r) => n + r.d.handoff, 0), waitRows = list(desk.waiting).length;
  const kpiDefs = [
    ["review", count("review"), "to review", REVIEW.length ? `A version waits for your review (stage ${REVIEW.join(" or ")})` : "No stage is set as a review stage (review_stages in the config)"],
    ["handoff", count("handoff"), `to hand off · ${items} item${items === 1 ? "" : "s"}`, "Projects with finishing items: a send, a post, a package. No new decision needed"],
    ["waiting", count("waiting"), `with people waiting · ${waitRows} row${waitRows === 1 ? "" : "s"}`, "Projects where a person waits on your word"],
    ["yours", count("yours"), "yours to move", "The current milestone is on you"],
    ["out", count("out"), "out of your hands", "Someone else has it: a teammate, a contractor"],
    ["stalled", count("stalled"), "stalled", "The next step is yours and nothing has moved for 7 days"],
  ];
  const kpi = `<div class="kpis">${kpiDefs.map(([k, n, label, title]) => `<a class="kpi" href="#projects:${k}" title="${esc(title)}. Opens the project list on these."><b>${n}</b><span>${esc(label)}</span></a>`).join("")}</div>`;

  // ---------------------------------------------------------------- the list
  const lastCell = (r) => {
    const n = r.d.age, a = r.d.a;
    const when = n == null ? "?" : n === 0 ? "today" : n === 1 ? "yesterday" : `${n} d ago`;
    const week = [a.minutes ? `${inSession(a.minutes)} in session` : "", a.commits ? `${a.commits} commit${a.commits === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ");
    return `<b class="${n != null && n >= 14 ? "age old" : n != null && n >= 7 ? "age mid" : ""}">${when}</b> <span class="muted">${md(r.d.last)}</span>${week ? `<div class="muted wk7" title="Your sessions on it in the last seven days">${esc(week)} this week</div>` : ""}`;
  };
  const nowCell = (r) => {
    const rv = firstReview(r.p), d = r.d, bits = [];
    if (d.review) bits.push(rv && rv.href ? `<a class="chip link hot" href="${esc(rv.href)}" target="_blank" rel="noopener" title="Open: ${esc(rv.label)}">review ↗</a>` : `<span class="chip hot">review</span>`);
    if (d.handoff) bits.push(`<span class="chip" title="Finishing items: a send, a post, a package">${d.handoff} to hand off</span>`);
    if (d.waiting) bits.push(`<span class="chip warn" title="Rows where a person waits on your word">${d.waiting} waiting on you</span>`);
    if (d.decisions) bits.push(`<span class="chip quiet" title="Open decisions on the project's page">${d.decisions} decision${d.decisions === 1 ? "" : "s"}</span>`);
    return bits.join(" ") || `<span class="muted">nothing</span>`;
  };
  const row = ({ p, d }) => {
    const m = p.milestone || {}, ln = lanesOf(p);
    return `<tr class="prow${d.closed ? " closed" : ""}" data-slug="${esc(p.slug)}"${attrs(p)}>`
      + `<td class="c-pri">${flag(pri(p), p.slug)}</td>`
      + `<td class="c-name"><a class="plink pop" href="#p-${esc(p.slug)}" title="${esc(p.name)}. Click for its card."><b>${esc(p.alias || p.name)}</b></a><div class="sub">${crumb(p)}${ln.length ? `<span class="lane" title="${esc(laneWord)}: ${esc(ln.join(", "))}">${esc(ln.map(laneName).join(" · "))}</span>` : ""}${noteBtn(p.slug)}</div></td>`
      + `<td class="c-stage">${p.status_line ? `<div class="sline">${esc(p.status_line)}</div>` : ""}<span class="dot st${STAGES.indexOf(p.stage)}"></span> ${esc(p.stage || "no stage")}${d.stalled || d.closed ? ` <span class="chip quiet">${esc(p.state)}</span>` : ""}</td>`
      + `<td class="c-last">${lastCell({ p, d })}</td>`
      + `<td class="c-on"><span class="${d.onLabel === "You" ? "youchip" : ""}">${esc(d.onLabel)}</span>${d.out ? `<div><span class="chip quiet">out of your hands</span></div>` : ""}</td>`
      + `<td class="c-now">${nowCell({ p, d })}</td>`
      + `<td class="c-goal"><p class="clamp" title="${esc(p.goal || "")}">${esc(p.goal || "Not written yet.")}</p>${m.what ? `<p class="clamp c1 muted" title="${esc(m.what)}"><b>Now:</b> ${esc(m.what)} ${dueChip(m.due)}</p>` : ""}</td>`
      + `</tr>`;
  };
  const th = (key, label, title, cls) => `<th${cls ? ` class="${cls}"` : ""}${key ? ` data-sort="${key}"` : ""}${title ? ` title="${esc(title)}"` : ""}>${esc(label)}</th>`;
  const table = `<div class="tablewrap"><table class="ptable" id="ptable"><thead><tr>${th("pri", "", "Priority. Click to sort; click a flag to pick", "c-pri")}${th("name", "Project", "The short name. Click a project for its card", "c-name")}${th("stage", "Status", "In a few words, then the stage, and the state when it is stalled, parked or done", "c-stage")}${th("last", "Last activity", "The later of the record's last activity and your last session on it", "c-last")}${th("on", "Who has it", "Who the current milestone is on", "c-on")}${th("", "Yours now", "What is yours on it: something to review, to hand off, people waiting, open decisions", "c-now")}${th("", "Goal, and the milestone now", "", "c-goal")}</tr></thead><tbody id="ptbody">${rows.map(row).join("")}</tbody></table></div><p class="empty" id="pnone" hidden>No project matches.</p>`;

  const seg = (id, label, opts, title) => `<span class="seg" id="${id}"${title ? ` title="${esc(title)}"` : ""}><span>${esc(label)}</span>${opts.filter(Boolean).map(([v, t]) => `<button data-v="${esc(v)}">${esc(t)}</button>`).join("")}</span>`;
  const closedN = rows.length - open.length;
  const laneCount = (code) => open.filter((r) => lanesOf(r.p).includes(code)).length;
  const laneOpts = LANES.filter((l) => laneCount(l.code)).map((l) => `<button data-v="${esc(l.code)}">${esc(l.label)} <span class="n">${laneCount(l.code)}</span></button>`).join("");
  const noLaneN = open.filter((r) => !lanesOf(r.p).length).length;
  const treeLabel = `${L.area} › ${String(L.subarea || "Topic").toLowerCase()}`;

  const view = `<div id="pview" hidden>
    <header><div class="hrow"><button class="railopen" title="Show the left bar">☰</button><h1>${esc(L.projects || "Projects")}</h1><nav class="viewtabs"><a href="#" data-view="desk">${esc(L.desk || "Desk")}</a><a href="#projects" data-view="projects">${esc(L.projects || "Projects")}</a></nav>
      ${seg("pv-mode", "Show", [["list", "List"], ["split", "Split"], ["map", "Map"]], "List alone, the list beside the map, or the map alone. The page remembers")}
      <p class="meta">${open.length} open · ${closedN} done or parked · read by the agent ${esc(desk.read_at || "never")}</p></div></header>
    <div id="pvbody" class="mode-list">
    <section class="mod" id="m-list">
      <div class="maphead"><h2>The list <span class="n" id="pcount"></span></h2><div>${seg("pv-group", "Group by", [["tree", treeLabel], hasLanes && ["lane", laneWord], ["pri", "Priority"], ["stage", "Stage"], ["who", "Who has it"], ["none", "Nothing"]])}${seg("pv-sort", "Sort", [["last", "Worked on lately"], ["pri", "Priority"], ["stage", "Stage"], ["name", "Name"]])}${closedN ? `<label class="seg"><input type="checkbox" id="pv-closed"> done and parked (${closedN})</label>` : `<input type="checkbox" id="pv-closed" hidden>`}<span class="seg"><button id="pv-foldall" data-shut="Close all folders" data-open="Open all folders">Close all folders</button></span></div></div>
      <div class="filter">
        <div class="chips" id="pv-filter">${FILTERS.map(([k, t, title]) => `<button data-v="${k}"${title ? ` title="${esc(title)}"` : ""}>${esc(t)} <span class="n">${k === "all" ? open.length : count(k)}</span></button>`).join("")}</div>
        <div class="chips" id="pv-pri"><span class="clbl">Priority</span><button data-v="">All</button>${PRI.map((x) => `<button data-v="${x}">${flagIcon(x)}${esc(cap(x))}</button>`).join("")}</div>
        ${hasLanes ? `<div class="chips" id="pv-lane"><span class="clbl" title="The lane each project sits in (lanes in desk.config.json)">${esc(laneWord)}</span><button data-v="">All</button>${laneOpts}${noLaneN ? `<button data-v="-">${esc(noLane)} <span class="n">${noLaneN}</span></button>` : ""}</div>` : ""}
      </div>
      ${table}
    </section>
    <section class="mod" id="m-map">
      <div class="maphead"><h2>The map</h2><div>${seg("pv-scope", "Shows", [["list", "What's on the list"], ["all", "Everything"]], "What's on the list follows the list's chips and the left bar's filters. Everything is the all view, with the rest faded")}${seg("pv-connect", "Tied to", [["product", `${L.area} and ${String(L.subarea || "topic").toLowerCase()}`], hasLanes && ["lane", laneWord], ["who", "Who has it"]])}${seg("pv-color", "Colour", [["pri", "Priority"], ["stage", "Stage"], ["move", "Whose move"]])}<span class="seg"><button id="pv-reset" title="Put every dot back where the layout puts it">Reset the layout</button></span></div></div>
      <div class="mapwrap" id="mapwrap"><svg id="map" role="img" aria-label="Your projects as a map. The same projects are in the list."></svg><aside id="mapcard"></aside></div>
      <p class="maplegend" id="maplegend"></p>
    </section>
    </div>
  </div>`;
  const pop = `<div id="ppop" hidden></div>`;

  // ---------------------------------------------------------------- what the page's script gets
  const cut = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1).replace(/[\s,;:]+\S*$/, "") + "…" : s; };
  const modsByArea = {}; for (const p of projects) { const a = areasOf(p)[0]; (modsByArea[a] = modsByArea[a] || {})[subOf(p) || ""] = 1; }
  const nodes = rows.map(({ p, d }) => {
    const rv = firstReview(p), m = p.milestone || {};
    return { slug: p.slug, name: p.name, alias: p.alias || p.name, sl: p.status_line || "", lanes: lanesOf(p), apps: areasOf(p), module: subOf(p), sub: p.subarea || "", stage: p.stage || "", si: STAGES.indexOf(p.stage), state: p.state || "", pri: pri(p), last: d.last, lastMd: md(d.last), age: d.age, min: d.a.minutes, com: d.a.commits, score: d.score, week: d.week, on: d.onLabel, yours: d.yours, out: d.out, stalled: d.stalled, closed: d.closed, review: d.review, handoff: d.handoff, decisions: d.decisions, waiting: d.waiting, f: d.f, goal: p.goal || "", ms: m.what || "", due: m.due ? md(m.due) : "", scope: cut(p.scope, 700), stands: cut(list(p.stands)[0], 700), rv: rv && rv.href ? { label: rv.label, href: rv.href } : null };
  });
  const data = {
    nodes, PRI, STAGES, AREAS, LANES: LANES.map((l) => [l.code, l.label]), hasLanes, noLane, laneWord: laneWord.toLowerCase(),
    sub: Object.fromEntries(Object.entries(modsByArea).map(([a, m]) => [a, Object.keys(m).length > 1 ? 1 : 0])),
    sole: Object.fromEntries(Object.entries(modsByArea).map(([a, m]) => [a, Object.keys(m).length === 1 ? Object.keys(m)[0] : ""])),
    flags: Object.fromEntries(PRI.map((x) => [x, flagIcon(x)])),
  };
  const script = `<script>(${client.toString()})(${JSON.stringify(data).replace(/</g, "\\u003c")});</script>`;

  const css = `
  .viewtabs { display: inline-flex; border: 1px solid var(--line); border-radius: 999px; overflow: hidden; background: var(--card); } .viewtabs a { padding: .22rem .95rem; font-size: .9rem; color: var(--ink); text-decoration: none; } .viewtabs a.on { background: var(--ink); color: var(--paper); }
  .kpis { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: .6rem; margin: 0 0 .9rem; } @media (max-width: 1250px) { .kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  .kpi { display: flex; align-items: baseline; gap: .5rem; background: var(--card); border: 1px solid var(--line); border-radius: .7rem; padding: .4rem .8rem; color: var(--ink); text-decoration: none; min-width: 0; } .kpi b { font-size: 1.4rem; font-weight: 680; letter-spacing: -0.02em; } .kpi span { font-size: .84rem; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .kpi:hover { border-color: var(--accent); }
  #pview .mod { margin-bottom: 1rem; }
  #pv-mode { margin-left: .4rem; } #pv-mode button { font-size: .86rem; padding: .16rem .85rem; }
  /* List, Split or Map: the list opens first; Split puts the list on the left and keeps the map in view on the right */
  #pvbody.mode-list #m-map, #pvbody.mode-map #m-list { display: none; }
  #pvbody.mode-split { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 1rem; align-items: start; }
  #pvbody.mode-split #m-map { position: sticky; top: .8rem; } #pvbody.mode-split .mapwrap { grid-template-columns: 1fr; } #pvbody.mode-split #mapcard { display: none; } #pvbody.mode-split #map { height: calc(100vh - 14rem); min-height: 22rem; }
  @media (max-width: 1250px) { #pvbody.mode-split { grid-template-columns: 1fr; } #pvbody.mode-split #m-map { position: static; } #pvbody.mode-split #map { height: 60vh; } }
  #m-list { container-type: inline-size; }
  @container (max-width: 1100px) { .ptable .c-goal { display: none; } }
  @container (max-width: 860px) { .ptable .c-on { display: none; } }
  @container (max-width: 1000px) { .ptable .c-name { min-width: 9.5rem; } .ptable .c-stage { min-width: 8.5rem; } .ptable .c-now { min-width: 8rem; } .ptable .c-last { min-width: 8.5rem; } }
  .maphead { display: flex; justify-content: space-between; gap: .6rem 1rem; flex-wrap: wrap; align-items: center; margin-bottom: .5rem; } .maphead h2 { margin: 0; }
  .seg { display: inline-flex; align-items: center; gap: .3rem; font-size: .8rem; color: var(--muted); margin-left: 1rem; flex-wrap: wrap; } .seg button { padding: .1rem .6rem; border-radius: 999px; font-size: .78rem; } .seg button.on { background: var(--ink); color: var(--paper); border-color: var(--ink); } .seg[hidden] { display: none; }
  #m-list .filter .chips + .chips { margin-top: .35rem; } .chips .clbl { font-size: .72rem; letter-spacing: .05em; text-transform: uppercase; color: var(--muted); font-weight: 650; align-self: center; min-width: 4.2rem; } .chips button .flag { vertical-align: -2px; margin-right: .2rem; }
  .mapwrap { display: grid; grid-template-columns: minmax(0, 1fr) 21rem; gap: .8rem; } @media (max-width: 1250px) { .mapwrap { grid-template-columns: 1fr; } }
  #map { width: 100%; height: clamp(26rem, 64vh, 52rem); background: var(--paper); border: 1px solid var(--line); border-radius: .7rem; display: block; user-select: none; -webkit-user-select: none; }
  #map .link { stroke: var(--line); stroke-width: 1.1; } #map .link.hl { stroke: var(--muted); stroke-width: 1.5; }
  #map text { font: 11.5px "Segoe UI", system-ui, sans-serif; fill: var(--ink); pointer-events: none; paint-order: stroke; stroke: var(--paper); stroke-width: 3px; stroke-linejoin: round; } #map .quiet text { fill: var(--muted); }
  #map .hub text { font-size: 10.5px; font-weight: 650; letter-spacing: .06em; text-transform: uppercase; fill: var(--muted); } #map .hub circle { fill: var(--card); stroke: var(--muted); stroke-width: 1.5; } #map .hub.app circle { stroke: var(--ink); stroke-width: 2; } #map .hub.app text { fill: var(--ink); font-size: 11.5px; }
  #map .node { cursor: grab; } #map .dot { fill: var(--c, var(--low)); stroke: var(--paper); stroke-width: 2; } #map .ring { fill: none; stroke: var(--ink); stroke-width: 1.6; } #map .ring.out { stroke: var(--muted); stroke-dasharray: 3 3; }
  #map .dim { opacity: .13; } #map .sel .dot { stroke: var(--ink); stroke-width: 2.6; } #map .sel text { font-weight: 650; }
  .c-urgent { --c: var(--urgent); } .c-high { --c: var(--high); } .c-normal { --c: var(--normal); } .c-low { --c: var(--low); } .cs-1 { --c: var(--low); }
  .mv-you { --c: var(--accent); } .mv-out { --c: var(--normal); } .mv-other { --c: #8e6bd1; } .mv-stalled { --c: var(--low); } .mv-closed { --c: var(--line); }
  #mapcard { border: 1px solid var(--line); border-radius: .7rem; padding: .7rem .85rem; background: var(--paper); font-size: .9rem; overflow: auto; max-height: clamp(26rem, 64vh, 52rem); } #mapcard h3, #ppop h3 { margin: .1rem 0 .1rem; font-size: 1.12rem; } #mapcard p, #ppop p { margin: .4rem 0; } #mapcard .btn, #ppop .btn { margin: .3rem .3rem 0 0; }
  #mapcard .lbl, #ppop .lbl { display: block; font-size: .7rem; letter-spacing: .05em; text-transform: uppercase; color: var(--muted); font-weight: 650; } .full { margin: 0 0 .35rem !important; font-size: .8rem; }
  /* the card a project opens on the spot */
  #ppop { position: absolute; z-index: 5; width: min(33rem, 94vw); max-height: 82vh; overflow: auto; background: var(--card); border: 1px solid var(--line); border-radius: .8rem; padding: .6rem .9rem .8rem; box-shadow: 0 12px 34px rgba(0, 0, 0, .24); font-size: .9rem; } #ppop[hidden] { display: none; }
  #ppop .ppx { float: right; padding: .05rem .6rem; font-size: .78rem; border-radius: 999px; color: var(--muted); } #ppop textarea { margin: .2rem 0 .2rem; font-size: .86rem; } #ppop .pst b { font-weight: 650; }
  .pc3 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; cursor: pointer; } .pc3.open { display: block; cursor: auto; }
  .pripick { display: flex; gap: .3rem; flex-wrap: wrap; margin: .3rem 0 .5rem; } .pripick button, #pripop button { padding: .12rem .6rem .12rem .4rem; font-size: .8rem; border-radius: 999px; display: inline-flex; gap: .25rem; align-items: center; } .pripick button.on, #pripop button.on { background: var(--chip); border-color: var(--ink); font-weight: 650; }
  #pripop { position: absolute; z-index: 7; display: flex; flex-direction: column; gap: .25rem; background: var(--card); border: 1px solid var(--line); border-radius: .7rem; padding: .4rem; box-shadow: 0 10px 30px rgba(0, 0, 0, .22); } #pripop[hidden] { display: none; } #pripop button { border-radius: .5rem; }
  span.flag { display: inline-block; cursor: inherit; }
  .maplegend { display: flex; flex-wrap: wrap; gap: .3rem 1.1rem; font-size: .78rem; color: var(--muted); margin: .55rem 0 0; } .maplegend span { display: inline-flex; gap: .35rem; align-items: center; } .maplegend i { width: .7rem; height: .7rem; border-radius: 50%; display: inline-block; background: var(--c, var(--low)); flex: none; } .maplegend i.r { background: none; border: 1.6px solid var(--ink); } .maplegend i.r.o { border: 1.6px dashed var(--muted); } .maplegend i.sm { width: .45rem; height: .45rem; background: var(--muted); } .maplegend i.lg { width: 1rem; height: 1rem; background: var(--muted); }
  .tablewrap { overflow-x: auto; } table.ptable { width: 100%; border-collapse: collapse; font-size: .9rem; }
  .ptable th { text-align: left; font-size: .72rem; letter-spacing: .05em; text-transform: uppercase; color: var(--muted); font-weight: 650; padding: .4rem .55rem; border-bottom: 1px solid var(--line); white-space: nowrap; } .ptable th[data-sort] { cursor: pointer; } .ptable th[data-sort]:hover { color: var(--ink); } .ptable th.on::after { content: " \\25BE"; } .ptable th.on.up::after { content: " \\25B4"; }
  .ptable td { padding: .45rem .55rem; border-bottom: 1px solid var(--line); vertical-align: top; } .ptable tr.prow { cursor: pointer; } .ptable tr.prow:hover td, .ptable tr.prow.sel td { background: var(--paper); } .ptable tr.prow.hl td { background: var(--you); } .ptable tr.closed td { opacity: .6; }
  /* folders: area › topic, each opens and closes */
  .ptable tr.ghdr td { cursor: pointer; user-select: none; } .ptable tr.ghdr.l1 td { background: var(--chip); font-weight: 650; font-size: .92rem; padding: .38rem .55rem; } .ptable tr.ghdr.l2 td { background: var(--paper); font-weight: 650; font-size: .76rem; letter-spacing: .05em; text-transform: uppercase; color: var(--muted); padding: .26rem .55rem .26rem 1.9rem; }
  .ptable .caret { display: inline-block; width: 1.1rem; color: var(--muted); } .gsum { font-weight: 400; color: var(--muted); font-size: .8rem; margin-left: .7rem; text-transform: none; letter-spacing: 0; }
  .ptable tr.lv1 .c-name { padding-left: 1.1rem; } .ptable tr.lv2 .c-name { padding-left: 2.2rem; }
  .ptable .c-pri { width: 2rem; } .ptable .c-name { min-width: 12rem; } .ptable .c-name b { font-size: .96rem; } .ptable .c-name .sub { font-size: .78rem; color: var(--muted); } .ptable .c-name .crumb { margin-right: .5rem; } .ptable .lane { white-space: nowrap; }
  .ptable.g-tree .c-name .crumb { display: none; } .ptable.g-lane .c-name .lane { display: none; }
  .ptable .notebtn { visibility: hidden; margin-left: .5rem; padding: 0 .5rem; font-size: .74rem; } .ptable tr.prow:hover .notebtn, .ptable .notebtn.has { visibility: visible; }
  .ptable .c-stage { min-width: 10.5rem; } .ptable .sline { font-weight: 600; font-size: .88rem; line-height: 1.25; margin-bottom: .12rem; }
  .ptable .c-last, .ptable .c-on { white-space: nowrap; } .ptable .c-now { min-width: 10rem; } .ptable .c-now .chip { margin: 0 0 .2rem; } .ptable .c-goal { width: 32%; min-width: 15rem; } .ptable .c-goal p { margin: 0 0 .15rem; font-size: .86rem; } .clamp.c1 { -webkit-line-clamp: 1; } .wk7 { font-size: .78rem; white-space: normal; }
  .youchip { background: var(--you); border: 1px solid var(--high); border-radius: .3rem; padding: 0 .35rem; font-weight: 650; } .chip.warn { background: var(--warn); color: var(--mid); } a.chip.link { color: inherit; text-decoration: none; } a.chip.hot { color: #fff; }
  [data-hide="1"] { display: none !important; }`;

  return { css, kpi, view, script, pop };
};

// ---------------------------------------------------------------- runs in the page (serialised with toString; keep it self-contained)
function client(D) {
  var $ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var el = function (id) { return document.getElementById(id); };
  var hx = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var DESK = window.DESK || { pri: function (s) { return (by[s] || {}).pri || "normal"; }, setPri: function () {}, on: function () {}, filter: function () { return { fa: "", fm: "", q: "" }; } };
  // the same prefix the rest of the page uses: one per page path
  var NS = "desk:" + location.pathname + ":";
  var LS = { get: function (k, d) { try { var v = localStorage.getItem(NS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) {} }, del: function (k) { try { localStorage.removeItem(NS + k); } catch (e) {} } };
  var PRI = D.PRI, by = {}; D.nodes.forEach(function (n) { by[n.slug] = n; });
  var laneLabel = {}; D.LANES.forEach(function (l) { laneLabel[l[0]] = l[1]; });
  var MODES = ["list", "split", "map"];
  var S = {
    f: "all", pf: "", lf: "", closed: false,
    group: LS.get("pv-group", "tree"), sort: LS.get("pv-sort", "last"), dir: 1,
    connect: LS.get("pv-connect", "product"), color: LS.get("pv-color", "pri"), scope: LS.get("pv-scope", "list"),
    mode: LS.get("pv-mode", "list"), sel: null, shut: LS.get("pv-shut", {})
  };
  if (MODES.indexOf(S.mode) < 0) S.mode = "list";
  // a setting remembered from a desk that had lanes falls back when this one has none
  if (["tree", "lane", "pri", "stage", "who", "none"].indexOf(S.group) < 0 || (S.group === "lane" && !D.hasLanes)) S.group = "tree";
  if (["product", "lane", "who"].indexOf(S.connect) < 0 || (S.connect === "lane" && !D.hasLanes)) S.connect = "product";
  if (["pri", "stage", "move"].indexOf(S.color) < 0) S.color = "pri";
  if (["list", "all"].indexOf(S.scope) < 0) S.scope = "list";
  if (!S.shut || typeof S.shut !== "object") S.shut = {};
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var priOf = function (n) { return DESK.pri(n.slug); };
  var lanesText = function (n) { return n.lanes.map(function (c) { return laneLabel[c] || c; }).join(", "); };

  // which projects the list shows: its chips, the done-and-parked tick, and the left bar's filters
  function shows(n) {
    var R = DESK.filter();
    if (n.closed && !S.closed) return false;
    if (S.f !== "all" && n.f.indexOf(S.f) < 0) return false;
    if (S.pf && priOf(n) !== S.pf) return false;
    if (S.lf && (S.lf === "-" ? n.lanes.length > 0 : n.lanes.indexOf(S.lf) < 0)) return false;
    if (R.fa && n.apps.indexOf(R.fa) < 0) return false;
    if (R.fm && n.sub !== R.fm) return false;
    if (R.q && (n.alias + " " + n.name).toLowerCase().indexOf(R.q) < 0) return false;
    return true;
  }

  // ------------------------------------------------------------ the list
  var tbody = el("ptbody"), table = el("ptable"), trs = {}; $("tr.prow", tbody).forEach(function (tr) { trs[tr.dataset.slug] = tr; });
  var priCmp = function (a, b) { return PRI.indexOf(priOf(a)) - PRI.indexOf(priOf(b)); };
  // worked on lately: the latest day of work first, then your session time this week
  var lately = function (a, b) { return String(b.last).localeCompare(String(a.last)) || (b.score - a.score); };
  var cmp = {
    last: function (a, b) { return lately(a, b) || priCmp(a, b) || a.alias.localeCompare(b.alias); },
    pri: function (a, b) { return priCmp(a, b) || lately(a, b) || a.alias.localeCompare(b.alias); },
    stage: function (a, b) { return a.si - b.si || lately(a, b); },
    name: function (a, b) { return a.alias.localeCompare(b.alias); },
    on: function (a, b) { return (b.on === "You") - (a.on === "You") || a.on.localeCompare(b.on) || lately(a, b); }
  };
  if (!cmp[S.sort]) S.sort = "last";

  // a project's folder: [first level, second level]. The tree is area › topic; a topic folder shows only where an area has more than one
  function keys(n) {
    if (S.group === "tree") { var a = n.apps[0]; return [a, D.sub[a] ? n.module : ""]; }
    if (S.group === "lane") return [n.lanes.length ? laneLabel[n.lanes[0]] || n.lanes[0] : D.noLane, ""];
    if (S.group === "pri") return [cap(priOf(n)), ""];
    if (S.group === "stage") return [n.stage || "No stage", ""];
    if (S.group === "who") return [n.on, ""];
    return ["", ""];
  }
  function order1(ks) {
    var idx = function (arr, k) { var i = arr.indexOf(k); return i < 0 ? 99 : i; };
    var LL = D.LANES.map(function (l) { return l[1]; });
    if (S.group === "tree") return ks.sort(function (a, b) { return idx(D.AREAS, a) - idx(D.AREAS, b) || a.localeCompare(b); });
    if (S.group === "lane") return ks.sort(function (a, b) { return idx(LL, a) - idx(LL, b) || a.localeCompare(b); });
    if (S.group === "pri") return ks.sort(function (a, b) { return PRI.indexOf(a.toLowerCase()) - PRI.indexOf(b.toLowerCase()); });
    if (S.group === "stage") return ks.sort(function (a, b) { return idx(D.STAGES, a) - idx(D.STAGES, b); });
    if (S.group === "who") return ks.sort(function (a, b) { return (b === "You") - (a === "You") || a.localeCompare(b); });
    return ks;
  }
  function hdr(level, gk, label, vis) {
    var tr = document.createElement("tr"), shut = !!S.shut[gk], wk = vis.filter(function (n) { return n.week; }).length;
    tr.className = "ghdr l" + level + (shut ? " shut" : ""); tr.dataset.g = gk;
    tr.innerHTML = '<td colspan="7"><span class="caret">' + (shut ? "\u25B8" : "\u25BE") + "</span>" + label + ' <span class="n">' + vis.length + "</span>" + (wk ? '<span class="gsum">' + wk + " worked on this week</span>" : "") + "</td>";
    tbody.appendChild(tr); return shut;
  }
  function put(n, ok, lv) { var tr = trs[n.slug]; tr.dataset.hide = ok ? "" : "1"; tr.classList.toggle("sel", S.sel === n.slug); tr.classList.remove("lv1", "lv2"); if (lv) tr.classList.add("lv" + lv); tbody.appendChild(tr); }
  function paintList() {
    $("tr.ghdr", tbody).forEach(function (g) { g.remove(); });
    table.className = "ptable g-" + S.group;
    var sorted = D.nodes.slice().sort(function (a, b) { return (a.closed - b.closed) || S.dir * cmp[S.sort](a, b); }), shown = 0;
    if (S.group === "none") sorted.forEach(function (n) { var ok = shows(n); put(n, ok, 0); if (ok) shown++; });
    else {
      var G1 = {}, k1s = [];
      sorted.forEach(function (n) { var k = keys(n), g = G1[k[0]]; if (!g) { g = G1[k[0]] = { direct: [], subs: {}, k2s: [] }; k1s.push(k[0]); } if (k[1]) { if (!g.subs[k[1]]) { g.subs[k[1]] = []; g.k2s.push(k[1]); } g.subs[k[1]].push(n); } else g.direct.push(n); });
      order1(k1s).forEach(function (k1) {
        var g = G1[k1], all = [].concat.apply(g.direct, g.k2s.map(function (k2) { return g.subs[k2]; })), vis = all.filter(shows), gk = S.group + ":" + k1;
        var label = hx(k1) + (S.group === "tree" && !D.sub[k1] && D.sole[k1] ? ' <span class="n">\u203A ' + hx(D.sole[k1]) + "</span>" : "");
        // a folder with nothing to show is not drawn
        var shut1 = vis.length ? hdr(1, gk, label, vis) : false;
        g.direct.forEach(function (n) { var ok = shows(n); put(n, ok && !shut1, g.k2s.length ? 1 : 0); if (ok) shown++; });
        g.k2s.forEach(function (k2) {
          var sv = g.subs[k2].filter(shows), shut2 = sv.length && !shut1 ? hdr(2, gk + "/" + k2, hx(k2), sv) : false;
          g.subs[k2].forEach(function (n) { var ok = shows(n); put(n, ok && !shut1 && !shut2, 2); if (ok) shown++; });
        });
      });
    }
    el("pcount").textContent = shown + " shown";
    $("#pv-scope button").forEach(function (b) { if (b.dataset.v === "list") b.textContent = "What's on the list (" + shown + ")"; });
    el("pnone").hidden = shown > 0;
    $(".ptable th[data-sort]").forEach(function (t) { t.classList.toggle("on", t.dataset.sort === S.sort); t.classList.toggle("up", t.dataset.sort === S.sort && S.dir < 0); });
    $("#pv-sort button").forEach(function (b) { b.classList.toggle("on", b.dataset.v === S.sort); });
    var fa = el("pv-foldall"), l1 = $("tr.ghdr.l1", tbody); fa.parentNode.hidden = S.group === "none" || !l1.length; fa.textContent = l1.length && l1.every(function (t) { return t.classList.contains("shut"); }) ? fa.dataset.open : fa.dataset.shut;
  }
  $(".ptable th[data-sort]").forEach(function (t) { t.addEventListener("click", function () { if (S.sort === t.dataset.sort) S.dir = -S.dir; else { S.sort = t.dataset.sort; S.dir = 1; } if (["last", "pri", "stage", "name"].indexOf(S.sort) >= 0) LS.set("pv-sort", S.sort); paintList(); }); });
  // a row of buttons that sets one setting; lsKey, when given, is where the page remembers it
  function seg(id, key, after, lsKey) {
    $("#" + id + " button").forEach(function (b) { b.classList.toggle("on", b.dataset.v === S[key]); b.addEventListener("click", function () { S[key] = b.dataset.v; if (lsKey) LS.set(lsKey, S[key]); $("#" + id + " button").forEach(function (x) { x.classList.toggle("on", x === b); }); after(); }); });
  }
  function refresh() { paintList(); if (S.scope === "list") { dirty = true; ensure(); } else paintMap(); }
  function setFilter(f) { S.f = f; $("#pv-filter button").forEach(function (x) { x.classList.toggle("on", x.dataset.v === f); }); refresh(); }
  seg("pv-filter", "f", function () { if (location.hash.indexOf("#projects:") === 0) history.replaceState(null, "", "#projects"); refresh(); });
  seg("pv-pri", "pf", refresh);
  seg("pv-lane", "lf", refresh);
  seg("pv-group", "group", paintList, "pv-group");
  seg("pv-sort", "sort", function () { S.dir = 1; paintList(); }, "pv-sort");
  el("pv-closed").addEventListener("change", function () { S.closed = this.checked; paintList(); dirty = true; ensure(); });
  el("pv-foldall").addEventListener("click", function () {
    var l1 = $("tr.ghdr.l1", tbody), allShut = l1.length && l1.every(function (t) { return t.classList.contains("shut"); });
    Object.keys(S.shut).forEach(function (k) { if (k.indexOf(S.group + ":") === 0) delete S.shut[k]; });
    if (!allShut) l1.forEach(function (t) { S.shut[t.dataset.g] = 1; });
    LS.set("pv-shut", S.shut); paintList();
  });
  tbody.addEventListener("mouseover", function (e) { var tr = e.target.closest("tr.prow"); if (tr) hover("p:" + tr.dataset.slug); });
  tbody.addEventListener("mouseleave", function () { hover(null); });
  tbody.addEventListener("click", function (e) {
    var g = e.target.closest("tr.ghdr");
    if (g) { if (S.shut[g.dataset.g]) delete S.shut[g.dataset.g]; else S.shut[g.dataset.g] = 1; LS.set("pv-shut", S.shut); paintList(); return; }
    var tr = e.target.closest("tr.prow"); if (!tr) return;
    var a = e.target.closest("a, button, input, textarea");
    if (a && !a.classList.contains("pop")) return; // a link out, the flag and the note keep their own job
    e.preventDefault();
    select(tr.dataset.slug, true);
    openPop(tr.dataset.slug, tr.querySelector(".c-name"));
  });

  // ------------------------------------------------------------ the card a project opens on the spot
  var pp = el("ppop"), popSlug = null;
  function body(n, inPop) {
    var cur = priOf(n), now = [];
    if (n.review) now.push('<span class="chip hot">review</span>'); if (n.handoff) now.push('<span class="chip">' + n.handoff + " to hand off</span>"); if (n.waiting) now.push('<span class="chip warn">' + n.waiting + " waiting on you</span>"); if (n.decisions) now.push('<span class="chip quiet">' + n.decisions + " decision" + (n.decisions === 1 ? "" : "s") + "</span>");
    var when = n.age == null ? "not on record" : (n.age === 0 ? "today" : n.age === 1 ? "yesterday" : n.age + " d ago") + " (" + n.lastMd + ")";
    var week = [n.min ? (n.min >= 60 ? (n.min / 60).toFixed(1).replace(/\.0$/, "") + " h" : n.min + " min") + " in session" : "", n.com ? n.com + " commit" + (n.com === 1 ? "" : "s") : ""].filter(Boolean).join(", ");
    return '<span class="crumb">' + hx(n.apps.join(" · ") + (n.module ? " › " + n.module : "")) + (n.lanes.length ? " · " + hx(D.laneWord) + ": " + hx(lanesText(n)) : "") + "</span><h3>" + hx(n.alias) + "</h3>" + (n.alias !== n.name ? '<p class="full muted">' + hx(n.name) + "</p>" : "")
      + '<p class="pst">' + (n.sl ? "<b>" + hx(n.sl) + "</b> · " : "") + '<span class="dot st' + n.si + '"></span> ' + hx(n.stage || "no stage") + ' <span class="chip quiet">' + hx(n.state) + "</span></p>"
      + (inPop && n.scope ? '<p><span class="lbl">What it is</span><span class="pc3" title="Click to read it all">' + hx(n.scope) + "</span></p>" : "")
      + (inPop && n.stands ? '<p><span class="lbl">Where it stands</span><span class="pc3" title="Click to read it all">' + hx(n.stands) + "</span></p>" : "")
      + '<p><span class="lbl">Goal</span>' + hx(n.goal || "Not written yet.") + "</p>"
      + (n.ms ? '<p><span class="lbl">The milestone now</span>' + hx(n.ms) + (n.due ? ' <span class="due">due ' + hx(n.due) + "</span>" : "") + "</p>" : "")
      + '<p><span class="lbl">Who has it</span>' + (n.on === "You" ? '<span class="youchip">You</span>' : hx(n.on)) + (n.out ? ' <span class="chip quiet">out of your hands</span>' : "") + "</p>"
      + '<p><span class="lbl">Yours now</span>' + (now.join(" ") || '<span class="muted">nothing</span>') + "</p>"
      + '<p><span class="lbl">Last activity</span>' + hx(when) + (week ? '<br><span class="muted">' + hx(week) + " this week</span>" : "") + "</p>"
      + '<span class="lbl">Priority</span><div class="pripick">' + PRI.map(function (p) { return '<button data-p="' + p + '"' + (p === cur ? ' class="on"' : "") + ">" + D.flags[p] + cap(p) + "</button>"; }).join("") + "</div>";
  }
  function wire(c, n) { $(".pripick button", c).forEach(function (b) { b.addEventListener("click", function () { DESK.setPri(n.slug, b.dataset.p); }); }); $(".pc3", c).forEach(function (x) { x.addEventListener("click", function () { x.classList.toggle("open"); }); }); }
  function fillPop() {
    var n = by[popSlug]; if (!n) return;
    pp.innerHTML = '<button class="ppx" title="Close (Esc)">close</button>' + body(n, true)
      + '<span class="lbl">Your note</span><textarea rows="2" placeholder="A note on it, or a correction (its short name, its status, its ' + hx(D.laneWord) + '). It goes out with Copy my answers."></textarea>'
      + '<div class="ppbtns"><a class="btn" href="#p-' + hx(n.slug) + '">Open the project</a>' + (n.rv ? '<a class="btn" href="' + hx(n.rv.href) + '" target="_blank" rel="noopener" title="' + hx(n.rv.label) + '">Open what to review \u2197</a>' : "") + "</div>";
    var ta = pp.querySelector("textarea"); ta.value = DESK.getNote ? DESK.getNote(n.slug) : ""; ta.addEventListener("input", function () { if (DESK.setNote) DESK.setNote(n.slug, ta.value); });
    pp.querySelector(".ppx").addEventListener("click", closePop);
    wire(pp, n);
  }
  function openPop(slug, anchor) {
    popSlug = slug; fillPop(); pp.hidden = false;
    var r = anchor.getBoundingClientRect(), w = document.documentElement.clientWidth, vh = window.innerHeight;
    var top = window.scrollY + r.bottom + 6, left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + w - pp.offsetWidth - 12));
    if (r.bottom + pp.offsetHeight + 12 > vh && r.top - pp.offsetHeight - 6 > 0) top = window.scrollY + r.top - pp.offsetHeight - 6;
    pp.style.top = top + "px"; pp.style.left = left + "px";
  }
  function closePop() { pp.hidden = true; popSlug = null; }
  document.addEventListener("click", function (e) { if (pp.hidden) return; if (pp.contains(e.target) || e.target.closest("tr.prow, #notepop, #pripop, #map .proj")) return; closePop(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePop(); });
  window.addEventListener("hashchange", closePop);

  // ------------------------------------------------------------ the map
  var svg = el("map"), NSV = "http://www.w3.org/2000/svg", W = 1000, H = 560, G = { nodes: [], links: [], byId: {} }, laid = false, dirty = false, hov = null;
  var hash = function (s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
  function radius(n) { if (n.closed) return 5; var score = n.min + n.com * 20; if (!score) return n.age != null && n.age <= 7 ? 8 : 6.5; return 8 + Math.min(13, Math.sqrt(score) * 0.62); }
  function colorClass(n) {
    if (S.color === "stage") return "cs" + n.si;
    if (S.color === "move") return n.closed ? "mv-closed" : n.stalled ? "mv-stalled" : n.out ? "mv-out" : n.on === "You" ? "mv-you" : "mv-other";
    return "c-" + priOf(n);
  }
  // the map shows what the list shows, unless you ask for everything
  function inMap(n) { if (n.closed && !S.closed) return false; return S.scope === "all" || shows(n); }
  function pinKey() { return "pv-pins:" + S.connect + (S.mode === "split" ? ":split" : ""); }
  function size() { var s = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16, r = svg.getBoundingClientRect(); if (r.width < 50) return false; W = r.width / s; H = r.height / s; svg.setAttribute("viewBox", [-W / 2, -H / 2, W, H].join(" ")); return true; }

  function build() {
    var nodes = [], links = [], byId = {}, hubs = {};
    function hub(kind, name) { var id = kind + ":" + name; if (!hubs[id]) { hubs[id] = { id: id, hub: kind, name: name, r: kind === "m" ? 4.5 : 7, deg: 0 }; nodes.push(hubs[id]); } return hubs[id]; }
    D.nodes.forEach(function (n) {
      if (!inMap(n)) return;
      var p = { id: "p:" + n.slug, n: n, r: radius(n), deg: 0 }; nodes.push(p);
      var to = S.connect === "who" ? [hub("w", n.on)]
        : S.connect === "lane" ? (n.lanes.length ? n.lanes : ["-"]).map(function (c) { return hub("l", c === "-" ? D.noLane : laneLabel[c] || c); })
        : n.apps.map(function (a) { return hub("a", a); }).concat(n.module ? [hub("m", n.module)] : []);
      to.forEach(function (h) { links.push({ s: p, t: h }); h.deg++; p.deg++; });
    });
    // the label a dot carries is its short name; the box the dot and its label take up
    nodes.forEach(function (x) {
      byId[x.id] = x;
      if (x.hub) { x.label = x.name; var hw = Math.max(x.r, x.name.length * (x.hub === "m" ? 3.9 : 4.3) + 4); x.L = -hw; x.R = hw; x.T = -x.r - 19; x.B = x.r + 3; return; }
      var s = x.n.alias;
      x.label = s.length > 30 ? s.slice(0, 28).replace(/[\s,]+$/, "") + "…" : s;
      x.off = x.r + (x.n.yours || x.n.out ? 8 : 5);
      var v = Math.max(x.r + 4, 9); x.L = -x.r - 5; x.R = x.off + x.label.length * 5.9 + 6; x.T = -v; x.B = v;
    });
    G = { nodes: nodes, links: links, byId: byId };
    layout(); draw();
  }

  // a small force layout, run to rest before anything is drawn, the same every time; a dot you have dragged stays where you put it
  function layout() {
    var pins = LS.get(pinKey(), {}), ns = G.nodes, hubsA = ns.filter(function (x) { return x.hub && x.hub !== "m"; }), hubsM = ns.filter(function (x) { return x.hub === "m"; });
    hubsA.forEach(function (x, i) { var t = (i / hubsA.length) * 2 * Math.PI - Math.PI / 2; x.x = Math.cos(t) * W * 0.3; x.y = Math.sin(t) * H * 0.3; });
    hubsM.forEach(function (x, i) { var t = (i / hubsM.length) * 2 * Math.PI; x.x = Math.cos(t) * W * 0.14; x.y = Math.sin(t) * H * 0.14; });
    ns.forEach(function (x) { if (x.hub) return; var mine = G.links.filter(function (l) { return l.s === x; }), cx = 0, cy = 0; mine.forEach(function (l) { cx += l.t.x; cy += l.t.y; }); var k = mine.length || 1, t = hash(x.id) * 2 * Math.PI; x.x = cx / k + Math.cos(t) * 60; x.y = cy / k + Math.sin(t) * 60; });
    ns.forEach(function (x) { x.vx = 0; x.vy = 0; x.pin = false; var p = pins[x.id]; if (p) { x.x = p[0]; x.y = p[1]; x.pin = true; } });
    var AX = H / W, ticks = 420, K = Math.max(0.7, Math.min(1.5, Math.sqrt(W * H / 760000) * Math.sqrt(46 / Math.max(20, ns.length))));
    // two dots never sit on each other, and no label sits on another: boxes that overlap are pushed apart along the shorter way out
    function apart(share) {
      for (var i = 0; i < ns.length; i++) for (var j = i + 1; j < ns.length; j++) {
        var a = ns[i], b = ns[j], ox = Math.min(a.x + a.R, b.x + b.R) - Math.max(a.x + a.L, b.x + b.L); if (ox <= 0) continue;
        var oy = Math.min(a.y + a.B, b.y + b.B) - Math.max(a.y + a.T, b.y + b.T); if (oy <= 0) continue;
        var wa = a.pin ? 0 : b.pin ? 1 : 0.5, wb = b.pin ? 0 : a.pin ? 1 : 0.5, s;
        if (oy <= ox) { s = (a.y + (a.T + a.B) / 2) <= (b.y + (b.T + b.B) / 2) ? -1 : 1; a.y += s * oy * share * wa; b.y -= s * oy * share * wb; }
        else { s = (a.x + (a.L + a.R) / 2) <= (b.x + (b.L + b.R) / 2) ? -1 : 1; a.x += s * ox * share * wa; b.x -= s * ox * share * wb; }
      }
    }
    for (var it = 0; it < ticks; it++) {
      var alpha = 1 - it / ticks, i, j, a, b, dx, dy, d2, d, f;
      for (i = 0; i < ns.length; i++) for (j = i + 1; j < ns.length; j++) {
        a = ns[i]; b = ns[j]; dx = (b.x - a.x) * AX; dy = b.y - a.y; d2 = dx * dx + dy * dy || 0.01; d = Math.sqrt(d2);
        f = (a.hub && b.hub ? 9000 : a.hub || b.hub ? 4200 : 3600) * K * K * alpha / d2;
        dx /= d; dy /= d; if (!a.pin) { a.vx -= dx * f; a.vy -= dy * f; } if (!b.pin) { b.vx += dx * f; b.vy += dy * f; }
      }
      G.links.forEach(function (l) { var dx = l.t.x - l.s.x, dy = l.t.y - l.s.y, d = Math.sqrt(dx * dx + dy * dy) || 1, want = (78 + Math.min(60, l.t.deg * 5)) * K, k = 0.06 * alpha * (d - want) / d; if (!l.s.pin) { l.s.vx += dx * k; l.s.vy += dy * k; } if (!l.t.pin) { l.t.vx -= dx * k * 0.5; l.t.vy -= dy * k * 0.5; } });
      ns.forEach(function (x) { if (x.pin) return; x.vx -= x.x * 0.004 * alpha; x.vy -= x.y * 0.006 * alpha; x.vx *= 0.8; x.vy *= 0.8; x.x += Math.max(-30, Math.min(30, x.vx)); x.y += Math.max(-30, Math.min(30, x.vy)); clampXY(x); });
      if (it > ticks * 0.5) { apart(0.3); ns.forEach(clampXY); }
    }
    for (var c = 0; c < 80; c++) { apart(0.5); ns.forEach(clampXY); }
  }
  function clampXY(x) { if (x.pin && !x.dragging) return; x.x = Math.max(-W / 2 + 8 - x.L, Math.min(W / 2 - 8 - x.R, x.x)); x.y = Math.max(-H / 2 + 8 - x.T, Math.min(H / 2 - 8 - x.B, x.y)); }

  function mk(tag, attrs, parent) { var e = document.createElementNS(NSV, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function draw() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var gl = mk("g", {}, svg), gn = mk("g", {}, svg);
    G.links.forEach(function (l) { l.el = mk("line", { "class": "link" }, gl); });
    G.nodes.forEach(function (x) {
      var g = x.el = mk("g", { "class": "node " + (x.hub ? "hub " + (x.hub === "m" ? "mod" : "app") : "proj") }, gn);
      if (x.hub) { mk("circle", { r: x.r }, g); var t = mk("text", { "text-anchor": "middle", y: -x.r - 5 }, g); t.textContent = x.name; }
      else {
        var n = x.n;
        if (n.yours || n.out) mk("circle", { "class": "ring" + (n.out ? " out" : ""), r: x.r + 3.6 }, g);
        x.dot = mk("circle", { "class": "dot", r: x.r }, g);
        var tx = mk("text", { x: x.off, y: 4 }, g); tx.textContent = x.label;
        mk("title", {}, g).textContent = n.name + ": " + (n.sl ? n.sl + ", " : "") + n.stage + ", " + n.state + ", priority " + priOf(n);
      }
      g.addEventListener("mouseenter", function () { hover(x.id, true); }); g.addEventListener("mouseleave", function () { hover(null); });
      drag(x);
    });
    place(); paintMap();
  }
  function place() {
    G.nodes.forEach(function (x) { x.el.setAttribute("transform", "translate(" + x.x.toFixed(1) + "," + x.y.toFixed(1) + ")"); });
    G.links.forEach(function (l) { l.el.setAttribute("x1", l.s.x.toFixed(1)); l.el.setAttribute("y1", l.s.y.toFixed(1)); l.el.setAttribute("x2", l.t.x.toFixed(1)); l.el.setAttribute("y2", l.t.y.toFixed(1)); });
  }
  function paintMap() {
    var near = {}; if (hov) { near[hov] = 1; G.links.forEach(function (l) { if (l.s.id === hov) near[l.t.id] = 1; if (l.t.id === hov) near[l.s.id] = 1; }); }
    var live = {}; G.nodes.forEach(function (x) { if (!x.hub && shows(x.n)) live[x.id] = 1; }); G.links.forEach(function (l) { if (live[l.s.id]) live[l.t.id] = 1; });
    G.nodes.forEach(function (x) {
      var c = "node " + (x.hub ? "hub " + (x.hub === "m" ? "mod" : "app") : "proj " + colorClass(x.n));
      if (!x.hub && x.n.age != null && x.n.age > 14 && !x.n.out) c += " quiet";
      if (!live[x.id] || (hov && !near[x.id])) c += " dim";
      if (!x.hub && S.sel === x.n.slug) c += " sel";
      x.el.setAttribute("class", c);
      if (x.dot) x.dot.setAttribute("fill-opacity", x.n.age == null || x.n.age <= 7 ? 1 : x.n.age <= 14 ? 0.8 : x.n.age <= 30 ? 0.6 : 0.42);
    });
    G.links.forEach(function (l) { l.el.setAttribute("class", "link" + (hov && (l.s.id === hov || l.t.id === hov) ? " hl" : "") + (!live[l.s.id] || (hov && !(l.s.id === hov || l.t.id === hov)) ? " dim" : "")); });
    legend();
  }
  // pointing at a dot or a row lights the other; from the map, the row is marked too
  function hover(id, fromMap) {
    if (id && !G.byId[id]) id = null; if (hov === id) return; hov = id; paintMap();
    $("tr.prow.hl", tbody).forEach(function (t) { t.classList.remove("hl"); });
    var x = id && G.byId[id]; if (x && !x.hub && fromMap && trs[x.n.slug]) trs[x.n.slug].classList.add("hl");
    card(x && !x.hub ? x.n.slug : S.sel);
  }

  function drag(x) {
    var start = null, moved = false;
    x.el.addEventListener("pointerdown", function (e) { start = { px: e.clientX, py: e.clientY, x: x.x, y: x.y }; moved = false; try { x.el.setPointerCapture(e.pointerId); } catch (e2) {} e.preventDefault(); });
    x.el.addEventListener("pointermove", function (e) { if (!start) return; var r = svg.getBoundingClientRect(), k = W / r.width, dx = (e.clientX - start.px) * k, dy = (e.clientY - start.py) * k; if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return; moved = true; x.dragging = true; x.x = start.x + dx; x.y = start.y + dy; clampXY(x); x.dragging = false; place(); });
    x.el.addEventListener("pointerup", function () { if (!start) return; start = null; if (moved) { var pins = LS.get(pinKey(), {}); pins[x.id] = [Math.round(x.x), Math.round(x.y)]; LS.set(pinKey(), pins); } else if (!x.hub) dotClick(x.n.slug); });
    if (!x.hub) x.el.addEventListener("dblclick", function () { location.hash = "#p-" + x.n.slug; });
  }
  function select(slug, keep) { S.sel = keep ? slug : S.sel === slug ? null : slug; paintMap(); card(S.sel); $("tr.prow", tbody).forEach(function (tr) { tr.classList.toggle("sel", tr.dataset.slug === S.sel); }); }
  // in Split a dot opens the same card as its row, and the list brings the row into view
  function dotClick(slug) {
    if (S.mode !== "split") { select(slug); return; }
    select(slug, true);
    var tr = trs[slug];
    if (tr && tr.dataset.hide !== "1") { tr.scrollIntoView({ block: "center" }); openPop(slug, tr.querySelector(".c-name")); }
    else if (G.byId["p:" + slug]) openPop(slug, G.byId["p:" + slug].el);
  }

  // ------------------------------------------------------------ the card beside the map (Map alone)
  function card(slug) {
    var c = el("mapcard"), n = slug && by[slug];
    if (!n) { c.innerHTML = '<span class="lbl">How to read it</span><p>One dot is one project, with its short name. A bigger dot had more of your session time in the last seven days. A faded dot has not moved for two weeks or more.</p><p>A solid ring: the next step is on you. A dashed ring: it is out of your hands.</p><p>Shows: What\'s on the list follows the list\'s chips and the left bar. Everything is the all view, with the rest faded.</p><p>Point at a dot for its facts. Click it to keep them here and to pick its priority. Double-click opens the project. Drag a dot to put it where you want it; it stays there.</p>'; return; }
    c.innerHTML = body(n, false) + '<a class="btn" href="#p-' + hx(n.slug) + '">Open the project</a>' + (n.rv ? '<a class="btn" href="' + hx(n.rv.href) + '" target="_blank" rel="noopener" title="' + hx(n.rv.label) + '">Open what to review</a>' : "");
    wire(c, n);
  }
  function legend() {
    var items = S.color === "stage" ? D.STAGES.map(function (s, i) { return '<span><i class="cs' + i + '"></i>' + hx(s) + "</span>"; })
      : S.color === "move" ? [["mv-you", "on you"], ["mv-other", "on someone else"], ["mv-out", "out of your hands"], ["mv-stalled", "stalled"]].map(function (x) { return '<span><i class="' + x[0] + '"></i>' + x[1] + "</span>"; })
      : PRI.map(function (p) { return '<span><i class="c-' + p + '"></i>' + p + "</span>"; });
    el("maplegend").innerHTML = items.join("") + '<span><i class="sm"></i><i class="lg"></i>more of your session time this week</span><span><i class="r"></i>the next step is on you</span><span><i class="r o"></i>out of your hands</span>';
  }

  seg("pv-scope", "scope", function () { dirty = true; ensure(); }, "pv-scope");
  seg("pv-connect", "connect", function () { dirty = true; ensure(); }, "pv-connect");
  seg("pv-color", "color", paintMap, "pv-color");
  el("pv-reset").addEventListener("click", function () { LS.del(pinKey()); dirty = true; ensure(); });

  // List, Split or Map
  function setMode(m) {
    if (MODES.indexOf(m) < 0) return; S.mode = m; LS.set("pv-mode", m);
    el("pvbody").className = "mode-" + m; $("#pv-mode button").forEach(function (b) { b.classList.toggle("on", b.dataset.v === m); });
    closePop(); setTimeout(function () { ensure(true); }, 0);
  }
  $("#pv-mode button").forEach(function (b) { b.addEventListener("click", function () { setMode(b.dataset.v); }); });

  // the map needs its real size, so it is laid out when it first shows, when what it shows changes, and when the window changes
  function ensure(force) { if (el("pview").hidden || S.mode === "list") return; var w = W, hh = H; if (!size()) return; if (!laid || dirty || force || Math.abs(W - w) > 40 || Math.abs(H - hh) > 40) { laid = true; dirty = false; build(); } }
  function onRoute() { var hsh = location.hash; if (hsh.indexOf("#projects") !== 0) return; var f = hsh.split(":")[1]; if (f && $("#pv-filter button").some(function (b) { return b.dataset.v === f; })) { setFilter(f); if (S.mode === "map") setMode("list"); } setTimeout(ensure, 0); }
  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(ensure, 150); });
  window.addEventListener("hashchange", onRoute);
  document.addEventListener("desk:filter", refresh);
  DESK.on(function (slug) { paintList(); if (S.scope === "list" && S.pf) { dirty = true; ensure(); } else paintMap(); if (S.sel === slug || (hov && hov === "p:" + slug)) card(slug); if (popSlug === slug) fillPop(); });
  el("pvbody").className = "mode-" + S.mode; $("#pv-mode button").forEach(function (b) { b.classList.toggle("on", b.dataset.v === S.mode); });
  card(null); paintList(); onRoute();
}
