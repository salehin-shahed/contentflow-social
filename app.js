"use strict";
/* ContentFlow — 30-day social content planner. No network calls; state lives in localStorage. */

const LS_KEY = "contentflow-v1";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parseISO = (s) => { const p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); };
const fmtDate = (s) => parseISO(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const pillarById = (id) => PILLARS.find((p) => p.id === id) || PILLARS[0];
const formatById = (id) => FORMATS.find((f) => f.id === id) || FORMATS[2];
const presetById = (id) => PRESETS.find((p) => p.id === id) || PRESETS[0];

let state = null;
let selectedId = null;
let viewMonth = null; /* Date at first of month */

function fillTemplate(tpl, preset, service) {
  return tpl
    .replaceAll("{service}", service.toLowerCase().replace("invisalign", "Invisalign"))
    .replaceAll("{name}", state.biz.name)
    .replaceAll("{city}", state.biz.city)
    .replaceAll("{audience}", preset.audience)
    .replaceAll("{proof}", preset.proof)
    .replaceAll("{offer}", preset.offer);
}

/* Balanced pillar sequence: always pick the pillar furthest below its target share. */
function pillarSequence(n) {
  const totalWeight = PILLARS.reduce((a, p) => a + p.weight, 0);
  const counts = {}; PILLARS.forEach((p) => { counts[p.id] = 0; });
  const seq = [];
  for (let i = 0; i < n; i++) {
    let best = PILLARS[0], bestGap = -Infinity;
    for (const p of PILLARS) {
      const gap = (p.weight / totalWeight) * (i + 1) - counts[p.id];
      if (gap > bestGap) { bestGap = gap; best = p; }
    }
    counts[best.id]++; seq.push(best.id);
  }
  return seq;
}

function planDates(perWeek) {
  const allowed = perWeek === 3 ? [1, 3, 5] : perWeek === 5 ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6];
  const dates = [];
  const start = new Date(); start.setDate(start.getDate() + 1); /* plan starts tomorrow */
  for (let i = 0; i < 30; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    if (allowed.includes(d.getDay())) dates.push(d);
  }
  return dates;
}

function generatePlan() {
  const preset = presetById(state.presetId);
  const dates = planDates(state.perWeek);
  const pillars = pillarSequence(dates.length);
  const ideaIdx = {}, fmtIdx = {};
  state.posts = dates.map((d, i) => {
    const pillar = pillarById(pillars[i]);
    const service = preset.services[i % preset.services.length];
    ideaIdx[pillar.id] = (ideaIdx[pillar.id] || 0);
    const idea = pillar.ideas[ideaIdx[pillar.id]++ % pillar.ideas.length];
    fmtIdx[pillar.id] = (fmtIdx[pillar.id] || 0);
    const formats = PILLAR_FORMATS[pillar.id];
    const format = formats[fmtIdx[pillar.id]++ % formats.length];
    const platform = state.platforms[i % state.platforms.length];
    const times = BEST_TIMES[platform];
    return {
      id: "p" + i + "-" + iso(d), date: iso(d),
      title: capitalise(fillTemplate(idea, preset, service)),
      pillar: pillar.id, format, platform,
      time: times[i % times.length],
      status: i < 3 ? "Drafted" : "Idea",
      service, caption: ""
    };
  });
  selectedId = state.posts.length ? state.posts[0].id : null;
  if (state.posts.length) {
    const d = parseISO(state.posts[0].date);
    viewMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  }
}
const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function defaultState() {
  const p = PRESETS[0];
  return {
    presetId: p.id,
    biz: { name: p.name, city: p.city, followers: p.followers },
    goal: "bookings", perWeek: 5, platforms: ["Facebook", "Instagram"], posts: []
  };
}

function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } }
function load() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return false;
    const s = JSON.parse(raw);
    if (!s || !Array.isArray(s.posts) || !s.biz || !Array.isArray(s.platforms) || !s.platforms.length) return false;
    state = s; return true;
  } catch (e) { return false; }
}

