/* The Sofa Did It: app.js
 * State, screens and flows. Vanilla JS, no dependencies, no network.
 * Every piece of user text reaches the page through textContent only.
 */
(function () {
  "use strict";

  var KEY = "sofa.file.v1";
  var SPARE_KEY = "sofa.spare.v1";     /* the file that was here before another was opened from a link: one generation */
  var GONE_KEY = "sofa.shredded.v1";   /* the 'created' stamps of shredded files, so history cannot bring one back */
  var SEEN_KEY = "sofa.link.v1";       /* the older link last remarked on, so the remark is made once */
  var HIST_KEY = "sofa.hist.v1";       /* this tab only: entries that may still carry a link */
  var DAY = 86400000;
  var HOLD_MS = 1100;
  var FINAL_FROM = new Date(2027, 5, 30).getTime();
  var app = document.getElementById("app");
  var liveEl = document.getElementById("live");
  var MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  var MONL = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function newSession() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  var SESSION = newSession();

  /* ------------------------------------------------------------------ *
   * Vocabulary
   * ------------------------------------------------------------------ */

  var AREAS = [
    ["move", "Move my body"], ["food", "Food and drink"], ["money", "Money"],
    ["phone", "Phone and attention"], ["sleep", "Sleep"], ["make", "Learn or make something"],
    ["people", "People"], ["home", "Order and admin"], ["stop", "Stop or cut down"], ["any", "Something else"]
  ];
  var RES = {
    move: [["run", "Running"], ["gym", "The gym"], ["homefit", "Yoga or exercise at home"], ["walk", "Walking more"], ["class", "Swimming, a sport, a class"]],
    food: [["cook", "Cooking at home"], ["takeaway", "Less takeaway"], ["sugar", "Less sugar and snacking"], ["eatwell", "Eating better in general"]],
    money: [["save", "Saving"], ["spend", "Spending less"], ["debt", "Paying something off"]],
    phone: [["scroll", "Less scrolling"], ["bedphone", "No phone in bed"], ["focus", "Focus for work or study"], ["read", "Reading instead"]],
    sleep: [["earlier", "To bed earlier"], ["wake", "Up earlier"], ["calm", "Sleeping better"]],
    make: [["language", "A language"], ["music", "An instrument"], ["write", "Writing"], ["read", "Reading"], ["draw", "Drawing or a craft"], ["study", "A course, code, an exam"]],
    people: [["friends", "Seeing friends"], ["family", "Calling family"], ["present", "Being present at home"], ["newpeople", "Meeting new people"]],
    home: [["tidy", "A tidier home"], ["paper", "Paperwork and bills"], ["organised", "Getting organised"]],
    stop: [["alcohol", "Drinking"], ["smoke", "Smoking or vaping"], ["gaming", "Gaming"], ["shopping", "Buying things"], ["unnamed", "I would rather not say"]],
    any: []
  };
  var CAUSES = [
    ["sofa", "The sofa", "Evenings swallowed it", "THE SOFA", "The flight met a sofa in the evening and did not survive the encounter. This is an arrangement of furniture and daylight, not a defect of character."],
    ["dark", "The dark and the cold", "Weather won", "THE DARK AND THE COLD", "Conditions at the scheduled hour were dark, cold and wet. The flight plan had assumed July."],
    ["work", "A bad week", "Work, college, deadlines", "ONE BAD WEEK", "One week took all spare capacity. The plan carried none in reserve. The week is not on trial here, and neither is the pilot."],
    ["ill", "I got ill", "Or injured", "ILLNESS", "The aircraft was grounded for repairs, correctly. No procedure existed for the first day back. That absence is the finding."],
    ["trip", "A trip broke it", "A holiday, guests", "A TRIP", "The routine was left at home and was not there on return. Routines do not travel and do not wait."],
    ["phone", "The phone", "And then it was midnight", "THE PHONE, IN THE HAND", "The phone was within reach at every critical moment. Nothing else was."],
    ["alone", "I was doing it alone", "Single-handed", "SINGLE-HANDED OPERATION", "The flight was operated single-handed. Aircraft of this size are usually certified for two. This is a certification matter, not a personal one."],
    ["toobig", "The plan was too big", "Built for someone else", "AN OVERLOADED AIRCRAFT", "The aircraft was loaded for a different pilot: one with more hours in the day. The load is the finding."],
    ["money", "Money got tight", "", "A SHORTAGE OF FUNDS", "Funds ran short and the flight was the first cost cut. The plan depended on money the month did not contain."],
    ["chaos", "No two weeks alike", "Shifts, a baby, exams", "AN IRREGULAR TIMETABLE", "The plan required a regular week. No regular week was available at this address."],
    ["reach", "It was right there", "In the house, on the way home", "PROXIMITY", "The thing was within arm's reach at the hour it is usually wanted. Distance was never part of the plan."],
    ["company", "Everyone else was", "Rounds, breaks, shared orders", "PREVAILING TRAFFIC", "Everyone else on board was doing it. A plan that only works in an empty room has a design fault."],
    ["faded", "Nothing happened", "It faded", "NO SINGLE EVENT", "No single event was found. The flight lost altitude gradually while nobody was looking at the instruments, which is the usual way."],
    ["notmine", "It was never mine", "Someone else filed it", "FILED BY SOMEONE ELSE", "This flight was filed by someone else: a magazine, a relative, last January's mood."]
  ];
  var NEAR_AREAS = { food: 1, stop: 1, money: 1, any: 1 }; /* where "reach" and "company" are offered */
  var AIR = [
    ["days", "A few days", "A FEW DAYS"], ["weeks", "About two weeks", "ABOUT TWO WEEKS"], ["month", "About a month", "ABOUT A MONTH"],
    ["longer", "Longer", "LONGER"], ["never", "It never took off", "IT NEVER TOOK OFF"]
  ];
  var KINDS = {
    runs: ["RUNS UNATTENDED", "Once installed it needs nothing further from anyone."],
    starts: ["REMOVES STEPS", "It takes steps out of starting. The flying is still the pilot's."],
    stops: ["ADDS DISTANCE", "It puts steps between the hand and the thing it reaches for."]
  };
  var REDUCTIONS = ["Half as often", "Half as long", "Only the first step"];
  var INCOMPLETE = "The link is incomplete. Copy the whole link and open it again.";
  var CRASH_TITLE = "Crash card, handwritten, placed where the flight is likeliest to go down";
  var CRASH_LINES = ["The pilot is never the cause.", "Nothing is owed for days missed."];
  var STOP_LINE = "The Bureau handles furniture, routes and settings. Where stopping is hard in a way furniture does not explain, a doctor is the right investigator. That is not a pilot-error finding either.";
  var CANNOT = "It cannot make anyone open it in February. It cannot run, study or save for anyone: for moving and learning, a modification only makes starting easier. Modifications drift, and some stop being noticed. The Bureau handles sofas, not illnesses: if what went down involves addiction, an eating disorder or anyone's safety, a doctor or a helpline is the right investigator.";
  var FORM = {
    how: "FORM 0", cover: "FORM 1", q: "FORM 2", takeoff: "FORM 3", log: "FORM 4", pre: "FORM 5", crashcard: "FORM 6",
    report: "FORM 7", disp: "FORM 8", mod: "FORM 9", own: "FORM 9-A", keep: "FORM 10", inspect: "FORM 11",
    interim: "FORM 12", sources: "FORM 13", shred: "FORM 14", flight: "FORM 4-A"
  };

  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i][0] === id) return list[i]; return null; }
  function areaLabel(id) { var a = find(AREAS, id); return a ? a[1] : "Something else"; }
  function resLabel(area, id) { var r = find(RES[area] || [], id); return r ? r[1] : ""; }
  function causeOf(id) { return find(CAUSES, id) || find(CAUSES, "faded"); }
  function kindOf(id) { return KINDS[id] || KINDS.starts; }
  function has(list, x) { return !!list && list.indexOf(x) >= 0; }

  /* ------------------------------------------------------------------ *
   * Small tools
   * ------------------------------------------------------------------ */

  function h(tag, attrs) {
    var el = document.createElement(tag), k, v, i;
    if (attrs) {
      for (k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        v = attrs[k];
        if (v == null || v === false) continue;
        if (k === "class") el.className = v;
        else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
        else if (v === true) el.setAttribute(k, "");
        else el.setAttribute(k, String(v));
      }
    }
    for (i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false || c === true) return el;
    if (Array.isArray(c)) { for (var i = 0; i < c.length; i++) add(el, c[i]); return el; }
    el.appendChild(typeof c === "object" ? c : document.createTextNode(String(c)));
    return el;
  }
  /* an element whose text is typed out when a report is first shown */
  function T(tag, attrs, text) { var el = h(tag, attrs, text); el.setAttribute("data-ty", "t"); return el; }
  /* an element that appears at once when the typing reaches it */
  function P(el) { el.setAttribute("data-ty", "p"); return el; }

  function valid(t) { return typeof t === "number" && isFinite(t) && t > 0; }
  function fmtFull(t) { if (!valid(t)) return "DATE NOT RECORDED"; var d = new Date(t); return d.getDate() + " " + MON[d.getMonth()] + " " + d.getFullYear(); }
  function fmtShort(t) {
    if (!valid(t)) return "DATE NOT RECORDED";
    var d = new Date(t), s = d.getDate() + " " + MON[d.getMonth()];
    return d.getFullYear() === new Date().getFullYear() ? s : s + " " + d.getFullYear();
  }
  function fmtLow(t) {
    if (!valid(t)) return "on a date not recorded";
    var d = new Date(t), s = d.getDate() + " " + MONL[d.getMonth()];
    return d.getFullYear() === new Date().getFullYear() ? s : s + " " + d.getFullYear();
  }
  function span(from, to) {
    if (!valid(from)) return "UNTIL " + fmtFull(to);
    var a = new Date(from), b = new Date(to);
    if (a.getFullYear() === b.getFullYear()) return "FROM " + a.getDate() + " " + MON[a.getMonth()] + " TO " + b.getDate() + " " + MON[b.getMonth()];
    return "FROM " + fmtFull(from) + " TO " + fmtFull(to);
  }
  function pad3(n) { n = Math.max(0, Math.floor(Number(n) || 0)); return n > 999 ? String(n) : ("00" + n).slice(-3); }
  function modNo(m) { return "MOD " + pad3(m.n); }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }

  function clip(s, n) {
    s = (typeof s === "string" ? s : "")
      .replace(/[\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]+/g, " ")
      .replace(/\s+/g, " ").trim();
    if (s.length > n) {
      s = s.slice(0, n);
      var c = s.charCodeAt(s.length - 1);
      if (c >= 0xD800 && c <= 0xDBFF) s = s.slice(0, -1);
      s = s.trim();
    }
    return s;
  }
  function num(v, d) { return valid(v) ? v : d; }
  function hash(str) { var x = 2166136261; for (var i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  function rng(seed) {
    var a = hash(String(seed));
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function reducedMotion() { try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } }
  function say(text) { if (!liveEl) return; liveEl.textContent = ""; if (text) setTimeout(function () { liveEl.textContent = text; }, 30); }
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { /* not available */ } }

  /* ------------------------------------------------------------------ *
   * The deck and the sources (other makers' files; both may be absent)
   * ------------------------------------------------------------------ */

  var deckIndex = null, deckRef = null;
  function deck() { var d = window.BUREAU_CARDS; return Array.isArray(d) ? d : []; }
  function cardById(id) {
    var d = deck();
    if (deckRef !== d) { deckIndex = {}; deckRef = d; d.forEach(function (c) { if (c && typeof c.id === "string") deckIndex[c.id] = c; }); }
    return (id && deckIndex[id]) || null;
  }
  function sources() {
    var s = window.BUREAU_SOURCES;
    return Array.isArray(s) ? s.filter(function (x) { return x && typeof x === "object" && typeof x.line === "string"; }) : [];
  }
  function source(id) { var s = sources(); for (var i = 0; i < s.length; i++) if (s[i].id === id) return s[i]; return null; }
  function unknowns() { var u = window.BUREAU_UNKNOWN; return Array.isArray(u) ? u.filter(function (x) { return typeof x === "string" && x; }) : []; }
  function BF() { var b = window.BureauFile; return b && typeof b === "object" ? b : null; }

  /* ------------------------------------------------------------------ *
   * The file: one object, kept in localStorage and mirrored in the link
   * ------------------------------------------------------------------ */

  var S = null;              /* the file, or null when there is none */
  var away = false;          /* the page was closed for a week or more */
  var notice = "";           /* one line shown once on the next home screen */
  var storageOK = (function () {
    try { var k = "sofa.probe"; window.localStorage.setItem(k, "1"); window.localStorage.removeItem(k); return true; } catch (e) { return false; }
  })();

  function newFile() {
    var now = Date.now();
    return {
      v: 1, created: now, updated: now,
      seq: { report: 0, mod: 0, flight: 0 },
      flights: [], reports: [], mods: [],
      dealt: [], lastSeen: now, calendarAdded: false, backupSeen: false,
      airframe: { shared: false, irregular: false, solo: false },
      crashCardOffered: false
    };
  }
  function file() { if (!S) S = newFile(); return S; }
  function hasFile() { return !!S && (S.flights.length > 0 || S.reports.length > 0 || S.mods.length > 0); }
  function byId(list, id) { if (!list || id == null) return null; for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function flight(id) { return S ? byId(S.flights, id) : null; }
  function report(id) { return S ? byId(S.reports, id) : null; }
  function mod(id) { return S ? byId(S.mods, id) : null; }

  /* Rebuild a file from anything that claims to be one. Never throws; returns null for junk. */
  function normalize(o) {
    try {
      if (!o || typeof o !== "object" || Array.isArray(o)) return null;
      if (!Array.isArray(o.flights) || !Array.isArray(o.reports) || !Array.isArray(o.mods)) return null;
      var now = Date.now(), s = newFile(), ids = {};
      s.created = num(o.created, now); s.updated = num(o.updated, s.created);
      s.lastSeen = num(o.lastSeen, s.updated);
      s.calendarAdded = !!o.calendarAdded; s.backupSeen = !!o.backupSeen; s.crashCardOffered = !!o.crashCardOffered;
      var af = o.airframe && typeof o.airframe === "object" ? o.airframe : {};
      s.airframe = { shared: !!af.shared, irregular: !!af.irregular, solo: !!af.solo };
      s.dealt = Array.isArray(o.dealt) ? o.dealt.filter(function (x) { return typeof x === "string" && x.length < 40; }).slice(0, 600) : [];

      o.flights.slice(0, 200).forEach(function (f) {
        if (!f || typeof f !== "object" || typeof f.id !== "string" || ids[f.id]) return;
        ids[f.id] = 1;
        var area = find(AREAS, f.area) ? f.area : "any";
        s.flights.push({
          id: f.id.slice(0, 12), area: area, res: find(RES[area], f.res) ? f.res : null,
          words: clip(f.words, 80), covered: !!f.covered,
          status: has(["airborne", "down", "landed"], f.status) ? f.status : "down",
          started: num(f.started, null), downAt: num(f.downAt, null), landedAt: num(f.landedAt, null),
          resumedAt: num(f.resumedAt, null), grounded: num(f.grounded, null),
          released: typeof f.released === "string" ? f.released.slice(0, 12) : null,
          never: !!f.never, note: clip(f.note, 80), noteAt: num(f.noteAt, null)
        });
      });
      var fl = {}; s.flights.forEach(function (f) { fl[f.id] = f; });

      o.mods.slice(0, 400).forEach(function (m) {
        if (!m || typeof m !== "object" || typeof m.id !== "string" || ids[m.id]) return;
        var custom = null;
        if (m.custom && typeof m.custom === "object") {
          custom = {
            title: clip(m.custom.title, 80) || "Modification",
            steps: Array.isArray(m.custom.steps) ? m.custom.steps.filter(function (x) { return typeof x === "string"; }).slice(0, 6).map(function (x) { return clip(x, 240); }) : [],
            kind: KINDS[m.custom.kind] ? m.custom.kind : "starts"
          };
        }
        var card = typeof m.card === "string" ? m.card.slice(0, 40) : null;
        if (!card && !custom) return;
        ids[m.id] = 1;
        s.mods.push({
          id: m.id.slice(0, 12), n: Math.max(1, Math.floor(Number(m.n) || 0) || s.mods.length + 1),
          card: custom ? null : card, custom: custom,
          title: custom ? custom.title : clip(m.title, 120), kind: custom ? custom.kind : (KINDS[m.kind] ? m.kind : ""),
          flight: typeof m.flight === "string" && fl[m.flight] ? m.flight : null,
          report: typeof m.report === "string" ? m.report.slice(0, 12) : null,
          cause: find(CAUSES, m.cause) ? m.cause : null,
          status: has(["ordered", "installed", "drifted", "retired"], m.status) ? m.status : "ordered",
          orderedAt: num(m.orderedAt, null), installedAt: num(m.installedAt, null),
          reinstalledAt: num(m.reinstalledAt, null), driftedAt: num(m.driftedAt, null), retiredAt: num(m.retiredAt, null),
          bolts: Math.max(0, Math.min(99, Math.floor(Number(m.bolts) || 0))),
          crash: !!m.crash,
          checks: Array.isArray(m.checks) ? m.checks.filter(function (c) { return c && typeof c === "object"; }).slice(-40).map(function (c) { return { date: num(c.date, null), result: clip(String(c.result == null ? "" : c.result), 24) }; }) : []
        });
      });
      var md = {}; s.mods.forEach(function (m) { md[m.id] = m; });

      o.reports.slice(0, 400).forEach(function (r) {
        if (!r || typeof r !== "object" || typeof r.id !== "string" || ids[r.id]) return;
        if (typeof r.flight !== "string" || !fl[r.flight]) return;
        ids[r.id] = 1;
        var cause = find(CAUSES, r.cause) ? r.cause : "faded";
        var strs = function (a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string" && x.length < 40; }).slice(0, 200) : []; };
        s.reports.push({
          id: r.id.slice(0, 12), no: clip(String(r.no == null ? "" : r.no), 12) || "00-000", flight: r.flight,
          date: num(r.date, s.created),
          airborne: r.airborne == null ? null : clip(String(r.airborne), 60),
          cause: cause, cause2: find(CAUSES, r.cause2) && r.cause2 !== cause && r.cause2 !== "notmine" ? r.cause2 : null,
          kind: has(["wreck", "crash", "preflight"], r.kind) ? r.kind : "wreck",
          disposition: has(["asis", "smaller", "landed", "ground"], r.disposition) ? r.disposition : null,
          mod: typeof r.mod === "string" && md[r.mod] ? r.mod : null,
          bolt: !!r.bolt, hand: strs(r.hand).slice(0, 3), seen: strs(r.seen),
          deals: Math.max(0, Math.floor(Number(r.deals) || 0)), out: !!r.out
        });
      });
      var rp = {}; s.reports.forEach(function (r) { rp[r.id] = r; });
      s.mods.forEach(function (m) { if (m.report && !rp[m.report]) m.report = null; });
      s.flights.forEach(function (f) { if (f.released && !rp[f.released]) f.released = null; });

      var q = o.seq && typeof o.seq === "object" ? o.seq : {};
      var top = function (list, pre) { var mx = 0; list.forEach(function (x) { var n = Number(String(x.id).replace(pre, "")); if (isFinite(n) && n > mx) mx = n; }); return mx; };
      s.seq = {
        report: Math.max(Math.floor(Number(q.report) || 0), top(s.reports, "r"), s.reports.length),
        mod: Math.max(Math.floor(Number(q.mod) || 0), top(s.mods, "m"), s.mods.length),
        flight: Math.max(Math.floor(Number(q.flight) || 0), top(s.flights, "f"), s.flights.length)
      };
      return s;
    } catch (e) { return null; }
  }

  function b64u(str) {
    var bytes = new TextEncoder().encode(str), bin = "", i;
    for (i = 0; i < bytes.length; i += 4096) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 4096));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function unb64u(s) {
    var bin = atob(s.replace(/-/g, "+").replace(/_/g, "/")), bytes = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  /* The link codec belongs to file.js. If it is missing or fails, a plain fallback keeps the link working. */
  function encodeFile(s) {
    var b = BF(), out;
    if (b && typeof b.encode === "function") {
      try { out = b.encode(s); if (typeof out === "string" && out) return out; } catch (e) { /* fall through */ }
    }
    try { return "j." + b64u(JSON.stringify(s)); } catch (e2) { return ""; }
  }
  function decodeFile(str) {
    var b = BF(), out;
    if (typeof str !== "string" || !str) return null;
    if (str.slice(0, 2) === "j.") { try { return JSON.parse(unb64u(str.slice(2))); } catch (e) { return null; } }
    if (b && typeof b.decode === "function") {
      try { out = b.decode(str); if (out && typeof out === "object") return out; } catch (e2) { /* fall through */ }
    }
    return null;
  }
  /* ---------- small stores beside the file: every access may fail (private mode) ---------- */
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) { /* nothing to remove */ } }
  function ssGet(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) { /* this tab forgets */ } }
  function ssDel(k) { try { window.sessionStorage.removeItem(k); } catch (e) { /* nothing to remove */ } }
  function parseFile(raw) { try { return raw ? normalize(JSON.parse(raw)) : null; } catch (e) { return null; } }
  function holds(st) { return !!st && (st.flights.length > 0 || st.reports.length > 0 || st.mods.length > 0); }

  var lastRaw = null;        /* the stored text as this window last read or wrote it */
  var other = null;          /* { file, why }: a file found in a link that is not the one kept here; the person decides */
  var holdLink = false;      /* the address bar still shows that other link: leave it until the person moves on */
  var leaving = false;       /* the page is being left for another: the entry left behind stays bare */
  var spareMem = null;       /* the spare, when the browser keeps nothing */
  var encFor = "", encOut = "";

  /* The link: "#f=<code>". present says a link was there at all; file is null when it did not decode. */
  function linkCode(text) { var m = /[#&]f=([^&\s]*)/.exec(String(text || "")); return m ? m[1] : null; }
  function readLink() {
    var code = null, f = null;
    try { code = linkCode(window.location.hash); } catch (e) { code = null; }
    if (code) { try { f = normalize(decodeFile(code)); } catch (e2) { f = null; } }
    return { present: code != null, file: holds(f) ? f : null };
  }
  /* What a person pastes: a whole link, the part after the #, or the bare code. */
  function fileFromText(text) {
    var t = String(text || "").replace(/\s+/g, ""), code = linkCode(t), f = null;
    if (code == null) code = t.replace(/^#/, "").replace(/^f=/, "");
    if (!code) return null;
    try { f = normalize(decodeFile(code)); } catch (e) { f = null; }
    return holds(f) ? f : null;
  }
  function barePath() { return window.location.pathname + window.location.search; }
  function encoded() {
    if (!S || !hasFile()) return "";
    var j = "";
    try { j = JSON.stringify(S); } catch (e) { return ""; }
    if (j !== encFor) { encFor = j; encOut = encodeFile(S); }
    return encOut;
  }
  function linkPath() { var enc = encoded(); return enc ? barePath() + "#f=" + enc : barePath(); }
  /* The link lives on the entry on show and nowhere else in this tab's history. */
  function mirror() {
    if (holdLink || leaving) return;
    try {
      var enc = encoded();
      window.history.replaceState(window.history.state, "", enc ? barePath() + "#f=" + enc : barePath());
      linked = !!enc;
    } catch (e) { /* the link is a convenience; the file is still in memory */ }
  }
  function strip() {
    try { if (window.location.hash) window.history.replaceState(window.history.state, "", barePath()); linked = false; } catch (e) { /* history is optional */ }
  }
  function write() {
    if (!S) return;
    var raw = "";
    try { raw = JSON.stringify(S); } catch (e) { return; }
    try { window.localStorage.setItem(KEY, raw); lastRaw = raw; } catch (e2) { storageOK = false; }
    mirror();
  }
  /* Something in the file changed. 'updated' moves here and nowhere else. */
  function save() {
    if (!S) return;
    if (storageOK && lsGet(KEY) !== lastRaw) {
      /* another window wrote first: its copy stands, and what was just tapped here is not recorded */
      var kind = absorb();
      if (kind) { halt = true; setTimeout(function () { halt = false; }, 0); settle(kind); return; }
    }
    S.updated = Math.max(Date.now(), num(S.updated, 0) + 1);
    write();
  }
  /* Housekeeping (when the page was last seen, which notices were shown): stored, but not a change to the file. */
  function soft() {
    if (!S || !hasFile()) return;
    if (storageOK && lsGet(KEY) !== lastRaw) return;
    write();
  }

  /* ---------- other windows: the stored copy is read again before anything is written ---------- */
  function absorb() {
    var raw = lsGet(KEY), st;
    if (raw === lastRaw) return "";
    if (raw == null) {                       /* the key was removed: the file was shredded elsewhere */
      lastRaw = null;
      return S && hasFile() ? "gone" : "";
    }
    st = parseFile(raw);
    lastRaw = raw;
    if (!holds(st)) return "";
    if (S && hasFile() && st.created === S.created) {
      if (st.updated < S.updated) return "";
      if (st.updated === S.updated) {        /* the same file: only housekeeping differs */
        S.lastSeen = Math.max(num(S.lastSeen, 0), num(st.lastSeen, 0));
        S.backupSeen = S.backupSeen || st.backupSeen; S.crashCardOffered = S.crashCardOffered || st.crashCardOffered;
        return "";
      }
      notice = "This file was changed in another window. The newer copy is shown.";
    } else notice = "A file was opened in another window. It is the one shown now.";
    S = st; made = {}; other = null; holdLink = false;
    return "swapped";
  }
  function settle(kind) {
    if (kind === "gone") {
      destroy(true);
      notice = "The file was shredded in another window. Nothing is kept.";
      stopTimers(); purge(); render(true);
    } else toHome();
  }
  function sync() {
    if (!storageOK) return false;
    var kind = absorb();
    if (!kind) return false;
    settle(kind);
    return true;
  }

  /* ---------- shredded files: a marker, so that Back, Forward or a reload cannot bring one back ---------- */
  function goneList() {
    var out = [];
    [lsGet(GONE_KEY), ssGet(GONE_KEY)].forEach(function (raw) {
      try { (JSON.parse(raw || "[]") || []).forEach(function (x) { if (valid(x) && out.indexOf(x) < 0) out.push(x); }); } catch (e) { /* unreadable: treated as empty */ }
    });
    return out;
  }
  function setGone(list) { var raw = JSON.stringify(list.slice(-40)); lsSet(GONE_KEY, raw); ssSet(GONE_KEY, raw); }
  function isGone(created) { return goneList().indexOf(created) >= 0; }
  function markGone(created) { var l = goneList(); if (valid(created) && l.indexOf(created) < 0) { l.push(created); setGone(l); } }
  function unmarkGone(created) { var l = goneList(), i = l.indexOf(created); if (i >= 0) { l.splice(i, 1); setGone(l); } }

  /* ---------- the spare: the file that was here before another was opened from a link ---------- */
  function readSpare() { var f = parseFile(lsGet(SPARE_KEY)); return holds(f) ? f : (holds(spareMem) ? spareMem : null); }
  function keepSpare(st) {
    spareMem = null;
    if (!holds(st)) { lsDel(SPARE_KEY); return; }
    var ok = false;
    try { ok = lsSet(SPARE_KEY, JSON.stringify(st)); } catch (e) { ok = false; }
    if (!ok) spareMem = st;
  }
  /* Put another file in the place of this one. The one replaced is kept as the spare, once. */
  function swapIn(st, line) {
    var was = S && hasFile() ? S : null;
    if (was) keepSpare(was);
    unmarkGone(st.created);
    S = st; made = {}; other = null; holdLink = false; away = false;
    S.lastSeen = Date.now();
    notice = line || "";
    write();
  }

  /* The page is being looked at: note when, and whether a week or more had passed. Not a change to the file. */
  function seen() {
    if (!S || !hasFile()) return;
    var now = Date.now();
    if (valid(S.lastSeen) && now - S.lastSeen >= 7 * DAY) away = true;
    S.lastSeen = now;
    write();
  }

  /* A file arrived in a link. The caller stores the outcome with seen(). how: "direct" (opened or pasted on purpose) or "history" (Back, Forward, reload). */
  function consider(b, how, atBoot) {
    if (!holds(b)) return;
    if (isGone(b.created)) {
      /* shredded on this phone: history never restores it; opened on purpose, the person is asked first */
      if (how === "direct" && !(S && hasFile())) { other = { file: b, why: "gone" }; }
      else if (how === "direct") other = { file: b, why: "other" };
      holdLink = false; strip();
      return;
    }
    if (!S || !hasFile()) {
      S = b; made = {};
      if (storageOK) notice = atBoot ? "File recovered from its link." : "File opened from its link.";
      return;
    }
    if (b.created === S.created) {
      if (b.updated > S.updated) {
        S = b; made = {};
        notice = "The link held a newer copy of this file. The newer copy is the one kept.";
      } else if (b.updated < S.updated && how === "direct") {
        var tag = b.created + "." + b.updated;
        if (lsGet(SEEN_KEY) !== tag) { lsSet(SEEN_KEY, tag); notice = "This phone holds a newer copy of this file than the link does. The newer copy is the one kept."; }
      }
      return;
    }
    /* a different file: never replaced silently */
    other = { file: b, why: "other" };
    holdLink = true;
  }

  /* ---------- shredding ---------- */
  function purgeCaches() {
    /* an older copy of the page may have filed the link in the offline cache: remove any such entry */
    try {
      if (!window.caches || typeof window.caches.keys !== "function") return;
      window.caches.keys().then(function (names) {
        names.forEach(function (n) {
          window.caches.open(n).then(function (c) {
            return c.keys().then(function (reqs) {
              reqs.forEach(function (rq) {
                if (rq.url.indexOf("f=") < 0) return;
                var u = new URL(rq.url); u.hash = ""; u.search = "";
                c.match(rq).then(function (res) {
                  return c.delete(rq, { ignoreSearch: true }).then(function () { if (res) return c.put(u.href, res); });
                }).catch(function () { /* the cache is a convenience */ });
              });
            });
          }).catch(function () { /* the cache is a convenience */ });
        });
      }).catch(function () { /* the cache is a convenience */ });
    } catch (e) { /* no cache here */ }
  }
  /* Remove the file from everything this page can reach. elsewhere: another window already removed the stored copy. */
  function destroy(elsewhere) {
    var sp = readSpare();
    if (S && valid(S.created)) markGone(S.created);
    if (sp && valid(sp.created)) markGone(sp.created);
    S = null; made = {}; drafts = {}; away = false; notice = ""; other = null; holdLink = false; spareMem = null;
    encFor = ""; encOut = "";
    SESSION = newSession();               /* older entries in this tab can no longer name a screen of the file */
    if (!elsewhere) { lsDel(KEY); lastRaw = null; }
    lsDel(SPARE_KEY); lsDel(SEEN_KEY);
    purgeCaches();
  }
  function shred() {
    destroy(false);
    stopTimers();
    purge();
  }

  /* ------------------------------------------------------------------ *
   * Reading the file
   * ------------------------------------------------------------------ */

  function modCard(m) { return m && m.card ? cardById(m.card) : null; }
  function modTitle(m) { if (m.custom) return m.custom.title; var c = modCard(m); return (c && c.title) || m.title || "Modification"; }
  function modKind(m) { if (m.custom) return m.custom.kind; var c = modCard(m); return (c && c.kind) || m.kind || "starts"; }
  function modSteps(m) { if (m.custom) return m.custom.steps || []; var c = modCard(m); return (c && c.steps) || []; }
  function modBolt(m) {
    var c = modCard(m);
    if (c && c.bolt) return c.bolt;
    if (m.crash) return "Write a second slip and tape this one down.";
    return "Fasten it to something that does not move: tape, string, or a second one of the same.";
  }
  function inPlace() { return S ? S.mods.filter(function (m) { return m.status === "installed"; }) : []; }
  function orders() { return S ? S.mods.filter(function (m) { return m.status === "ordered"; }) : []; }
  function airborne() { return S ? S.flights.filter(function (f) { return f.status === "airborne"; }) : []; }
  function crashCardMod() { if (!S) return null; for (var i = 0; i < S.mods.length; i++) if (S.mods[i].crash && S.mods[i].status !== "retired") return S.mods[i]; return null; }
  function flightNo(f) { return "FLIGHT " + (S ? S.flights.indexOf(f) + 1 : 1); }
  function category(f) {
    var r = f.res && f.res !== "unnamed" ? resLabel(f.area, f.res) : "";
    return (r || areaLabel(f.area)).toUpperCase();
  }
  function lastReportFor(f, kinds) {
    if (!S) return null;
    for (var i = S.reports.length - 1; i >= 0; i--) {
      var r = S.reports[i];
      if ((!f || r.flight === f.id) && (!kinds || has(kinds, r.kind))) return r;
    }
    return null;
  }
  function firstReportFor(f) {
    if (!S) return null;
    for (var i = 0; i < S.reports.length; i++) if (S.reports[i].flight === f.id && S.reports[i].kind !== "preflight") return S.reports[i];
    return null;
  }
  function flightStatus(f) {
    var out = [], r;
    if (f.status === "airborne") {
      out.push(h("b", null, "AIRBORNE."), " Took off " + fmtLow(f.started) + ".");
      if (valid(f.resumedAt)) out.push(" Back in the air " + fmtLow(f.resumedAt) + ".");
    } else if (f.status === "landed") {
      if (f.released) out.push(h("b", null, "RELEASED WITH HONOUR"), " " + fmtLow(f.landedAt) + ". Filed by someone else.");
      else out.push(h("b", null, "LANDED WITH HONOUR"), " " + fmtLow(f.landedAt) + ".");
    } else {
      r = lastReportFor(f, ["wreck", "crash"]);
      var first = firstReportFor(f);
      if (valid(f.downAt)) out.push(h("b", null, "WENT DOWN"), " " + fmtLow(f.downAt) + ".");
      else if (f.never) out.push(h("b", null, "DID NOT TAKE OFF."));
      else if (first && (first.kind === "crash" || first !== S.reports[0])) out.push(h("b", null, "WENT DOWN."), " Reported " + fmtLow(first.date) + ".");
      else out.push(h("b", null, "WENT DOWN"), " before this file was opened.");
      if (r) out.push(" Probable cause: " + causeOf(r.cause)[3].toLowerCase() + ".");
      if (valid(f.grounded)) out.push(" On the ground for now.");
    }
    return out;
  }

  /* ------------------------------------------------------------------ *
   * Dealing (v3)
   * ------------------------------------------------------------------ */

  function deal(f, causes, st, o) {
    o = o || {}; st = st || S || newFile(); f = f || {}; causes = causes || [];
    var area = find(AREAS, f.area) ? f.area : "any", res = f.res || null, af = st.airframe || {};
    var want = o.n > 0 ? o.n : 3;
    var busy = {}, dealt = {}, skip = {}, own = {}, rand = rng(o.seed || "deal");
    function list(x) { return Array.isArray(x) ? x : []; }
    if (!Array.isArray(causes)) causes = [causes];
    list(st.mods).forEach(function (m) { if (m && m.card && m.status !== "retired") busy[m.card] = 1; });
    list(st.dealt).forEach(function (id) { dealt[id] = 1; });
    list(o.exclude).forEach(function (id) { skip[id] = 1; });
    list(o.own).forEach(function (id) { own[id] = 1; });
    /* Three tiers. 1: written for this resolution, wherever it is filed. 2: written for the whole area.
     * 3: the general deck, which is the whole deck for "Something else" and the last resort for the rest.
     * A card written for a different resolution is never dealt. */
    var tiers = [[], [], []];
    deck().forEach(function (c) {
      if (!c || typeof c.id !== "string" || !c.title) return;
      var areas = c.areas || [], fits = c.fits || [], flags = c.flags || [], cc = c.causes || [];
      if (busy[c.id] || skip[c.id]) return;
      if (af.shared && has(flags, "common")) return;
      if (af.irregular && has(flags, "weekday")) return;
      if (af.solo && (has(flags, "person") || has(flags, "cohab"))) return;
      var tier;
      if (area === "any") { if (!has(areas, "any")) return; tier = 0; }
      else if (res && fits.length) { if (!has(fits, res)) return; tier = 0; }
      else if (has(areas, area)) tier = res ? 1 : 0;
      else if (has(areas, "any") && !fits.length) tier = 2;
      else return;
      var s = 0;
      if (causes[0] && has(cc, causes[0])) s += 6;
      if (causes[1] && has(cc, causes[1])) s += 2;
      if (has(flags, "cond")) s -= 2;
      if (dealt[c.id] && !own[c.id]) s -= 4;
      tiers[tier].push({ c: c, s: s, t: rand(), tier: tier });
    });
    var order = function (a, b) { return b.s - a.s || a.t - b.t; };
    tiers.forEach(function (t) { t.sort(order); });
    /* the pool: tier 1 and 2 together by score (tier 1 a little ahead), the general deck only to fill a gap */
    tiers[0].forEach(function (x) { x.s += 2; });
    var pool = tiers[0].concat(tiers[1]).sort(order);
    var low = function (x) { return !!(x.c.low || x.c.low_energy); };
    var aimed = function (x) { return !!causes[0] && has(x.c.causes || [], causes[0]); };
    if (pool.length < want) pool = pool.concat(tiers[2]);
    /* nothing written for this resolution answers the cause: the general deck may lend its cards that do */
    else if (causes[0] && !pool.some(aimed)) pool = pool.concat(tiers[2].filter(aimed));
    var pick = pool.slice(0, want), rest = pool.slice(want), i, j;
    if (want !== 3) return pick.map(function (x) { return x.c; });
    var plain = function (x) { return !has(x.c.flags || [], "cond"); };
    var held = [];                       /* guarantees already met: a later swap may not undo one */
    function keeps(trial) { return held.every(function (test) { return trial.some(test); }); }
    /* The hand must hold a card passing the test when the pool has one. The best such card left in the pool
     * replaces the weakest card of the hand whose going breaks no earlier guarantee. */
    function guarantee(test) {
      if (pick.length === 3 && !pick.some(test)) {
        for (j = 0; j < rest.length; j++) {
          if (!test(rest[j])) continue;
          for (i = 2; i >= 0; i--) {
            var trial = pick.slice(); trial[i] = rest[j];
            if (keeps(trial)) { var out = pick[i]; pick[i] = rest[j]; rest[j] = out; break; }
          }
          if (pick.some(test)) break;
        }
      }
      if (pick.some(test)) held.push(test);
    }
    guarantee(aimed);                    /* one card aimed at the probable cause */
    guarantee(low);                      /* one card for a day with no energy */
    guarantee(plain);                    /* one card that needs nothing the person may not have */
    if (pick.length === 3 && pick[0].c.kind === pick[1].c.kind && pick[1].c.kind === pick[2].c.kind) {
      /* a preference, not a guarantee: three kinds of answer are better than one, if it costs little */
      var done = false;
      for (i = 2; i >= 0 && !done; i--) {
        for (j = 0; j < rest.length; j++) {
          if (rest[j].c.kind === pick[i].c.kind || rest[j].s < pick[i].s - 3) continue;
          var t2 = pick.slice(); t2[i] = rest[j];
          if (keeps(t2)) { pick[i] = rest[j]; done = true; break; }
        }
      }
    }
    /* the card aimed at the cause is read first */
    pick.sort(function (a, b) { return (aimed(b) ? 1 : 0) - (aimed(a) ? 1 : 0); });
    return pick.map(function (x) { return x.c; });
  }

  /* Deal for a report. more=true means "three others": nothing already shown by this report comes back. */
  function dealHand(r, more) {
    var f = flight(r.flight) || { area: "any", res: null };
    var cs = [r.cause]; if (r.cause2) cs.push(r.cause2);
    var got = deal(f, cs, S, { exclude: more ? r.seen : [], own: r.seen, seed: r.id + "/" + (more ? r.deals : 0) });
    if (!got.length) { r.out = true; return false; }
    r.hand = got.map(function (c) { return c.id; });
    r.deals = (r.deals || 0) + 1; r.out = false;
    got.forEach(function (c) {
      if (!has(r.seen, c.id)) r.seen.push(c.id);
      if (!has(S.dealt, c.id)) S.dealt.push(c.id);
    });
    return true;
  }
  function currentHand(r) {
    var busy = {}, hand;
    S.mods.forEach(function (m) { if (m.card && m.status !== "retired") busy[m.card] = 1; });
    hand = (r.hand || []).map(cardById).filter(function (c) { return c && !busy[c.id]; });
    if (!hand.length && !r.out) { dealHand(r, false); save(); hand = (r.hand || []).map(cardById).filter(Boolean); }
    return hand;
  }

  /* ------------------------------------------------------------------ *
   * Changing the file
   * ------------------------------------------------------------------ */

  var made = {};   /* draft key -> { fid, rid }: what a set of answers has already created, so going back amends it */
  var keyN = 0;
  function newKey() { keyN++; return SESSION + "-" + keyN; }
  function newDraft(mode) { return { k: newKey(), mode: mode, area: null, res: null, words: "", covered: false, touched: false, air: null }; }

  function newFlight(d, status) {
    var st = file(), now = Date.now();
    st.seq.flight++;
    var f = {
      id: "f" + st.seq.flight, area: d.area || "any", res: d.res || null, words: clip(d.words, 80), covered: !!d.covered,
      status: status, started: status === "airborne" ? now : null, downAt: null, landedAt: null, resumedAt: null,
      grounded: null, released: null, never: false, note: "", noteAt: null
    };
    st.flights.push(f);
    return f;
  }
  function applyCause(r) {
    var f = flight(r.flight);
    if (r.cause === "chaos") S.airframe.irregular = true;
    if (r.kind !== "preflight" && f) {
      if (r.cause === "notmine") { f.status = "landed"; f.landedAt = r.date; f.released = r.id; }
      else if (f.released === r.id) { f.status = "down"; f.landedAt = null; f.released = null; }
    }
    if (r.cause2 === r.cause || r.cause === "notmine") r.cause2 = null;
    r.hand = []; r.seen = []; r.deals = 0; r.out = false;
    if (r.cause !== "notmine") dealHand(r, false);
  }
  function openReport(f, kind, cause, airborneText) {
    var st = file(), now = Date.now();
    st.seq.report++;
    var r = {
      id: "r" + st.seq.report, no: String(new Date(now).getFullYear()).slice(-2) + "-" + pad3(st.seq.report),
      flight: f.id, date: now, airborne: airborneText == null ? null : airborneText, cause: cause, cause2: null,
      kind: kind, disposition: null, mod: null, bolt: false, hand: [], seen: [], deals: 0, out: false
    };
    st.reports.push(r);
    applyCause(r);
    return r;
  }
  /* An investigation of something that was not being tracked (the first run, or a later one). */
  function investigate(d, causeId) {
    var m = made[d.k], r = m && report(m.rid), f = m && flight(m.fid);
    if (r && r.mod) return r;
    if (!f) f = newFlight(d, "down");
    f.area = d.area || "any"; f.res = d.res || null; f.words = clip(d.words, 80); f.covered = !!d.covered;
    f.never = d.air === "never";
    if (!r) r = openReport(f, d.mode === "crash" ? "crash" : "wreck", causeId, d.air || null);
    else { r.airborne = d.air || null; r.cause = causeId; applyCause(r); }
    made[d.k] = { fid: f.id, rid: r.id };
    save();
    return r;
  }
  /* A tracked flight went down. */
  function crash(f, k, causeId) {
    var m = made[k], r = m && report(m.rid);
    if (r) { if (!r.mod) { r.cause = causeId; applyCause(r); save(); } return r; }
    var now = Date.now(), from = valid(f.resumedAt) ? f.resumedAt : f.started;
    f.status = "down"; f.downAt = now; f.grounded = null;
    r = openReport(f, "crash", causeId, span(from, now));
    made[k] = { fid: f.id, rid: r.id };
    save();
    return r;
  }
  function launch(d) {
    var m = made[d.k], f = m && flight(m.fid);
    if (!f) { f = newFlight(d, "airborne"); made[d.k] = { fid: f.id }; }
    else { f.area = d.area || "any"; f.res = d.res || null; f.words = clip(d.words, 80); f.covered = !!d.covered; }
    save();
    return f;
  }
  function makeMod(r, cardId, custom, flightId) {
    var st = file(), now = Date.now(), c = cardId ? cardById(cardId) : null;
    st.seq.mod++;
    var m = {
      id: "m" + st.seq.mod, n: st.seq.mod, card: c ? c.id : null, custom: c ? null : custom,
      title: c ? c.title : custom.title, kind: c ? c.kind : custom.kind,
      flight: r ? r.flight : (flightId || null), report: r ? r.id : null, cause: r ? r.cause : null,
      status: "ordered", orderedAt: now, installedAt: null, reinstalledAt: null, driftedAt: null, retiredAt: null,
      bolts: 0, crash: false, checks: []
    };
    st.mods.push(m);
    if (r) { r.mod = m.id; r.bolt = false; r.hand = []; r.seen = []; }
    return m;
  }
  function installMod(m) { m.status = "installed"; m.installedAt = Date.now(); save(); buzz(); }
  function reinstallMod(m) {
    var now = Date.now();
    m.status = "installed"; m.reinstalledAt = now; m.bolts = (m.bolts || 0) + 1;
    if (!valid(m.installedAt)) m.installedAt = now;
    m.checks.push({ date: now, result: "re-installed" });
    save(); buzz();
  }
  function driftMod(m) { var now = Date.now(); m.status = "drifted"; m.driftedAt = now; m.checks.push({ date: now, result: "drifted" }); save(); }
  function retireMod(m) { var now = Date.now(); m.status = "retired"; m.retiredAt = now; m.checks.push({ date: now, result: "retired" }); save(); }
  function confirmMod(m) { m.checks.push({ date: Date.now(), result: "in place" }); if (m.checks.length > 40) m.checks = m.checks.slice(-40); save(); }
  function withdraw(m) {
    if (!S || m.status !== "ordered") return;
    S.mods = S.mods.filter(function (x) { return x !== m; });
    S.reports.forEach(function (r) { if (r.mod === m.id) { r.mod = null; r.bolt = false; r.hand = []; r.seen = []; r.deals = 0; r.out = false; } });
    if (m.n === S.seq.mod) S.seq.mod--;
    save();
  }
  function thenFor(r) {
    if (r.kind === "preflight") return { n: "preflight-after", p: { r: r.id } };
    if (r.kind === "crash") return { n: "disposition", p: { r: r.id } };
    return { n: "takeoff", p: { r: r.id } };
  }
  function finish() {
    if (S && !S.backupSeen && inPlace().length) go("keep", { first: true });
    else go(home());
  }
  function cont(then) {
    if (!then || then.n === "finish") return finish();
    go(then.n, then.p || {});
  }
  /* The first investigation, from the cover, ends with the take-off question. Any later one is a crash and runs
   * to its disposition and the closing screen, whether or not the flight was being tracked. */
  function downMode() { return hasFile() ? "crash" : "wreck"; }
  function startCrash() {
    var air = airborne();
    away = false;
    if (!air.length) return go("q-area", { d: newDraft(downMode()) });
    if (air.length === 1) return go("q-cause", { f: air[0].id, k: newKey() });
    go("q-flight", { mode: "crash" });
  }
  function startPreflight() {
    var air = airborne();
    if (!air.length) return go("q-area", { d: newDraft("takeoff") });
    if (air.length === 1) return go("preflight", { f: air[0].id });
    go("q-flight", { mode: "pre" });
  }
  function afterCleared(f) {
    if (S && !S.crashCardOffered && !crashCardMod()) return go("crashcard", { f: f ? f.id : null, then: { n: "finish" } });
    finish();
  }
  function afterDisposition(r, f, d) {
    var closed = { n: "closed", p: { r: r ? r.id : null, f: f ? f.id : null, d: d } };
    if (f && f.status === "airborne" && S && !S.crashCardOffered && !crashCardMod()) return go("crashcard", { f: f.id, then: closed });
    go(closed.n, closed.p);
  }

  /* ------------------------------------------------------------------ *
   * Router: one screen at a time, with real back-button history
   * ------------------------------------------------------------------ */

  var SCREENS = {};
  var view = { name: "cover", p: {} };
  var transient = {};
  var cleanups = [];
  var typing = null;
  var drafts = {};         /* draft key -> the answers so far. History entries hold the key, never the words. */
  var run = "", pos = 0;   /* this tab's run of entries, and where in it the page stands */
  var trail = [];          /* screen names by position, as far as this page load knows them */
  var stale = {};          /* positions left by Back or Forward while they still carried the link */
  var ahead = true;        /* entries may exist beyond this one */
  var linked = false;      /* the entry on show carries the link */
  var homing = 0, walk = null, skips = 0, skipTimer = 0, halt = false, drawn = 0;

  function home() { return hasFile() ? "log" : "cover"; }
  function isHome(name) { return name === "log" || name === "cover"; }
  function stopTimers() {
    if (typing) { clearInterval(typing.timer); typing = null; if (liveEl) liveEl.textContent = ""; }
    var c = cleanups; cleanups = [];
    c.forEach(function (fn) { try { fn(); } catch (e) { /* already gone */ } });
  }
  function pack(p) {
    var out = {}, k;
    for (k in p) {
      if (!Object.prototype.hasOwnProperty.call(p, k)) continue;
      if (k === "d" && p.d && p.d.k) { drafts[p.d.k] = p.d; out.dk = p.d.k; } else out[k] = p[k];
    }
    return out;
  }
  function unpack(p) {
    var out = {}, k;
    for (k in (p || {})) if (Object.prototype.hasOwnProperty.call(p, k)) out[k] = p[k];
    if (out.dk) { out.d = drafts[out.dk] || null; delete out.dk; }
    return out;
  }
  function entry() { return { v: { name: view.name, p: pack(view.p) }, s: SESSION, i: pos, run: run }; }
  function noteHist() {
    var list = [], k;
    for (k in stale) if (Object.prototype.hasOwnProperty.call(stale, k)) list.push(Number(k));
    if (list.length) ssSet(HIST_KEY, JSON.stringify({ run: run, stale: list })); else ssDel(HIST_KEY);
  }
  function remember() {
    trail[pos] = view.name;
    try { window.history.replaceState(entry(), "", window.location.href); } catch (e) { /* history is optional */ }
  }
  function go(name, p, t) {
    if (halt) return;
    if (isHome(name)) return goHome();
    var k, pushed = false;
    stopTimers();
    holdLink = false;
    strip();                               /* the entry being left gives up the link before a new one is made */
    view = { name: name, p: p || {} };
    transient = t || {};
    pos++;
    try { window.history.pushState(entry(), "", linkPath()); pushed = true; } catch (e) { pos--; }
    if (pushed) {
      trail.length = pos; trail[pos] = name; ahead = false; linked = !!encoded();
      for (k in stale) if (Number(k) >= pos) delete stale[k];
      noteHist();
    } else { remember(); mirror(); }
    render(true);
  }
  /* Returning to the log does not add an entry: the page steps back to the log's own entry when it knows of one. */
  function goHome() {
    if (halt) return;
    var j = -1, i;
    stopTimers();
    holdLink = false;
    if (!isHome(trail[pos] || "") && !homing && !walk) {
      for (i = pos - 1; i >= 0; i--) if (isHome(trail[i] || "")) { j = i; break; }
    }
    view = { name: home(), p: {} };
    transient = {};
    if (j >= 0) {
      strip();
      homing = setTimeout(function () { homing = 0; remember(); mirror(); }, 600);
      try { window.history.go(j - pos); } catch (e) { clearTimeout(homing); homing = 0; remember(); mirror(); }
    } else { remember(); mirror(); }
    render(true);
  }
  function toHome() { stopTimers(); view = { name: home(), p: {} }; transient = {}; remember(); mirror(); render(true); }
  function bounce(name, p) {
    view = { name: name, p: p || {} };
    remember();
    return SCREENS[name](view.p, {});
  }
  function rerender() { if (halt) return; stopTimers(); render(false); }
  function render(top) {
    var t = transient, el, y = window.scrollY, fk = null, ae, mine = ++drawn;
    transient = {};
    if (!top) { ae = document.activeElement; fk = ae && ae.getAttribute ? ae.getAttribute("data-fk") : null; }
    try {
      el = (SCREENS[view.name] || SCREENS[home()])(view.p, t);
    } catch (err) {
      if (mine !== drawn) return;
      setTimeout(function () { throw err; }, 0);
      try { view = { name: home(), p: {} }; el = SCREENS[view.name]({}, {}); }
      catch (err2) { el = h("section", { class: "screen", "data-screen": "fault" }, h("p", null, "The form could not be drawn. Reloading the page is safe: the file is kept.")); }
    }
    if (mine !== drawn) return;            /* the file changed hands while this was being drawn: the later drawing stands */
    while (app.firstChild) app.removeChild(app.firstChild);
    app.appendChild(el);
    if (top) {
      window.scrollTo(0, 0);
      var hd = el.querySelector("[data-focus]") || el.querySelector("h1, h2");
      if (hd) { hd.setAttribute("tabindex", "-1"); try { hd.focus({ preventScroll: true }); } catch (e) { /* focus is a courtesy */ } }
    } else {
      window.scrollTo(0, y);
      if (fk) { var again = el.querySelector('[data-fk="' + fk + '"]'); if (again) { try { again.focus({ preventScroll: true }); } catch (e2) { /* fine */ } } }
    }
    if (typeof el.__after === "function") el.__after();
  }

  /* An entry reached by Back or Forward. Entries made before the page was last loaded keep their screen where that is safe. */
  function viewFrom(st) {
    var v = st && st.v, name = v && v.name, p = (v && v.p) || {};
    if (!name || !SCREENS[name] || isHome(name)) return { name: home(), p: {} };
    if (st.s === SESSION) return { name: name, p: unpack(p) };   /* made since this page loaded: the answers are still in memory */
    if (!hasFile() && name !== "how" && name !== "sources") return { name: home(), p: {} };
    if (name === "mod" && typeof p.id === "string") return { name: name, p: { id: p.id } };
    if (name === "report" && typeof p.r === "string") return { name: name, p: { r: p.r } };
    if (name === "flight" && typeof p.f === "string") return { name: name, p: { f: p.f } };
    if (has(["how", "sources", "keep", "interim", "shred", "inspect", "crashcard"], name)) return { name: name, p: {} };
    return { name: home(), p: {} };
  }

  /* After a shred: no entry of this tab may still carry the file. The entry on show is made bare; entries ahead are
   * dropped by one push; an entry behind that was left by Forward is visited once, made bare, and everything after it dropped. */
  function cut() {
    if (ahead) { pos++; try { window.history.pushState(entry(), "", barePath()); ahead = false; } catch (e) { pos--; } }
    trail.length = pos + 1; trail[pos] = view.name;
    stale = {}; noteHist();
  }
  function purge() {
    var back = [], k;
    if (homing) { clearTimeout(homing); homing = 0; }
    view = { name: "cover", p: {} }; transient = {}; holdLink = false;
    try { window.history.replaceState(entry(), "", barePath()); } catch (e) { /* history is optional */ }
    linked = false; trail[pos] = "cover";
    for (k in stale) if (Number(k) < pos) back.push(Number(k));
    if (!back.length || walk) { if (!walk) cut(); return; }
    back.sort(function (a, b) { return a - b; });
    walk = { timer: setTimeout(function () { walk = null; cut(); }, 900) };
    try { window.history.go(back[0] - pos); } catch (e2) { clearTimeout(walk.timer); walk = null; cut(); }
  }

  /* ------------------------------------------------------------------ *
   * Pieces of the form
   * ------------------------------------------------------------------ */

  function band(form, row2, left, heading) {
    var b = h("header", { class: "band" },
      h("div", { class: "band-row" }, T("span", null, left || "Bureau of Fallen Resolutions"), T("span", { class: "form-no" }, form)));
    /* on a screen with no other heading, the second line is the heading and takes the focus */
    if (row2) b.appendChild(h("div", { class: "band-row sub" }, T(heading ? "h2" : "span", heading ? { class: "band-h", "data-focus": true } : null, row2[0]), T("span", null, row2[1])));
    return b;
  }
  function footer(form, name) {
    var links = h("nav", { class: "foot-links", "aria-label": "The file" });
    if (hasFile() && name !== "log") links.appendChild(lnk("Airframe log", function () { go("log"); }));
    if (name !== "how") links.appendChild(lnk("How it works", function () { go("how"); }));
    if (name !== "sources") links.appendChild(lnk("Sources", function () { go("sources"); }));
    if (hasFile() && name !== "shred") links.appendChild(lnk("Shred the file", function () { go("shred"); }));
    return h("footer", { class: "foot" },
      h("div", { class: "foot-line" }, h("span", null, form), h("span", null, "Nothing leaves this phone")),
      links);
  }
  function screen(name, form, kids, o) {
    o = o || {};
    var sec = h("section", { class: "screen s-" + name, "data-screen": name });
    sec.appendChild(band(form, o.row2, o.left, o.heading));
    add(sec, kids);
    sec.appendChild(footer(form, name));
    return sec;
  }
  function btn(label, fn, cls, attrs) {
    var b = h("button", { type: "button", class: "btn" + (cls ? " " + cls : "") }, label);
    if (attrs) for (var k in attrs) if (attrs[k] != null) b.setAttribute(k, attrs[k]);
    b.addEventListener("click", fn);
    return b;
  }
  function lnk(label, fn, cls) {
    var b = h("button", { type: "button", class: "link" + (cls ? " " + cls : "") }, label);
    b.addEventListener("click", fn);
    return b;
  }
  function mini(label, aria, fn, fk) {
    var b = h("button", { type: "button", class: "mini", "aria-label": aria, "data-fk": fk }, "[" + label + "]");
    b.addEventListener("click", function (e) { e.stopPropagation(); fn(); });
    return b;
  }
  function nav(label, fn, marker) {
    return h("div", { class: "nav" }, label ? lnk("\u2039 " + label, fn, "back") : h("span"), marker ? h("span", { class: "marker" }, marker) : null);
  }
  function label(text, typed) { return typed ? T("h3", { class: "label" }, text) : h("h3", { class: "label" }, text); }
  function para(text, cls) { return h("p", cls ? { class: cls } : null, text); }
  function stack() { var d = h("div", { class: "stack" }); for (var i = 0; i < arguments.length; i++) add(d, arguments[i]); return d; }

  var chipBusy = false;
  /* A ruled box with a square that fills when chosen. One tap chooses and continues. */
  function chip(text, sub, on, fn, o) {
    o = o || {};
    var b = h("button", { type: "button", class: "chip" + (on ? " on" : "") + (o.cls ? " " + o.cls : ""), "aria-pressed": on ? "true" : "false" },
      h("span", { class: "box", "aria-hidden": "true" }),
      h("span", { class: "chip-text" },
        h("span", { class: "lab" }, text),
        o.tag ? h("span", { class: "chip-tag" }, o.tag) : null,
        sub ? h("span", { class: "sub" }, sub) : null));
    b.addEventListener("click", function () {
      if (chipBusy) return;
      b.classList.add("on"); b.setAttribute("aria-pressed", "true");
      if (reducedMotion()) { fn(); return; }
      chipBusy = true;
      setTimeout(function () { chipBusy = false; fn(); }, 130);
    });
    return b;
  }
  /* A small switch in the same ruled style; it stays on the screen. */
  function toggle(text, on, fn, fk) {
    var b = h("button", { type: "button", class: "chip tog" + (on ? " on" : ""), role: "checkbox", "aria-checked": on ? "true" : "false", "data-fk": fk },
      h("span", { class: "box", "aria-hidden": "true" }), h("span", { class: "chip-text" }, h("span", { class: "lab" }, text)));
    b.addEventListener("click", fn);
    return b;
  }
  function tick(id, text, checked, onchange) {
    var input = h("input", { type: "checkbox", id: id, class: "tick-in" });
    input.checked = !!checked;
    if (onchange) input.addEventListener("change", function () { onchange(input.checked); });
    var wrap = h("label", { class: "tick", "for": id }, input, h("span", { class: "box", "aria-hidden": "true" }), h("span", { class: "tick-text" }, text));
    wrap.input = input;
    return wrap;
  }
  function stamp(word, sub, tone, size, thunk) {
    var rot = [-6, -5, -7, -4, -8, 5, -6, 4][hash(word + (sub || "")) % 8];
    var s = h("span", { class: "stamp " + (tone === "or" ? "or" : "ink") + (size ? " " + size : "") + (thunk ? " thunk" : ""), style: "--rot:" + rot + "deg" },
      h("b", null, word), sub ? h("i", null, sub) : null);
    return s;
  }
  function modStamp(m, size, thunk) {
    if (m.status === "ordered") return stamp("ORDERED", fmtShort(m.orderedAt), "ink", size, thunk);
    if (m.status === "drifted") return stamp("DRIFTED", fmtShort(m.driftedAt), "ink", size, thunk);
    if (m.status === "retired") return stamp("RETIRED", fmtShort(m.retiredAt), "ink", size, thunk);
    if (valid(m.reinstalledAt)) return stamp("RE-INSTALLED", fmtShort(m.reinstalledAt), "or", size, thunk);
    return stamp("INSTALLED", fmtShort(m.installedAt), "or", size, thunk);
  }
  function kindTag(k) { return h("span", { class: "kind k-" + (KINDS[k] ? k : "starts") }, kindOf(k)[0]); }
  function bar(len) {
    return h("span", { class: "bar", role: "img", "aria-label": "covered" }, new Array(Math.max(5, Math.min(len || 10, 20)) + 1).join("\u00a0"));
  }
  function toggleCover(f) { f.covered = !f.covered; save(); rerender(); }
  /* The person's own words, or a black bar. Never anything but text nodes. */
  function subjectNode(f, o) {
    o = o || {};
    var w = h("span", { class: "subj" });
    if (!f.words) { w.appendChild(h("span", { class: "none" }, o.fallback || "NOT STATED")); return w; }   /* nothing was typed: nothing to cover */
    if (f.covered) w.appendChild(bar(Array.from(f.words).length + 2));
    else add(w, ["\"", h("bdi", null, f.words), "\""]);
    if (o.toggle) w.appendChild(mini(f.covered ? "show" : "cover", f.covered ? "Show the subject" : "Cover the subject", function () { toggleCover(f); }, "cov-" + f.id));
    return w;
  }
  /* The category row. When no words were typed, the cover switch sits here, on the row it covers. */
  function categoryNode(f, o) {
    o = o || {};
    var w = h("span", { class: "subj" }, f.covered ? bar(12) : category(f));
    if (o.toggle && !f.words) w.appendChild(mini(f.covered ? "show" : "cover", f.covered ? "Show the category" : "Cover the category", function () { toggleCover(f); }, "cov-" + f.id));
    return w;
  }
  /* How a flight is named in lists: its words, else its category; a bar when covered. */
  function flightName(f, o) {
    o = o || {};
    var w = h("span", { class: "subj" });
    if (f.covered) w.appendChild(bar(f.words ? Array.from(f.words).length + 2 : 12));
    else if (f.words) add(w, ["\"", h("bdi", null, f.words), "\""]);
    else w.appendChild(document.createTextNode(category(f)));
    if (o.toggle) w.appendChild(mini(f.covered ? "show" : "cover", f.covered ? "Show the subject" : "Cover the subject", function () { toggleCover(f); }, "cov-" + f.id));
    return w;
  }
  function row(k, v, o) {
    o = o || {};
    var kEl = h("span", { class: "k" }, T("span", null, k), P(h("span", { class: "dots", "aria-hidden": "true" })));
    var vEl = typeof v === "string" ? T("span", { class: "v" + (o.plain ? " plain" : "") }, v) : P(h("span", { class: "v" + (o.plain ? " plain" : "") }, v));
    return h("div", { class: "row" + (o.cls ? " " + o.cls : "") }, kEl, vEl);
  }
  function footnote(id) {
    var s = source(id);
    if (!s) return null;
    var n = String(id).replace(/\D/g, "") || "*";
    var b = h("button", { type: "button", class: "fn-ref", "aria-label": "Source " + n }, "[" + n + "]");
    b.addEventListener("click", function () { go("sources", { at: id }); });
    return h("p", { class: "fn" }, s.line + " ", b);
  }
  function notices() {
    var out = [];
    if (notice) { out.push(h("p", { class: "note-line", role: "status" }, notice)); notice = ""; }
    if (!storageOK && hasFile()) out.push(h("p", { class: "note-line" }, "This browser is not keeping pages. The file lives in its link only: copy the link to keep it."));
    return out;
  }

  /* ---------- the typewriter ---------- */
  function startTyping(root) {
    var items = [].slice.call(root.querySelectorAll("[data-ty]")), total = 0, spoken = [];
    items = items.map(function (el) {
      if (el.getAttribute("data-ty") === "t") {
        var txt = el.textContent, on = h("span"), off = h("span", { class: "ty-off", "aria-hidden": "true" }, txt);
        spoken.push(txt);
        el.textContent = ""; el.appendChild(on); el.appendChild(off);
        total += txt.length;
        return { el: el, txt: txt, on: on, off: off, n: txt.length };
      }
      el.classList.add("ty-wait"); total += 4;
      return { el: el, n: 4, pop: true };
    });
    if (!items.length) return;
    root.classList.add("typing");
    var sheet = root.querySelector(".sheet");
    if (sheet) sheet.setAttribute("aria-hidden", "true");
    say(spoken.join(". "));
    var dur = Math.max(300, Math.min(2300, total * 25)), t0 = Date.now(), idx = 0, done = 0;
    function complete(it) {
      if (it.pop) {
        it.el.classList.remove("ty-wait");
        var s = it.el.classList.contains("stamp") ? it.el : it.el.querySelector(".stamp");
        if (s) s.classList.add("thunk");
      } else it.el.textContent = it.txt;
    }
    function advance(target) {
      while (idx < items.length) {
        var it = items[idx];
        if (target >= done + it.n) { complete(it); done += it.n; idx++; }
        else { if (!it.pop) { var k = target - done; it.on.textContent = it.txt.slice(0, k); it.off.textContent = it.txt.slice(k); } break; }
      }
    }
    function end() {
      if (!typing) return;
      clearInterval(typing.timer); typing = null;
      advance(total + 1);
      root.classList.remove("typing");
      if (sheet) sheet.removeAttribute("aria-hidden");
      if (liveEl) liveEl.textContent = "";
    }
    typing = {
      finish: end,
      timer: setInterval(function () {
        var el = Date.now() - t0, target = el < 0 || el >= dur ? total + 1 : Math.floor(el / dur * total);
        if (target > total) end(); else advance(target);
      }, 24)
    };
  }
  document.addEventListener("click", function (e) {
    if (typing) { e.preventDefault(); e.stopPropagation(); typing.finish(); }
  }, true);
  document.addEventListener("keydown", function (e) {
    if (typing && !e.metaKey && !e.ctrlKey && !e.altKey && e.key !== "Tab" && e.key !== "Shift") typing.finish();
  }, true);

  /* ---------- hold to stamp ---------- */
  function holdControl(o) {
    var msg = h("p", { class: "hold-msg", role: "status", "aria-live": "polite" }, "\u00a0");
    var fill = h("span", { class: "hold-fill", "aria-hidden": "true" });
    var b = h("button", { type: "button", class: "hold " + (o.tone || "or"), "data-hold": o.id || "stamp" }, fill, h("span", { class: "hold-lab" }, o.label));
    var altText = o.alt || "Stamp without holding", altAgain = o.altAgain || "Tap again to stamp it";
    var alt = h("button", { type: "button", class: "link small" }, altText);
    var timer = 0, done = false, down = false, armed = false;
    function start() {
      if (done || down) return;
      down = true; b.classList.add("go"); msg.textContent = "Holding.";
      timer = setTimeout(finish, HOLD_MS);
    }
    function stop() {
      if (done || !down) return;
      down = false; clearTimeout(timer); b.classList.remove("go"); msg.textContent = "Keep holding.";
    }
    function finish() {
      if (done) return;
      done = true; down = false; clearTimeout(timer);
      o.onDone();
    }
    b.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      try { b.setPointerCapture(e.pointerId); } catch (x) { /* capture is a nicety */ }
      start();
    });
    ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach(function (n) { b.addEventListener(n, stop); });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    b.addEventListener("click", function (e) { e.preventDefault(); });
    b.addEventListener("keydown", function (e) {
      if (e.key === " " || e.key === "Enter" || e.key === "Spacebar") { e.preventDefault(); if (!e.repeat) start(); }
    });
    b.addEventListener("keyup", function (e) {
      if (e.key === " " || e.key === "Enter" || e.key === "Spacebar") { e.preventDefault(); stop(); }
    });
    alt.addEventListener("click", function () {
      if (done) return;
      if (!armed) { armed = true; alt.textContent = altAgain; msg.textContent = "One more tap."; }
      else finish();
    });
    alt.addEventListener("blur", function () { if (!done && armed) { armed = false; alt.textContent = altText; msg.textContent = "\u00a0"; } });
    cleanups.push(function () { clearTimeout(timer); done = true; });
    return h("div", { class: "hold-wrap" }, msg, b, alt);
  }
  /* A button that asks for a second tap before it acts. */
  function twoTap(text, again, fn, cls) {
    var armed = false;
    var b = h("button", { type: "button", class: cls || "btn" }, text);
    b.addEventListener("click", function () { if (!armed) { armed = true; b.textContent = again; } else fn(); });
    b.addEventListener("blur", function () { if (armed) { armed = false; b.textContent = text; } });
    return b;
  }

  /* ---------- copying, sharing, saving ---------- */
  function copyText(text) {
    var b = BF();
    function plain() {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; });
      } catch (e) { /* fall through */ }
      return Promise.resolve(false);
    }
    try {
      if (b && typeof b.copy === "function") return Promise.resolve(b.copy(text)).then(function (ok) { return ok ? true : plain(); }, plain);
    } catch (e) { /* fall through */ }
    return plain();
  }
  function saveBlob(blob, name) {
    var b = BF();
    try {
      if (b && typeof b.share === "function") {
        return Promise.resolve(b.share(blob, name)).then(function (how) {
          return how === "cancelled" || how === "downloaded" || how === "shared" ? how : "shared";
        }, function () { return false; });
      }
    } catch (e) { /* fall through */ }
    try {
      var url = URL.createObjectURL(blob), a = h("a", { href: url, download: name, class: "sr" });
      document.body.appendChild(a); a.click();
      setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); try { URL.revokeObjectURL(url); } catch (e2) { /* fine */ } }, 4000);
      return Promise.resolve("downloaded");
    } catch (e3) { return Promise.resolve(false); }
  }
  /* What to print after a save. Nothing at all when the person closed the share sheet: nothing was saved. */
  function savedLine(how, thing) {
    if (how === "cancelled") return "";
    if (how === "downloaded") return "Done. " + thing + " was saved to this phone's downloads.";
    if (how) return "Done. " + thing + " is with the phone now.";
    return thing + " could not be saved on this phone.";
  }
  function canImage(which) { var b = BF(); return !!(b && typeof b[which] === "function"); }
  function saveReportImage(r, redact, status) {
    var b = BF();
    status.textContent = "Drawing the report.";
    var job;
    try { job = Promise.resolve(b.reportImage(S, r.id, { redact: !!redact, form: r.kind === "preflight" ? FORM.pre : FORM.report })); }
    catch (e) { job = Promise.reject(e); }
    return job.then(function (blob) {
      if (!blob) throw new Error("no image");
      return saveBlob(blob, "bureau-report-" + r.no + ".png");
    }).then(function (how) { status.textContent = savedLine(how, "The image"); },
      function () { status.textContent = "The image could not be drawn on this phone."; });
  }
  function latestReport() { return lastReportFor(null, ["wreck", "crash"]) || lastReportFor(null); }
  function fileLink() { mirror(); return window.location.href; }
  function pageAddress() { return (window.location.host + window.location.pathname).replace(/index\.html$/, ""); }

  /* ------------------------------------------------------------------ *
   * 0. Cover
   * ------------------------------------------------------------------ */

  /* A quiet way back in for someone who has the link but whose page opened empty. */
  function pasteField(t) {
    var open = !!t.paste;
    var input = h("input", { type: "text", id: "paste", class: "line", autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", inputmode: "url", enterkeyhint: "go", "aria-describedby": "paste-msg" });
    var msg = h("p", { id: "paste-msg", class: "note-line", role: "status" }, "");
    msg.hidden = true;
    function submit() {
      var text = input.value, f;
      if (!text.replace(/\s+/g, "")) { input.focus(); return; }
      f = fileFromText(text);
      if (!f) { msg.hidden = false; msg.textContent = INCOMPLETE; return; }
      if (sync()) return;
      if (hasFile()) { other = { file: f, why: "other" }; toHome(); return; }
      swapIn(f, storageOK ? "File opened from its link." : "");
      toHome();
    }
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); submit(); } });
    var box = h("div", { class: "paste" },
      h("div", { class: "field" },
        h("label", { "for": "paste", class: "field-label" }, "Paste the whole link, or the code after f= on its own."),
        input),
      msg,
      btn("Open the file", submit));
    box.hidden = !open;
    var link = lnk("Open a file from its link", function () {
      box.hidden = !box.hidden;
      link.setAttribute("aria-expanded", box.hidden ? "false" : "true");
      if (!box.hidden) { try { input.focus(); } catch (e) { /* focus is a courtesy */ } }
    }, "wide");
    link.setAttribute("aria-expanded", open ? "true" : "false");
    return [link, box];
  }

  SCREENS.cover = function (p, t) {
    if (hasFile()) return bounce("log");
    return screen("cover", FORM.cover, [
      notices(),
      otherBlock(),
      h("h1", { class: "title" }, "The Sofa", h("br"), "Did It"),
      para("A blameless crash investigation for your New Year's resolution.", "lede"),
      h("dl", { class: "rules" },
        h("div", null, h("dt", null, "Rule 1"), h("dd", null, "The pilot is never the cause.")),
        h("div", null, h("dt", null, "Rule 2"), h("dd", null, "\"Try harder\" is not a legal recommendation."))),
      btn("Open an investigation", function () { go("q-area", { d: newDraft("wreck") }); }, "pri"),
      para("Start with one that already went down. Last year's will do.", "under"),
      lnk("Nothing has gone down yet. I am about to take off.", function () { go("q-area", { d: newDraft("takeoff") }); }, "wide"),
      para("No account. Nothing leaves this phone.", "assure"),
      pasteField(t || {})
    ]);
  };

  /* ------------------------------------------------------------------ *
   * 1. The questions
   * ------------------------------------------------------------------ */

  function marker(n, d) { return d && d.mode === "takeoff" ? "TAKE-OFF" : n + " OF 3"; }

  SCREENS["q-area"] = function (p) {
    var d = p.d;
    if (!d) return bounce(home());
    var title = d.mode === "takeoff" ? "What is taking off?" : "Which one went down?";
    var grid = h("div", { class: "chips two", role: "group", "aria-label": title });
    AREAS.forEach(function (a) {
      grid.appendChild(chip(a[1], "", d.area === a[0], function () {
        if (d.area !== a[0]) { d.res = null; if (!d.touched) d.covered = a[0] === "stop"; }
        d.area = a[0];
        remember();
        go("q-res", { d: d });
      }));
    });
    return screen("q-area", FORM.q, [
      nav("Back", function () { go(home()); }, marker(1, d)),
      h("h2", { class: "q" }, title),
      grid,
      d.mode === "takeoff" ? null : para("Last year's counts. So does last week's.", "hint")
    ]);
  };

  SCREENS["q-res"] = function (p) {
    var d = p.d;
    if (!d || !d.area) return bounce(home());
    var list = RES[d.area] || [];
    var input = h("input", { type: "text", id: "words", class: "line", maxlength: "80", autocomplete: "off", autocapitalize: "sentences", spellcheck: "false", dir: "auto", enterkeyhint: "done", "aria-describedby": "words-hint" });
    input.value = d.words || "";
    var count = h("span", { id: "words-hint", class: "count" }, "");
    var skip = btn("Skip", function () { commit(null); }, "quiet");
    var cover = tick("cover", "Keep it covered on screen", d.covered, function (v) { d.covered = v; d.touched = true; });
    function refresh() {
      var n = input.value.length;
      count.textContent = n + " of 80 characters";
      skip.textContent = list.length ? (clip(input.value, 80) ? "Continue without choosing" : "Skip") : "Continue";
    }
    function commit(res) {
      d.res = res;
      d.words = clip(input.value, 80);
      d.covered = cover.input.checked;
      remember();
      if (d.mode === "takeoff") { var f = launch(d); go("preflight", { f: f.id, flow: true }); }
      else go("q-airborne", { d: d });
    }
    input.addEventListener("input", refresh);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); commit(d.res || null); } });
    refresh();
    var grid = null;
    if (list.length) {
      grid = h("div", { class: "chips two", role: "group", "aria-label": "More exactly" });
      list.forEach(function (r) { grid.appendChild(chip(r[1], "", d.res === r[0], function () { commit(r[0]); })); });
    }
    return screen("q-res", FORM.q, [
      nav("Back", function () { d.words = clip(input.value, 80); d.covered = cover.input.checked; go("q-area", { d: d }); }, marker(1, d)),
      h("h2", { class: "q" }, "More exactly?"),
      para(areaLabel(d.area) + (RES[d.area] && RES[d.area].length ? ". One tap continues." : "."), "hint tight"),
      grid,
      d.area === "money" ? para("The Bureau never asks for amounts, banks or logins.", "hint") : null,
      h("div", { class: "field" },
        h("label", { "for": "words", class: "field-label" }, "In your own words (optional). Stays on this phone."),
        input,
        h("div", { class: "field-foot" }, cover, count)),
      skip
    ]);
  };

  SCREENS["q-airborne"] = function (p) {
    var d = p.d;
    if (!d || !d.area) return bounce(home());
    var grid = h("div", { class: "chips", role: "group", "aria-label": "How long was it airborne?" });
    AIR.forEach(function (a) {
      grid.appendChild(chip(a[1], "", d.air === a[0], function () { d.air = a[0]; remember(); go("q-cause", { d: d }); }));
    });
    return screen("q-airborne", FORM.q, [
      nav("Back", function () { go("q-res", { d: d }); }, marker(2, d)),
      h("h2", { class: "q" }, "How long was it airborne?"),
      grid,
      para("An estimate is sufficient. The Bureau does not check.", "hint")
    ]);
  };

  function causeGrid(area, o, onPick) {
    var grid = h("div", { class: "chips two causes", role: "group", "aria-label": "Causes" });
    CAUSES.forEach(function (c) {
      if ((c[0] === "reach" || c[0] === "company") && !NEAR_AREAS[area]) return;
      if (has(o.hide, c[0])) return;
      grid.appendChild(chip(c[1], c[2], o.on === c[0], function () { onPick(c[0]); }, { tag: o.tags && o.tags[c[0]] }));
    });
    return grid;
  }

  SCREENS["q-cause"] = function (p) {
    var d = p.d, f = p.f ? flight(p.f) : null, am = p.amend ? report(p.amend) : null, title, grid, area, head = null, back;
    if (am) {
      if (am.mod) return bounce("report", { r: am.id });
      f = flight(am.flight); area = f ? f.area : "any";
      if (am.kind === "preflight") return bounce("preflight", { f: am.flight, amend: am.id, flow: p.flow });
      title = am.airborne === "never" ? "What kept it on the ground?" : "What was going on when it went down?";
      grid = causeGrid(area, { on: am.cause }, function (id) {
        if (am.cause !== id) { am.cause = id; applyCause(am); save(); }
        go("report", { r: am.id, flow: p.flow }, { typed: true });
      });
      back = function () { go("report", { r: am.id, flow: p.flow }); };
    } else if (f) {
      if (f.status !== "airborne" && !(made[p.k] && report(made[p.k].rid))) return bounce(home());
      area = f.area;
      title = "What was going on when it went down?";
      head = h("p", { class: "about" }, h("span", { class: "about-k" }, flightNo(f)), " ", flightName(f), " ",
        lnk("It was a different one", function () { go("q-area", { d: newDraft(downMode()) }); }, "small"));
      grid = causeGrid(area, {}, function (id) { var r = crash(f, p.k, id); go("report", { r: r.id, flow: true }, { typed: true }); });
      back = function () { go(home()); };
    } else if (d && d.area) {
      area = d.area;
      title = d.air === "never" ? "What kept it on the ground?" : "What was going on when it went down?";
      grid = causeGrid(area, {}, function (id) { var r = investigate(d, id); go("report", { r: r.id, flow: true }, { typed: true }); });
      back = function () { go("q-airborne", { d: d }); };
    } else return bounce(home());
    return screen("q-cause", FORM.q, [
      nav("Back", back, am ? "AMENDMENT" : f ? null : "3 OF 3"),
      h("h2", { class: "q" }, title),
      head,
      grid,
      para("Choose the nearest. The Bureau does not accept laziness as a cause.", "hint")
    ]);
  };

  SCREENS["q-factor"] = function (p) {
    var r = report(p.r);
    if (!r || r.mod || r.cause === "notmine") return bounce(r ? "report" : home(), r ? { r: r.id } : {});
    var f = flight(r.flight) || { area: "any" };
    function set(id) {
      r.cause2 = id;
      if (id === "chaos") S.airframe.irregular = true;
      r.out = false; dealHand(r, false); save();
      go("report", { r: r.id, flow: p.flow });
    }
    var grid = causeGrid(f.area, { on: r.cause2, hide: [r.cause, "notmine"] }, set);
    return screen("q-factor", FORM.q, [
      nav("Back to the report", function () { go("report", { r: r.id, flow: p.flow }); }, "NO. " + r.no),
      h("h2", { class: "q" }, "A contributing factor?"),
      para("Probable cause: " + causeOf(r.cause)[3] + ". One more may be entered. It is used when the orders are dealt.", "hint tight"),
      grid,
      r.cause2 ? btn("Remove the contributing factor", function () { set(null); }, "quiet") : null
    ]);
  };

  SCREENS["q-flight"] = function (p) {
    var air = airborne(), pre = p.mode === "pre";
    if (!air.length) return bounce(home());
    var grid = h("div", { class: "chips", role: "group", "aria-label": "Flights" });
    air.forEach(function (f) {
      var b = h("button", { type: "button", class: "chip" },
        h("span", { class: "box", "aria-hidden": "true" }),
        h("span", { class: "chip-text" }, h("span", { class: "lab" }, flightNo(f)), h("span", { class: "sub" }, flightName(f), h("br"), "Took off " + fmtLow(f.started) + ".")));
      b.addEventListener("click", function () { if (pre) go("preflight", { f: f.id }); else go("q-cause", { f: f.id, k: newKey() }); });
      grid.appendChild(b);
    });
    return screen("q-flight", pre ? FORM.pre : FORM.q, [
      nav("Airframe log", function () { go(home()); }),
      h("h2", { class: "q" }, "Which flight?"),
      grid,
      pre ? btn("A new flight is taking off", function () { go("q-area", { d: newDraft("takeoff") }); }, "quiet")
        : btn("One that is not on the log", function () { go("q-area", { d: newDraft(downMode()) }); }, "quiet")
    ]);
  };

  /* ------------------------------------------------------------------ *
   * 2. The report
   * ------------------------------------------------------------------ */

  function priorReports(r) {
    var out = [], i, x;
    for (i = 0; i < S.reports.length; i++) { x = S.reports[i]; if (x === r) break; if (x.kind !== "preflight") out.push(x); }
    return out;
  }
  /* Earlier reports with the same cause. installed: a modification against it was actually put in place at some
   * point; ordered: one was ordered and never installed; mod: one that is still there to take another bolt. */
  function repeatOf(r) {
    var i, x, hit = null, m = null, installed = false, ordered = false;
    for (i = 0; i < S.reports.length; i++) {
      x = S.reports[i];
      if (x === r) break;
      if (x.cause === r.cause || x.cause2 === r.cause) {
        hit = x;
        var xm = x.mod && mod(x.mod);
        if (xm && valid(xm.installedAt)) installed = true;
        else if (xm) ordered = true;
        if (xm && (xm.status === "installed" || xm.status === "drifted")) m = xm;
      }
    }
    return hit ? { report: hit, mod: m, installed: installed, ordered: ordered && !installed } : null;
  }
  function orderCard(c, letter, fn) {
    var b = h("button", { type: "button", class: "order" },
      h("span", { class: "order-top" }, h("span", null, "ORDER " + letter), h("span", null, c.minutes ? c.minutes + " MIN" : "")),
      h("span", { class: "order-title" }, c.title),
      h("span", { class: "order-meta" }, kindTag(c.kind), c.needs ? h("span", { class: "needs" }, "Needs: " + c.needs) : null));
    b.addEventListener("click", fn);
    return b;
  }

  SCREENS.report = function (p, t) {
    var r = report(p.r);
    if (!r) return bounce(home());
    var f = flight(r.flight) || { id: "f0", area: "any", res: null, words: "", covered: false };
    var c = causeOf(r.cause), pre = r.kind === "preflight", notmine = r.cause === "notmine" && !pre;
    var typed = !!t.typed && !reducedMotion();
    var m = r.mod ? mod(r.mod) : null;
    var rows = h("div", { class: "rows" });

    var real = !!flight(r.flight);
    rows.appendChild(row("Subject", subjectNode(f, { toggle: real, fallback: "NOT STATED" })));
    rows.appendChild(real && (f.covered || !f.words) ? row("Category", categoryNode(f, { toggle: true })) : row("Category", category(f)));
    if (pre) rows.appendChild(row("Take-off", fmtFull(f.started)));
    else { var a = find(AIR, r.airborne); rows.appendChild(row("Airborne", a ? a[2] : (r.airborne || "NOT RECORDED").toUpperCase())); }
    rows.appendChild(row(pre ? "Likeliest cause" : "Probable cause", c[3], { cls: "cause" }));
    if (!notmine) {
      var c2 = r.cause2 ? causeOf(r.cause2) : null;
      var fv = h("span", null, c2 ? c2[3] + " " : null,
        m ? (c2 ? null : "NONE ENTERED") : mini(c2 ? "change" : "add one", c2 ? "Change the contributing factor" : "Add a contributing factor", function () { go("q-factor", { r: r.id, flow: p.flow }); }, "factor"));
      rows.appendChild(row("Contributing factor", fv, { cls: c2 ? "" : "quiet" }));
    }
    rows.appendChild(row("Pilot error", h("span", { class: "pilot" }, stamp("NOT ACCEPTED", "", "ink", "md")), { cls: "pilot-row" }));
    rows.appendChild(T("p", { class: "pilot-line" }, pre ? "Will not be accepted as a finding by this Bureau." : "Not accepted as a finding by this Bureau."));
    if (!pre) {
      var prior = priorReports(r).slice(-3);
      if (prior.length) rows.appendChild(row("Prior findings", prior.map(function (x) { return causeOf(x.cause)[3] + " (" + x.no + ")"; }).join(", ")));
    }

    var sheet = h("div", { class: "sheet" }, rows);
    if (!pre) {
      sheet.appendChild(label("Finding", true));
      sheet.appendChild(T("p", { class: "finding" }, c[4]));
      if (notmine) sheet.appendChild(T("p", { class: "finding strong" }, "NO MODIFICATION ORDERED."));
    }
    if (f.area === "stop") {
      /* the care line, and for drinking the sourced warning: on investigations and on pre-flight orders alike */
      sheet.appendChild(T("p", { class: "aside" }, STOP_LINE));
      if (f.res === "alcohol" && source("S3")) sheet.appendChild(P(footnote("S3")));
    }
    if (!pre) {
      var rep = notmine ? null : repeatOf(r);
      if (rep) {
        sheet.appendChild(T("p", { class: "repeat" }, rep.installed
          ? "REPEAT CAUSE. The earlier modification was not enough. That is information about the modification, not about the pilot."
          : rep.ordered
            ? "REPEAT CAUSE. A modification was ordered against it last time and has not been installed yet. That is information about the paperwork, not about the pilot."
            : "REPEAT CAUSE. No modification was installed against it last time. That is information about the paperwork, not about the pilot."));
      }
    }
    if (notmine) {
      sheet.appendChild(P(h("div", { class: "stamp-bay" }, stamp("RELEASED WITH HONOUR", fmtShort(r.date), "ink", "lg"))));
    } else if (!m) {
      sheet.appendChild(label(pre ? "Order" : "Recommendation", true));
      sheet.appendChild(T("p", { class: "finding" }, pre
        ? "The Bureau accepts January energy in one form only: installed modifications. It orders one, before take-off. Choose one."
        : "The Bureau may not recommend effort. It orders one modification to the airframe. Choose one."));
    }

    /* everything below appears when the typing is done */
    var after = h("div", { class: "after" });
    var flowThen = p.flow ? thenFor(r) : null;
    if (notmine) {
      if (p.flow) after.appendChild(btn("Continue", function () { if (r.kind === "crash") go("closed", { r: r.id, f: f.id, d: "released" }); else go("takeoff", { r: r.id }); }, "pri"));
      else after.appendChild(btn("Back to the log", function () { go(home()); }, "pri"));
    } else if (m) {
      after.appendChild(label(r.bolt ? "One more bolt ordered" : "Modification ordered"));
      var mb = h("button", { type: "button", class: "modrow" },
        h("span", { class: "modrow-top" }, h("span", null, modNo(m)), kindTag(modKind(m))),
        h("span", { class: "modrow-title" }, modTitle(m)),
        h("span", { class: "modrow-foot" }, modStamp(m, "sm"), h("span", { class: "open" }, "Open the order")));
      mb.addEventListener("click", function () { go("mod", { id: m.id, then: flowThen }); });
      after.appendChild(mb);
      if (p.flow) after.appendChild(btn("Continue", function () { cont(flowThen); }, "pri"));
    } else {
      var hand = currentHand(r);
      var af = S.airframe;
      var flip = function (key) { return function () { af[key] = !af[key]; r.out = false; dealHand(r, false); save(); rerender(); }; };
      after.appendChild(h("div", { class: "airframe", role: "group", "aria-label": "Fit the orders to this airframe" },
        h("p", { class: "airframe-label" }, "Fit the orders to this airframe"),
        h("div", { class: "airframe-row" },
          toggle("Shared home", af.shared, flip("shared"), "af-shared"),
          toggle("No regular weeks", af.irregular, flip("irregular"), "af-irregular"),
          toggle("Nobody to ask", af.solo, flip("solo"), "af-solo"))));
      var handBox = h("div", { class: "hand" });
      hand.forEach(function (card, i) {
        handBox.appendChild(orderCard(card, "ABC".charAt(i), function () { go("card", { r: r.id, c: card.id, flow: p.flow }); }));
      });
      after.appendChild(handBox);
      var rp = repeatOf(r);
      if (rp && rp.mod) after.appendChild(btn("Add one more bolt to " + modNo(rp.mod), function () { go("bolt", { id: rp.mod.id, r: r.id, then: flowThen }); }, "ruled"));
      if (r.out || !hand.length) {
        after.appendChild(para("The Bureau has no further standard orders for this cause.", "note-line"));
        after.appendChild(btn("Write my own", function () { go("own", { r: r.id, flow: p.flow }); }));
        if ((r.seen || []).length > 3) after.appendChild(lnk("Deal from the first three again", function () { r.seen = []; r.deals = 0; r.out = false; dealHand(r, false); save(); rerender(); }, "wide"));
      } else {
        after.appendChild(h("div", { class: "pair" },
          btn("Deal three others", function () { dealHand(r, true); save(); rerender(); }, null, { "data-fk": "deal" }),
          btn("Write my own", function () { go("own", { r: r.id, flow: p.flow }); })));
      }
      if (p.flow) {
        after.appendChild(lnk("Not now. The report stays on file.", function () { cont(flowThen); }, "wide"));
        after.appendChild(lnk("Change the cause", function () { go("q-cause", { amend: r.id, flow: true }); }, "wide"));
      }
    }
    if (canImage("reportImage")) {
      var st = h("p", { class: "status", role: "status" }, "");
      var red = tick("redact", "Redact the subject", true);
      after.appendChild(h("div", { class: "save-row" },
        lnk("Save this report as an image", function () { saveReportImage(r, red.input.checked, st); }), red, st));
    }

    var sec = screen("report", pre ? FORM.pre : FORM.report, [
      sheet,
      after,
      p.flow ? null : nav("Airframe log", function () { go(home()); })
    ], { row2: [(pre ? "Pre-flight order no. " : "Investigation no. ") + r.no, fmtFull(r.date)], heading: true });
    if (typed) sec.__after = function () { startTyping(sec); };
    return sec;
  };

  /* ------------------------------------------------------------------ *
   * 3. A modification: the order sheet, before and after it is stamped
   * ------------------------------------------------------------------ */

  function messageBox(text) {
    var status = h("span", { class: "status", role: "status" }, "");
    return h("div", { class: "msg" },
      label("Prepared message"),
      h("p", { class: "msg-text" }, text),
      h("div", { class: "pair" },
        btn("Copy the text", function () { copyText(text).then(function (ok) { status.textContent = ok ? "Copied." : "Copying is not available. Select the text above."; }); }),
        h("a", { class: "btn", href: "sms:?&body=" + encodeURIComponent(text) }, "Open messages")),
      status);
  }
  function crashSlip() {
    return h("div", { class: "slip" },
      h("p", { class: "slip-head" }, "IF THIS GOES DOWN"),
      h("ol", { class: "slip-lines" },
        h("li", null, CRASH_LINES[0]), h("li", null, CRASH_LINES[1]),
        h("li", null, h("span", null, "Report it: ", h("span", { class: "addr" }, pageAddress())))));
  }
  function sheetBody(o) {
    /* o: { title, kind, minutes, needs, steps, message, bolt, crash } */
    var out = [];
    out.push(h("h2", { class: "mod-title", "data-focus": true }, o.title));
    out.push(h("p", { class: "mod-kind" }, kindTag(o.kind), o.minutes ? h("span", { class: "mins" }, o.minutes + " MIN") : null));
    out.push(para(kindOf(o.kind)[1], "gloss"));
    return out;
  }
  function sheetSteps(o) {
    var out = [];
    if (o.crash) out.push(label("The slip"), crashSlip());
    if (o.steps && o.steps.length) {
      out.push(label("Procedure"));
      out.push(h("ol", { class: "steps" }, o.steps.map(function (s) { return h("li", null, h("span", null, s)); })));
    }
    if (o.needs) out.push(h("p", { class: "needs-line" }, h("span", { class: "tagk" }, "Needs"), " " + o.needs));
    if (o.message) out.push(messageBox(o.message));
    if (o.bolt) out.push(h("p", { class: "bolt-line" }, h("span", { class: "tagk" }, "To stop it drifting"), " " + o.bolt));
    return out;
  }

  /* A card that has been dealt and not yet ordered. */
  SCREENS.card = function (p) {
    var r = report(p.r), c = cardById(p.c);
    if (!r || !c) return bounce(home());
    if (r.mod && mod(r.mod)) return bounce("mod", { id: r.mod, then: p.flow ? thenFor(r) : null });
    var then = p.flow ? thenFor(r) : null;
    var o = { title: c.title, kind: c.kind, minutes: c.minutes, needs: c.needs, steps: c.steps || [], message: c.message, bolt: c.bolt };
    return screen("card", FORM.mod, [
      nav("Back to the three", function () { go("report", { r: r.id, flow: p.flow }); }, "NOT YET ORDERED"),
      sheetBody(o),
      h("div", { class: "rows" }, row("Ordered in answer to", causeOf(r.cause)[3]), row("Report", "NO. " + r.no)),
      sheetSteps(o),
      h("div", { class: "act" },
        para("Do it now. Stamp it when it is physically done.", "do"),
        holdControl({ label: "Hold to stamp: INSTALLED", onDone: function () { var m = makeMod(r, c.id, null); installMod(m); go("mod", { id: m.id, then: then, flow: !!p.flow }, { fresh: true }); } }),
        stack(
          btn("Leave it as ORDERED", function () { makeMod(r, c.id, null); save(); if (p.flow) cont(then); else go(home()); }),
          btn("Back to the three", function () { go("report", { r: r.id, flow: p.flow }); }, "quiet")))
    ], { row2: ["Modification order", "Report " + r.no] });
  };

  SCREENS.mod = function (p, t) {
    var m = mod(p.id);
    if (!m) return bounce(home());
    var c = modCard(m), r = m.report ? report(m.report) : null, k = modKind(m), kids = [];
    var o = {
      title: modTitle(m), kind: k, minutes: c ? c.minutes : 0, needs: c ? c.needs : "", steps: modSteps(m),
      message: c ? c.message : "", bolt: m.custom && !m.crash ? "" : modBolt(m), crash: m.crash
    };
    var inFlow = !!p.then;
    if (!inFlow) kids.push(nav("Airframe log", function () { go(home()); }));
    kids.push(sheetBody(o));
    kids.push(h("div", { class: "stamp-bay", "aria-live": t.fresh ? "polite" : null }, modStamp(m, "lg", !!t.fresh && !reducedMotion())));
    if (t.fresh && m.status === "installed") {
      kids.push(para("It keeps working whether or not this page is opened again.", "keeps"));
      kids.push(btn(inFlow ? "Continue" : "Back to the log", function () { cont(p.then); }, "pri"));
    }
    var rows = h("div", { class: "rows" });
    if (r) rows.appendChild(row("Report", h("span", null, "NO. " + r.no + " ", mini("open", "Open report " + r.no, function () { go("report", { r: r.id }); }, "rep"))));
    if (m.cause) rows.appendChild(row("Ordered against", causeOf(m.cause)[3]));
    rows.appendChild(row("Ordered", fmtFull(m.orderedAt)));
    if (valid(m.installedAt)) rows.appendChild(row("Installed", fmtFull(m.installedAt)));
    if (valid(m.reinstalledAt)) rows.appendChild(row("Re-installed", fmtFull(m.reinstalledAt)));
    if (m.bolts) rows.appendChild(row("Bolts added", String(m.bolts)));
    if (m.status === "drifted") rows.appendChild(row("Drifted", fmtFull(m.driftedAt)));
    if (m.status === "retired") rows.appendChild(row("Retired", fmtFull(m.retiredAt)));
    kids.push(rows);
    if (!c && !m.custom) kids.push(para("The standard sheet for this order is not in this copy of the deck. The modification itself is unaffected.", "hint"));
    kids.push(sheetSteps(o));

    var act = h("div", { class: "act" });
    if (m.status === "ordered") {
      act.appendChild(para("ORDERED " + fmtShort(m.orderedAt) + ". Orders do not expire.", "hint"));
      act.appendChild(para("Stamp it when it is physically done.", "do"));
      act.appendChild(holdControl({ label: "Hold to stamp: INSTALLED", onDone: function () { installMod(m); go("mod", { id: m.id, then: p.then }, { fresh: true }); } }));
      var s = stack();
      if (inFlow) s.appendChild(btn("Leave it as ORDERED", function () { cont(p.then); }));
      s.appendChild(twoTap("Withdraw the order", "Tap again to withdraw it", function () { withdraw(m); if (inFlow && r) go("report", { r: r.id, flow: true }); else go(home()); }, "btn quiet"));
      act.appendChild(s);
    } else if (m.status === "installed" && !t.fresh) {
      act.appendChild(label("If it is no longer so"));
      act.appendChild(stack(
        btn(k === "runs" ? "It was undone" : "It drifted", function () { driftMod(m); rerender(); window.scrollTo(0, 0); }),
        btn("Retire it", function () { retireMod(m); rerender(); window.scrollTo(0, 0); }, "quiet")));
    } else if (m.status === "drifted") {
      act.appendChild(para("Modifications drift. That is a finding, not a fault.", "do"));
      act.appendChild(stack(
        btn("Re-install with one more bolt", function () { go("bolt", { id: m.id, then: p.then }); }, "pri"),
        btn("Retire it", function () { retireMod(m); rerender(); window.scrollTo(0, 0); }, "quiet")));
    } else if (m.status === "retired") {
      act.appendChild(para("Noted. The Bureau does not ask why.", "do"));
    }
    kids.push(act);
    if (inFlow && !(t.fresh && m.status === "installed") && m.status !== "ordered") kids.push(btn("Continue", function () { cont(p.then); }, "pri"));
    return screen("mod", FORM.mod, kids, { row2: ["Modification order", modNo(m)] });
  };

  /* Re-installation: the same hold, one more bolt. Also "Add one more bolt" from a repeat-cause report. */
  SCREENS.bolt = function (p) {
    var m = mod(p.id), r = p.r ? report(p.r) : null;
    if (!m || m.status === "retired" || m.status === "ordered") return bounce(m ? "mod" : home(), m ? { id: m.id } : {});
    if (r && r.mod) return bounce("report", { r: r.id });
    var again = (m.bolts || 0) > 0;
    return screen("bolt", FORM.mod, [
      nav(r ? "Back to the report" : "Back", function () { if (r) go("report", { r: r.id, flow: !!p.then }); else go("mod", { id: m.id, then: p.then }); }),
      h("h2", { class: "q" }, r ? "One more bolt" : "Re-installation"),
      h("p", { class: "about" }, h("span", { class: "about-k" }, modNo(m)), " " + modTitle(m)),
      para(r ? "Check it is as it was installed. Then add one more bolt:" : "Put it back as it was. Then add one more bolt:", "do"),
      h("p", { class: "bolt-box" }, modBolt(m)),
      again ? para("A bolt was added before, on " + fmtLow(m.reinstalledAt) + ". If it is still there, tape will serve as the next one.", "hint") : null,
      h("div", { class: "act" },
        holdControl({
          label: "Hold to stamp: RE-INSTALLED", onDone: function () {
            reinstallMod(m);
            if (r) { r.mod = m.id; r.bolt = true; r.hand = []; r.seen = []; save(); }
            go("mod", { id: m.id, then: p.then }, { fresh: true });
          }
        }))
    ], { row2: ["Re-installation", modNo(m)] });
  };

  /* ------------------------------------------------------------------ *
   * 11. Write my own
   * ------------------------------------------------------------------ */

  function isPromise(s) {
    var t = String(s).toLowerCase().replace(/[\u2018\u2019\u02bc]/g, "'").trim();
    return /^(i will\b|i'll\b|try to\b|remember to\b)/.test(t) || /(every day|more often|less often|be better)/.test(t);
  }

  SCREENS.own = function (p) {
    var r = p.r ? report(p.r) : null;
    if (p.r && (!r || r.mod)) return bounce(r ? "report" : home(), r ? { r: r.id } : {});
    var input = h("input", { type: "text", id: "own-title", class: "line", maxlength: "80", autocomplete: "off", spellcheck: "false", dir: "auto", "aria-describedby": "own-msg own-count" });
    var count = h("span", { id: "own-count", class: "count" }, "0 of 80 characters");
    var msg = h("div", { id: "own-msg", class: "own-msg", role: "status", "aria-live": "polite" });
    var kind = null, overridden = false;
    var kinds = h("div", { class: "chips", role: "radiogroup", "aria-label": "Kind of modification" });
    ["runs", "starts", "stops"].forEach(function (k) {
      var b = h("button", { type: "button", class: "chip", role: "radio", "aria-checked": "false" },
        h("span", { class: "box", "aria-hidden": "true" }),
        h("span", { class: "chip-text" }, h("span", { class: "lab" }, KINDS[k][0]), h("span", { class: "sub" }, KINDS[k][1])));
      b.addEventListener("click", function () {
        kind = k;
        [].forEach.call(kinds.children, function (x) { x.classList.remove("on"); x.setAttribute("aria-checked", "false"); });
        b.classList.add("on"); b.setAttribute("aria-checked", "true");
      });
      kinds.appendChild(b);
    });
    var boxes = [
      tick("own-1", "One act, done once.", false),
      tick("own-2", "Ten minutes or less, with things already here.", false),
      tick("own-3", "Still working in June if this page is forgotten.", false)
    ];
    function tell(text, withOverride) {
      while (msg.firstChild) msg.removeChild(msg.firstChild);
      if (!text) return;
      msg.appendChild(para(text, "note-line"));
      if (withOverride) msg.appendChild(lnk("It is a thing and a place", function () { overridden = true; tell(""); submit(); }, "small"));
    }
    function submit() {
      var title = clip(input.value, 80);
      if (!title) { tell("The order needs a name: a thing and a place."); input.focus(); return; }
      if (isPromise(title) && !overridden) { tell("That is a promise. The Bureau cannot install promises. Name a thing and a place.", true); return; }
      if (!kind) { tell("One of the three kinds is needed. The nearest will do."); return; }
      if (!boxes.every(function (b) { return b.input.checked; })) { tell("All three boxes are conditions of the order. If one cannot be ticked, the order is too large."); return; }
      var m = makeMod(r, null, { title: title, steps: [], kind: kind }, null);
      save();
      go("mod", { id: m.id, then: p.flow && r ? thenFor(r) : null });
    }
    input.addEventListener("input", function () { count.textContent = input.value.length + " of 80 characters"; overridden = false; tell(""); });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); submit(); } });
    return screen("own", FORM.own, [
      nav(r ? "Back to the three" : "Airframe log", function () { if (r) go("report", { r: r.id, flow: p.flow }); else go(home()); }),
      h("h2", { class: "q" }, "Write my own"),
      h("div", { class: "field" },
        h("label", { "for": "own-title", class: "field-label" }, "Name a thing and a place"),
        input,
        h("div", { class: "field-foot" }, h("span", { class: "eg" }, "Example: guitar on a wall hook by the kettle"), count)),
      label("Kind"),
      kinds,
      label("Conditions"),
      h("div", { class: "ticks" }, boxes),
      msg,
      btn("Order it", submit, "pri")
    ], { row2: ["Non-standard order", r ? "Report " + r.no : "No report"] });
  };

  /* ------------------------------------------------------------------ *
   * 4. Take-off, 5. Pre-flight
   * ------------------------------------------------------------------ */

  SCREENS.takeoff = function (p) {
    var r = report(p.r), f = r ? flight(r.flight) : null, m = r && r.mod ? mod(r.mod) : null;
    if (!r) return bounce(home());
    if (p.none) {
      return screen("takeoff", FORM.takeoff, [
        h("h2", { class: "q" }, "Noted."),
        para(inPlace().length ? "The modification stays installed." : orders().length ? "The order stays on file. Orders do not expire." : "Nothing is taking off. The report stays on file.", "do"),
        btn("Continue", finish, "pri")
      ]);
    }
    var first = r.cause === "notmine" ? "The flight is released."
      : m && m.status === "installed" ? "The investigation is closed."
        : m ? "The investigation is closed. The order is on file." : "The report is on file.";
    return screen("takeoff", FORM.takeoff, [
      h("h2", { class: "q" }, "Take-off"),
      para(first + " One question remains: is anything taking off this year?", "do"),
      stack(
        f && !f.released ? btn("The same one, again", function () {
          var now = Date.now();
          f.status = "airborne"; f.started = now; f.downAt = null; f.resumedAt = null; f.grounded = null; f.never = false;
          save();
          go("preflight", { f: f.id, flow: true });
        }) : null,
        btn("A different one", function () { go("q-area", { d: newDraft("takeoff") }); }),
        btn("Nothing is taking off", function () { go("takeoff", { r: r.id, none: true }); }))
    ]);
  };

  SCREENS.preflight = function (p) {
    var f = flight(p.f), am = p.amend ? report(p.amend) : null;
    if (!f) return bounce(home());
    if (am && am.mod) return bounce("report", { r: am.id });
    var tags = {}, last = lastReportFor(f, ["wreck", "crash"]) || lastReportFor(null, ["wreck", "crash"]);
    S.reports.forEach(function (x) { if (x.kind === "preflight" && x.flight === f.id && x.mod && x !== am) tags[x.cause] = "ordered against"; });
    if (last && last.cause !== "notmine") tags[last.cause] = "last time";
    var grid = causeGrid(f.area, { hide: ["notmine"], tags: tags, on: am ? am.cause : null }, function (id) {
      var r;
      if (am) { if (am.cause !== id) { am.cause = id; applyCause(am); save(); } r = am; }
      else {
        var m = p.k && made[p.k], ex = m && report(m.rid);
        /* an empty pre-flight order made for this flight on the same date is amended, not duplicated */
        if (!ex) ex = S.reports.filter(function (x) { return x.kind === "preflight" && x.flight === f.id && !x.mod && fmtFull(x.date) === fmtFull(Date.now()); }).pop() || null;
        if (ex && !ex.mod) { if (ex.cause !== id) { ex.cause = id; ex.cause2 = null; applyCause(ex); } r = ex; }
        else r = openReport(f, "preflight", id, null);
        if (p.k) made[p.k] = { fid: f.id, rid: r.id };
        save();
      }
      go("report", { r: r.id, flow: true }, { typed: true });
    });
    if (!p.k) { p.k = newKey(); remember(); }
    return screen("preflight", FORM.pre, [
      p.flow ? null : nav("Airframe log", function () { go(home()); }),
      h("h2", { class: "q" + (p.flow ? " lead" : "") }, "Pre-flight"),
      h("p", { class: "about" }, h("span", { class: "about-k" }, flightNo(f)), " ", flightName(f)),
      para("The Bureau accepts January energy in one form only: installed modifications. What is most likely to bring this one down?", "do"),
      grid,
      p.flow ? lnk("No order now. Cleared for take-off.", function () { afterCleared(f); }, "wide") : lnk("A different flight is taking off", function () { go("q-area", { d: newDraft("takeoff") }); }, "wide")
    ]);
  };

  SCREENS["preflight-after"] = function (p) {
    var r = report(p.r), f = r ? flight(r.flight) : null, m = r && r.mod ? mod(r.mod) : null;
    if (!r || !f) return bounce(home());
    return screen("preflight-after", FORM.pre, [
      h("h2", { class: "q" }, "Pre-flight order " + r.no),
      para(m && m.status === "installed" ? modNo(m) + " is installed against " + causeOf(r.cause)[3].toLowerCase() + "."
        : m ? modNo(m) + " is on file as ORDERED. Orders do not expire." : "No modification was ordered. The report stays on file.", "do"),
      stack(
        btn("Install one more, against a different cause", function () { go("preflight", { f: f.id, flow: true }); }),
        btn("Cleared for take-off", function () { afterCleared(f); }, "pri"))
    ], { row2: ["Pre-flight", flightNo(f)] });
  };

  /* ------------------------------------------------------------------ *
   * I. The crash card
   * ------------------------------------------------------------------ */

  SCREENS.crashcard = function (p) {
    var placed = crashCardMod();
    if (placed) return bounce("mod", { id: placed.id, then: p.then });
    if (!hasFile()) return bounce("cover");
    if (!S.crashCardOffered) { S.crashCardOffered = true; soft(); }
    var f = p.f ? flight(p.f) : null;
    function next() { if (p.then) cont(p.then); else go(home()); }
    return screen("crashcard", FORM.crashcard, [
      p.then ? null : nav("Airframe log", function () { go(home()); }),
      h("h2", { class: "q" }, "Standard equipment: the crash card"),
      para("Copy these lines by hand onto any slip of paper. Leave it where this flight is most likely to go down: the sofa arm, the fridge door, the wallet, the bedside.", "do"),
      crashSlip(),
      para("The Bureau sends no reminders. This slip is the only thing that will be there.", "hint"),
      h("div", { class: "act" },
        holdControl({
          label: "Hold to stamp: IT IS PLACED", onDone: function () {
            var m = makeMod(null, null, { title: CRASH_TITLE, steps: [], kind: "starts" }, f ? f.id : null);
            m.crash = true;
            installMod(m);
            go("mod", { id: m.id, then: p.then || null }, { fresh: true });
          }
        }),
        btn("Not now", next, "quiet"))
    ]);
  };

  /* ------------------------------------------------------------------ *
   * 6. Keep your file
   * ------------------------------------------------------------------ */

  /* The sentence about the calendar is read off the calendar file itself, so the two cannot disagree. */
  function calendarLine() {
    var b = BF(), text = "", days = [], re = /DTSTART[^:\r\n]*:(\d{4})(\d{2})(\d{2})/g, m;
    var words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
    try { if (b && typeof b.ics === "function") text = String(b.ics(S, "") || ""); } catch (e) { text = ""; }
    while ((m = re.exec(text))) days.push(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime());
    if (!days.length) return "One entry for each inspection date.";
    days.sort(function (x, y) { return x - y; });
    var firsts = days.filter(function (t) { return new Date(t).getDate() === 1; });
    var rest = days.filter(function (t) { return new Date(t).getDate() !== 1; });
    var n = days.length, out = (n < words.length ? words[n] : String(n)) + (n === 1 ? " entry" : " entries") + ": ";
    var parts = [];
    if (firsts.length === 1) parts.push(fmtLow(firsts[0]));
    else if (firsts.length) parts.push("the first of each month from " + fmtLow(firsts[0]) + " to " + fmtLow(firsts[firsts.length - 1]));
    rest.forEach(function (t) { parts.push(fmtLow(t)); });
    return out + (parts.length > 1 ? parts.slice(0, -1).join(", ") + ", and " + parts[parts.length - 1] : parts[0]) + ".";
  }

  SCREENS.keep = function (p) {
    if (!hasFile()) return bounce("cover");
    if (!S.backupSeen) { S.backupSeen = true; soft(); }
    var linkStatus = h("p", { class: "status", role: "status" }, "");
    var imgStatus = h("p", { class: "status", role: "status" }, "");
    var calStatus = h("p", { class: "status", role: "status" }, S.calendarAdded ? "The calendar file was made before. Making it again is harmless." : "");
    var r = latestReport();
    var red = tick("redact", "Redact the subject", true);
    function calendar() {
      var b = BF(), text = "";
      try { if (b && typeof b.ics === "function") text = b.ics(S, window.location.origin + window.location.pathname); } catch (e) { text = ""; }
      if (typeof text !== "string" || !text) { calStatus.textContent = "The calendar file is not available on this copy of the page."; return; }
      var blob;
      try { blob = new Blob([text], { type: "text/calendar;charset=utf-8" }); } catch (e2) { calStatus.textContent = "The calendar file could not be made on this phone."; return; }
      saveBlob(blob, "bureau-inspections.ics").then(function (how) {
        if (how === "cancelled") { calStatus.textContent = ""; return; }
        if (how) { if (S && !S.calendarAdded) { S.calendarAdded = true; soft(); } calStatus.textContent = "Done. Open the file to add the dates."; }
        else calStatus.textContent = "The calendar file could not be saved on this phone.";
      });
    }
    var spare = readSpare();
    var sec = screen("keep", FORM.keep, [
      p.first ? null : nav("Airframe log", function () { go(home()); }),
      h("h2", { class: "q" }, "Keep your file"),
      para("This file exists only on this phone. Phones forget pages they have not seen for a week or so. Three ways to keep it:", "do"),
      h("ol", { class: "ways" },
        h("li", null,
          h("p", { class: "way-head" }, "Put it on the home screen."),
          h("p", { class: "hint" }, "iPhone: Share, then Add to Home Screen. Do it from this screen: the icon is made from this page's address, which carries the file."),
          h("p", { class: "hint" }, "Android: menu, then Add to Home screen or Install app."),
          h("p", { class: "hint" }, "If the icon ever opens empty, the copied link (next) restores the file: open it, or paste it on the cover.")),
        h("li", null,
          btn("Copy the file link", function () {
            copyText(fileLink()).then(function (ok) { linkStatus.textContent = ok ? "Copied. Paste it somewhere it will still be in June." : "Copying is not available here. The link is in the address bar: it can be copied from there."; });
          }),
          h("p", { class: "hint" }, "The link contains the whole file. Keep it like a key: a note to self is enough."),
          linkStatus),
        h("li", null,
          r && canImage("reportImage") ? [btn("Save the report as an image", function () { saveReportImage(r, red.input.checked, imgStatus); }), red, imgStatus]
            : h("p", { class: "hint" }, "Saving the report as an image is not available on this copy of the page."))),
      label("Separately"),
      btn("Add inspection dates to the phone's calendar", calendar),
      para(calendarLine() + " They ask about the modifications, never about the pilot.", "hint"),
      calStatus,
      spare ? [
        label("The spare"),
        para("The file that was here before another was opened from a link is kept as a spare: " + fileLine(spare), "hint"),
        twoTap("Bring the earlier file back", "Tap again: the two files change places", function () {
          if (sync()) return;
          swapIn(spare, "The earlier file is back. The one that was open is now the spare.");
          toHome();
        }, "btn quiet")
      ] : null,
      btn("Done", function () { go(home()); }, "pri")
    ]);
    /* whatever is added to the home screen or copied from the address bar here is the file as it stands */
    sec.__after = function () { mirror(); };
    return sec;
  };

  /* ------------------------------------------------------------------ *
   * 7. The airframe log
   * ------------------------------------------------------------------ */

  function indexRow(text, form, fn) {
    var b = h("button", { type: "button", class: "index-row" }, h("span", { class: "index-k" }, text), h("span", { class: "dots", "aria-hidden": "true" }), h("span", { class: "index-v" }, form));
    b.addEventListener("click", fn);
    return b;
  }
  function modRow(m) {
    var b = h("button", { type: "button", class: "modrow" + (m.status === "retired" ? " gone" : "") },
      h("span", { class: "modrow-top" }, h("span", null, modNo(m)), kindTag(modKind(m))),
      h("span", { class: "modrow-title" }, modTitle(m)),
      h("span", { class: "modrow-foot" }, modStamp(m, "sm"), h("span", { class: "open" }, "Open")));
    b.addEventListener("click", function () { go("mod", { id: m.id }); });
    return b;
  }

  /* The reduced plan as the person put it. Only the Bureau's own three wordings are set in lower case. */
  function planNote(f) {
    var text = has(REDUCTIONS, f.note) ? f.note.charAt(0).toLowerCase() + f.note.slice(1) : f.note;
    return h("p", { class: "flight-note" }, "REDUCED FLIGHT PLAN (" + fmtShort(f.noteAt) + "): ", h("bdi", null, text), /[.!?]$/.test(text) ? "" : ".");
  }
  function reportRow(r) {
    var m = r.mod ? mod(r.mod) : null, c = causeOf(r.cause), pre = r.kind === "preflight";
    var stateLine = r.cause === "notmine" && !pre ? "NO MODIFICATION ORDERED. RELEASED WITH HONOUR."
      : m ? (r.bolt ? "ONE MORE BOLT: " : "") + modNo(m) + (m.status === "ordered" ? ", ORDERED" : "")
        : "NO MODIFICATION ORDERED YET";
    var b = h("button", { type: "button", class: "reprow" },
      h("span", { class: "reprow-top" }, h("span", null, (pre ? "PRE-FLIGHT ORDER " : "REPORT ") + r.no), h("span", null, fmtFull(r.date))),
      h("span", { class: "reprow-cause" }, c[3]),
      h("span", { class: "reprow-state" }, stateLine));
    b.addEventListener("click", function () { go("report", { r: r.id }); });
    return b;
  }

  /* A link was opened that holds a file other than the one kept here. Nothing is replaced until the person says so. */
  function fileLine(st) {
    return plural(st.flights.length, "flight", "flights") + ", " + plural(st.mods.length, "modification", "modifications") + ", last changed " + fmtLow(st.updated) + ".";
  }
  function otherBlock() {
    if (!other || !holds(other.file)) return null;
    var o = other, gone = !hasFile();
    function open() {
      if (sync()) return;
      var had = hasFile();
      swapIn(o.file, had ? "The file from the link is open. The one that was here is kept as a spare: Keep your file can bring it back." : "File opened from its link.");
      toHome();
    }
    function keep() {
      other = null; holdLink = false;
      if (gone) notice = "Left shredded. The link was not opened.";
      else notice = "Kept. The link was not opened.";
      toHome();
    }
    return h("section", { class: "closed-block", "aria-label": "A file in the link" },
      h("h2", { class: "label" }, gone ? "This link holds a file that was shredded on this phone." : "This link holds a different file."),
      gone ? null : para("Kept here: " + fileLine(S)),
      para("In the link: " + fileLine(o.file)),
      gone ? null : para("One file is kept at a time. If the other is opened, this one is put aside as a spare, once."),
      h("div", { class: "pair" },
        btn(gone ? "Open it again" : "Open it instead", open),
        btn(gone ? "Leave it shredded" : "Keep mine", keep)));
  }

  SCREENS.log = function () {
    if (!hasFile()) return bounce("cover");
    var kids = [], ord = orders(), n = inPlace().length;
    kids.push(h("h1", { class: "log-title" }, "Airframe log"));
    kids.push(para("AS OF " + fmtFull(Date.now()), "asof"));
    kids.push(notices());
    kids.push(otherBlock());

    if (away) {
      var lines = [];
      if (n) lines.push(para(plural(n, "modification", "modifications") + " stayed on the airframe."), para(n === 1 ? "It did not need anyone to be here." : "They did not need anyone to be here."));
      else lines.push(para("The file was kept. No modification is installed yet."));
      if (ord.length) lines.push(para(plural(ord.length, "order is", "orders are") + " still on file. Orders do not expire."));
      lines.push(para("Nothing on this page was counting days."));
      kids.push(h("section", { class: "closed-block", "aria-label": "While this page was closed" },
        h("h2", { class: "label" }, "While this page was closed"),
        lines,
        h("div", { class: "pair" },
          btn("Something went down", startCrash),
          btn("Just looking", function () { away = false; rerender(); }, null, { "data-fk": "looking" }))));
    }

    kids.push(label("Flights"));
    if (!S.flights.length) kids.push(para("No flight is on file.", "hint"));
    S.flights.forEach(function (f) {
      var box = h("div", { class: "flight" },
        h("div", { class: "row" }, h("span", { class: "k" }, h("span", null, flightNo(f)), h("span", { class: "dots", "aria-hidden": "true" })), h("span", { class: "v" }, flightName(f, { toggle: true }))),
        h("p", { class: "flight-status" }, flightStatus(f)));
      if (f.note && f.status === "airborne") box.appendChild(planNote(f));
      box.appendChild(lnk("Flight details", function () { go("flight", { f: f.id }); }, "small"));
      kids.push(box);
    });
    if (!away) kids.push(btn("Something went down", startCrash, "pri"));

    if (ord.length) {
      kids.push(label("Ordered, not yet installed"));
      ord.forEach(function (m) {
        kids.push(h("div", { class: "ordered" },
          h("p", { class: "ordered-top" }, h("span", null, modNo(m)), kindTag(modKind(m))),
          h("p", { class: "ordered-title" }, modTitle(m)),
          h("p", { class: "hint" }, "ORDERED " + fmtShort(m.orderedAt) + ". Orders do not expire."),
          h("div", { class: "pair" },
            btn("Install now", function () { go("mod", { id: m.id }); }),
            twoTap("Withdraw the order", "Tap again to withdraw", function () { withdraw(m); rerender(); }, "btn quiet"))));
      });
    }

    kids.push(label("Modifications"));
    var shown = S.mods.filter(function (m) { return m.status !== "ordered"; });
    var rank = { installed: 0, drifted: 1, retired: 2 };
    shown.sort(function (a, b) { return (rank[a.status] - rank[b.status]) || (a.n - b.n); });
    if (!shown.length) kids.push(para("None installed.", "hint"));
    shown.forEach(function (m) { kids.push(modRow(m)); });

    kids.push(label("Reports"));
    if (!S.reports.length) kids.push(para("No report is on file.", "hint"));
    S.reports.slice().reverse().forEach(function (r) {
      kids.push(reportRow(r));
      if (!r.mod && !(r.cause === "notmine" && r.kind !== "preflight")) kids.push(btn("Choose one", function () { go("report", { r: r.id }); }, "ruled", { "aria-label": "Choose a modification for report " + r.no }));
    });

    kids.push(label("Forms"));
    var cc = crashCardMod();
    kids.push(h("div", { class: "index" },
      indexRow("Inspect the modifications", FORM.inspect, function () { go("inspect", {}); }),
      indexRow("Pre-flight: install another", FORM.pre, startPreflight),
      indexRow("Crash card", FORM.crashcard, function () { if (cc) go("mod", { id: cc.id }); else go("crashcard", { f: airborne().length ? airborne()[0].id : null }); }),
      indexRow(Date.now() >= FINAL_FROM ? "Final report" : "Interim report", FORM.interim, function () { go("interim"); }),
      indexRow("Keep your file", FORM.keep, function () { go("keep"); }),
      indexRow("How it works", FORM.how, function () { go("how"); }),
      indexRow("Sources", FORM.sources, function () { go("sources"); }),
      indexRow("Shred the file", FORM.shred, function () { go("shred"); })));

    return screen("log", FORM.log, kids, { left: "The Sofa Did It" });
  };

  SCREENS.flight = function (p) {
    var f = flight(p.f);
    if (!f) return bounce(home());
    var reps = S.reports.filter(function (r) { return r.flight === f.id; });
    var mods = S.mods.filter(function (m) { return m.flight === f.id && m.status !== "ordered"; });
    var rows = h("div", { class: "rows" });
    rows.appendChild(row("Subject", subjectNode(f, { toggle: true })));
    rows.appendChild(f.covered || !f.words ? row("Category", categoryNode(f, { toggle: true })) : row("Category", category(f)));
    var kids = [
      nav("Airframe log", function () { go(home()); }),
      h("h2", { class: "q" }, flightNo(f)),
      rows,
      h("p", { class: "flight-status" }, flightStatus(f)),
      f.note && f.status === "airborne" ? planNote(f) : null
    ];
    if (reps.length) { kids.push(label("Reports")); reps.slice().reverse().forEach(function (r) { kids.push(reportRow(r)); }); }
    if (mods.length) { kids.push(label("Modifications")); mods.forEach(function (m) { kids.push(modRow(m)); }); }
    if (f.status === "down") {
      kids.push(h("div", { class: "act" },
        para("A flight on the ground can go back in the air, as it was or smaller, or land for good. Nothing here is waiting for an answer.", "hint"),
        btn("Change its status", function () { go("disposition", { f: f.id }); })));
    }
    return screen("flight", FORM.flight, kids, { row2: ["Flight record", flightNo(f)] });
  };

  /* ------------------------------------------------------------------ *
   * 8. Disposition and closing
   * ------------------------------------------------------------------ */

  SCREENS.disposition = function (p) {
    var r = p.r ? report(p.r) : null, f = flight(p.f || (r && r.flight));
    if (!f) return bounce(home());
    if (f.status === "landed") return bounce("closed", { r: r ? r.id : null, f: f.id, d: f.released ? "released" : "landed" });
    function set(d) {
      var now = Date.now();
      if (r) r.disposition = d;
      if (d === "asis") { f.status = "airborne"; if (!valid(f.started)) f.started = now; else f.resumedAt = now; f.grounded = null; f.downAt = null; f.never = false; }
      else if (d === "landed") { f.status = "landed"; f.landedAt = now; f.grounded = null; }
      else if (d === "ground") { f.status = "down"; f.grounded = now; }
      save();
      afterDisposition(r, f, d);
    }
    return screen("disposition", FORM.disp, [
      r ? null : nav("Airframe log", function () { go(home()); }),
      h("h2", { class: "q" }, "Disposition of the flight"),
      h("p", { class: "about" }, h("span", { class: "about-k" }, flightNo(f)), " ", flightName(f)),
      para("All four are accepted without comment.", "do"),
      stack(
        btn("Back in the air, as it was", function () { set("asis"); }),
        btn("Back in the air, smaller", function () { go("reduced", { r: r ? r.id : null, f: f.id }); }),
        btn("Landed for good, with honour", function () { set("landed"); }),
        btn("Leave it on the ground for now", function () { set("ground"); }))
    ], { row2: ["Disposition", r ? "Report " + r.no : flightNo(f)] });
  };

  SCREENS.reduced = function (p) {
    var r = p.r ? report(p.r) : null, f = flight(p.f);
    if (!f || f.status === "landed") return bounce(home());
    var input = h("input", { type: "text", id: "plan", class: "line", maxlength: "60", autocomplete: "off", spellcheck: "false", dir: "auto", enterkeyhint: "done" });
    function set(text) {
      var now = Date.now();
      text = clip(text, 60);
      if (r) r.disposition = "smaller";
      f.status = "airborne"; if (!valid(f.started)) f.started = now; else f.resumedAt = now;
      f.grounded = null; f.downAt = null; f.never = false;
      f.note = text; f.noteAt = now;
      save();
      afterDisposition(r, f, "smaller");
    }
    function own() { var v = clip(input.value, 60); if (!v) { input.focus(); return; } set(v); }
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); own(); } });
    var grid = h("div", { class: "chips", role: "group", "aria-label": "Which reduction" });
    REDUCTIONS.forEach(function (x) { grid.appendChild(chip(x, "", false, function () { set(x); })); });
    return screen("reduced", FORM.disp, [
      nav("Back", function () { go("disposition", { r: r ? r.id : null, f: f.id }); }),
      h("h2", { class: "q" }, "Reduced flight plan"),
      para("Which reduction?", "do"),
      grid,
      h("div", { class: "field" },
        h("label", { "for": "plan", class: "field-label" }, "In my own words (optional)"),
        input),
      btn("Record my own words", own, "quiet")
    ], { row2: ["Disposition", r ? "Report " + r.no : flightNo(f)] });
  };

  SCREENS.closed = function (p) {
    if (!hasFile()) return bounce("cover");
    var f = p.f ? flight(p.f) : null, word = null;
    if (p.d === "landed" && f) word = stamp("LANDED WITH HONOUR", fmtShort(f.landedAt), "ink", "lg", !reducedMotion());
    var line = p.d === "asis" ? "Back in the air, as it was. Accepted without comment."
      : p.d === "smaller" ? "Back in the air on a reduced flight plan. Accepted without comment."
        : p.d === "landed" ? "Landed for good. Accepted without comment."
          : p.d === "ground" ? "On the ground for now. Accepted without comment." : "";
    if (!word) word = stamp("FILE CLOSED", fmtShort(Date.now()), "ink", "lg", !reducedMotion());
    return screen("closed", FORM.disp, [
      h("h2", { class: "q closed-title" }, "File closed"),
      para("Nothing else is owed today. This page can be shut.", "do"),
      h("div", { class: "stamp-bay" }, word),
      line ? para(line, "note-line") : null,
      footnote("S1"),
      btn("Back to the log", finish, "pri")
    ], { row2: ["Disposition", "Closed " + fmtFull(Date.now())] });
  };

  /* ------------------------------------------------------------------ *
   * 9. Inspection
   * ------------------------------------------------------------------ */

  SCREENS.inspect = function (p, t) {
    if (!hasFile()) return bounce("cover");
    if (!p.q) {
      p.q = S.mods.filter(function (m) { return m.status === "installed" || m.status === "drifted"; }).map(function (m) { return m.id; });
      p.i = 0; p.step = ""; p.ok = 0; p.re = 0; p.ret = 0; p.left = 0;
      remember();
    }
    function move(step) { p.step = step; remember(); rerender(); window.scrollTo(0, 0); }
    function nextMod() { p.i++; p.step = ""; remember(); rerender(); window.scrollTo(0, 0); }
    var total = p.q.length, m = null;
    while (p.i < total && !(m = mod(p.q[p.i]))) p.i++;
    if (p.i >= total) {
      var parts = [];
      if (p.ok) parts.push(p.ok + " in place");
      if (p.re) parts.push(p.re + " re-installed");
      if (p.ret) parts.push(p.ret + " retired");
      if (p.left) parts.push(p.left + " left as drifted");
      return screen("inspect", FORM.inspect, [
        h("h2", { class: "q" }, "Inspection complete"),
        para(total ? (parts.length ? parts.join(", ") + "." : "Nothing was changed.") : "Nothing is installed, so there was nothing to inspect.", "do"),
        para("The inspection concerned the modifications. The pilot was not inspected.", "hint"),
        btn("Back to the log", function () { go(home()); }, "pri")
      ], { row2: ["Inspection", fmtFull(Date.now())] });
    }
    var k = modKind(m), runs = k === "runs", step = p.step || (m.status === "drifted" ? "drift" : "ask"), body = [];
    var head = [
      h("p", { class: "about" }, h("span", { class: "about-k" }, modNo(m)), " ", kindTag(k)),
      h("h2", { class: "mod-title", "data-focus": true }, modTitle(m))
    ];
    if (step === "ask") {
      body.push(para((valid(m.reinstalledAt) ? "Re-installed " + fmtLow(m.reinstalledAt) : "Installed " + fmtLow(m.installedAt)) + ".", "hint"));
      body.push(h("p", { class: "ask" }, runs ? "Still running?" : "Still in place?"));
      body.push(stack(
        btn(runs ? "Still running" : "In place", function () { confirmMod(m); p.ok++; move("yes"); }),
        btn(runs ? "It was undone" : "It drifted", function () { driftMod(m); move("drift"); }),
        runs ? null : btn("Took it out on purpose", function () { retireMod(m); p.ret++; move("retired"); })));
    } else if (step === "yes") {
      body.push(para("Confirmed. It did that without supervision.", "do"));
      body.push(btn("Next", nextMod, "pri"));
    } else if (step === "drift") {
      body.push(h("div", { class: "stamp-bay" }, modStamp(m, "md")));
      body.push(para("Modifications drift. That is a finding, not a fault.", "do"));
      body.push(stack(
        btn("Re-install with one more bolt", function () { move("bolt"); }, "pri"),
        btn("Retire it", function () { retireMod(m); p.ret++; move("retired"); }),
        btn("Decide later", function () { p.left++; nextMod(); }, "quiet")));
    } else if (step === "bolt") {
      body.push(para("Put it back as it was. Then add one more bolt:", "do"));
      body.push(h("p", { class: "bolt-box" }, modBolt(m)));
      body.push(h("div", { class: "act" }, holdControl({ label: "Hold to stamp: RE-INSTALLED", onDone: function () { reinstallMod(m); p.re++; p.step = "re"; remember(); transient = { fresh: true }; rerender(); window.scrollTo(0, 0); } })));
      body.push(btn("Not now", function () { p.left++; nextMod(); }, "quiet"));
    } else if (step === "re") {
      body.push(h("div", { class: "stamp-bay" }, modStamp(m, "lg", !!t.fresh && !reducedMotion())));
      body.push(para("Re-installed, with one more bolt.", "do"));
      body.push(btn("Next", nextMod, "pri"));
    } else {
      body.push(h("div", { class: "stamp-bay" }, modStamp(m, "lg", !reducedMotion())));
      body.push(para("Noted. The Bureau does not ask why.", "do"));
      body.push(btn("Next", nextMod, "pri"));
    }
    return screen("inspect", FORM.inspect, [
      nav("Airframe log", function () { go(home()); }, (p.i + 1) + " OF " + total),
      head, body
    ], { row2: ["Inspection", fmtFull(Date.now())] });
  };

  /* ------------------------------------------------------------------ *
   * 10. Interim / final report
   * ------------------------------------------------------------------ */

  SCREENS.interim = function () {
    if (!hasFile()) return bounce("cover");
    var now = Date.now(), fin = now >= FINAL_FROM, title = fin ? "Final report" : "Interim report";
    var inv = S.reports.filter(function (r) { return r.kind !== "preflight"; });
    var count = {}, order = [];
    S.reports.forEach(function (r) { [r.cause, r.cause2].forEach(function (c) { if (!c) return; if (!count[c]) { count[c] = 0; order.push(c); } count[c]++; }); });
    order.sort(function (a, b) { return count[b] - count[a]; });
    var place = inPlace(), kids = [], imgLines = [];
    kids.push(h("h1", { class: "log-title" }, title));
    kids.push(para("AS OF " + fmtFull(now), "asof"));
    kids.push(h("div", { class: "rows" }, row("Investigations opened", String(inv.length)), row("Pre-flight orders", String(S.reports.length - inv.length))));
    imgLines.push("INVESTIGATIONS OPENED .... " + inv.length);

    kids.push(label("Causes found"));
    if (!order.length) kids.push(para("None on file.", "hint"));
    else kids.push(h("ul", { class: "plain" }, order.map(function (c) { return h("li", null, causeOf(c)[3] + (count[c] > 1 ? " (" + count[c] + ")" : "")); })));
    if (order.length) { imgLines.push("", "CAUSES FOUND"); order.forEach(function (c) { imgLines.push(causeOf(c)[3] + (count[c] > 1 ? " (" + count[c] + ")" : "")); }); }

    kids.push(label("Modifications in place"));
    if (!place.length) kids.push(para("None in place.", "hint"));
    ["runs", "starts", "stops"].forEach(function (k) {
      var grp = place.filter(function (m) { return modKind(m) === k; });
      if (!grp.length) return;
      kids.push(h("p", { class: "group-k" }, kindTag(k)));
      kids.push(h("ul", { class: "plain" }, grp.map(function (m) {
        return h("li", null, h("span", { class: "li-k" }, modNo(m)), " " + modTitle(m), h("span", { class: "li-date" }, (valid(m.reinstalledAt) ? "RE-INSTALLED " + fmtShort(m.reinstalledAt) : "INSTALLED " + fmtShort(m.installedAt))));
      })));
    });

    kids.push(label("Flights"));
    if (!S.flights.length) kids.push(para("None on file.", "hint"));
    S.flights.forEach(function (f) {
      kids.push(h("div", { class: "flight" },
        h("div", { class: "row" }, h("span", { class: "k" }, h("span", null, flightNo(f)), h("span", { class: "dots", "aria-hidden": "true" })), h("span", { class: "v" }, flightName(f))),
        h("p", { class: "flight-status" }, flightStatus(f))));
    });

    kids.push(h("p", { class: "since" }, "What is different on this airframe since " + fmtFull(S.created) + ":"));
    if (place.length) kids.push(h("ol", { class: "diff" }, place.map(function (m) { return h("li", null, modTitle(m)); })));
    else kids.push(para("Nothing yet. That is a statement about the airframe, not about the pilot.", "hint"));

    if (canImage("logImage")) {
      var status = h("p", { class: "status", role: "status" }, "");
      var red = tick("redact", "Redact the subject", true);
      kids.push(btn("Save as image", function () {
        var lines = imgLines.slice(), b = BF(), job;
        if (S.flights.length) {
          lines.push("", "FLIGHTS");
          S.flights.forEach(function (f) {
            /* ticked: words never print, and a flight covered on screen prints as its number only. Unticked: as typed. */
            var name = red.input.checked ? (f.covered ? flightNo(f) : category(f)) : (f.words ? "\"" + f.words + "\"" : category(f));
            var stText = h("span", null, flightStatus(f)).textContent;
            lines.push(name + ": " + stText);
          });
        }
        if (place.length) lines.push("", "What is different on this airframe since " + fmtFull(S.created) + ":");
        status.textContent = "Drawing the report.";
        try {
          job = Promise.resolve(b.logImage(S, {
            form: FORM.interim, lines: lines,
            mods: place.map(function (m) {
              return { title: modNo(m) + "  " + modTitle(m), kind: modKind(m), stamp: { word: valid(m.reinstalledAt) ? "RE-INSTALLED" : "INSTALLED", date: valid(m.reinstalledAt) ? m.reinstalledAt : m.installedAt } };
            })
          }));
        } catch (e) { job = Promise.reject(e); }
        job.then(function (blob) { if (!blob) throw new Error("no image"); return saveBlob(blob, fin ? "bureau-final-report.png" : "bureau-interim-report.png"); })
          .then(function (how) { status.textContent = savedLine(how, "The image"); },
            function () { status.textContent = "The image could not be drawn on this phone."; });
      }));
      kids.push(red, status);
    }
    kids.push(btn("Back to the log", function () { go(home()); }, "pri"));
    return screen("interim", FORM.interim, kids, { left: "The Sofa Did It" });
  };

  /* ------------------------------------------------------------------ *
   * 12. How it works, 13. Sources, 14. Shred
   * ------------------------------------------------------------------ */

  SCREENS.how = function () {
    return screen("how", FORM.how, [
      nav(hasFile() ? "Airframe log" : "Cover", function () { go(home()); }),
      h("h2", { class: "q" }, "How it works"),
      para("The Bureau investigates resolutions that went down. It works to two rules."),
      h("dl", { class: "rules" },
        h("div", null, h("dt", null, "Rule 1"), h("dd", null, "The pilot is never the cause.")),
        h("div", null, h("dt", null, "Rule 2"), h("dd", null, "\"Try harder\" is not a legal recommendation."))),
      footnote("S2"),
      para("Every investigation ends in one order: a modification to the flat, the phone or the bank. It is done once, on the spot, and stamped INSTALLED. There are three kinds."),
      h("dl", { class: "kinds" }, ["runs", "starts", "stops"].map(function (k) { return h("div", null, h("dt", null, kindTag(k)), h("dd", null, KINDS[k][1])); })),
      para("A later crash is investigated the same way and buys one more modification, aimed at its cause. The Bureau sends no reminders and counts no days."),
      label("What this cannot do"),
      para(CANNOT),
      btn(hasFile() ? "Back to the log" : "Back to the cover", function () { go(home()); }, "pri")
    ], { row2: ["Standing orders", "Read once"] });
  };

  SCREENS.sources = function (p) {
    var list = sources(), unk = unknowns(), kids = [];
    var at = p && p.at != null ? "src-" + String(p.at).replace(/[^\w-]/g, "") : "";
    kids.push(nav(hasFile() ? "Airframe log" : "Cover", function () { go(home()); }));
    kids.push(h("h2", { class: "q" }, "Sources"));
    if (!list.length) kids.push(para("The list of sources is not on this copy of the page. No claim is made without it.", "hint"));
    else kids.push(para("Every statement about people on these forms is listed here with where it came from.", "hint"));
    list.forEach(function (s) {
      var url = typeof s.url === "string" && /^https?:\/\/\S+$/i.test(s.url) ? s.url : "";
      kids.push(h("article", { class: "src", id: "src-" + String(s.id == null ? "" : s.id).replace(/[^\w-]/g, "") },
        h("p", { class: "src-id" }, String(s.id == null ? "" : s.id)),
        h("p", { class: "src-line" }, s.line),
        typeof s.quote === "string" && s.quote ? h("blockquote", { class: "src-quote" }, "\u201c" + s.quote + "\u201d") : null,
        h("p", { class: "src-ref" }, String(s.source == null ? "" : s.source) + (s.year && String(s.source || "").indexOf(String(s.year)) < 0 ? " (" + s.year + ")" : "")),
        s.note ? h("p", { class: "src-note" }, String(s.note)) : null,
        url ? h("a", { class: "link small", href: url, target: "_blank", rel: "noopener noreferrer" }, "Open the source (leaves this page)") : null));
    });
    if (unk.length) {
      kids.push(label("What is not known"));
      kids.push(h("ul", { class: "unknown" }, unk.map(function (u) { return h("li", null, u); })));
    }
    kids.push(btn(hasFile() ? "Back to the log" : "Back to the cover", function () { go(home()); }, "pri"));
    var sec = screen("sources", FORM.sources, kids, { row2: ["Sources", plural(list.length, "entry", "entries")] });
    if (at) sec.__after = function () {
      var el = null, i, arts = sec.querySelectorAll("article");
      for (i = 0; i < arts.length; i++) if (arts[i].id === at) el = arts[i];
      if (!el) return;
      el.setAttribute("tabindex", "-1");
      el.classList.add("at");
      try { el.focus({ preventScroll: true }); } catch (e) { /* focus is a courtesy */ }
      try { el.scrollIntoView({ block: "start" }); } catch (e2) { try { el.scrollIntoView(true); } catch (e3) { /* stays at the top */ } }
    };
    return sec;
  };

  SCREENS.shred = function () {
    if (!hasFile()) return bounce("cover");
    return screen("shred", FORM.shred, [
      nav("Airframe log", function () { go(home()); }),
      h("h2", { class: "q" }, "Shred the file"),
      para("This removes the file from this phone and from the link in the address bar. Flights, reports and the record of modifications go. The modifications themselves stay where they were installed.", "do"),
      para("A copy of the link saved elsewhere, or still listed in this browser's own history of pages visited, would still open the file. The Bureau cannot reach those.", "hint"),
      readSpare() ? para("A spare is also kept here: the file that was open before this one was opened from a link. Shredding removes both. Keep your file can bring the spare back first.", "note-line") : null,
      h("div", { class: "act" },
        holdControl({
          label: "Hold to shred the file", tone: "ink", id: "shred", alt: "Shred without holding", altAgain: "Tap again to shred it",
          onDone: function () { if (sync()) return; shred(); notice = "The file was shredded. Nothing is kept."; render(true); }
        }),
        btn("Keep the file", function () { go(home()); }, "pri"))
    ], { row2: ["Destruction of records", "Cannot be undone"] });
  };

  /* ------------------------------------------------------------------ *
   * Boot
   * ------------------------------------------------------------------ */

  function boot() {
    var st0 = null, how = "direct", info, rec;
    try { st0 = window.history.state; } catch (e) { st0 = null; }
    try {
      var ne = window.performance && window.performance.getEntriesByType ? window.performance.getEntriesByType("navigation")[0] : null;
      if (ne && (ne.type === "back_forward" || ne.type === "reload")) how = "history";
    } catch (e2) { how = "direct"; }
    if (st0 && typeof st0.i === "number" && typeof st0.run === "string" && st0.run) {
      run = st0.run; pos = st0.i; how = "history";
      try { rec = JSON.parse(ssGet(HIST_KEY) || "null"); } catch (e3) { rec = null; }
      if (rec && rec.run === run && Array.isArray(rec.stale)) rec.stale.forEach(function (i) { if (typeof i === "number" && i !== pos) stale[i] = 1; });
    } else { run = newSession(); pos = 0; }
    try { linked = linkCode(window.location.hash) != null; } catch (e4) { linked = false; }

    lastRaw = lsGet(KEY);
    S = parseFile(lastRaw);
    if (S && !hasFile()) S = null;
    info = readLink();
    if (info.present && !info.file) notice = INCOMPLETE;
    else if (info.file) consider(info.file, how, true);
    seen();
    view = { name: home(), p: {} };
    remember();
    render(true);
  }

  window.addEventListener("popstate", function (e) {
    var st = e.state, from = pos, wasHome = isHome(view.name), to, info;
    if (!st) return;                         /* an address typed or pasted into this tab: hashchange deals with it */
    to = typeof st.i === "number" && st.run === run ? st.i : from;
    if (linked && to !== from) stale[from] = 1;   /* the entry just left still carries the link, and is noted for the shredder */
    delete stale[to];
    pos = to;
    if (to < from) ahead = true;
    try { linked = linkCode(window.location.hash) != null; } catch (e2) { linked = false; }
    noteHist();
    if (walk) {                              /* the shredder passing through */
      clearTimeout(walk.timer); walk = null;
      try { window.history.replaceState(entry(), "", barePath()); } catch (e3) { /* history is optional */ }
      linked = false; ahead = true;
      cut();
      return;
    }
    if (homing) { clearTimeout(homing); homing = 0; remember(); mirror(); return; }   /* the log is already on show */
    stopTimers();
    if (skipTimer) { clearTimeout(skipTimer); skipTimer = 0; }
    if (linked && !hasFile()) {
      /* a link left on this entry by an earlier visit: it restores a file only if that file was never shredded */
      info = readLink();
      if (info.file && !isGone(info.file.created)) { consider(info.file, "history", true); seen(); }
    }
    view = viewFrom(st);
    transient = {};
    if (isHome(view.name) && wasHome && to < from && skips < 80) {
      /* this entry would show the same form again: Back keeps going instead of seeming to do nothing */
      skips++;
      holdLink = false; strip(); remember();
      skipTimer = setTimeout(function () { skipTimer = 0; skips = 0; mirror(); }, 500);
      try { window.history.back(); } catch (e4) { /* nothing behind */ }
      return;
    }
    skips = 0;
    holdLink = false;
    remember();
    mirror();                                /* the address bar always carries the file as it is now */
    render(true);
  });
  window.addEventListener("hashchange", function () {
    var st = null, info, k;
    try { st = window.history.state; } catch (e) { st = null; }
    if (st) return;                          /* Back or Forward: popstate has dealt with it */
    /* a new address in this tab: the browser made a new entry, and the one before it kept its link */
    if (linked) stale[pos] = 1;
    pos++;
    for (k in stale) if (Number(k) >= pos) delete stale[k];
    trail.length = pos; ahead = false;
    noteHist();
    sync();
    info = readLink();
    linked = info.present;
    holdLink = false;
    if (info.present && !info.file) notice = INCOMPLETE;
    else if (info.file) consider(info.file, "direct", false);
    seen();
    stopTimers();
    view = { name: home(), p: {} }; transient = {};
    remember();
    if (!(info.present && !info.file && !hasFile())) mirror();
    render(true);
  });
  window.addEventListener("storage", function (e) {
    if (e.key === KEY || e.key === null) sync();
  });
  /* Leaving for another page: the entry left behind in this tab's history does not keep the file, as long as the
   * browser's own storage has it. (Where storage is blocked the link is the only copy, and it stays.) */
  window.addEventListener("pagehide", function () {
    if (!storageOK || holdLink || !S || !hasFile() || lsGet(KEY) == null) return;
    strip();
    leaving = true;
  });
  window.addEventListener("pageshow", function (e) {
    leaving = false;
    if (!e.persisted) return;
    if (!sync() && hasFile()) mirror();
  });
  document.addEventListener("visibilitychange", function () {
    var vis = document.visibilityState === "visible", was = away;
    sync();
    if (!S || !hasFile()) return;
    if (vis) { seen(); if (away && !was) toHome(); }
    else { S.lastSeen = Date.now(); soft(); }
  });
  /* Before anything tapped or typed is acted on, the stored copy is read again. If another window changed it,
   * the newer copy is shown and this tap is not acted on. */
  var swallowUntil = 0;
  function guard(e) {
    if (sync()) { swallowUntil = Date.now() + 700; e.preventDefault(); e.stopPropagation(); }
  }
  document.addEventListener("pointerdown", guard, true);
  document.addEventListener("keydown", guard, true);
  document.addEventListener("click", function (e) {
    if (swallowUntil && Date.now() < swallowUntil) { e.preventDefault(); e.stopPropagation(); }
    else if (sync()) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  window.__bureau = {
    state: function () { return S; },
    deal: function (f, causes, st) { return deal(f, causes, st); },
    reset: function () { shred(); render(true); },
    go: function (name, p) { go(name, p || {}); }
  };

  boot();
})();
