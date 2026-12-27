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
    ["alone", "I was doing it alone", "Single-handed", "SINGLE-HANDED OPERATION", "The flight was operated single-handed, with nothing else on board sharing the load. That is a finding about the load, not about the pilot."],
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
          placard: num(m.placard, null),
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
  var leaving = false;       /* the page is being left for another: the entry left behind stays bare */
  var spareMem = null;       /* the spare, when the browser keeps nothing */
  var encFor = "", encOut = "";
  var BACKUP_KEY = "sofa.backup.v1";   /* when the link was last copied, an image saved or the calendar file made: beside the file, never in it */
  var OPEN_KEY = "sofa.open.v1";       /* the order being read, so that the log can offer it again the same day */
  var TAB_KEY = "sofa.tab.v1";         /* this tab only: where the person was, and the answers not yet sent */
  var backupMem = null;      /* the backup note, when the browser keeps nothing */
  var awayInfo = null;       /* what the return block says: worked out once, on arrival */
  var stillOpen = null;      /* the order that was being read when the page was last shut, if that was today */
  var visitNo = 0, toldAt = {};   /* the keeps-nothing line is said once on the cover and once on the log */
  var tabText = null;        /* what has been typed on the form on show: { at, vals } */
  var tabFill = false;       /* the first form drawn after a reload gets its typed text back */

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
  /* The address is the bare page address on every screen but one: Keep your file, while it is open, shows the link. */
  function mirror() {
    if (leaving) return;
    try {
      var enc = view.name === "keep" ? encoded() : "";
      if (!enc) { strip(); return; }
      window.history.replaceState(window.history.state, "", barePath() + "#f=" + enc);
      linked = true;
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
    if (!storageOK) ssSet(KEY, raw);       /* the browser keeps nothing: the tab may still hold it until it is closed */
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
    S = st; made = {}; other = null; stillOpen = null;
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
    S = st; made = {}; other = null; away = false; awayInfo = null; stillOpen = null;
    S.lastSeen = Date.now();
    notice = line || "";
    write();
  }

  /* The page is being looked at: note when, and whether a week or more had passed. Not a change to the file. */
  function seen() {
    if (!S || !hasFile()) return;
    var now = Date.now();
    if (valid(S.lastSeen) && now - S.lastSeen >= 7 * DAY && !away) { away = true; awayInfo = returnInfo(); }
    S.lastSeen = now;
    write();
  }
  /* What the return block states. Read off the file once, when the person arrives, and not again during the visit. */
  function returnInfo() {
    var place = inPlace(), since = 0;
    place.forEach(function (m) {
      [m.installedAt, m.reinstalledAt].concat((m.checks || []).map(function (c) { return c.date; })).forEach(function (t) { if (valid(t) && t > since) since = t; });
    });
    return { n: place.length, since: since || null, ord: orders().length };
  }

  /* A file arrived in a link. The caller stores the outcome with seen(). how: "direct" (opened or pasted on purpose) or "history" (Back, Forward, reload). */
  function consider(b, how, atBoot) {
    if (!holds(b)) return;
    if (isGone(b.created)) {
      /* shredded on this phone: history never restores it; opened on purpose, the person is asked first */
      if (how === "direct" && !(S && hasFile())) { other = { file: b, why: "gone" }; }
      else if (how === "direct") other = { file: b, why: "other" };
      return;
    }
    if (!S || !hasFile()) {
      S = b; made = {};
      notice = "File opened from its link, as it stood on " + fmtLow(b.updated) + ".";
      return;
    }
    if (b.created === S.created) {
      if (b.updated > S.updated) {
        S = b; made = {};
        notice = "The link held a newer copy of this file, from " + fmtLow(b.updated) + ". The newer copy is the one kept.";
      } else if (b.updated < S.updated && how === "direct") {
        var tag = b.created + "." + b.updated;
        if (lsGet(SEEN_KEY) !== tag) { lsSet(SEEN_KEY, tag); notice = "This phone holds a newer copy of this file than the link does. The newer copy is the one kept."; }
      }
      return;
    }
    /* a different file: never replaced silently. The address is cleaned at once; the question stays on the page. */
    other = { file: b, why: "other" };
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
    S = null; made = {}; drafts = {}; away = false; notice = ""; other = null; spareMem = null;
    encFor = ""; encOut = ""; awayInfo = null; stillOpen = null; backupMem = null; tabText = null;
    SESSION = newSession();               /* older entries in this tab can no longer name a screen of the file */
    if (!elsewhere) { lsDel(KEY); lastRaw = null; }
    lsDel(SPARE_KEY); lsDel(SEEN_KEY); lsDel(BACKUP_KEY); lsDel(OPEN_KEY);
    ssDel(KEY); ssDel(TAB_KEY);
    purgeCaches();
  }
  function shred() {
    destroy(false);
    stopTimers();
    purge();
  }

  /* ---------- the backup note: when the link was last copied, an image saved or the calendar file made ---------- */
  function backupRec() {
    var o = null;
    try { o = JSON.parse(lsGet(BACKUP_KEY) || "null"); } catch (e) { o = null; }
    if (!o || typeof o !== "object") o = backupMem;
    return o && S && o.created === S.created ? o : null;
  }
  /* what: "link", "image" or "calendar". Housekeeping: the file itself does not change. */
  function noteBackup(what) {
    if (!S || !hasFile()) return;
    var o = backupRec() || { created: S.created }, ok = false;
    o.at = Date.now(); o.what = what;
    if (what === "link") { o.linkAt = o.at; o.linkUpdated = S.updated; }
    try { ok = lsSet(BACKUP_KEY, JSON.stringify(o)); } catch (e) { ok = false; }
    backupMem = ok ? null : o;
  }
  /* The date of the link last copied, when the file has changed since; otherwise null. */
  function staleLinkAt() {
    var o = backupRec();
    return o && valid(o.linkAt) && valid(o.linkUpdated) && S.updated > o.linkUpdated ? o.linkAt : null;
  }

  /* ---------- the order being read: noted beside the file, so the log can offer it again the same day ---------- */
  function openNote() {
    var p = view.p || {}, m = null, rec = null, raw;
    if (!S || !hasFile()) return;
    if (view.name === "card" && typeof p.r === "string" && typeof p.c === "string") rec = { r: p.r, c: p.c };
    else if (view.name === "mod" && (m = mod(p.id)) && m.status === "ordered") rec = { id: m.id };
    if (rec) { rec.created = S.created; rec.at = Date.now(); try { lsSet(OPEN_KEY, JSON.stringify(rec)); } catch (e) { /* a courtesy */ } }
    else if (lsGet(OPEN_KEY) != null) lsDel(OPEN_KEY);
  }
  function openRead() {
    var o = null;
    try { o = JSON.parse(lsGet(OPEN_KEY) || "null"); } catch (e) { o = null; }
    return o && typeof o === "object" && S && o.created === S.created && valid(o.at) && fmtFull(o.at) === fmtFull(Date.now()) ? o : null;
  }

  /* ---------- this tab: where the person was and what was not yet sent, so a reload lands on the same form ---------- */
  function tabSave() {
    var keep = {}, keys = [], k, v;
    try {
      v = { name: view.name, p: pack(view.p || {}) };
      for (k in drafts) if (Object.prototype.hasOwnProperty.call(drafts, k)) keys.push(k);
      keys.slice(-8).forEach(function (x) { keep[x] = drafts[x]; });
      ssSet(TAB_KEY, JSON.stringify({
        s: SESSION, n: keyN, run: run, i: pos, v: v, created: S && hasFile() ? S.created : null,
        drafts: keep, made: made, trail: trail, text: tabText, ret: away ? awayInfo : null
      }));
    } catch (e) { /* this tab forgets */ }
  }
  function tabLoad() {
    var o = null;
    try { o = JSON.parse(ssGet(TAB_KEY) || "null"); } catch (e) { o = null; }
    return o && typeof o === "object" && typeof o.s === "string" && o.s && o.v && typeof o.v.name === "string" ? o : null;
  }
  /* Typed text and ticks on the form on show are noted as they are made. The pasted link is not: it holds a file. */
  function tabNote(e) {
    var el = e.target, id = el && el.id, at = pos + "/" + view.name;
    if (!id || id === "paste" || !el.classList || !(el.classList.contains("line") || el.classList.contains("tick-in"))) return;
    if (!tabText || tabText.at !== at) tabText = { at: at, vals: {} };
    tabText.vals[id] = el.type === "checkbox" ? !!el.checked : String(el.value || "").slice(0, 400);
    tabSave();
  }
  function tabRefill(root) {
    var vals = tabText && tabText.at === pos + "/" + view.name ? tabText.vals : null, id, el, list, i;
    if (!vals) { tabText = null; return; }
    list = root.querySelectorAll("input");
    for (i = 0; i < list.length; i++) {
      el = list[i]; id = el.id;
      if (!id || !Object.prototype.hasOwnProperty.call(vals, id)) continue;
      try {
        if (el.type === "checkbox") { if (el.checked !== !!vals[id]) { el.checked = !!vals[id]; el.dispatchEvent(new Event("change", { bubbles: true })); } }
        else if (typeof vals[id] === "string" && el.value !== vals[id]) { el.value = vals[id]; el.dispatchEvent(new Event("input", { bubbles: true })); }
      } catch (e) { /* the text is a courtesy */ }
    }
  }

  /* ------------------------------------------------------------------ *
   * Reading the file
   * ------------------------------------------------------------------ */

  function modCard(m) { return m && m.card ? cardById(m.card) : null; }
  function modTitle(m) { if (hidMod(m)) return "COVERED"; if (m.custom) return m.custom.title; var c = modCard(m); return (c && c.title) || m.title || "Modification"; }
  function modKind(m) { if (m.custom) return m.custom.kind; var c = modCard(m); return (c && c.kind) || m.kind || "starts"; }
  function modSteps(m) { if (m.custom) return m.custom.steps || []; var c = modCard(m); return (c && c.steps) || []; }
  function modBolt(m) {
    var c = modCard(m);
    if (c && c.bolt) return c.bolt;
    return "Fasten it to something that does not move: tape, string, or a second one of the same.";
  }
  function inPlace() { return S ? S.mods.filter(function (m) { return m.status === "installed"; }) : []; }
  function orders() { return S ? S.mods.filter(function (m) { return m.status === "ordered"; }) : []; }
  function airborne() { return S ? S.flights.filter(function (f) { return f.status === "airborne"; }) : []; }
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

  /* Deal for a report. more=true means "three others": nothing already shown by this report comes back.
   * more=false deals the hand on show again (a toggle, a new contributing factor); the other hands stay as they were. */
  function dealHand(r, more) {
    var f = flight(r.flight) || { area: "any", res: null };
    var cs = [r.cause]; if (r.cause2) cs.push(r.cause2);
    var list = handsOf(r), at = more ? list.length : Math.max(0, handAt(r, list)), old = list[at], skip = [];
    list.forEach(function (x, i) { skip = skip.concat(i === at ? [] : x.hand, x.out, more ? x.was : []); });
    var got = deal(f, cs, S, { exclude: skip, own: shownBy(r), seed: r.id + "/" + at });
    /* "three others" made only of the general deck: nothing written for this resolution is left, and the hand is not shown */
    if (more && !got.some(function (c) { return ownCard(c, f); })) got = [];
    if (!got.length) {
      r.out = true;
      if (!more && old) { old.was = old.was.concat(old.hand); old.hand = []; r.hand = []; keepHands(r, list); }
      return false;
    }
    var ids = got.map(function (c) { return c.id; });
    list[at] = {
      hand: ids, out: old ? old.out : [],
      was: old ? old.hand.concat(old.was).filter(function (id, i, a) { return !has(ids, id) && a.indexOf(id) === i; }) : []
    };
    r.hand = ids.slice(); keepHands(r, list);
    r.deals = (r.deals || 0) + 1; r.out = got.length < 3;   /* a short hand: the standard orders have run out */
    got.forEach(function (c) { if (!has(S.dealt, c.id)) S.dealt.push(c.id); });
    return true;
  }
  function currentHand(r) {
    var busy = {}, hand;
    S.mods.forEach(function (m) { if (m.card && m.status !== "retired") busy[m.card] = 1; });
    hand = (r.hand || []).map(cardById).filter(function (c) { return c && !busy[c.id]; });
    if (!hand.length && !r.out) { dealHand(r, false); save(); hand = (r.hand || []).map(cardById).filter(Boolean); }
    return hand;
  }
  /* Written for this flight's resolution or its area, not lent by the general deck. For "Something else" the general deck is the deck. */
  function ownCard(c, f) {
    var area = find(AREAS, f.area) ? f.area : "any";
    return area === "any" || has(c.areas || [], area) || (!!f.res && has(c.fits || [], f.res));
  }
  /* The hands of a report are kept in r.seen, the one list a report record carries: card ids in the order shown,
   * "/" between hands. "-id" was swapped out of the hand it follows and does not come back; "~id" left that hand
   * when the airframe was re-fitted and may come back if it fits again. A list from before this was written
   * (ids only) is read in threes. */
  function handsOf(r) {
    var list = [], cur = null;
    (r.seen || []).forEach(function (x) {
      if (x === "/") { cur = null; return; }
      var mark = x.charAt(0), out = mark === "-", was = mark === "~";
      if (!cur || (!out && !was && cur.hand.length >= 3)) { cur = { hand: [], out: [], was: [] }; list.push(cur); }
      if (out) cur.out.push(x.slice(1)); else if (was) cur.was.push(x.slice(1)); else cur.hand.push(x);
    });
    return list;
  }
  function keepHands(r, list) {
    var out = [];
    list.forEach(function (x) {
      if (!x.hand.length && !x.out.length && !x.was.length) return;
      if (out.length) out.push("/");
      out = out.concat(x.hand, x.out.map(function (id) { return "-" + id; }), x.was.map(function (id) { return "~" + id; }));
    });
    r.seen = out.slice(-200);
  }
  /* Every card this report has shown, in any hand. */
  function shownBy(r) {
    var out = [];
    handsOf(r).forEach(function (x) { out = out.concat(x.hand, x.out, x.was); });
    return out;
  }
  /* Which of its hands the report is showing: the one that matches r.hand, else the latest. */
  function handAt(r, list) {
    var key = (r.hand || []).join(" "), i;
    list = list || handsOf(r);
    if (key) for (i = list.length - 1; i >= 0; i--) if (list[i].hand.join(" ") === key) return i;
    return list.length - 1;
  }
  function showHand(r, i) {
    var list = handsOf(r);
    if (!list[i]) return false;
    r.hand = list[i].hand.slice();
    return true;
  }
  /* "Does not fit": one card of the hand on show is replaced by the best card this report has not shown. */
  function swapOne(r, id) {
    var f = flight(r.flight) || { area: "any", res: null };
    var cs = [r.cause]; if (r.cause2) cs.push(r.cause2);
    var list = handsOf(r), x = list[handAt(r, list)], i = x ? x.hand.indexOf(id) : -1, all = shownBy(r);
    if (i < 0) return false;
    var got = deal(f, cs, S, { exclude: all, own: all, seed: r.id + "/swap/" + (r.deals || 0), n: 1 });
    if (!got.length || !ownCard(got[0], f)) return false;
    x.hand[i] = got[0].id; x.out.push(id);
    r.hand = x.hand.slice(); keepHands(r, list);
    r.deals = (r.deals || 0) + 1;
    if (!has(S.dealt, got[0].id)) S.dealt.push(got[0].id);
    return true;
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
      /* "It was never mine" releases the flight only after one confirming tap: see release() and the report screen */
      if (r.cause !== "notmine" && f.released === r.id) { f.status = "down"; f.landedAt = null; f.released = null; }
    }
    if (r.cause2 === r.cause || r.cause === "notmine") r.cause2 = null;
    r.hand = []; r.seen = []; r.deals = 0; r.out = false;
    if (r.cause !== "notmine") dealHand(r, false);
  }
  function release(r) {
    var f = flight(r.flight);
    if (!f || r.cause !== "notmine" || r.kind === "preflight") return;
    f.status = "landed"; f.landedAt = Date.now(); f.released = r.id; f.grounded = null;
    save();
  }
  /* What the page knows about a tracked flight that is reported down: when it took off and when the report was made.
   * It does not know when the flight went down, so it never prints a span. */
  function downLine(from, to) {
    var a = new Date(from), b = new Date(to), same = valid(from) && a.getFullYear() === b.getFullYear();
    var day = function (d) { return d.getDate() + " " + MON[d.getMonth()] + (same ? "" : " " + d.getFullYear()); };
    return (valid(from) ? "TOOK OFF " + day(a) + ". " : "") + "REPORTED DOWN " + day(b) + ".";
  }
  /* The airborne line as printed. Files written before round 2 hold "FROM x TO y": it is read as what it was. */
  function airLine(text) {
    var s = String(text || "NOT RECORDED").toUpperCase(), m = /^FROM (.+) TO (.+?)\.?$/.exec(s);
    if (m) return "TOOK OFF " + m[1] + ". REPORTED DOWN " + m[2] + ".";
    m = /^UNTIL (.+?)\.?$/.exec(s);
    return m ? "REPORTED DOWN " + m[1] + "." : s;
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
    r = openReport(f, "crash", causeId, downLine(from, now));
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
  function driftMod(m, at) { var now = at || Date.now(); m.status = "drifted"; m.driftedAt = now; m.checks.push({ date: now, result: "drifted" }); save(); }
  function retireMod(m) { var now = Date.now(); m.status = "retired"; m.retiredAt = now; m.checks.push({ date: now, result: "retired" }); save(); }
  function confirmMod(m, at) { m.checks.push({ date: at || Date.now(), result: "in place" }); if (m.checks.length > 40) m.checks = m.checks.slice(-40); save(); }
  /* Still there, and no longer seen. It stays installed and is on file as eligible for replacement; its card is not dealt again. */
  function unnoticeMod(m, at) {
    m.checks.push({ date: at || Date.now(), result: UNNOTICED });
    if (m.card && S && !has(S.dealt, m.card)) S.dealt.push(m.card);
    save();
  }
  function unnoticed(m) {
    for (var i = m.checks.length - 1; i >= 0; i--) {
      if (m.checks[i].result === UNNOTICED) return true;
      if (has(["in place", "re-installed", "drifted", "retired"], m.checks[i].result)) return false;
    }
    return false;
  }
  /* The placard: a date on the modification. The file's reader keeps a fixed set of keys on a modification, so the
   * date is also written as a check, which it does keep. */
  function placardAt(m) {
    if (!m) return null;
    if (valid(m.placard)) return m.placard;
    for (var i = m.checks.length - 1; i >= 0; i--) if (m.checks[i].result === "placard" && valid(m.checks[i].date)) return m.checks[i].date;
    return null;
  }
  function placardMod(m) { var now = Date.now(); m.placard = now; m.checks.push({ date: now, result: "placard" }); save(); }
  /* The checks made before a finding carry the report's own date: that is how a report finds its results again. */
  var UNNOTICED = "no longer noticed";
  var PRE_WORDS = { "in place": "IN PLACE", "drifted": "DRIFTED", "no longer noticed": "IN PLACE, NO LONGER NOTICED" };
  var preDone = {};   /* report id -> the check before the finding was made or skipped in this visit */
  function flightMods(fid, status) { return S ? S.mods.filter(function (m) { return m.flight === fid && m.status === status; }) : []; }
  function checksFor(r) {
    var out = [];
    if (!S || r.kind === "preflight") return out;
    S.mods.forEach(function (m) {
      if (m.flight !== r.flight) return;
      for (var i = m.checks.length - 1; i >= 0; i--) {
        if (m.checks[i].date === r.date && PRE_WORDS[m.checks[i].result]) { out.push({ m: m, result: m.checks[i].result }); return; }
      }
    });
    return out;
  }
  function withdraw(m) {
    if (!S || m.status !== "ordered") return;
    S.mods = S.mods.filter(function (x) { return x !== m; });
    S.reports.forEach(function (r) { if (r.mod === m.id) { r.mod = null; r.bolt = false; r.hand = []; r.seen = []; r.deals = 0; r.out = false; } });
    if (m.n === S.seq.mod) S.seq.mod--;
    save();
  }
  /* Where a report's flow goes once the order is stamped, left as ordered, or declined. A crash runs on to the
   * disposition and its closing screen; the first investigation and a pre-flight order end on the one ending screen. */
  function thenFor(r) {
    var f = flight(r.flight);
    if (r.kind === "crash") {
      if (f && f.released === r.id) return { n: "closed", p: { r: r.id, f: f.id, d: "released" } };
      return { n: "disposition", p: { r: r.id } };
    }
    return { n: "ending", p: { r: r.id } };
  }
  function finish() { go(home()); }
  function cont(then) {
    if (!then || then.n === "finish") return finish();
    go(then.n, then.p || {});
  }
  /* The first investigation, from the cover, ends on the ending screen with its one question. Any later one is a
   * crash and runs to its disposition and the closing screen, whether or not the flight was being tracked. */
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
    if (f) go("ending", { f: f.id }); else finish();
  }
  function afterDisposition(r, f, d) {
    go("closed", { r: r ? r.id : null, f: f ? f.id : null, d: d });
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
    tabSave();
  }
  function go(name, p, t) {
    if (halt) return;
    if (isHome(name)) return goHome();
    var k, pushed = false;
    stopTimers();
    strip();                               /* the entry being left (Keep your file) gives up the link before a new one is made */
    view = { name: name, p: p || {} };
    transient = t || {};
    pos++;
    try { window.history.pushState(entry(), "", barePath()); pushed = true; } catch (e) { pos--; }
    if (pushed) {
      trail.length = pos; trail[pos] = name; ahead = false; linked = false;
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
    if (top) visitNo++;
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
    if (top) { if (tabFill) tabRefill(el); else tabText = null; tabFill = false; }
    openNote();
    tabSave();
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
    if (has(["how", "sources", "keep", "interim", "shred", "inspect", "crashcard", "new-flight"], name)) return { name: name, p: {} };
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
    view = { name: "cover", p: {} }; transient = {};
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
    /* the bar says what it is, and is the same length whatever it hides */
    return h("span", { class: "bar", role: "img", "aria-label": "covered" }, "COVERED");
  }
  /* Covering is kept in the file. [show] lifts it in this window only, until the page is opened again. */
  function toggleCover(f) {
    var k = coverKey(f);
    if (f.covered && !uncovered[k]) { uncovered[k] = 1; rerender(); return; }
    if (f.covered) { delete uncovered[k]; rerender(); return; }
    f.covered = true; delete uncovered[k]; save(); rerender();
  }
  var uncovered = {};
  function coverKey(f) { return (S ? S.created : 0) + "/" + (f ? f.id : ""); }
  function isCovered(f) { return !!(f && f.covered && !uncovered[coverKey(f)]); }
  /* A modification is covered when its flight is: its title and its procedure would name the flight. */
  function hidMod(m) { return !!(m && m.flight && isCovered(flight(m.flight))); }
  /* A modification's title on a screen that has no other way to lift the cover: the bar, and [show] beside it. */
  function modTitleShown(m) {
    if (!hidMod(m)) return modTitle(m);
    var f = flight(m.flight);
    return h("span", { class: "subj" }, bar(), mini("show", "Show what is covered", function () { toggleCover(f); }, "cov-m-" + m.id));
  }
  /* The bolt of a covered modification would name the flight as its procedure does. */
  function boltBox(m) {
    return hidMod(m) ? h("p", { class: "bolt-box" }, bar(), " Covered with the rest.") : h("p", { class: "bolt-box" }, modBolt(m));
  }
  /* The person's own words, or a black bar. Never anything but text nodes. */
  function subjectNode(f, o) {
    o = o || {};
    var w = h("span", { class: "subj" });
    if (!f.words) { w.appendChild(h("span", { class: "none" }, o.fallback || "NOT STATED")); return w; }   /* nothing was typed: nothing to cover */
    var hid = isCovered(f);
    if (hid) w.appendChild(bar(Array.from(f.words).length + 2));
    else add(w, ["\"", h("bdi", null, f.words), "\""]);
    if (o.toggle) w.appendChild(mini(hid ? "show" : "cover", hid ? "Show the subject" : "Cover the subject", function () { toggleCover(f); }, "cov-" + f.id));
    return w;
  }
  /* The category row. When no words were typed, the cover switch sits here, on the row it covers. */
  function categoryNode(f, o) {
    o = o || {};
    var hid = isCovered(f);
    var w = h("span", { class: "subj" }, hid ? bar(12) : category(f));
    if (o.toggle && !f.words) w.appendChild(mini(hid ? "show" : "cover", hid ? "Show the category" : "Cover the category", function () { toggleCover(f); }, "cov-" + f.id));
    return w;
  }
  /* How a flight is named in lists: its words, else its category; a bar when covered. */
  function flightName(f, o) {
    o = o || {};
    var w = h("span", { class: "subj" }), hid = isCovered(f);
    if (hid) w.appendChild(bar(f.words ? Array.from(f.words).length + 2 : 12));
    else if (f.words) add(w, ["\"", h("bdi", null, f.words), "\""]);
    else w.appendChild(document.createTextNode(category(f)));
    if (o.toggle) w.appendChild(mini(hid ? "show" : "cover", hid ? "Show the subject" : "Cover the subject", function () { toggleCover(f); }, "cov-" + f.id));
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
    var out = [], name = view.name, st;
    if (notice) { out.push(h("p", { class: "note-line", role: "status" }, notice)); notice = ""; }
    if (!storageOK && isHome(name)) {
      /* said once on the cover and once on the log, and it stays while that form is on show */
      if (!toldAt[name]) toldAt[name] = visitNo;
      if (toldAt[name] === visitNo) {
        st = h("span", { class: "status", role: "status" }, "");
        out.push(h("p", { class: "note-line keeps-nothing" }, "This browser keeps nothing. The file lasts until this tab is closed. ",
          hasFile() ? lnk("Copy the file link", function () { copyLink(st); }) : "Copy the file link, on the form Keep your file,",
          " keeps it. ", st));
      }
    }
    return out;
  }
  /* The link is built when it is asked for and at no other time. */
  function copyLink(status, done) {
    return copyText(fileLink()).then(function (ok) {
      if (ok) noteBackup("link");
      if (status) status.textContent = ok ? "Copied. Paste it somewhere it will still be in June." : "Copying is not available here. Keep your file shows the link in the address bar: it can be copied from there.";
      if (ok && done) done();
    });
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
    try { job = Promise.resolve(b.reportImage(S, r.id, { redact: !!redact, form: r.kind === "preflight" ? FORM.pre : FORM.report, address: pageAddress() })); }
    catch (e) { job = Promise.reject(e); }
    return job.then(function (blob) {
      if (!blob) throw new Error("no image");
      return saveBlob(blob, "bureau-report-" + r.no + ".png");
    }).then(function (how) { if (how && how !== "cancelled") noteBackup("image"); status.textContent = savedLine(how, "The image"); },
      function () { status.textContent = "The image could not be drawn on this phone."; });
  }
  function latestReport() { return lastReportFor(null, ["wreck", "crash"]) || lastReportFor(null); }
  function fileLink() { var enc = encoded(); return String(window.location.href).split("#")[0] + (enc ? "#f=" + enc : ""); }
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
      if (isGone(f.created)) { other = { file: f, why: "gone" }; toHome(); return; }
      swapIn(f, "File opened from its link, as it stood on " + fmtLow(f.updated) + ".");
      toHome();
    }
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); submit(); } });
    var box = h("div", { class: "paste" },
      para("If this phone has forgotten the file, nothing that was installed is lost. Only the paperwork.", "paste-lead"),
      h("div", { class: "field" },
        h("label", { "for": "paste", class: "field-label" }, "Paste the whole link, or the code after f= on its own."),
        input),
      msg,
      btn("Open the file", submit));
    box.hidden = !open;
    var link = lnk("Had a file here? Open it from its link", function () {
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
      para("Tell it which resolution failed. It finds what got in the way (never you) and gives one small thing to change at home or on the phone, once. Two minutes, no account.", "plain cover-plain"),
      h("dl", { class: "rules" },
        h("div", null, h("dt", null, "Rule 1"), h("dd", null, "The pilot is never the cause.")),
        h("div", null, h("dt", null, "Rule 2"), h("dd", null, "\"Try harder\" is not a legal recommendation."))),
      btn("Open an investigation", function () { go("q-area", { d: newDraft("wreck") }); }, "pri"),
      para("Start with a resolution that already failed", "plain under-plain"),
      lnk("Nothing has gone down yet. I am about to take off.", function () { go("q-area", { d: newDraft("takeoff") }); }, "wide"),
      para("Or: I am starting one now", "plain under-plain"),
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
      h("h2", { class: "q" }, title, h("span", { class: "plain" }, d.mode === "takeoff" ? "Which resolution are you starting?" : "Which resolution failed?")),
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
        h("div", { class: "field-foot" }, cover, count),
        para("Covered: a black bar hides its name, its orders and its changes on this screen until [show] is tapped.", "plain")),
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
      h("h2", { class: "q" }, "How long was it airborne?", h("span", { class: "plain" }, "How long did it last?")),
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
      h("h2", { class: "q" }, title, h("span", { class: "plain" }, /ground/.test(title) ? "What stopped it starting?" : "What got in the way?")),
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
      h("h2", { class: "q" }, "A contributing factor?", h("span", { class: "plain" }, "Did something else get in the way too?")),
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
      para(pre ? "Which resolution is this for?" : "Which resolution stopped, or slipped?", "plain under-q"),
      grid,
      pre ? btn("A new flight is taking off", function () { go("q-area", { d: newDraft("takeoff") }); }, "quiet")
        : btn(["A different one", h("span", { class: "plain" }, "One that is not on the log")], function () { go("q-area", { d: newDraft(downMode()) }); }, "quiet two-line")
    ]);
  };

  /* Before the finding of a tracked flight: one screen, one answer for each installed modification, or none at all. */
  SCREENS.precheck = function (p) {
    var r = report(p.r), f = r ? flight(r.flight) : null;
    if (!r || !f) return bounce(home());
    if (preDone[r.id] || r.mod) return bounce("report", { r: r.id, flow: true });
    var list = flightMods(f.id, "installed");
    if (!list.length) { preDone[r.id] = true; return bounce("report", { r: r.id, flow: true }); }
    if (!p.a) p.a = {};
    function pick(id, v) { return function () { p.a[id] = p.a[id] === v ? null : v; remember(); rerender(); }; }
    function done(skip) {
      if (!skip) list.forEach(function (m) {
        var v = p.a[m.id];
        if (v === "in place") confirmMod(m, r.date);
        else if (v === "drifted") driftMod(m, r.date);
        else if (v === UNNOTICED) unnoticeMod(m, r.date);
      });
      preDone[r.id] = true;
      go("report", { r: r.id, flow: true }, { typed: true });
    }
    var blocks = list.map(function (m) {
      var g = h("div", { class: "pchips", role: "radiogroup", "aria-label": modNo(m) });
      [["in place", "In place"], ["drifted", "Drifted"], [UNNOTICED, "In place, no longer noticed"]].forEach(function (o) {
        var on = p.a[m.id] === o[0];
        var b = h("button", { type: "button", class: "chip tog" + (on ? " on" : ""), role: "radio", "aria-checked": on ? "true" : "false", "data-fk": "pc-" + m.id + "-" + o[0].charAt(0) },
          h("span", { class: "box", "aria-hidden": "true" }), h("span", { class: "chip-text" }, h("span", { class: "lab" }, o[1])));
        b.addEventListener("click", pick(m.id, o[0]));
        g.appendChild(b);
      });
      return h("div", { class: "pre-mod" },
        h("p", { class: "pre-top" }, h("span", { class: "about-k" }, modNo(m)), " ", modTitleShown(m)),
        g);
    });
    return screen("precheck", FORM.report, [
      h("h2", { class: "q lead" }, "Before the finding: the modifications on this flight"),
      para("A modification is a change you made. Is each one still there?", "plain under-q"),
      blocks,
      para("Drifted: it got moved, or undone. No longer noticed: it is there, and you stopped seeing it.", "plain"),
      btn("Continue", function () { done(false); }, "pri"),
      btn("Skip", function () { done(true); }, "quiet"),
      para("Any answer is accepted. This is a check of the modifications, not of the pilot.", "hint")
    ], { row2: ["Investigation no. " + r.no, fmtFull(r.date)] });
  };

  /* "It was never mine": the flight is released only when the person says so, with one tap. */
  function releaseAsk(r, p) {
    var f = flight(r.flight);
    return screen("release", FORM.report, [
      h("h2", { class: "q lead" }, "Release this flight?"),
      para("It was someone else's idea, and you are letting it go.", "plain under-q"),
      h("p", { class: "about" }, h("span", { class: "about-k" }, flightNo(f)), " ", flightName(f)),
      para("Cause entered: " + causeOf(r.cause)[3].toLowerCase() + ". On that finding the Bureau orders no modification and releases the flight with honour. It leaves the list of flights for good.", "do"),
      stack(
        btn("Release it with honour", function () { release(r); transient = { typed: true }; rerender(); window.scrollTo(0, 0); }, "pri"),
        btn("Change the cause", function () { go("q-cause", { amend: r.id, flow: !!p.flow }); }, "quiet"))
    ], { row2: ["Investigation no. " + r.no, fmtFull(r.date)] });
  }

  /* ------------------------------------------------------------------ *
   * 2. The report
   * ------------------------------------------------------------------ */

  /* Earlier crash or wreck reports of the same flight. Another flight's history is not this one's. */
  function priorReports(r) {
    var out = [], i, x;
    for (i = 0; i < S.reports.length; i++) { x = S.reports[i]; if (x === r) break; if (x.kind !== "preflight" && x.flight === r.flight) out.push(x); }
    return out;
  }
  /* Earlier crash or wreck reports of the same flight with the same cause. installed: a modification against it was
   * actually put in place at some point; ordered: one was ordered and never installed; mod: one of this flight's that
   * is still there to take another bolt; same: the earlier report whose finding was this very one. */
  function repeatOf(r) {
    var i, x, hit = null, m = null, installed = false, ordered = false, same = null;
    for (i = 0; i < S.reports.length; i++) {
      x = S.reports[i];
      if (x === r) break;
      if (x.kind === "preflight" || x.flight !== r.flight) continue;
      if (x.cause === r.cause || x.cause2 === r.cause) {
        hit = x;
        if (x.cause === r.cause) same = x;
        var xm = x.mod && mod(x.mod);
        if (xm && xm.flight !== r.flight) xm = null;
        if (xm && valid(xm.installedAt)) installed = true;
        else if (xm) ordered = true;
        if (xm && (xm.status === "installed" || xm.status === "drifted")) m = xm;
      }
    }
    return hit ? { report: hit, mod: m, installed: installed, ordered: ordered && !installed, same: same } : null;
  }
  function orderCard(c, letter, fn, o) {
    o = o || {};
    var b = h("button", { type: "button", class: "order" },
      h("span", { class: "order-top" }, h("span", null, "ORDER " + letter), h("span", null, c.minutes ? c.minutes + " MIN" : "")),
      h("span", { class: "order-title" }, c.title),
      c.why ? h("span", { class: "order-why" }, c.why) : null,
      h("span", { class: "order-meta" }, kindTag(c.kind), c.needs ? h("span", { class: "needs" }, "Needs: " + c.needs) : null),
      h("span", { class: "order-open" }, "Open the order \u203a"));
    b.addEventListener("click", fn);
    if (!o.swap) return b;
    var sw = lnk("Does not fit: swap this one", o.swap, "small swap");
    sw.setAttribute("aria-label", "Order " + letter + " does not fit: swap this one");
    sw.setAttribute("data-fk", "swap-" + letter);
    return h("div", { class: "order-wrap" }, o.note ? para(o.note, "hand-note") : null, b, sw);
  }
  /* A button with its plain words under the Bureau's. */
  function handBtn(text, plain, fn, cls, attrs) {
    return btn(h("span", { class: "btn-in" }, text, h("span", { class: "plain" }, plain)), fn, cls, attrs);
  }

  SCREENS.report = function (p, t) {
    var r = report(p.r);
    if (!r) return bounce(home());
    var f = flight(r.flight) || { id: "f0", area: "any", res: null, words: "", covered: false };
    var c = causeOf(r.cause), pre = r.kind === "preflight", notmine = r.cause === "notmine" && !pre;
    var typed = !!t.typed && !reducedMotion();
    var m = r.mod ? mod(r.mod) : null;
    /* a tracked flight reported down: its installed modifications are checked once, before the finding is typed */
    if (r.kind === "crash" && p.flow && t.typed && !m && !notmine && !preDone[r.id] && !checksFor(r).length && flightMods(r.flight, "installed").length) return bounce("precheck", { r: r.id });
    /* "It was never mine" releases the flight, and asks for one tap before it does */
    if (notmine && flight(r.flight) && f.released !== r.id) return releaseAsk(r, p);
    var rows = h("div", { class: "rows" });
    var again = !pre && !notmine ? repeatOf(r) : null, checked = checksFor(r);

    var real = !!flight(r.flight);
    rows.appendChild(row("Subject", subjectNode(f, { toggle: real, fallback: "NOT STATED" })));
    rows.appendChild(real && (isCovered(f) || !f.words) ? row("Category", categoryNode(f, { toggle: true })) : row("Category", category(f)));
    if (pre) rows.appendChild(row("Take-off", fmtFull(f.started)));
    else { var a = find(AIR, r.airborne); rows.appendChild(row("Airborne", a ? a[2] : airLine(r.airborne))); }
    rows.appendChild(row(pre ? "Likeliest cause" : "Probable cause", c[3], { cls: "cause" }));
    rows.appendChild(P(para(pre ? "What is most likely to get in the way" : "What got in the way", "plain row-plain")));
    if (!notmine) {
      var c2 = r.cause2 ? causeOf(r.cause2) : null;
      var fv = h("span", null, c2 ? c2[3] + " " : null,
        m ? (c2 ? null : "NONE ENTERED") : mini(c2 ? "change" : "add one", c2 ? "Change the contributing factor" : "Add a contributing factor", function () { go("q-factor", { r: r.id, flow: p.flow }); }, "factor"));
      rows.appendChild(row("Contributing factor", fv, { cls: c2 ? "" : "quiet" }));
    }
    rows.appendChild(row("Pilot error", h("span", { class: "pilot" }, stamp("NOT ACCEPTED", "", "ink", "md")), { cls: "pilot-row" }));
    rows.appendChild(T("p", { class: "pilot-line" }, pre ? "Will not be accepted as a finding by this Bureau." : "Not accepted as a finding by this Bureau."));
    rows.appendChild(P(para(pre ? "Will it be your fault? No." : "Was it your fault? No.", "plain row-plain")));
    if (!pre) {
      var prior = priorReports(r).slice(-3);
      if (prior.length) rows.appendChild(row("Prior findings", prior.map(function (x) { return causeOf(x.cause)[3] + " (" + x.no + ")"; }).join(", ")));
      /* the check made before this finding: one line for each modification that was answered for */
      checked.forEach(function (x) { rows.appendChild(row(modNo(x.m), PRE_WORDS[x.result], { cls: "check" })); });
    }

    var sheet = h("div", { class: "sheet" }, rows);
    if (!pre) {
      sheet.appendChild(label("Finding", true));
      sheet.appendChild(T("p", { class: "finding" }, again && again.same ? "Same finding as report " + again.same.no + ". It is still not pilot error." : c[4]));
      if (notmine) sheet.appendChild(T("p", { class: "finding strong" }, "NO MODIFICATION ORDERED."));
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
    if (!pre && !notmine) {
      /* what the check found: a drifted one can be put back with one more bolt, and that is then this report's order */
      flightMods(r.flight, "drifted").slice(0, 3).forEach(function (x) {
        var box = h("div", { class: "drift" }, h("p", null, h("b", null, modNo(x) + ": DRIFTED."), " ", hidMod(x) ? bar() : modTitle(x)));
        if (!m) box.appendChild(btn("Re-install " + modNo(x) + " with one more bolt", function () { go("bolt", { id: x.id, r: r.id, then: p.flow ? thenFor(r) : null }); }, "ruled"));
        sheet.appendChild(P(box));
      });
      checked.forEach(function (x) {
        if (x.result === UNNOTICED && x.m.status === "installed") sheet.appendChild(P(h("p", { class: "drift quiet" }, h("b", null, modNo(x.m) + ": IN PLACE, NO LONGER NOTICED."), " It stays installed and is marked for replacement. Its order will not be dealt again.")));
      });
    }
    if (notmine) {
      sheet.appendChild(P(h("div", { class: "stamp-bay" }, stamp("RELEASED WITH HONOUR", fmtShort(r.date), "ink", "lg"))));
    } else if (!m) {
      sheet.appendChild(label(pre ? "Order" : "Recommendation", true));
      sheet.appendChild(P(para("Pick one. Do it once.", "plain")));
      sheet.appendChild(T("p", { class: "finding" }, pre
        ? "The Bureau accepts January energy in one form only: installed modifications. It orders one, before take-off. Choose one."
        : "The Bureau may not recommend effort. It orders one modification to the airframe. Choose one."));
    }
    /* the care line, in body ink, once: under the recommendation, or under the finding when nothing is left to choose */
    var care = careLine(f);
    if (care) sheet.appendChild(P(care));

    /* everything below appears when the typing is done */
    var after = h("div", { class: "after" });
    var flowThen = p.flow ? thenFor(r) : null;
    if (notmine) {
      if (p.flow) after.appendChild(btn("Continue", function () { cont(thenFor(r)); }, "pri"));
      else after.appendChild(btn("Back to the log", function () { go(home()); }, "pri"));
    } else if (m) {
      after.appendChild(label(r.bolt ? "One more bolt ordered" : "Modification ordered"));
      var mb = h("button", { type: "button", class: "modrow" },
        h("span", { class: "modrow-top" }, h("span", null, modNo(m)), kindTag(modKind(m))),
        h("span", { class: "modrow-title" }, hidMod(m) ? bar() : modTitle(m)),
        h("span", { class: "modrow-foot" }, modStamp(m, "sm"), h("span", { class: "open" }, "Open the order")));
      mb.addEventListener("click", function () { go("mod", { id: m.id, then: flowThen }); });
      after.appendChild(mb);
      if (p.flow) after.appendChild(btn("Continue", function () { cont(flowThen); }, "pri"));
    } else {
      var hand = currentHand(r);
      var af = S.airframe;
      var hands = handsOf(r), at = handAt(r, hands), last = hands.length - 1;
      var told = function (text, i) { transient = { note: text, at: i }; say(text); rerender(); };
      var flip = function (key) {
        return function () {
          var was = (r.hand || []).slice(), now, n;
          af[key] = !af[key]; r.out = false; dealHand(r, false); save();
          now = r.hand || [];
          n = Math.max(now.filter(function (id) { return !has(was, id); }).length, was.filter(function (id) { return !has(now, id); }).length);
          told(!now.length ? "" : n ? plural(n, "order", "orders") + " replaced." : now.length === 3 ? "These three already fit." : "These already fit.");
        };
      };
      var own = function () { go("own", { r: r.id, flow: p.flow }); };
      /* another hand was put on show: it is drawn above the button that asked for it, so the page moves up to it */
      var turned = function () {
        save(); rerender();
        var top = app.querySelector(".s-report .airframe");
        if (top) window.scrollTo(0, Math.max(0, top.getBoundingClientRect().top + window.scrollY - 10));
      };
      var rp = repeatOf(r), drifted = Array.isArray(r.drifted) ? r.drifted : [];
      /* modifications found drifted before this report: putting one back is the first order offered */
      drifted.forEach(function (id) {
        var dm = mod(id);
        if (!dm || dm.status === "retired" || dm.status === "ordered") return;
        after.appendChild(btn("Re-install " + modNo(dm) + " with one more bolt", function () { go("bolt", { id: dm.id, r: r.id, then: flowThen }); }, "ruled"));
      });
      if (real && isCovered(f)) {
        /* a covered flight: the orders would name it, so they wait behind one tap */
        after.appendChild(h("div", { class: "hand-covered" },
          h("p", null, bar(), " The orders are covered, like the subject."),
          handBtn("Show the orders", "Uncovers this flight until the page is closed", function () { toggleCover(f); }, null, { "data-fk": "cov-hand" })));
      } else {
        after.appendChild(h("div", { class: "airframe", role: "group", "aria-label": "Fit the orders to this airframe" },
          h("p", { class: "airframe-label" }, "Fit the orders to this airframe", h("span", { class: "plain" }, "Tick what is true for you")),
          h("div", { class: "airframe-row" },
            toggle("Shared home", af.shared, flip("shared"), "af-shared"),
            toggle("No regular weeks", af.irregular, flip("irregular"), "af-irregular"),
            toggle("Nobody to ask", af.solo, flip("solo"), "af-solo"))));
        if (t.note && t.at == null) after.appendChild(para(t.note, "hand-note"));
        var handBox = h("div", { class: "hand" });
        hand.forEach(function (card, i) {
          handBox.appendChild(orderCard(card, "ABC".charAt(i), function () { go("card", { r: r.id, c: card.id, flow: p.flow }); }, {
            swap: function () {
              if (swapOne(r, card.id)) { save(); told("Order " + "ABC".charAt(i) + " replaced.", i); }
              else told("The Bureau has no further standard orders for this. Order " + "ABC".charAt(i) + " stays.", i);
            },
            note: t.note && t.at === i ? t.note : ""
          }));
        });
        after.appendChild(handBox);
        if (rp && rp.mod && !has(drifted, rp.mod.id)) after.appendChild(btn("Add one more bolt to " + modNo(rp.mod), function () { go("bolt", { id: rp.mod.id, r: r.id, then: flowThen }); }, "ruled"));
        if (at >= last && (r.out || !hand.length)) {
          after.appendChild(para("The Bureau has no further standard orders for this.", "note-line"));
          after.appendChild(stack(
            last > 0 ? btn("See the earlier ones again", function () { showHand(r, 0); turned(); }, null, { "data-fk": "deal" }) : null,
            btn("Write my own", own)));
        } else {
          var more = handBtn("Deal three others", "Show three different ones", function () {
            if (at < last) showHand(r, at + 1); else dealHand(r, true);
            turned();
          }, null, { "data-fk": "deal" });
          var prev = at > 0 ? handBtn("The previous three", "Go back one", function () { showHand(r, at - 1); turned(); }, null, { "data-fk": "prev" }) : null;
          after.appendChild(prev ? h("div", { class: "pair" }, more, prev) : more);
          after.appendChild(btn("Write my own", own, "quiet"));
        }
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
  function sheetBody(o) {
    /* o: { title, kind, minutes, needs, steps, message, bolt } and, when the caller has them, { card, flight, find } */
    var out = [], s = sheetOf(o);
    if (isCovered(s.flight)) {
      out.push(h("h2", { class: "mod-title", "data-focus": true }, bar(), mini("show", "Show what is covered", function () { toggleCover(s.flight); }, "cov-sheet")));
      out.push(para("Covered, like the subject. [show] uncovers this flight until the page is closed.", "plain"));
    } else out.push(h("h2", { class: "mod-title", "data-focus": true }, o.title));
    out.push(h("p", { class: "mod-kind" }, kindTag(o.kind), o.minutes ? h("span", { class: "mins" }, o.minutes + " MIN") : null));
    out.push(para(kindOf(o.kind)[1], "gloss"));
    return out;
  }
  function sheetSteps(o) {
    var out = [], s = sheetOf(o), find = o.find || (s.card && s.card.find) || "";
    if (isCovered(s.flight)) {
      /* the procedure, what it needs and its bolt would all name the flight */
      if ((o.steps && o.steps.length) || o.needs || o.message || o.bolt) out.push(label("Procedure"), h("p", { class: "needs-line" }, bar(), " Covered with the rest."));
      return out;
    }
    if (o.steps && o.steps.length) {
      out.push(label("Procedure"));
      out.push(h("ol", { class: "steps" }, o.steps.map(function (s) { return h("li", null, h("span", null, s)); })));
      if (find) out.push(h("p", { class: "find-line" }, "Menus differ between phones and apps. If this one is not where the steps say, use the search box in the settings and type: ", h("b", null, find)));
    }
    if (o.needs) out.push(h("p", { class: "needs-line" }, h("span", { class: "tagk" }, "Needs"), " " + o.needs));
    if (o.message) out.push(messageBox(o.message));
    if (o.bolt) out.push(h("p", { class: "bolt-line" }, h("span", { class: "tagk" }, "To stop it drifting"), " " + o.bolt));
    return out;
  }
  /* What a sheet is about when its caller did not say: the modification or the card on show. */
  function sheetOf(o) {
    var vp = view.p || {}, m = view.name === "mod" ? mod(vp.id) : null, r = view.name === "card" ? report(vp.r) : null;
    var c = o.card || (m ? modCard(m) : null) || (view.name === "card" ? cardById(vp.c) : null);
    var f = o.flight || (m && m.flight ? flight(m.flight) : null) || (r ? flight(r.flight) : null);
    return { card: c || null, flight: f || null };
  }
  /* The care line for the stop area, in body ink; for drinking, the sourced warning and a way straight to its source.
   * Returns null for any other flight. On a covered flight the warning is worded without naming what was covered. */
  function careLine(f) {
    if (!f || f.area !== "stop") return null;
    var box = h("div", { class: "care" }, h("p", null, STOP_LINE)), s = f.res === "alcohol" ? source("S3") : null, host = "";
    if (s) {
      var ref = h("button", { type: "button", class: "fn-ref", "aria-label": "Source 3" }, "[3]");
      ref.addEventListener("click", function () { go("sources", { at: "S3" }); });
      try { host = new URL(s.url).hostname.replace(/^www\./, ""); } catch (e) { host = ""; }
      box.appendChild(h("p", { class: "care-src" },
        (isCovered(f) ? "The NHS states that stopping suddenly can be very dangerous for a person who is dependent. Where withdrawal symptoms appear, it advises getting medical help before trying to stop." : s.line) + " ", ref,
        host ? h("a", { class: "care-link", href: s.url, target: "_blank", rel: "noopener noreferrer" }, "Open the source (" + host + ")") : null));
    }
    return box;
  }

  /* A card that has been dealt and not yet ordered. */
  SCREENS.card = function (p) {
    var r = report(p.r), c = cardById(p.c);
    if (!r || !c) return bounce(home());
    if (r.mod && mod(r.mod)) return bounce("mod", { id: r.mod, then: p.flow ? thenFor(r) : null });
    var then = p.flow ? thenFor(r) : null;
    var o = { title: c.title, kind: c.kind, minutes: c.minutes, needs: c.needs, steps: c.steps || [], message: c.message, bolt: c.bolt, find: c.find, card: c, flight: flight(r.flight) };
    /* the same plain words as on the order once it is on file */
    var hc = holdControl({ label: "Hold to stamp: INSTALLED", onDone: function () { var m = makeMod(r, c.id, null); installMod(m); go("mod", { id: m.id, then: then, flow: !!p.flow }, { fresh: true }); } });
    hc.insertBefore(para("Press and hold when it is really done", "plain"), hc.lastChild);
    return screen("card", FORM.mod, [
      nav("Back to the three", function () { go("report", { r: r.id, flow: p.flow }); }, "NOT YET ORDERED"),
      sheetBody(o),
      h("div", { class: "rows" }, row("Ordered in answer to", causeOf(r.cause)[3]), row("Report", "NO. " + r.no)),
      sheetSteps(o),
      careLine(o.flight),
      h("div", { class: "act" },
        para("Do it now. Stamp it when it is physically done.", "do"),
        hc,
        stack(
          choice("Leave it as ORDERED", "I will do it later", function () { makeMod(r, c.id, null); save(); if (p.flow) cont(then); else go(home()); }),
          btn("Back to the three", function () { go("report", { r: r.id, flow: p.flow }); }, "quiet")))
    ], { row2: ["Modification order", "Report " + r.no] });
  };

  SCREENS.mod = function (p, t) {
    var m = mod(p.id);
    if (!m) return bounce(home());
    var c = modCard(m), r = m.report ? report(m.report) : null, k = modKind(m), kids = [];
    var o = {
      title: modTitle(m), kind: k, minutes: c ? c.minutes : 0, needs: c ? c.needs : "", steps: modSteps(m),
      message: c ? c.message : "", bolt: m.custom ? "" : modBolt(m)
    };
    var inFlow = !!p.then, placed = placardAt(m);
    function toPlacard() { go("placard", { m: m.id, then: { n: "mod", p: { id: m.id, then: p.then || null } } }); }
    if (!inFlow) kids.push(nav("Airframe log", function () { go(home()); }));
    kids.push(para("A modification is a change you made.", "plain mod-plain"));
    kids.push(sheetBody(o));
    kids.push(h("div", { class: "stamp-bay", "aria-live": t.fresh ? "polite" : null }, modStamp(m, "lg", !!t.fresh && !reducedMotion())));
    if (t.fresh && m.status === "installed") {
      kids.push(para(m.custom ? "Recorded." : "It needs nothing from this page.", "keeps"));
      kids.push(btn(inFlow ? "Continue" : "Back to the log", function () { cont(p.then); }, "pri"));
      if (!inFlow && !placed) kids.push(lnk("Put a placard on it (optional, thirty seconds)", toPlacard, "wide"));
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
    if (placed) rows.appendChild(row("Placarded", fmtFull(placed)));
    if (m.status === "installed" && unnoticed(m)) rows.appendChild(row("Last check", "IN PLACE, NO LONGER NOTICED"));
    kids.push(rows);
    if (!c && !m.custom) kids.push(para("The standard sheet for this order is not in this copy of the deck. The modification itself is unaffected.", "hint"));
    kids.push(sheetSteps(o));
    kids.push(careLine(m.flight ? flight(m.flight) : null));

    var act = h("div", { class: "act" });
    if (m.status === "ordered") {
      act.appendChild(para("ORDERED " + fmtShort(m.orderedAt) + ". Orders do not expire.", "hint"));
      act.appendChild(para("Stamp it when it is physically done.", "do"));
      var hc = holdControl({ label: "Hold to stamp: INSTALLED", onDone: function () { installMod(m); go("mod", { id: m.id, then: p.then }, { fresh: true }); } });
      hc.insertBefore(para("Press and hold when it is really done", "plain"), hc.lastChild);
      act.appendChild(hc);
      var s = stack();
      if (inFlow) s.appendChild(choice("Leave it as ORDERED", "I will do it later", function () { cont(p.then); }));
      s.appendChild(twoTap("Withdraw the order", "Tap again to withdraw it", function () { withdraw(m); if (inFlow && r) go("report", { r: r.id, flow: true }); else go(home()); }, "btn quiet"));
      act.appendChild(s);
    } else if (m.status === "installed" && !t.fresh) {
      act.appendChild(label("If it is no longer so"));
      act.appendChild(stack(
        btn(k === "runs" ? "It was undone" : "It drifted", function () { driftMod(m); rerender(); window.scrollTo(0, 0); }),
        unnoticed(m) ? null : btn("In place, no longer noticed", function () { unnoticeMod(m); rerender(); window.scrollTo(0, 0); }),
        btn("Retire it", function () { retireMod(m); rerender(); window.scrollTo(0, 0); }, "quiet")));
      if (!placed) act.appendChild(lnk("Put a placard on it (optional, thirty seconds)", toPlacard, "wide"));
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
      h("p", { class: "about" }, h("span", { class: "about-k" }, modNo(m)), " ", modTitleShown(m)),
      para(r ? "Check it is as it was installed. Then add one more bolt:" : "Put it back as it was. Then add one more bolt:", "do"),
      boltBox(m),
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
    var t = String(s).toLowerCase().replace(/[\u2018\u2019\u02bc]/g, "'").replace(/\s+/g, " ").trim();
    if (tooThin(t)) return true;
    return /^(i will|i'll|i promise|try|remember|stop being|be more|be less|be better)\b/.test(t) ||
      /(every day|every evening|every morning|every week|times a week|per week|minutes a day|more often|less often|discipline|motivat|harder|lazy)/.test(t);
  }
  /* Too little to be a thing and a place: under eight characters, or no letter in it. */
  function tooThin(s) {
    var t = String(s).replace(/\s+/g, " ").trim();
    return t.length < 8 || !(t.toLowerCase() !== t.toUpperCase() || /[^\u0000-\u007f]/.test(t));
  }
  /* The stop area: nothing about pouring away, amounts or stopping at once is ever ordered. */
  function cannotOrder(s) {
    return /(pour|drain|sink|cold turkey|never again|units|glasses a|per day|per week)/.test(String(s).toLowerCase().replace(/\s+/g, " "));
  }

  SCREENS.own = function (p) {
    var r = p.r ? report(p.r) : null;
    if (p.r && (!r || r.mod)) return bounce(r ? "report" : home(), r ? { r: r.id } : {});
    var f = r ? flight(r.flight) : null, stop = !!f && f.area === "stop";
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
      if (withOverride) msg.appendChild(lnk("It is a thing and a place", function () { overridden = true; tell("Accepted as a thing and a place. The kind and the three conditions still apply: then Order it."); }, "small"));
    }
    function submit() {
      var title = clip(input.value, 80);
      if (!title) { tell("The order needs a name: a thing and a place."); input.focus(); return; }
      if (stop && cannotOrder(title)) { tell("The Bureau cannot order that. It moves things; it does not set amounts or dates."); return; }
      if (isPromise(title) && !overridden) { tell(tooThin(title) ? "That does not name a thing and a place yet. The Bureau needs both." : "That is a promise. The Bureau cannot install promises. Name a thing and a place.", true); return; }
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
      h("h2", { class: "q" }, "Write my own", h("span", { class: "plain" }, "One thing, moved to one place, once")),
      careLine(f),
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

  /* The take-off question is now one line of the ending screen. Entries left in history by an earlier visit land there. */
  SCREENS.takeoff = function (p) {
    return report(p.r) ? bounce("ending", { r: p.r }) : bounce(home());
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
      h("h2", { class: "q" + (p.flow ? " lead" : "") }, "What is most likely to bring it down?"),
      para("What will probably get in the way? One tap.", "plain under-q"),
      h("p", { class: "about" }, h("span", { class: "about-k" }, flightNo(f)), " ", flightName(f)),
      para("The Bureau accepts January energy in one form only: installed modifications. It orders one against the likeliest cause.", "do"),
      grid,
      careLine(f),
      p.flow ? lnk("No order now. Cleared for take-off.", function () { afterCleared(f); }, "wide") : lnk("A different flight is taking off", function () { go("q-area", { d: newDraft("takeoff") }); }, "wide")
    ], { row2: ["Pre-flight", flightNo(f)] });
  };

  /* A pre-flight order ends on the ending screen too. Entries left in history by an earlier visit land there. */
  SCREENS["preflight-after"] = function (p) {
    return report(p.r) ? bounce("ending", { r: p.r }) : bounce(home());
  };

  /* A button with its plain words under it. */
  function choice(text, plain, fn, cls) {
    return btn([h("span", { class: "choice-lab" }, text), h("span", { class: "plain" }, plain)], fn, "two-line" + (cls ? " " + cls : ""));
  }
  /* The same, asking for a second tap before it acts. */
  function choiceTwice(text, plain, again, fn, cls) {
    var armed = false, lab = h("span", { class: "choice-lab" }, text);
    var b = btn([lab, h("span", { class: "plain" }, plain)], function () {
      if (!armed) { armed = true; lab.textContent = again; say(again); } else fn();
    }, "two-line" + (cls ? " " + cls : ""));
    b.addEventListener("blur", function () { if (armed) { armed = false; lab.textContent = text; } });
    return b;
  }
  /* The calendar file, made from an ending. The same file as on the Keep-your-file screen. */
  function addCalendar(status) {
    var b = BF(), text = "", blob;
    try { if (b && typeof b.ics === "function") text = b.ics(S, window.location.origin + window.location.pathname); } catch (e) { text = ""; }
    if (typeof text !== "string" || !text) { status.textContent = "The calendar file is not available on this copy of the page."; return; }
    try { blob = new Blob([text], { type: "text/calendar;charset=utf-8" }); } catch (e2) { status.textContent = "The calendar file could not be made on this phone."; return; }
    saveBlob(blob, "bureau-inspections.ics").then(function (how) {
      if (how === "cancelled") { status.textContent = ""; return; }
      if (how) { noteBackup("calendar"); if (S && !S.calendarAdded) { S.calendarAdded = true; soft(); } status.textContent = "Done. Open the file to add the dates. " + calendarLine(); }
      else status.textContent = "The calendar file could not be saved on this phone.";
    });
  }
  /* The optional lines under an ending. Nothing in them is owed; each is one tap. back: where the placard returns to;
   * more: also offer another pre-flight order (the first ending only, never the closing screen of a crash). */
  function optional(f, m, back, more) {
    var out = [label("Before this page is shut (optional)")], b = BF();
    var pm = m && m.status === "installed" ? m : (f ? flightMods(f.id, "installed").pop() : null) || null;
    var calStatus = h("p", { class: "status", role: "status" }, "");
    if (pm) {
      out.push(placardAt(pm) ? para("PLACARDED " + fmtShort(placardAt(pm)) + ": " + modNo(pm) + ".", "placarded")
        : btn("Put a placard on it", function () { go("placard", { m: pm.id, then: back }); }));
    }
    if (inPlace().length && b && typeof b.ics === "function") out.push(btn("Add inspection dates to the calendar", function () { addCalendar(calStatus); }), calStatus);
    out.push(btn("Keep the file", function () { go("keep"); }));
    out.push(btn("Back to the log", function () { go(home()); }, "quiet"));
    if (more && f && f.status === "airborne") out.push(lnk("Install another modification (against a different cause)", function () { go("preflight", { f: f.id }); }, "wide small"));
    return h("div", { class: "optional" }, out);
  }

  /* ------------------------------------------------------------------ *
   * The ending: one screen after the first investigation or a pre-flight order
   * ------------------------------------------------------------------ */

  SCREENS.ending = function (p) {
    var r = p.r ? report(p.r) : null, f = flight(p.f || (r && r.flight));
    if (!hasFile() || !f) return bounce(home());
    var m = r && r.mod ? mod(r.mod) : null, pre = !r || r.kind === "preflight";
    var released = !!(r && f.released === r.id);
    var onFile = released ? "The flight is released with honour. No modification was ordered."
      : m && m.status === "installed" ? modNo(m) + " is on the airframe."
        : m && m.status === "ordered" ? modNo(m) + " is on file as ORDERED, not yet installed. Orders do not expire."
          : m ? modNo(m) + " is on file as " + m.status.toUpperCase() + "."
            : r ? "Report " + r.no + " is on file. No modification was ordered." : flightNo(f) + " is on file. No modification was ordered.";
    /* the one question: only for an investigation of a flight that is still on the ground */
    var asked = !pre && !released, answered = asked && !!r.disposition && !p.ask, block = null;
    if (asked && !r.disposition && f.status !== "down") asked = false;
    function answer(d) {
      var now = Date.now();
      if (r.disposition === "asis" && d !== "asis") f.started = null;
      r.disposition = d;
      if (d === "asis") { f.status = "airborne"; f.started = now; f.downAt = null; f.resumedAt = null; f.grounded = null; f.landedAt = null; f.never = false; }
      else if (d === "landed") { f.status = "landed"; f.landedAt = now; f.grounded = null; }
      else { f.status = "down"; f.grounded = now; f.landedAt = null; }
      p.ask = false;
      save(); remember(); rerender();
    }
    if (asked && answered) {
      block = h("section", { class: "end-q", "aria-label": "Recorded" },
        h("p", { class: "note-line", role: "status" }, r.disposition === "asis" ? "Recorded: back in the air from " + fmtShort(f.started) + "."
          : r.disposition === "landed" ? "Recorded: landed with honour, " + fmtShort(f.landedAt) + "."
            : "Recorded: not decided. It stays on the ground, and nothing is waiting for an answer."),
        lnk("Change this answer", function () { p.ask = true; remember(); rerender(); }, "small"));
    } else if (asked) {
      block = h("section", { class: "end-q", "aria-label": "One question" },
        h("h3", { class: "ask" }, "Is this one going back in the air this year?"),
        para("Are you going to try it again?", "plain"),
        h("div", { class: "trio" },
          btn("Yes", function () { answer("asis"); }, null, { "data-fk": "end-yes" }),
          btn("Not this one", function () { answer("landed"); }, null, { "data-fk": "end-no" }),
          btn("Not decided", function () { answer("ground"); }, null, { "data-fk": "end-open" })),
        para("One tap. No further questions.", "hint"));
    } else if (f.status === "airborne") {
      block = para(flightNo(f) + " took off " + fmtLow(valid(f.resumedAt) ? f.resumedAt : f.started) + ".", "note-line");
    }
    return screen("ending", FORM.takeoff, [
      h("h2", { class: "q end-title" }, "File closed for today"),
      para("That is all. You can close this page.", "plain under-q"),
      para(onFile + " Nothing else is owed.", "do owed"),
      m && m.status === "installed" ? para(modNo(m) + " is the modification: the change you made.", "plain") : null,
      block,
      optional(f, m, { n: "ending", p: { r: r ? r.id : null, f: f.id } }, true)
    ], { row2: [r ? (pre ? "Pre-flight order no. " : "Investigation no. ") + r.no : flightNo(f), fmtFull(Date.now())] });
  };

  /* ------------------------------------------------------------------ *
   * I. The placard (it replaced the crash card)
   * ------------------------------------------------------------------ */

  SCREENS.placard = function (p) {
    if (!hasFile()) return bounce("cover");
    var m = (p.m && mod(p.m)) || inPlace().pop() || null, on = placardAt(m);
    function next() { if (p.then) cont(p.then); else if (m) go("mod", { id: m.id }); else go(home()); }
    return screen("placard", FORM.crashcard, [
      p.then ? null : nav("Airframe log", function () { go(home()); }),
      h("h2", { class: "q lead" }, "Placard"),
      para("Optional, thirty seconds", "plain under-q"),
      para("Aircraft parts carry their paperwork on them.", "do"),
      para("On a strip of tape or paper, by hand:"),
      h("p", { class: "placard-words" }, "The Sofa Did It"),
      para("Stick it on the modification, or where this one usually goes down."),
      para("To find this page again: type \u201csofa\u201d into the browser's address bar. Browsers remember pages by name.", "find-again"),
      on ? h("p", { class: "about for-mod" }, h("span", { class: "about-k" }, modNo(m)), " PLACARDED " + fmtShort(on) + ".") : null,
      on || !m ? btn("Back", next, "pri")
        : h("div", { class: "pair" },
          btn("It is on", function () { placardMod(m); next(); }, "pri"),
          btn("Not now", next)),
      para("The Bureau sends no reminders. The placard and the calendar dates are the only things that will be there.", "hint")
    ], { row2: ["Placard", m ? modNo(m) : "No modification"] });
  };
  /* Entries and links made for the crash card open the placard. A file that still holds a crash card keeps it as an
   * ordinary modification of the person's own: its title is theirs to read, and nothing prints a slip any more. */
  SCREENS.crashcard = function (p) { return bounce("placard", { then: p.then || null }); };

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
        if (how) { noteBackup("calendar"); if (S && !S.calendarAdded) { S.calendarAdded = true; soft(); } calStatus.textContent = "Done. Open the file to add the dates."; }
        else calStatus.textContent = "The calendar file could not be saved on this phone.";
      });
    }
    /* the link copied earlier no longer holds everything: said plainly, once, where the link is offered */
    var staleAt = staleLinkAt(), staleBox = null;
    if (staleAt) {
      staleBox = h("div", { class: "stale-link" },
        para("The link saved on " + fmtLow(staleAt) + " does not include what happened since."),
        btn("Copy the current link", function () { copyLink(linkStatus, function () { staleBox.hidden = true; }); }));
    }
    var spare = readSpare();
    var sec = screen("keep", FORM.keep, [
      p.first ? null : nav("Airframe log", function () { go(home()); }),
      h("h2", { class: "q" }, "Keep your file"),
      para("The file is paperwork. If the phone loses it, the modifications are still wherever they were put. Three ways to keep the paperwork:", "do"),
      h("ol", { class: "ways" },
        h("li", null,
          h("p", { class: "way-head" }, "Put it on the home screen."),
          h("p", { class: "plain" }, "While this screen is open, the address above carries the file, so a home-screen icon or bookmark made now carries it too."),
          h("p", { class: "hint" }, "iPhone: Share, then Add to Home Screen."),
          h("p", { class: "hint" }, "Android: menu, then Add to Home screen or Install app."),
          h("p", { class: "hint" }, "If the icon ever opens empty, the copied link (next) restores the file: open it, or paste it on the cover.")),
        h("li", null,
          btn("Copy the file link", function () { copyLink(linkStatus, function () { if (staleBox) staleBox.hidden = true; }); }),
          h("p", { class: "hint" }, "The link contains the whole file. Keep it like a key: a note to self is enough."),
          staleBox,
          linkStatus),
        h("li", null,
          r && canImage("reportImage") ? [btn("Save the report as an image", function () {
            saveReportImage(r, red.input.checked, imgStatus);   /* a saved image is noted there */
          }), red, imgStatus]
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
    /* while this form is open the address carries the file as it stands; every way of leaving makes it bare again */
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
      h("span", { class: "modrow-title" }, hidMod(m) ? bar() : modTitle(m)),
      h("span", { class: "modrow-foot" }, modStamp(m, "sm"), h("span", { class: "open" }, "Open")));
    b.addEventListener("click", function () { go("mod", { id: m.id }); });
    return b;
  }

  /* The reduced plan as the person put it. Only the Bureau's own three wordings are set in lower case. */
  function planNote(f) {
    var text = has(REDUCTIONS, f.note) ? f.note.charAt(0).toLowerCase() + f.note.slice(1) : f.note;
    if (isCovered(f)) return h("p", { class: "flight-note" }, "REDUCED FLIGHT PLAN (" + fmtShort(f.noteAt) + "): ", bar());
    return h("p", { class: "flight-note" }, "REDUCED FLIGHT PLAN (" + fmtShort(f.noteAt) + "): ", h("bdi", null, text), /[.!?]$/.test(text) ? "" : ".");
  }
  function reportRow(r) {
    var m = r.mod ? mod(r.mod) : null, c = causeOf(r.cause), pre = r.kind === "preflight", rf = flight(r.flight);
    /* released only when the flight was: "It was never mine" asks for one tap first, and the tap may not have come */
    var stateLine = r.cause === "notmine" && !pre && rf && rf.status === "landed" && rf.released === r.id ? "NO MODIFICATION ORDERED. RELEASED WITH HONOUR."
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
      swapIn(o.file, had ? "The file from the link is open. The one that was here is kept as a spare: Keep your file can bring it back." : "File opened from its link, as it stood on " + fmtLow(o.file.updated) + ".");
      toHome();
    }
    function keep() {
      other = null;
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

  /* A button that carries its plain-words line. */
  function homeBtn(text, sub, fn, cls, attrs) {
    var b = btn(text, fn, cls, attrs);
    if (sub) b.appendChild(h("span", { class: "plain" }, sub));
    return b;
  }
  /* What the file knows about a flight. For one in the air that is when it took off, and that nothing was reported since. */
  function logFlightLine(f) {
    if (f.status !== "airborne") return flightStatus(f);
    var out = [h("b", null, valid(f.started) ? "TOOK OFF " + fmtShort(f.started) + "." : "TOOK OFF.")];
    if (valid(f.resumedAt)) out.push(" Back in the air " + fmtLow(f.resumedAt) + ".");
    out.push(" No report since.");
    return out;
  }
  /* A modification's title as it may be shown: a bar when its flight is covered. */
  /* On screen the cover follows [show]. An image leaves the phone, so there the file's own setting decides. */
  function logCovered(m) { var f = m && m.flight ? flight(m.flight) : null; return !!(f && f.covered); }
  function logModTitle(m) { return hidMod(m) ? bar() : modTitle(m); }
  /* The return block: only what the file states. Its numbers were read once, on arrival. */
  function returnBlock() {
    var info = awayInfo || returnInfo(), lines = [], n = info.n, b = [];
    lines.push(para("Nothing on this page was counting days."));
    if (n) lines.push(para(plural(n, "modification is", "modifications are") + " on file as installed." + (valid(info.since) ? " Nobody has looked at " + (n === 1 ? "it" : "them") + " since " + fmtShort(info.since) + "." : "")));
    else lines.push(para("No modification is on file as installed."));
    if (info.ord) lines.push(para(plural(info.ord, "order is", "orders are") + " on file, not yet installed. Orders do not expire."));
    b.push(homeBtn("Something went down", "I stopped, or I slipped", startCrash));
    if (n) b.push(homeBtn(n === 1 ? "Inspect it" : "Inspect them", "Check what is still in place", function () { away = false; awayInfo = null; go("inspect", {}); }));
    b.push(homeBtn("Just looking", "Nothing to report", function () { away = false; awayInfo = null; rerender(); }, null, { "data-fk": "looking" }));
    return h("section", { class: "closed-block", "aria-label": "While this page was closed" },
      h("h2", { class: "label" }, "While this page was closed"),
      lines,
      h("div", { class: "stack" }, b));
  }
  /* The order that was being read when the page was last shut, if that was today and it is still not stamped. */
  function stillOpenLine() {
    var o = stillOpen, m, r, text = "", fn = null;
    if (!o || !S || o.created !== S.created) return null;
    if (o.id && (m = mod(o.id)) && m.status === "ordered") { text = modNo(m); fn = function () { stillOpen = null; go("mod", { id: m.id }); }; }
    else if (o.r && o.c && (r = report(o.r)) && !r.mod && cardById(o.c)) { text = "an order under report " + r.no; fn = function () { stillOpen = null; go("card", { r: r.id, c: o.c }); }; }
    if (!fn) return null;
    return h("p", { class: "note-line still-open" }, "Still open: " + text + ". ", lnk("Go to it", fn));
  }

  SCREENS.log = function () {
    if (!hasFile()) return bounce("cover");
    var kids = [], ord = orders(), today = new Date();
    var inspectDay = today.getDate() === 1 || (today.getMonth() === 5 && today.getDate() === 30);
    kids.push(h("h1", { class: "log-title" }, "Airframe log", h("span", { class: "plain" }, "Your file")));
    kids.push(para("AS OF " + fmtFull(Date.now()), "asof"));
    kids.push(notices());
    kids.push(otherBlock());
    kids.push(stillOpenLine());

    if (away) kids.push(returnBlock());

    if (ord.length) {
      kids.push(label("Ordered, not yet installed"));
      ord.forEach(function (m) {
        kids.push(h("div", { class: "ordered" },
          h("p", { class: "ordered-top" }, h("span", null, modNo(m)), kindTag(modKind(m))),
          h("p", { class: "ordered-title" }, modTitleShown(m)),
          h("p", { class: "hint" }, "ORDERED " + fmtShort(m.orderedAt) + ". Orders do not expire."),
          h("div", { class: "pair" },
            btn("Install now", function () { go("mod", { id: m.id }); }),
            twoTap("Withdraw the order", "Tap again to withdraw", function () { withdraw(m); rerender(); }, "btn quiet"))));
      });
    }

    /* the three things a person comes here to do. While the return block is on show it offers them instead. */
    if (!away) {
      var main = [
        ["Something went down", "I stopped, or I slipped", startCrash],
        ["A new flight", "Another resolution", function () { go("new-flight", {}); }],
        ["Inspect the modifications", "Check what is still in place", function () { go("inspect", {}); }]
      ];
      if (inspectDay) main.unshift(main.pop());
      kids.push(h("div", { class: "stack main" }, main.map(function (x, i) { return homeBtn(x[0], x[1], x[2], i === 0 ? "pri" : null); })));
    }

    kids.push(label("Flights"));
    if (!S.flights.length) kids.push(para("No flight is on file.", "hint"));
    S.flights.forEach(function (f) {
      var box = h("div", { class: "flight" },
        h("div", { class: "row" }, h("span", { class: "k" }, h("span", null, flightNo(f)), h("span", { class: "dots", "aria-hidden": "true" })), h("span", { class: "v" }, flightName(f, { toggle: true }))),
        h("p", { class: "flight-status" }, logFlightLine(f)));
      if (f.note && f.status === "airborne") box.appendChild(planNote(f));
      S.reports.forEach(function (r) {
        if (r.flight !== f.id || r.mod || (r.cause === "notmine" && r.kind !== "preflight")) return;
        box.appendChild(h("p", { class: "flight-open" }, (r.kind === "preflight" ? "PRE-FLIGHT ORDER " : "REPORT ") + r.no + ": no modification ordered yet. ",
          lnk("Choose one", function () { go("report", { r: r.id }); }, "small")));
      });
      box.appendChild(lnk("Flight details", function () { go("flight", { f: f.id }); }, "small"));
      kids.push(box);
    });

    kids.push(h("h3", { class: "label" }, "Modifications", h("span", { class: "plain" }, "changes you made")));
    var shown = S.mods.filter(function (m) { return m.status !== "ordered"; });
    var rank = { installed: 0, drifted: 1, retired: 2 };
    shown.sort(function (a, b) { return (rank[a.status] - rank[b.status]) || (a.n - b.n); });
    if (!shown.length) kids.push(para("None installed.", "hint"));
    shown.forEach(function (m) {
      var el = modRow(m), foot;
      if (placardAt(m)) {
        foot = el.querySelector ? el.querySelector(".modrow-foot") : null;
        if (foot) foot.insertBefore(h("span", { class: "placarded" }, "PLACARDED"), foot.lastChild); else el.appendChild(h("span", { class: "placarded" }, "PLACARDED"));
      }
      kids.push(el);
    });

    kids.push(label("Forms"));
    kids.push(h("div", { class: "index" },
      indexRow(Date.now() >= FINAL_FROM ? "Final report" : "Interim report", FORM.interim, function () { go("interim"); }),
      indexRow("Install another modification", FORM.pre, startPreflight),
      indexRow("Keep the file", FORM.keep, function () { go("keep"); }),
      indexRow("How it works", FORM.how, function () { go("how"); }),
      indexRow("Sources", FORM.sources, function () { go("sources"); }),
      indexRow("Shred the file", FORM.shred, function () { go("shred"); })));

    return screen("log", FORM.log, kids, { left: "The Sofa Did It" });
  };

  /* A new flight from the log: has it gone down already, or is it about to take off? Then the usual questions. */
  SCREENS["new-flight"] = function () {
    if (!hasFile()) return bounce("cover");
    return screen("new-flight", FORM.q, [
      nav("Airframe log", function () { go(home()); }),
      h("h2", { class: "q" }, "A new flight", h("span", { class: "plain" }, "Another resolution")),
      para("Has it gone down already, or is it about to take off?", "do"),
      stack(
        homeBtn("It already went down", "I tried it and it stopped", function () { go("q-area", { d: newDraft(downMode()) }); }),
        homeBtn("It is about to take off", "I am starting it now", function () { go("q-area", { d: newDraft("takeoff") }); }))
    ]);
  };

  SCREENS.flight = function (p) {
    var f = flight(p.f);
    if (!f) return bounce(home());
    var reps = S.reports.filter(function (r) { return r.flight === f.id; });
    var mods = S.mods.filter(function (m) { return m.flight === f.id && m.status !== "ordered"; });
    var rows = h("div", { class: "rows" });
    rows.appendChild(row("Subject", subjectNode(f, { toggle: true })));
    rows.appendChild(isCovered(f) || !f.words ? row("Category", categoryNode(f, { toggle: true })) : row("Category", category(f)));
    var kids = [
      nav("Airframe log", function () { go(home()); }),
      h("h2", { class: "q" }, flightNo(f)),
      rows,
      h("p", { class: "flight-status" }, logFlightLine(f)),
      f.note && f.status === "airborne" ? planNote(f) : null
    ];
    if (reps.length) { kids.push(label("Reports")); reps.slice().reverse().forEach(function (r) { kids.push(reportRow(r)); }); }
    if (mods.length) { kids.push(h("h3", { class: "label" }, "Modifications", h("span", { class: "plain" }, "changes you made"))); mods.forEach(function (m) { kids.push(modRow(m)); }); }
    if (f.status === "down" || f.status === "airborne") {
      kids.push(h("div", { class: "act" },
        para(f.status === "down" ? "A flight on the ground can go back in the air, as it was or smaller, or land for good. Nothing here is waiting for an answer."
          : "A flight in the air can carry on smaller, go on the ground for now, or land for good. Nothing here is waiting for an answer.", "hint"),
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
      if (d === "asis") {
        if (f.status !== "airborne") { f.status = "airborne"; if (!valid(f.started)) f.started = now; else f.resumedAt = now; }
        f.grounded = null; f.downAt = null; f.never = false;
      }
      else if (d === "landed") { f.status = "landed"; f.landedAt = now; f.grounded = null; }
      else if (d === "ground") { f.status = "down"; f.grounded = now; }
      save();
      afterDisposition(r, f, d);
    }
    return screen("disposition", FORM.disp, [
      r ? null : nav("Airframe log", function () { go(home()); }),
      h("h2", { class: "q" + (r ? " lead" : "") }, "Disposition of the flight"),
      para("What happens to this resolution now?", "plain under-q"),
      h("p", { class: "about" }, h("span", { class: "about-k" }, flightNo(f)), " ", flightName(f)),
      para("All four are accepted without comment.", "do"),
      stack(
        choice("Back in the air, as it was", "I will carry on as before", function () { set("asis"); }),
        choice("Back in the air, smaller", "I will carry on with less", function () { go("reduced", { r: r ? r.id : null, f: f.id }); }),
        choice("On the ground for now", "Not deciding today", function () { set("ground"); }),
        choiceTwice("Landed for good, with honour", "I am letting this one go", "Tap again to land it for good", function () { set("landed"); }))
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
    /* where the flight is about stopping something, the Bureau offers no "half as often": it does not set amounts */
    var stop = f.area === "stop";
    if (stop) grid.appendChild(chip("Smaller, unspecified", "", false, function () { set("Smaller, unspecified"); }));
    else REDUCTIONS.forEach(function (x) { grid.appendChild(chip(x, "", false, function () { set(x); })); });
    return screen("reduced", FORM.disp, [
      nav("Back", function () { go("disposition", { r: r ? r.id : null, f: f.id }); }),
      h("h2", { class: "q" }, "Reduced flight plan"),
      para("I will carry on with less", "plain under-q"),
      para(stop ? "The Bureau does not set amounts or dates. The plan can be left unspecified, or put in your own words." : "Which reduction?", "do"),
      grid,
      h("div", { class: "field" },
        h("label", { "for": "plan", class: "field-label" }, stop ? "In my own words" : "In my own words (optional)"),
        input),
      btn("Record my own words", own, "quiet")
    ], { row2: ["Disposition", r ? "Report " + r.no : flightNo(f)] });
  };

  SCREENS.closed = function (p) {
    if (!hasFile()) return bounce("cover");
    var f = p.f ? flight(p.f) : null, r = p.r ? report(p.r) : null, word = null;
    var m = r && r.mod ? mod(r.mod) : null;
    if (p.d === "landed" && f) word = stamp("LANDED WITH HONOUR", fmtShort(f.landedAt), "ink", "lg", !reducedMotion());
    var line = p.d === "asis" ? "Back in the air, as it was. Accepted without comment."
      : p.d === "smaller" ? "Back in the air on a reduced flight plan. Accepted without comment."
        : p.d === "landed" ? "Landed for good. Accepted without comment."
          : p.d === "ground" ? "On the ground for now. Accepted without comment."
            : p.d === "released" ? "Released with honour. No modification was ordered." : "";
    if (!word) word = stamp("FILE CLOSED", fmtShort(Date.now()), "ink", "lg", !reducedMotion());
    return screen("closed", FORM.disp, [
      h("h2", { class: "q closed-title" }, "File closed"),
      para("Nothing else is owed today. This page can be shut.", "do"),
      h("div", { class: "stamp-bay" }, word),
      line ? para(line, "note-line") : null,
      footnote("S1"),
      optional(f, m, { n: "closed", p: { r: p.r || null, f: p.f || null, d: p.d || null } })
    ], { row2: ["Disposition", "Closed " + fmtFull(Date.now())] });
  };

  /* ------------------------------------------------------------------ *
   * 9. Inspection
   * ------------------------------------------------------------------ */

  SCREENS.inspect = function (p, t) {
    if (!hasFile()) return bounce("cover");
    if (!p.q) {
      p.q = S.mods.filter(function (m) { return m.status === "installed" || m.status === "drifted"; }).map(function (m) { return m.id; });
      p.i = 0; p.step = ""; p.ok = 0; p.re = 0; p.ret = 0; p.left = 0; p.un = 0;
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
      if (p.un) parts.push(p.un + " in place and no longer noticed");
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
      h("h2", { class: "mod-title", "data-focus": true }, modTitleShown(m))
    ];
    if (step === "ask") {
      body.push(para((valid(m.reinstalledAt) ? "Re-installed " + fmtLow(m.reinstalledAt) : "Installed " + fmtLow(m.installedAt)) + ".", "hint"));
      body.push(h("p", { class: "ask" }, runs ? "Still running?" : "Still in place?"));
      /* the same three answers as the check before a finding */
      body.push(stack(
        btn("In place", function () { confirmMod(m); p.ok++; move("yes"); }),
        btn("Drifted", function () { driftMod(m); move("drift"); }),
        btn("In place, no longer noticed", function () { unnoticeMod(m); p.un = (p.un || 0) + 1; move("unseen"); }),
        runs ? null : btn("Took it out on purpose", function () { retireMod(m); p.ret++; move("retired"); }, "quiet")));
      body.push(para("Drifted: it got moved, or undone. No longer noticed: it is there, and you stopped seeing it.", "plain"));
    } else if (step === "unseen") {
      body.push(para("Noted. It stays installed and is marked for replacement. Its order will not be dealt again.", "do"));
      body.push(btn("Next", nextMod, "pri"));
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
      body.push(boltBox(m));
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
    var pre = S.reports.filter(function (r) { return r.kind === "preflight"; });
    /* causes are counted from reports of something that went down; what was guessed before take-off is a separate list */
    function tally(list) {
      var count = {}, order = [];
      list.forEach(function (r) { [r.cause, r.cause2].forEach(function (c) { if (!c) return; if (!count[c]) { count[c] = 0; order.push(c); } count[c]++; }); });
      order.sort(function (a, b) { return count[b] - count[a]; });
      return order.map(function (c) { return causeOf(c)[3] + (count[c] > 1 ? " (" + count[c] + ")" : ""); });
    }
    function lastCheck(m) { var c = m.checks && m.checks.length ? m.checks[m.checks.length - 1] : null; return c ? String(c.result || "") : ""; }
    function unnoticed(m) { return m.status === "installed" && /notic/i.test(lastCheck(m)); }
    function stampText(m) {
      if (m.status === "retired") return "RETIRED " + fmtShort(m.retiredAt);
      if (m.status === "drifted") return "DRIFTED " + fmtShort(m.driftedAt);
      return valid(m.reinstalledAt) ? "RE-INSTALLED " + fmtShort(m.reinstalledAt) : "INSTALLED " + fmtShort(m.installedAt);
    }
    /* The report is written once, as a list of items; the screen and the image are both drawn from that list. */
    var doc = [], place = inPlace(), causes = tally(inv), hazards = tally(pre);
    function head(text) { doc.push({ t: "head", text: text }); }
    function lines(list, none) { if (list.length) list.forEach(function (x) { doc.push({ t: "line", text: x }); }); else if (none) doc.push({ t: "none", text: none }); }
    function modsAs(list, none) { if (list.length) list.forEach(function (m) { doc.push({ t: "mod", m: m }); }); else if (none) doc.push({ t: "none", text: none }); }
    function flights() {
      if (!S.flights.length) doc.push({ t: "none", text: "None on file." });
      S.flights.forEach(function (f) { doc.push({ t: "flight", f: f }); });
    }
    doc.push({ t: "row", k: "Investigations opened", v: String(inv.length) }, { t: "row", k: "Pre-flight orders", v: String(pre.length) });
    if (fin) {
      head("Flights, and how each ended"); flights();
      head("Causes found"); lines(causes, "None on file.");
      if (hazards.length) { head("Hazards named before take-off"); lines(hazards); }
      var quiet = S.mods.filter(unnoticed);
      head("Modifications in place");
      modsAs(place.filter(function (m) { return !valid(m.reinstalledAt) && !unnoticed(m); }), "None.");
      head("Drifted and re-installed");
      modsAs(place.filter(function (m) { return valid(m.reinstalledAt) && !unnoticed(m); }), "None.");
      if (S.mods.some(function (m) { return m.status === "drifted"; })) { head("Drifted, not re-installed"); modsAs(S.mods.filter(function (m) { return m.status === "drifted"; })); }
      head("Retired");
      modsAs(S.mods.filter(function (m) { return m.status === "retired"; }), "None.");
      head("In place, no longer noticed");
      modsAs(quiet, "None.");
      head("Reduced flight plans");
      var plans = S.flights.filter(function (f) { return !!f.note; });
      if (plans.length) plans.forEach(function (f) { doc.push({ t: "plan", f: f }); }); else doc.push({ t: "none", text: "None." });
      doc.push({ t: "end", text: "The Bureau's year ends here. The file stays open. Modifications have no end date." });
    } else {
      head("Causes found"); lines(causes, "None on file.");
      if (hazards.length) { head("Hazards named before take-off"); lines(hazards); }
      head("Flights"); flights();
      head("Modifications in place");
      if (place.length) {
        doc.push({ t: "line", text: "What is different on this airframe since " + fmtFull(S.created) + ":" });
        ["runs", "starts", "stops"].forEach(function (k) { place.forEach(function (m) { if (modKind(m) === k) doc.push({ t: "stamped", m: m }); }); });
      } else doc.push({ t: "none", text: "Nothing yet. That is a statement about the airframe, not about the pilot." });
    }
    function planText(f, hide) {
      var own = !has(REDUCTIONS, f.note);
      return (own ? (hide ? "in the pilot's own words" : f.note) : f.note.charAt(0).toLowerCase() + f.note.slice(1)) + (valid(f.noteAt) ? " (" + fmtShort(f.noteAt) + ")" : "");
    }
    function statusText(f) { return h("span", null, logFlightLine(f)).textContent; }

    /* the screen */
    var kids = [], rows = null, list = null;
    kids.push(h("h1", { class: "log-title" }, title));
    kids.push(para("AS OF " + fmtFull(now), "asof"));
    doc.forEach(function (d) {
      if (d.t !== "row") rows = null;
      if (d.t !== "line" && d.t !== "mod" && d.t !== "stamped" && d.t !== "plan") list = null;
      if (d.t === "row") { if (!rows) { rows = h("div", { class: "rows" }); kids.push(rows); } rows.appendChild(row(d.k, d.v)); return; }
      if (d.t === "head") { kids.push(label(d.text)); return; }
      if (d.t === "none") { kids.push(para(d.text, "hint")); return; }
      if (d.t === "end") { kids.push(para(d.text, "year-end")); return; }
      if (d.t === "flight") {
        kids.push(h("div", { class: "flight" },
          h("div", { class: "row" }, h("span", { class: "k" }, h("span", null, flightNo(d.f)), h("span", { class: "dots", "aria-hidden": "true" })), h("span", { class: "v" }, flightName(d.f))),
          h("p", { class: "flight-status" }, logFlightLine(d.f))));
        return;
      }
      if (d.t === "line" && /:$/.test(d.text)) { kids.push(h("p", { class: "since" }, d.text)); return; }
      if (!list) { list = h("ul", { class: "plain" }); kids.push(list); }
      if (d.t === "line") list.appendChild(h("li", null, d.text));
      else if (d.t === "plan") list.appendChild(h("li", null, h("span", { class: "li-k" }, flightNo(d.f)), " ", flightName(d.f), ": ", h("bdi", null, planText(d.f, false))));
      else list.appendChild(h("li", null, h("span", { class: "li-k" }, modNo(d.m)), " ", logModTitle(d.m), d.t === "stamped" ? [" ", kindTag(modKind(d.m))] : null, h("span", { class: "li-date" }, stampText(d.m))));
    });

    if (canImage("logImage")) {
      var status = h("p", { class: "status", role: "status" }, "");
      var red = tick("redact", "Redact the subject", true);
      kids.push(btn("Save as image", function () {
        var out = [], stamped = [], b = BF(), job, hide = red.input.checked;
        /* ticked: the person's words never print. A flight covered on screen prints as its number only, ticked or not. */
        function nameOf(f) { return f.covered ? flightNo(f) : hide ? category(f) : (f.words ? "\"" + f.words + "\"" : category(f)); }
        doc.forEach(function (d) {
          if (d.t === "row") out.push(d.k.toUpperCase() + " .... " + d.v);
          else if (d.t === "head") out.push("", "# " + d.text);
          else if (d.t === "end") out.push("", d.text);
          else if (d.t === "line" || d.t === "none") out.push(d.text);
          else if (d.t === "flight") out.push(nameOf(d.f) + ": " + statusText(d.f));
          else if (d.t === "plan") out.push((d.f.covered ? flightNo(d.f) : flightNo(d.f) + " " + nameOf(d.f)) + ": " + planText(d.f, hide || d.f.covered));
          else if (d.t === "mod") out.push(modNo(d.m) + (logCovered(d.m) ? "" : "  " + modTitle(d.m)) + ": " + stampText(d.m));
          else if (d.t === "stamped") stamped.push({
            title: modNo(d.m) + (logCovered(d.m) ? "" : "  " + modTitle(d.m)), kind: modKind(d.m),
            stamp: { word: valid(d.m.reinstalledAt) ? "RE-INSTALLED" : "INSTALLED", date: valid(d.m.reinstalledAt) ? d.m.reinstalledAt : d.m.installedAt }
          });
        });
        status.textContent = "Drawing the report.";
        try { job = Promise.resolve(b.logImage(S, { form: FORM.interim, lines: out, mods: stamped, address: pageAddress() })); } catch (e) { job = Promise.reject(e); }
        job.then(function (blob) { if (!blob) throw new Error("no image"); return saveBlob(blob, fin ? "bureau-final-report.png" : "bureau-interim-report.png"); })
          .then(function (how) { if (how && how !== "cancelled") noteBackup("image"); status.textContent = savedLine(how, "The image"); },
            function () { status.textContent = "The image could not be drawn on this phone."; });
      }));
      kids.push(red, status);
    }
    kids.push(btn("Back to the log", function () { go(home()); }, fin && canImage("logImage") ? null : "pri"));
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
      para("This removes the file from this phone. Flights, reports and the record of modifications go. The modifications themselves stay where they were installed.", "do"),
      para("A copy of the file link saved somewhere else is beyond the Bureau's reach. Opened on this phone after the shredding, it asks before it brings anything back.", "hint"),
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
    var st0 = null, how = "direct", info, rec, tab = null, same = false;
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
    if (!S && !storageOK) S = parseFile(ssGet(KEY));     /* the browser keeps nothing, but this tab has not been closed */
    if (S && !hasFile()) S = null;
    info = readLink();
    if (info.present && !info.file) notice = INCOMPLETE;
    else if (info.file) consider(info.file, how, true);
    stillOpen = openRead();
    seen();
    view = { name: home(), p: {} };
    /* a reload, or the browser bringing the tab back: the person lands on the form they were on, with their answers */
    if (how === "history") tab = tabLoad();
    same = !!tab && (tab.created || null) === (S && hasFile() ? S.created : null);
    if (same) {
      SESSION = tab.s;
      keyN = Math.max(keyN, Math.floor(Number(tab.n) || 0)) + 20;
      if (tab.drafts && typeof tab.drafts === "object" && !Array.isArray(tab.drafts)) drafts = tab.drafts;
      if (tab.made && typeof tab.made === "object" && !Array.isArray(tab.made)) made = tab.made;
      if (tab.run === run && Array.isArray(tab.trail)) trail = tab.trail.map(function (x) { return typeof x === "string" ? x : ""; });
      if (tab.ret && typeof tab.ret === "object" && !away && hasFile()) { away = true; awayInfo = tab.ret; }
      else if (!(info.present && !info.file) && !other && !away) {   /* a reload of Keep your file arrives with that form's own link */
        if (st0 && st0.s === SESSION && st0.run === run) view = viewFrom(st0);
        else if (tab.run === run && tab.i === pos) view = viewFrom({ v: tab.v, s: tab.s });
        if (tab.text && typeof tab.text === "object" && tab.text.vals && tab.text.at === pos + "/" + view.name) { tabText = tab.text; tabFill = true; }
      }
    }
    remember();
    mirror();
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
      strip(); remember();
      skipTimer = setTimeout(function () { skipTimer = 0; skips = 0; mirror(); }, 500);
      try { window.history.back(); } catch (e4) { /* nothing behind */ }
      return;
    }
    skips = 0;
    remember();
    mirror();                                /* bare, unless this entry is Keep your file */
    render(true);
  });
  window.addEventListener("hashchange", function () {
    var st = null, info, k;
    try { st = window.history.state; } catch (e) { st = null; }
    if (st) return;                          /* Back or Forward: popstate has dealt with it */
    /* a new address in this tab: the browser made a new entry, and the one before it kept its link if it was Keep your file */
    info = readLink();                       /* read before anything else can clean the address */
    if (linked) stale[pos] = 1;
    pos++;
    for (k in stale) if (Number(k) >= pos) delete stale[k];
    trail.length = pos; ahead = false;
    noteHist();
    stopTimers();
    view = { name: home(), p: {} }; transient = {};
    sync();
    linked = info.present;
    if (info.present && !info.file) notice = INCOMPLETE;
    else if (info.file) consider(info.file, "direct", false);
    seen();
    view = { name: home(), p: {} }; transient = {};
    remember();
    mirror();
    render(true);
  });
  window.addEventListener("storage", function (e) {
    if (e.key === KEY || e.key === null) sync();
  });
  /* Leaving for another page: the entry left behind in this tab's history never keeps the file. */
  window.addEventListener("pagehide", function () {
    strip();
    leaving = true;
  });
  window.addEventListener("pageshow", function (e) {
    leaving = false;
    if (!e.persisted) return;
    if (!sync()) mirror();
  });
  document.addEventListener("input", tabNote, true);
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