/* ---------- scoring & insights ---------- */
function pillarCounts() {
  const c = {}; PILLARS.forEach((p) => { c[p.id] = 0; });
  state.posts.forEach((p) => { if (c[p.pillar] != null) c[p.pillar]++; });
  return c;
}
function consistencyScore() {
  const n = state.posts.length;
  if (!n) return 0;
  const target = Math.round(state.perWeek * 30 / 7);
  const frequency = Math.min(1, n / target) * 40;                    /* posting often enough */
  const counts = pillarCounts();
  const present = PILLARS.filter((p) => counts[p.id] > 0).length;
  const balance = (present / PILLARS.length) * 30;                   /* all six pillars used */
  const ready = state.posts.filter((p) => p.status !== "Idea").length / n;
  const readiness = ready * 20;                                       /* drafted ahead, not last-minute */
  const spread = Math.min(1, state.platforms.length / 2) * 10;       /* not one-platform dependent */
  return Math.round(frequency + balance + readiness + spread);
}
function estimatedReach() {
  if (!state.posts.length) return 0;
  const factor = state.posts.reduce((a, p) => a + formatById(p.format).reach, 0);
  return Math.round(state.biz.followers * 0.18 * factor);
}
function advice() {
  const out = [], counts = pillarCounts(), n = state.posts.length || 1;
  PILLARS.forEach((p) => { if (!counts[p.id]) out.push("No “" + p.label + "” posts planned — add at least one so the feed does not feel one-note."); });
  if (counts.offer / n > 0.25) out.push("Offers are over a quarter of the plan. That reads as salesy — swap a few for proof or education.");
  if (counts.proof / n < 0.12) out.push("Proof is thin. Before/after results and customer words are what turn followers into bookings.");
  const ready = state.posts.filter((p) => p.status !== "Idea").length / n;
  if (ready < 0.4) out.push("Most posts are still ideas. Draft a week ahead in one sitting — batching is how small teams stay consistent.");
  if (state.platforms.length < 2) out.push("You are planning for one platform only. Repurposing the same post to a second platform is nearly free reach.");
  if (!state.posts.some((p) => p.format === "reel")) out.push("No short video planned. Reels are the highest-reach format in this plan's estimate — add at least two a week.");
  if (state.perWeek === 3) out.push("Three posts a week is a sustainable start. When drafting feels easy, step up to five before adding a new platform.");
  if (!out.length) out.push("This plan is balanced: every pillar is covered, offers stay in check, and work is drafted ahead. Keep the rhythm for 30 days, then review which pillar drove the most enquiries.");
  return out.slice(0, 5);
}

/* ---------- captions ---------- */
function hashtags(post) {
  const preset = presetById(state.presetId);
  const cityTag = "#" + state.biz.city.replace(/[^A-Za-z0-9]/g, "");
  const serviceTag = "#" + post.service.replace(/[^A-Za-z0-9 ]/g, "").split(" ")
    .map((w) => capitalise(w.toLowerCase())).join("");
  return [...new Set([cityTag, serviceTag, ...preset.tags])].slice(0, 7).join(" ");
}
function captionsFor(post) {
  const preset = presetById(state.presetId);
  const seed = state.posts.findIndex((p) => p.id === post.id);
  return [0, 1, 2].map((k) => {
    const hook = fillTemplate(HOOKS[(Math.abs(seed) + k * 2) % HOOKS.length], preset, post.service);
    const body = fillTemplate(CAPTION_BODIES[post.pillar] || CAPTION_BODIES.educate, preset, post.service);
    const cta = GOALS[state.goal].cta;
    return hook + "\n\n" + post.title + "\n\n" + capitalise(body) + "\n\n" + cta + "\n\n" + hashtags(post);
  });
}

/* ---------- rendering ---------- */
function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._h); toast._h = setTimeout(() => t.classList.remove("show"), 2600);
}
async function copyText(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch (e) { toast("Copy failed — select the text and copy manually."); }
}

function renderPresets() {
  $("presetRow").innerHTML = PRESETS.map((p) =>
    '<button type="button" class="preset' + (p.id === state.presetId ? " active" : "") +
    '" data-preset="' + p.id + '">' + esc(p.label) + "</button>").join("");
  document.documentElement.style.setProperty("--accent", presetById(state.presetId).accent);
}
function renderControls() {
  $("bizName").value = state.biz.name;
  $("bizCity").value = state.biz.city;
  $("bizFollowers").value = state.biz.followers;
  $("goalSel").innerHTML = Object.keys(GOALS).map((g) =>
    '<option value="' + g + '"' + (g === state.goal ? " selected" : "") + ">" + GOALS[g].label + "</option>").join("");
  $("perWeekSel").value = String(state.perWeek);
  $("platformRow").innerHTML = PLATFORMS.map((pl) =>
    '<label><input type="checkbox" data-platform="' + pl + '"' +
    (state.platforms.includes(pl) ? " checked" : "") + "> " + pl + "</label>").join("");
  $("pillarFilter").innerHTML = '<option value="">All pillars</option>' + PILLARS.map((p) =>
    '<option value="' + p.id + '">' + p.label + "</option>").join("");
  $("platformFilter").innerHTML = '<option value="">All platforms</option>' + PLATFORMS.map((pl) =>
    "<option>" + pl + "</option>").join("");
  $("statusFilter").innerHTML = '<option value="">All statuses</option>' + STATUSES.map((s) =>
    "<option>" + s + "</option>").join("");
  $("pillarLegend").innerHTML = PILLARS.map((p) =>
    "<span><i style=\"background:" + p.color + '"></i>' + p.label + "</span>").join("");
  $("planHint").textContent = "Plan for " + state.biz.name + " in " + state.biz.city + ": " +
    state.posts.length + " posts over the next 30 days on " + state.platforms.join(" + ") +
    ", balanced across six content pillars. Suggested times are general guidance — check your own analytics.";
}
function renderStats() {
  const n = state.posts.length;
  const ready = n ? Math.round(state.posts.filter((p) => p.status !== "Idea").length / n * 100) : 0;
  $("statPlanned").textContent = n;
  $("statReady").textContent = ready + "%";
  $("statScore").textContent = consistencyScore();
  $("statReach").textContent = estimatedReach().toLocaleString("en-GB");
}
function renderCalendar() {
  if (!viewMonth) { const d = new Date(); viewMonth = new Date(d.getFullYear(), d.getMonth(), 1); }
  $("monthLabel").textContent = viewMonth.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const first = new Date(viewMonth);
  const lead = (first.getDay() + 6) % 7; /* Monday-first */
  const start = new Date(first); start.setDate(1 - lead);
  const todayIso = iso(new Date());
  const byDate = {};
  state.posts.forEach((p) => { (byDate[p.date] = byDate[p.date] || []).push(p); });
  let html = "";
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const key = iso(d);
    const chips = (byDate[key] || []).map((p) =>
      '<button type="button" class="chip' + (p.id === selectedId ? " selected" : "") +
      '" data-select="' + p.id + '" style="border-left-color:' + pillarById(p.pillar).color + '">' +
      '<span class="st">' + esc(p.status) + " · " + esc(p.time) + "</span><br>" + esc(p.title) + "</button>").join("");
    html += '<div class="cal-day' + (d.getMonth() !== viewMonth.getMonth() ? " out" : "") +
      (key === todayIso ? " today" : "") + '"><span class="dnum">' + d.getDate() + "</span>" + chips + "</div>";
  }
  $("calGrid").innerHTML = html;
}
function filteredPosts() {
  const q = $("searchInp").value.trim().toLowerCase();
  const pf = $("pillarFilter").value, plf = $("platformFilter").value, sf = $("statusFilter").value;
  return state.posts.filter((p) =>
    (!pf || p.pillar === pf) && (!plf || p.platform === plf) && (!sf || p.status === sf) &&
    (!q || (p.title + " " + p.service + " " + p.platform).toLowerCase().includes(q)));
}
function renderQueue() {
  const list = filteredPosts();
  if (!list.length) {
    $("queueList").innerHTML = '<div class="empty">No posts match those filters. Clear the search or generate a new plan.</div>';
    return;
  }
  $("queueList").innerHTML = list.map((p) => {
    const pillar = pillarById(p.pillar);
    const next = STATUSES[STATUSES.indexOf(p.status) + 1];
    return '<article class="qitem' + (p.id === selectedId ? " selected" : "") + '">' +
      '<div class="qdate">' + esc(fmtDate(p.date)) + "<small>" + esc(p.time) + " · " + esc(p.platform) + "</small></div>" +
      '<div class="qmain"><strong>' + esc(p.title) + '</strong><div class="tags">' +
      '<span class="tag" style="background:' + pillar.color + '22;color:' + pillar.color + '">' + pillar.label + "</span>" +
      '<span class="tag">' + esc(formatById(p.format).label) + "</span>" +
      '<span class="tag status-' + p.status.toLowerCase() + '">' + p.status + "</span></div></div>" +
      '<div class="qactions"><button type="button" class="btn small" data-select="' + p.id + '">Caption</button>' +
      (next ? '<button type="button" class="btn small" data-advance="' + p.id + '">Mark ' + next + "</button>" : "") +
      "</div></article>";
  }).join("");
}
function renderStudio() {
  const post = state.posts.find((p) => p.id === selectedId);
  if (!post) {
    $("editorBox").innerHTML = '<div class="empty">No post selected yet — generate a plan, then pick a post.</div>';
    $("captionBox").innerHTML = "";
    return;
  }
  $("studioHint").textContent = "Writing for: " + post.title + " (" + fmtDate(post.date) + ", " +
    post.platform + " " + post.time + "). Pick a caption, copy it, and the post is marked Drafted.";
  $("editorBox").innerHTML =
    '<div class="editor"><div class="grid">' +
    '<label>Post title<input id="edTitle" type="text" value="' + esc(post.title) + '"></label>' +
    '<label>Date<input id="edDate" type="date" value="' + post.date + '"></label>' +
    '<label>Status<select id="edStatus">' + STATUSES.map((s) =>
      "<option" + (s === post.status ? " selected" : "") + ">" + s + "</option>").join("") + "</select></label>" +
    "</div><div class=\"row gap wrap-row\" style=\"margin-top:12px\">" +
    '<button type="button" class="btn primary" id="edSave">Save changes</button>' +
    '<button type="button" class="btn ghost" id="edDelete">Delete post</button></div></div>';
  const caps = captionsFor(post);
  $("captionBox").innerHTML = caps.map((c, i) =>
    '<article class="caption"><h4>Option ' + (i + 1) + "</h4><pre>" + esc(c) + "</pre>" +
    '<p class="meta">' + c.length + " characters · " + (c.match(/#/g) || []).length + " hashtags</p>" +
    '<button type="button" class="btn small" data-copy-cap="' + i + '">Copy caption</button></article>').join("");
  $("edSave").addEventListener("click", () => {
    post.title = $("edTitle").value.trim() || post.title;
    if ($("edDate").value) post.date = $("edDate").value;
    post.status = $("edStatus").value;
    save(); renderAll(); toast("Post updated.");
  });
  $("edDelete").addEventListener("click", () => {
    state.posts = state.posts.filter((p) => p.id !== post.id);
    selectedId = state.posts.length ? state.posts[0].id : null;
    save(); renderAll(); toast("Post deleted.");
  });
  document.querySelectorAll("[data-copy-cap]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const text = captionsFor(post)[Number(btn.dataset.copyCap)];
      post.caption = text;
      if (post.status === "Idea") post.status = "Drafted";
      save(); renderStats(); renderCalendar(); renderQueue(); renderInsights();
      copyText(text, "Caption copied — post marked Drafted.");
    });
  });
}
function renderInsights() {
  const counts = pillarCounts();
  const canvas = $("pillarChart"), ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height, max = Math.max(1, ...PILLARS.map((p) => counts[p.id]));
  ctx.clearRect(0, 0, W, H);
  ctx.font = "13px system-ui, sans-serif";
  const rowH = H / PILLARS.length;
  PILLARS.forEach((p, i) => {
    const y = i * rowH + 8, barW = (W - 190) * counts[p.id] / max;
    ctx.fillStyle = "#5b6b7a"; ctx.fillText(p.label, 0, y + 15);
    ctx.fillStyle = p.color; ctx.fillRect(130, y, Math.max(barW, counts[p.id] ? 6 : 0), 18);
    ctx.fillStyle = "#14202b"; ctx.fillText(String(counts[p.id]), 138 + barW, y + 15);
  });
  $("adviceList").innerHTML = advice().map((a) => "<li>" + esc(a) + "</li>").join("");
  const total = state.posts.length || 1;
  $("platformMix").innerHTML = PLATFORMS.map((pl) => {
    const c = state.posts.filter((p) => p.platform === pl).length;
    return '<div class="mixrow"><span>' + pl + '</span><span class="bar"><i style="width:' +
      Math.round(c / total * 100) + '%"></i></span><span>' + c + "</span></div>";
  }).join("");
}
function renderAll() {
  renderPresets(); renderControls(); renderStats(); renderCalendar(); renderQueue(); renderStudio(); renderInsights();
}

/* ---------- actions ---------- */
function readSettings() {
  state.biz.name = $("bizName").value.trim() || state.biz.name;
  state.biz.city = $("bizCity").value.trim() || state.biz.city;
  state.biz.followers = Math.max(0, Number($("bizFollowers").value) || 0);
  state.goal = $("goalSel").value;
  state.perWeek = Number($("perWeekSel").value);
  const chosen = [...document.querySelectorAll("[data-platform]:checked")].map((c) => c.dataset.platform);
  if (chosen.length) state.platforms = chosen;
}

function init() {
  if (!load()) { state = defaultState(); generatePlan(); save(); }
  else if (state.posts.length) {
    selectedId = state.posts[0].id;
    const d = parseISO(state.posts[0].date);
    viewMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  }
  renderAll();

  $("presetRow").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-preset]"); if (!btn) return;
    const p = presetById(btn.dataset.preset);
    state.presetId = p.id;
    state.biz = { name: p.name, city: p.city, followers: p.followers };
    generatePlan(); save(); renderAll();
    toast("Showing " + p.name + " — fresh 30-day plan generated.");
  });
  $("generateBtn").addEventListener("click", () => {
    readSettings(); generatePlan(); save(); renderAll();
    toast(state.posts.length + " posts planned for " + state.biz.name + ".");
  });
  $("addPostBtn").addEventListener("click", () => {
    readSettings();
    const d = new Date(); d.setDate(d.getDate() + 1);
    const preset = presetById(state.presetId);
    const post = {
      id: "custom-" + Date.now(), date: iso(d), title: "New post idea — edit me in the caption studio",
      pillar: "community", format: "photo", platform: state.platforms[0],
      time: BEST_TIMES[state.platforms[0]][0], status: "Idea", service: preset.services[0], caption: ""
    };
    state.posts.push(post);
    state.posts.sort((a, b) => a.date.localeCompare(b.date));
    selectedId = post.id; save(); renderAll();
    document.getElementById("studio").scrollIntoView({ behavior: "smooth" });
  });
  $("resetBtn").addEventListener("click", () => {
    state = defaultState(); generatePlan(); save(); renderAll(); toast("Demo reset.");
  });
  ["bizName", "bizCity", "bizFollowers", "goalSel"].forEach((id) =>
    $(id).addEventListener("change", () => { readSettings(); save(); renderStats(); renderStudio(); renderControls(); }));
  $("prevMonthBtn").addEventListener("click", () => { viewMonth.setMonth(viewMonth.getMonth() - 1); renderCalendar(); });
  $("nextMonthBtn").addEventListener("click", () => { viewMonth.setMonth(viewMonth.getMonth() + 1); renderCalendar(); });
  ["searchInp", "pillarFilter", "platformFilter", "statusFilter"].forEach((id) =>
    $(id).addEventListener("input", renderQueue));
  document.addEventListener("click", (e) => {
    const sel = e.target.closest("[data-select]");
    if (sel) { selectedId = sel.dataset.select; renderCalendar(); renderQueue(); renderStudio(); return; }
    const adv = e.target.closest("[data-advance]");
    if (adv) {
      const post = state.posts.find((p) => p.id === adv.dataset.advance);
      if (post) {
        const next = STATUSES[STATUSES.indexOf(post.status) + 1];
        if (next) { post.status = next; save(); renderStats(); renderCalendar(); renderQueue(); renderStudio(); renderInsights(); }
      }
    }
  });
  $("csvBtn").addEventListener("click", () => {
    const rows = [["Date", "Time", "Platform", "Pillar", "Format", "Status", "Title", "Caption"]];
    state.posts.forEach((p) => rows.push([p.date, p.time, p.platform, pillarById(p.pillar).label,
      formatById(p.format).label, p.status, p.title, p.caption || ""]));
    const csv = rows.map((r) => r.map((c) => '"' + String(c).replaceAll('"', '""') + '"').join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "contentflow-30-day-plan.csv"; a.click();
    URL.revokeObjectURL(a.href); toast("CSV exported.");
  });
  $("copyWeekBtn").addEventListener("click", () => {
    const today = iso(new Date());
    const week = state.posts.filter((p) => p.date >= today).slice(0, 7);
    if (!week.length) { toast("No upcoming posts to copy."); return; }
    const text = "Next posts for " + state.biz.name + ":\n" + week.map((p) =>
      "• " + fmtDate(p.date) + " " + p.time + " (" + p.platform + ") — " + p.title + " [" + p.status + "]").join("\n");
    copyText(text, "Next 7 posts copied — paste into WhatsApp or email.");
  });
  $("printBtn").addEventListener("click", () => window.print());
}
document.addEventListener("DOMContentLoaded", init);
