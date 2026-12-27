/* file.js: window.BureauFile
 *
 * The file's link codec, the report and log images, the calendar file,
 * and the share / copy / download helpers. No dependencies, no network.
 *
 * Licence note. Nothing in this file is vendored. The compressor (a small
 * primed context-mixing model driving a binary arithmetic coder) was written
 * from scratch for this project, using standard textbook techniques, and
 * carries no third-party licence: it is covered by whatever licence the
 * rest of this product carries.
 */
(function (root) {
  'use strict';

  var doc = root.document;
  var nav = root.navigator;
  var SCRIPT_URL = '';
  try { SCRIPT_URL = (doc && doc.currentScript && doc.currentScript.src) || ''; } catch (e) { }

  /* ------------------------------------------------------------------ *
   * 1. Link codec
   *
   *    encode(state)  ->  "1" + base64url( varint(len) + check16 + coded bytes )
   *    The JSON text is coded byte by byte, bit by bit, with an adaptive
   *    model that has already "read" sample files (the primer), so the
   *    key names and the Bureau's vocabulary cost almost nothing.
   *    Integer arithmetic only: the result is identical on every engine.
   *    Any JSON round-trips exactly; the primer only affects the length.
   *
   *    CHANGING THE PRIMER OR ANY CONSTANT OF THE MODEL CHANGES THE FORMAT.
   *    If that is ever needed, add a new leading format character and
   *    keep decoding "1" as it is here.
   * ------------------------------------------------------------------ */

  var TB = 20, TSIZE = 1 << TB, TSHIFT = 32 - TB;
  var ORD = [1, 2, 3, 4, 6], NORD = ORD.length;   // plain "last n bytes" contexts
  var NCTX = NORD + 5, NIN = NCTX + 1, NSET = 16, HIST = 6;
  var LIMIT = 15, WSHIFT = 11, W0 = 20000;
  var MAX_LEN = 1 << 18;
  var RATE = new Int32Array(16);
  (function () { for (var n = 0; n < 16; n++) RATE[n] = Math.floor(65536 / (n + 1.5)); })();

  // logistic squash and its inverse, as integer tables (no floating point anywhere)
  // SQ[i] = round(4096 / (1 + e^-x)) for x = -8, -7.5 ... 8, written out so that no engine has to compute it
  var SQ = [1, 2, 4, 6, 10, 17, 27, 45, 74, 120, 194, 311, 488, 747, 1102, 1546, 2048, 2550, 2994, 3349, 3608, 3785, 3902, 3976, 4022, 4051, 4069, 4079, 4086, 4090, 4092, 4094, 4095];
  function squash(d) {
    if (d > 2047) return 4095;
    if (d < -2047) return 1;
    var w = d & 127; d = (d >> 7) + 16;
    return (SQ[d] * (128 - w) + SQ[d + 1] * w + 64) >> 7;
  }
  var STR = new Int16Array(4096);
  (function () {
    var pi = 0, x, i, v;
    for (x = -2047; x <= 2047; x++) { v = squash(x); for (i = pi; i <= v; i++) STR[i] = x; pi = v + 1; }
    for (i = pi; i < 4096; i++) STR[i] = 2047;
  })();

  function mix(a, b) { return (Math.imul(a ^ b, 0x01000193) + 0x9E37) | 0; }

  // The model. Ten contexts each give a guess for the next bit; a small
  // integer mixer weighs them. Besides the plain contexts it follows the
  // JSON a little: the last key name, how far into its value we are, the
  // word being spelled, and the digits of the previous long number.
  function Model(t, w) {
    this.t = t; this.w = w;
    this.h = new Uint8Array(HIST);
    this.ctx = new Int32Array(NCTX);
    this.idx = new Int32Array(NCTX);
    this.st = new Int32Array(NIN);
    this.cur = new Uint8Array(32);
    this.prev = new Uint8Array(32);
    this.pr = 2048; this.wb = 0;
    this.reset();
  }
  Model.prototype.reset = function () {
    for (var i = 0; i < HIST; i++) this.h[i] = 0;
    this.word = 0; this.wlen = 0; this.lastWord = 0; this.key = 0; this.pos = 0;
    this.numPos = 0; this.match = 1; this.prevLen = 0;
    this.hash();
  };
  Model.prototype.hash = function () {
    var h = this.h, ctx = this.ctx, i, k, o, x;
    for (i = 0; i < NORD; i++) {
      o = ORD[i]; x = Math.imul(o + 1, 0x9E3779B1);
      for (k = 0; k < o; k++) x = (Math.imul(x ^ h[k], 0x01000193) + k + 1) | 0;
      ctx[i] = x;
    }
    var key = this.key, np = this.numPos;
    ctx[NORD] = mix(mix(0x51, key), this.pos);
    ctx[NORD + 1] = mix(mix(mix(0x53, key), h[0]), h[1]);
    ctx[NORD + 2] = mix(mix(mix(mix(0x54, key), h[0]), h[1]), h[2]);
    ctx[NORD + 3] = mix(mix(mix(0x56, np), (this.match && np < this.prevLen) ? this.prev[np] : 99), this.match);
    ctx[NORD + 4] = mix(mix(0x55, key), this.word);
  };
  Model.prototype.push = function (c) {
    var h = this.h, i;
    for (i = HIST - 1; i > 0; i--) h[i] = h[i - 1];
    h[0] = c;
    var digit = c >= 48 && c <= 57;
    if (digit || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95 || c === 45) { this.word = mix(this.word, c); this.wlen++; }
    else { if (this.wlen) this.lastWord = this.word; this.word = 0; this.wlen = 0; }
    if (c === 58 && h[1] === 34) { this.key = this.lastWord; this.pos = 0; } else if (this.pos < 30) this.pos++;
    if (digit) {
      if (this.numPos < 31) {
        if (!(this.numPos < this.prevLen && this.prev[this.numPos] === c)) this.match = 0;
        this.cur[this.numPos++] = c;
      }
    } else {
      if (this.numPos >= 6) { this.prev.set(this.cur); this.prevLen = this.numPos; }
      this.numPos = 0; this.match = 1;
    }
    this.hash();
  };
  // probability (of 4096) that the next bit is 1
  Model.prototype.predict = function (node) {
    var t = this.t, w = this.w, st = this.st, ctx = this.ctx, idx = this.idx, seen = 0, dot = 0, i, j, v;
    for (i = 0; i < NCTX; i++) {
      j = Math.imul((ctx[i] + node) | 0, 0x9E3779B1) >>> TSHIFT;
      idx[i] = j; v = t[j];
      if (v) { st[i] = STR[v >>> 4]; if (i < NORD) seen++; } else st[i] = 0;
    }
    st[NCTX] = 256;
    var wb = ((this.numPos > 0 ? 8 : 0) + seen) * NIN;
    this.wb = wb;
    for (i = 0; i < NIN; i++) dot += w[wb + i] * st[i];
    var p = squash(Math.floor(dot / 65536));
    if (p < 1) p = 1; else if (p > 4095) p = 4095;
    this.pr = p;
    return p;
  };
  Model.prototype.update = function (bit) {
    var t = this.t, w = this.w, st = this.st, idx = this.idx, wb = this.wb, err = (bit << 12) - this.pr, i, j, v, n, p;
    for (i = 0; i < NIN; i++) w[wb + i] += (st[i] * err) >> WSHIFT;
    for (i = 0; i < NCTX; i++) {
      j = idx[i]; v = t[j];
      if (v) { n = v & 15; p = v >>> 4; } else { n = 0; p = 2048; }
      if (bit) p += ((4096 - p) * RATE[n]) >> 16; else p -= (p * RATE[n]) >> 16;
      if (n < LIMIT) n++;
      if (p < 1) p = 1; else if (p > 4095) p = 4095;
      t[j] = (p << 4) | n;
    }
  };

  // The primer: sample files in the shape app.js writes (same keys, same order).
  // Only a hint for the model; any JSON at all round-trips exactly whether or
  // not it resembles this. Never edit it without adding a new format character.
  function primerTexts() {
    var T = 1798329600000, D = 86400000;
    function at(d, ms) { return T + d * D + ms; }
    function F(id, area, res, words, covered, status, started, downAt, landedAt, resumedAt, grounded, released, never, note, noteAt) {
      return { id: id, area: area, res: res, words: words, covered: covered, status: status, started: started, downAt: downAt, landedAt: landedAt, resumedAt: resumedAt, grounded: grounded, released: released, never: never, note: note, noteAt: noteAt };
    }
    function R(id, no, flight, date, airborne, cause, cause2, kind, disposition, mod, bolt, hand, seen, deals, out) {
      return { id: id, no: no, flight: flight, date: date, airborne: airborne, cause: cause, cause2: cause2, kind: kind, disposition: disposition, mod: mod, bolt: bolt, hand: hand, seen: seen, deals: deals, out: out };
    }
    function M(id, n, card, custom, title, kind, flight, report, cause, status, orderedAt, installedAt, reinstalledAt, driftedAt, retiredAt, bolts, crash, checks) {
      return { id: id, n: n, card: card, custom: custom, title: title, kind: kind, flight: flight, report: report, cause: cause, status: status, orderedAt: orderedAt, installedAt: installedAt, reinstalledAt: reinstalledAt, driftedAt: driftedAt, retiredAt: retiredAt, bolts: bolts, crash: crash, checks: checks };
    }
    function S(created, updated, seq, flights, reports, mods, dealt, lastSeen, cal, backup, airframe, offered) {
      return { v: 1, created: created, updated: updated, seq: seq, flights: flights, reports: reports, mods: mods, dealt: dealt, lastSeen: lastSeen, calendarAdded: cal, backupSeen: backup, airframe: airframe, crashCardOffered: offered };
    }
    var crashTitle = 'Crash card, handwritten, placed where the flight is likeliest to go down';
    var own = 'Guitar on a wall hook by the kettle';
    // a file a few months old
    var a = S(at(0, 3723456), at(97, 4455667), { report: 6, mod: 7, flight: 3 }, [
      F('f1', 'move', 'gym', 'gym three times a week', false, 'airborne', at(0, 3900123), at(40, 7654321), null, at(40, 7811002), null, null, false, 'Half as often', at(40, 7811002)),
      F('f2', 'phone', 'bedphone', '', false, 'down', at(5, 1234567), at(61, 5566778), null, null, at(61, 5600300), null, false, '', null),
      F('f3', 'stop', 'alcohol', 'dry weekdays', true, 'landed', null, null, at(70, 2233445), null, null, 'r5', true, '', null)
    ], [
      R('r1', '26-001', 'f1', at(0, 3800456), 'month', 'sofa', null, 'wreck', null, 'm1', false, [], [], 1, false),
      R('r2', '26-002', 'f1', at(0, 3950789), null, 'dark', 'work', 'preflight', null, 'm2', false, [], [], 2, false),
      R('r3', '27-003', 'f1', at(40, 7654999), 'FROM 27 DEC 2026 TO 5 FEB 2027', 'trip', null, 'crash', 'smaller', 'm4', false, [], [], 1, false),
      R('r4', '27-004', 'f2', at(61, 5599001), 'FROM 1 JAN TO 26 FEB', 'phone', 'chaos', 'crash', 'ground', 'm5', true, [], [], 3, true),
      R('r5', '27-005', 'f3', at(70, 2233445), 'never', 'notmine', null, 'wreck', null, null, false, [], [], 0, false),
      R('r6', '27-006', 'f1', at(97, 4400000), 'FROM 5 FEB TO 4 APR', 'ill', null, 'crash', 'asis', null, false, ['move-07', 'any-11', 'move-16'], ['move-02', 'move-12', 'any-04', 'move-07', 'any-11', 'move-16'], 2, false)
    ], [
      M('m1', 1, 'move-01', null, 'The TV remote tied to the gym bag\'s handle by a short piece of string', 'stops', 'f1', 'r1', 'sofa', 'installed', at(0, 3811111), at(0, 3899999), null, null, null, 0, false, []),
      M('m2', 2, 'any-02', null, 'Brightest bulb to the table lamp, dimmest bulb to the sofa lamp', 'starts', 'f1', 'r2', 'dark', 'ordered', at(0, 3960001), null, null, null, null, 0, false, []),
      M('m3', 3, null, { title: crashTitle, steps: [], kind: 'starts' }, crashTitle, 'starts', 'f1', null, null, 'installed', at(0, 3990002), at(0, 3990002), null, null, null, 0, true, []),
      M('m4', 4, 'move-02', null, 'The sofa lamp\'s bright bulb, moved to the lamp nearest the door', 'starts', 'f1', 'r3', 'trip', 'installed', at(40, 7700000), at(40, 7900000), at(66, 1200300), at(66, 1100200), null, 1, false, [{ date: at(66, 1100200), result: 'drifted' }, { date: at(66, 1200300), result: 're-installed' }]),
      M('m5', 5, 'phone-07', null, 'The charger lives in the hallway, on the shelf by the keys', 'runs', 'f2', 'r4', 'phone', 'drifted', at(5, 1300000), at(5, 1400000), null, at(92, 55555), null, 0, false, [{ date: at(92, 55555), result: 'drifted' }]),
      M('m6', 6, null, { title: own, steps: ['Fix the hook at shoulder height.', 'Hang the guitar on it, tuned.'], kind: 'starts' }, own, 'starts', 'f1', 'r3', 'trip', 'retired', at(41, 111111), at(41, 222222), null, null, at(92, 66666), 0, false, [{ date: at(92, 66666), result: 'retired' }]),
      M('m7', 7, 'any-12', null, 'A standing order on payday, to an account with no card', 'runs', 'f2', 'r4', 'chaos', 'installed', at(62, 1000000), at(62, 1100000), null, null, null, 0, false, [])
    ], ['move-02', 'move-01', 'move-14', 'any-02', 'any-03', 'move-18', 'phone-07', 'phone-02', 'phone-11', 'any-12', 'move-12', 'any-04', 'move-07', 'any-11', 'move-16', 'sleep-03', 'food-11', 'money-05', 'home-09', 'make-16', 'people-08'],
      at(97, 4455667), true, true, { shared: false, irregular: true, solo: false }, true);
    // a file on its first day
    var b = S(at(11, 1020304), at(11, 1099887), { report: 1, mod: 1, flight: 1 }, [
      F('f1', 'any', null, '', false, 'down', null, null, null, null, null, null, false, '', null)
    ], [
      R('r1', '27-001', 'f1', at(11, 1020304), 'weeks', 'faded', null, 'wreck', null, 'm1', false, [], [], 1, false)
    ], [
      M('m1', 1, 'money-05', null, 'The savings transfer moved to the morning after payday', 'runs', 'f1', 'r1', 'faded', 'installed', at(11, 1060000), at(11, 1099887), null, null, null, 0, false, [])
    ], ['money-05', 'any-08', 'home-04'], at(11, 1020304), false, false, { shared: true, irregular: false, solo: true }, false);
    // vocabulary the samples above do not happen to use
    var c = {
      area: ['move', 'food', 'money', 'phone', 'sleep', 'make', 'people', 'home', 'stop', 'any'],
      res: ['run', 'gym', 'homefit', 'walk', 'class', 'cook', 'takeaway', 'sugar', 'eatwell', 'save', 'spend', 'debt', 'scroll', 'bedphone', 'focus', 'read', 'earlier', 'wake', 'calm', 'language', 'music', 'write', 'draw', 'study', 'friends', 'family', 'present', 'newpeople', 'tidy', 'paper', 'organised', 'alcohol', 'smoke', 'gaming', 'shopping', 'unnamed'],
      cause: ['sofa', 'dark', 'work', 'ill', 'trip', 'phone', 'alone', 'toobig', 'money', 'chaos', 'reach', 'company', 'faded', 'notmine'],
      airborne: ['days', 'weeks', 'month', 'longer', 'never', 'UNTIL 14 MAR 2027'],
      kind: ['runs', 'starts', 'stops', 'wreck', 'crash', 'preflight'],
      status: ['airborne', 'down', 'landed', 'ordered', 'installed', 'drifted', 'retired'],
      disposition: ['asis', 'smaller', 'landed', 'ground'],
      note: ['Half as often', 'Half as long', 'Only the first step'],
      card: ['move-', 'food-', 'money-', 'phone-', 'sleep-', 'make-', 'people-', 'home-', 'stop-', 'any-']
    };
    return [JSON.stringify(c), JSON.stringify(b), JSON.stringify(a)];
  }

  var primedT = null, primedW = null, workT = null, workW = null;
  function freshModel() {
    if (!primedT) {
      var pt = new Uint16Array(TSIZE), pw = new Int32Array(NSET * NIN);
      for (var q = 0; q < pw.length; q++) pw[q] = W0;
      var m = new Model(pt, pw), texts = primerTexts();
      for (var i = 0; i < texts.length; i++) {
        var bytes = utf8(texts[i]);
        m.reset();
        for (var k = 0; k < bytes.length; k++) {
          var c = bytes[k], node = 1;
          for (var b = 7; b >= 0; b--) {
            var bit = (c >> b) & 1;
            m.predict(node); m.update(bit);
            node = (node << 1) | bit;
          }
          m.push(c);
        }
      }
      workT = new Uint16Array(TSIZE); workW = new Int32Array(NSET * NIN);
      primedT = pt; primedW = pw;
    }
    workT.set(primedT); workW.set(primedW);
    return new Model(workT, workW);
  }

  function compress(bytes) {
    var m = freshModel();
    var out = [], x1 = 0, x2 = 0xFFFFFFFF;
    for (var k = 0; k < bytes.length; k++) {
      var c = bytes[k], node = 1;
      for (var b = 7; b >= 0; b--) {
        var bit = (c >> b) & 1;
        var p = m.predict(node);
        var xmid = x1 + ((x2 - x1) >>> 12) * p;
        if (bit) x2 = xmid; else x1 = xmid + 1;
        m.update(bit);
        node = (node << 1) | bit;
        while (((x1 ^ x2) & 0xFF000000) === 0) {
          out.push(x2 >>> 24);
          x1 = (x1 << 8) >>> 0;
          x2 = ((x2 << 8) | 255) >>> 0;
        }
      }
      m.push(c);
    }
    out.push(x1 >>> 24);
    while (out.length && out[out.length - 1] === 255) out.pop(); // the reader pads with 255
    return out;
  }

  function expand(src, pos, len) {
    var m = freshModel();
    var out = new Uint8Array(len), x1 = 0, x2 = 0xFFFFFFFF, x = 0, n = src.length;
    for (var i = 0; i < 4; i++) x = ((x << 8) | (pos < n ? src[pos++] : 255)) >>> 0;
    for (var k = 0; k < len; k++) {
      var node = 1;
      for (var b = 0; b < 8; b++) {
        var p = m.predict(node);
        var xmid = x1 + ((x2 - x1) >>> 12) * p;
        var bit = x <= xmid ? 1 : 0;
        if (bit) x2 = xmid; else x1 = xmid + 1;
        m.update(bit);
        node = (node << 1) | bit;
        while (((x1 ^ x2) & 0xFF000000) === 0) {
          x1 = (x1 << 8) >>> 0;
          x2 = ((x2 << 8) | 255) >>> 0;
          x = ((x << 8) | (pos < n ? src[pos++] : 255)) >>> 0;
        }
      }
      var c = node & 255;
      out[k] = c;
      m.push(c);
    }
    return out;
  }

  function utf8(str) {
    if (typeof TextEncoder === 'function') return new TextEncoder().encode(str);
    var s = unescape(encodeURIComponent(str)), a = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  }
  function unutf8(bytes) {
    if (typeof TextDecoder === 'function') return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return decodeURIComponent(escape(s));
  }

  function check16(bytes) {
    var h = 0x811C9DC5 | 0;
    for (var i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 0x01000193);
    return ((h >>> 16) ^ h) & 0xFFFF;
  }

  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  var B64R = null;
  function b64url(bytes) {
    var s = '', n = bytes.length, i = 0;
    for (; i + 2 < n; i += 3) {
      var v = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
      s += B64[v >>> 18] + B64[(v >>> 12) & 63] + B64[(v >>> 6) & 63] + B64[v & 63];
    }
    if (n - i === 1) { var a = bytes[i]; s += B64[a >>> 2] + B64[(a & 3) << 4]; }
    else if (n - i === 2) { var w = (bytes[i] << 8) | bytes[i + 1]; s += B64[w >>> 10] + B64[(w >>> 4) & 63] + B64[(w & 15) << 2]; }
    return s;
  }
  function unb64url(s) {
    if (!B64R) { B64R = new Int8Array(128); for (var q = 0; q < 128; q++) B64R[q] = -1; for (var r = 0; r < 64; r++) B64R[B64.charCodeAt(r)] = r; }
    var n = s.length;
    if (n % 4 === 1) return null;
    var out = new Uint8Array(Math.floor(n * 3 / 4)), o = 0, acc = 0, bits = 0;
    for (var i = 0; i < n; i++) {
      var c = s.charCodeAt(i), v = c < 128 ? B64R[c] : -1;
      if (v < 0) return null;
      acc = ((acc << 6) | v) & 0xFFFFFF; bits += 6;
      if (bits >= 8) { bits -= 8; out[o++] = (acc >>> bits) & 255; }
    }
    return out;
  }

  function plausible(o) {
    return !!o && typeof o === 'object' && !Array.isArray(o) && o.v === 1 &&
      Array.isArray(o.flights) && Array.isArray(o.reports) && Array.isArray(o.mods);
  }

  function encode(state) {
    try {
      var json = JSON.stringify(state);
      if (typeof json !== 'string') return '';
      var bytes = utf8(json), len = bytes.length;
      if (len > MAX_LEN) return '0' + b64url(bytes);
      var head = [], l = len;
      while (l > 127) { head.push((l & 127) | 128); l >>>= 7; }
      head.push(l);
      var ck = check16(bytes);
      head.push(ck >>> 8, ck & 255);
      return '1' + b64url(head.concat(compress(bytes)));
    } catch (e) { return ''; }
  }

  function decode(str) {
    try {
      if (typeof str !== 'string') return null;
      var s = str.replace(/\s+/g, '');
      // tolerate "#f=...", "f=..." or a whole link: "=" never occurs inside the encoded text
      var at = s.lastIndexOf('f=');
      if (at >= 0) s = s.slice(at + 2); else if (s.charAt(0) === '#') s = s.slice(1);
      var amp = s.indexOf('&');
      if (amp >= 0) s = s.slice(0, amp);
      if (s.length < 2 || s.length > 3000000) return null;
      var fmt = s.charAt(0), raw = unb64url(s.slice(1)), bytes;
      if (!raw) return null;
      if (fmt === '0') bytes = raw;
      else if (fmt === '1') {
        var pos = 0, len = 0, shift = 0, b;
        do {
          if (pos >= raw.length || shift > 21) return null;
          b = raw[pos++]; len |= (b & 127) << shift; shift += 7;
        } while (b & 128);
        if (pos + 2 > raw.length) return null;
        var ck = (raw[pos] << 8) | raw[pos + 1]; pos += 2;
        if (len < 2 || len > MAX_LEN || len > 4096 + (raw.length - pos) * 4096) return null;
        bytes = expand(raw, pos, len);
        if (check16(bytes) !== ck) return null;
      } else return null;
      var o = JSON.parse(unutf8(bytes));
      return plausible(o) ? o : null;
    } catch (e) { return null; }
  }

  /* ------------------------------------------------------------------ *
   * 2. The Bureau's printed vocabulary (only used when the app does not
   *    pass the printed fields in)
   * ------------------------------------------------------------------ */

  var AREAS = {
    move: 'Move my body', food: 'Food and drink', money: 'Money', phone: 'Phone and attention', sleep: 'Sleep',
    make: 'Learn or make something', people: 'People', home: 'Order and admin', stop: 'Stop or cut down', any: 'Something else'
  };
  var RES = {
    run: 'Running', gym: 'The gym', homefit: 'Yoga or exercise at home', walk: 'Walking more', swim: 'Swimming', 'class': 'A sport or a class',
    cook: 'Cooking at home', takeaway: 'Less takeaway', sugar: 'Less sugar and snacking', eatwell: 'Eating better in general',
    save: 'Saving', spend: 'Spending less', debt: 'Paying something off',
    scroll: 'Less scrolling', bedphone: 'No phone in bed', focus: 'Focus for work or study', read: 'Reading',
    earlier: 'To bed earlier', wake: 'Up earlier', calm: 'Sleeping better',
    language: 'A language', music: 'An instrument', write: 'Writing', draw: 'Drawing or a craft', study: 'A course, code, an exam',
    friends: 'Seeing friends', family: 'Calling family', present: 'Being present at home', newpeople: 'Meeting new people',
    tidy: 'A tidier home', paper: 'Paperwork and bills', organised: 'Getting organised',
    alcohol: 'Drinking', smoke: 'Smoking or vaping', gaming: 'Gaming', shopping: 'Buying things'
  };
  var CAUSES = {
    sofa: ['THE SOFA', 'The flight met a sofa in the evening and did not survive the encounter. This is an arrangement of furniture and daylight, not a defect of character.'],
    dark: ['THE DARK AND THE COLD', 'Conditions at the scheduled hour were dark, cold and wet. The flight plan had assumed July.'],
    work: ['ONE BAD WEEK', 'One week took all spare capacity. The plan carried none in reserve. The week is not on trial here, and neither is the pilot.'],
    ill: ['ILLNESS', 'The aircraft was grounded for repairs, correctly. No procedure existed for the first day back. That absence is the finding.'],
    trip: ['A TRIP', 'The routine was left at home and was not there on return. Routines do not travel and do not wait.'],
    phone: ['THE PHONE, IN THE HAND', 'The phone was within reach at every critical moment. Nothing else was.'],
    alone: ['SINGLE-HANDED OPERATION', 'The flight was operated single-handed, with nothing else on board sharing the load. That is a finding about the load, not about the pilot.'],
    dread: ['THE FIRST STEP, TOO TALL', 'The first step was built too tall for the door it had to go through. Somebody designed it that way. It can be rebuilt lower.'],
    toobig: ['AN OVERLOADED AIRCRAFT', 'The aircraft was loaded for a different pilot: one with more hours in the day. The load is the finding.'],
    money: ['A SHORTAGE OF FUNDS', 'Funds ran short and the flight was the first cost cut. The plan depended on money the month did not contain.'],
    chaos: ['AN IRREGULAR TIMETABLE', 'The plan required a regular week. No regular week was available at this address.'],
    reach: ['PROXIMITY', 'The thing was within arm\'s reach at the hour it is usually wanted. Distance was never part of the plan.'],
    company: ['PREVAILING TRAFFIC', 'Everyone else on board was doing it. A plan that only works in an empty room has a design fault.'],
    faded: ['NO SINGLE EVENT', 'No single event was found. The flight lost altitude gradually while nobody was looking at the instruments, which is the usual way.'],
    notmine: ['FILED BY SOMEONE ELSE', 'This flight was filed by someone else: a magazine, a relative, last January\'s mood.']
  };
  var AIRBORNE = {
    days: 'A FEW DAYS', weeks: 'ABOUT TWO WEEKS', month: 'ABOUT A MONTH', longer: 'LONGER', never: 'IT NEVER TOOK OFF'
  };
  var KINDS = { runs: 'RUNS UNATTENDED', starts: 'REMOVES STEPS', stops: 'ADDS DISTANCE' };
  var MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  var FOOTER = 'thesofadidit \u00B7 the pilot is never the cause';

  function toDate(v) {
    if (v == null || v === '') return null;
    if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
    var m = typeof v === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    var d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  function fmtDate(v, year) {
    var d = toDate(v);
    if (!d) return typeof v === 'string' ? v.toUpperCase() : '';
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + (year === false ? '' : ' ' + d.getFullYear());
  }
  // as the app prints dates on stamps: the year only when it is not this year
  function fmtShort(v) {
    var d = toDate(v);
    if (!d) return v == null || v === '' ? '' : fmtDate(v);
    return fmtDate(d, d.getFullYear() !== new Date().getFullYear());
  }
  // inside a sentence: "14 Feb"
  function fmtLow(v) {
    var d = toDate(v);
    if (!d) return '';
    var m = MONTHS[d.getMonth()];
    return d.getDate() + ' ' + m.charAt(0) + m.slice(1).toLowerCase() + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '');
  }
  function up(s) { return String(s == null ? '' : s).toUpperCase(); }
  function byId(list, id) {
    if (!Array.isArray(list) || id == null) return null;
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }
  function areaLabel(f) {
    if (!f) return '';
    if (f.res && f.res !== 'unnamed') {
      if (f.res === 'read' && f.area === 'phone') return 'Reading instead';
      if (RES[f.res]) return RES[f.res];
    }
    return AREAS[f.area] || '';
  }
  function isCovered(f) { return !!(f && (f.covered || f.cover || f.hidden || f.redact)); }
  function causeName(id) { return CAUSES[id] ? CAUSES[id][0] : up(id); }
  // title and kind in the app's order: the person's own card, the deck, the copy kept in the file
  function deckCard(id) {
    var deck = root.BUREAU_CARDS;
    if (id != null && Array.isArray(deck)) for (var i = 0; i < deck.length; i++) if (deck[i] && deck[i].id === id) return deck[i];
    return null;
  }
  function modTitle(m) {
    if (!m) return '';
    var c = deckCard(m.card);
    if (m.custom && m.custom.title) return String(m.custom.title);
    if (c && c.title) return String(c.title);
    return m.title ? String(m.title) : 'Modification';
  }
  // redacted: a modification the person wrote is their own words too, and only its number is drawn
  var OWN_WORDS = "in the pilot's own words";
  function ownWords(m) { return !!(m && m.custom && m.custom.title); }
  function modKind(m) {
    if (!m) return '';
    var c = deckCard(m.card);
    if (m.custom && m.custom.kind) return m.custom.kind;
    if (c && c.kind) return c.kind;
    return m.kind || '';
  }
  function modNo(m) {
    var n = Math.max(0, Math.floor(Number(m && m.n) || 0));
    return 'MOD ' + (n > 999 ? String(n) : ('00' + n).slice(-3));
  }
  function modStamp(m) {
    if (!m) return null;
    var checks = Array.isArray(m.checks) ? m.checks : [], last = checks.length ? checks[checks.length - 1] : null;
    var st = null;
    if (m.status === 'ordered') st = { word: 'ORDERED', sub: fmtShort(m.orderedAt) };
    else if (m.status === 'drifted') st = { word: 'DRIFTED', sub: fmtShort(m.driftedAt || (last && last.date)) };
    else if (m.status === 'retired') st = { word: 'RETIRED', sub: fmtShort(m.retiredAt || (last && last.date)) };
    else if (m.status === 'installed' || m.installedAt) {
      var re = m.reinstalledAt || (m.bolts > 0 && last && /re-?install/i.test(String(last.result)) ? last.date : null);
      st = re ? { word: 'RE-INSTALLED', sub: fmtShort(re) } : { word: 'INSTALLED', sub: fmtShort(m.installedAt) };
    }
    if (st) st.color = /INSTALLED$/.test(st.word) ? ORANGE : INK;
    return st;
  }

  var STAMP_WORDS = /^(RE-?INSTALLED|INSTALLED|ORDERED|RETIRED|DRIFTED|LANDED WITH HONOUR|RELEASED WITH HONOUR|RELEASED|NOT ACCEPTED|PLACED)\b[\s.:,\u00B7-]*(.*)$/;
  function parseStamp(s) {
    if (!s) return null;
    var word = '', sub = '', color = null;
    if (typeof s === 'object') {
      word = up(s.word || s.text || s.label || s.title || '');
      sub = up(s.sub || (s.date != null ? fmtShort(s.date) : ''));
      color = s.color || null;
    } else {
      var t = up(s).replace(/\s+/g, ' ').trim(), m = STAMP_WORDS.exec(t);
      if (m) { word = m[1]; sub = m[2]; }
      else {
        var d = /^(.*?)\s+(\d.*)$/.exec(t);
        if (d) { word = d[1]; sub = d[2]; } else word = t;
      }
    }
    if (!word) return null;
    if (!color) color = /^(RE-?INSTALLED|INSTALLED|PLACED)$/.test(word) ? ORANGE : INK;
    else if (color === 'orange') color = ORANGE; else if (color === 'ink') color = INK;
    return { word: word, sub: sub, color: color };
  }

  /* ------------------------------------------------------------------ *
   * 3. Drawing
   * ------------------------------------------------------------------ */

  var W = 1080, MG = 76, CW = W - 2 * MG, MAX_H = 14000;
  var PAPER = '#F3EFE6', INK = '#1B1B1B', ORANGE = '#E8501A', RULE = '#CFC8B8';
  var F_HEAD = '"Barlow Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  var F_TYPE = '"Courier Prime", "Courier New", Courier, monospace';
  var FONT_FILES = [
    ['Barlow Condensed', '700', 'barlow-condensed-latin-700-normal.woff2', '700 40px "Barlow Condensed"'],
    ['Courier Prime', '400', 'courier-prime-latin-400-normal.woff2', '400 30px "Courier Prime"'],
    ['Barlow Condensed', '600', 'barlow-condensed-latin-600-normal.woff2', '600 40px "Barlow Condensed"'],
    ['Courier Prime', '700', 'courier-prime-latin-700-normal.woff2', '700 30px "Courier Prime"']
  ];

  var fontsDone = null;
  function ensureFonts() {
    if (fontsDone) return fontsDone;
    if (!doc || !doc.fonts || typeof doc.fonts.load !== 'function') return Promise.resolve();
    var all = Promise.all(FONT_FILES.map(function (f) {
      return Promise.resolve().then(function () { return doc.fonts.load(f[3]); }).then(function (faces) {
        if (faces && faces.length) return null;
        // the page has not declared this face: take it from fonts/ beside this script
        if (typeof FontFace !== 'function' || !SCRIPT_URL) return null;
        var url = new URL('fonts/' + f[2], SCRIPT_URL).href;
        var face = new FontFace(f[0], 'url("' + url + '") format("woff2")', { weight: f[1], style: 'normal' });
        doc.fonts.add(face);
        return face.load();
      }).catch(function () { return null; });
    }));
    var guard = new Promise(function (res) { setTimeout(res, 4000); });
    var p = Promise.race([all, guard]);
    all.then(function () { fontsDone = p; });
    return p;
  }

  function makeCanvas(w, h) {
    var c = doc.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function toBlob(canvas) {
    return new Promise(function (resolve, reject) {
      function viaDataUrl() {
        try {
          var parts = canvas.toDataURL('image/png').split(','), bin = atob(parts[1]), a = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
          resolve(new Blob([a], { type: 'image/png' }));
        } catch (e) { reject(e); }
      }
      if (canvas.toBlob) canvas.toBlob(function (b) { if (b) resolve(b); else viaDataUrl(); }, 'image/png');
      else viaDataUrl();
    });
  }

  function graphemes(s) {
    try {
      if (typeof Intl !== 'undefined' && Intl.Segmenter) {
        var out = [], it = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)[Symbol.iterator](), r;
        while (!(r = it.next()).done) out.push(r.value.segment);
        return out;
      }
    } catch (e) { }
    return Array.from(s);
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // A sheet collects drawing operations while the layout is measured,
  // then replays them onto a canvas of exactly the height that was needed.
  function Sheet() {
    this.m = makeCanvas(8, 8).getContext('2d');
    this.ops = [];
  }
  Sheet.prototype.apply = function (c, st) {
    c.font = st.w + ' ' + st.s + 'px ' + st.f;
    if ('letterSpacing' in c) c.letterSpacing = ((st.tr || 0) * st.s).toFixed(2) + 'px';
    if ('direction' in c) c.direction = 'ltr';
    c.textBaseline = 'alphabetic';
  };
  Sheet.prototype.width = function (str, st) { this.apply(this.m, st); return this.m.measureText(str).width; };
  Sheet.prototype.fit = function (str, st, maxW) {
    var w = this.width(str, st);
    if (!maxW || w <= maxW) return st;
    var o = {}; for (var k in st) o[k] = st[k];
    o.s = Math.max(8, Math.floor(st.s * maxW / w * 100) / 100);
    return o;
  };
  Sheet.prototype.text = function (str, x, y, st, align, maxW) {
    var self = this; st = this.fit(str, st, maxW);
    this.ops.push(function (c) {
      self.apply(c, st);
      c.textAlign = align || 'left';
      c.fillStyle = st.color || INK;
      c.globalAlpha = st.alpha == null ? 1 : st.alpha;
      c.fillText(str, x, y);
      c.globalAlpha = 1;
    });
  };
  Sheet.prototype.rect = function (x, y, w, h, color, alpha) {
    this.ops.push(function (c) { c.globalAlpha = alpha == null ? 1 : alpha; c.fillStyle = color || INK; c.fillRect(x, y, w, h); c.globalAlpha = 1; });
  };
  Sheet.prototype.leader = function (x1, x2, y) {
    if (x2 - x1 < 12) return;
    this.ops.push(function (c) {
      c.fillStyle = INK; c.globalAlpha = 0.55;
      for (var x = Math.ceil(x1 / 12) * 12; x <= x2; x += 12) { c.beginPath(); c.arc(x, y - 3, 1.8, 0, 6.2832); c.fill(); }
      c.globalAlpha = 1;
    });
  };
  Sheet.prototype.wrap = function (str, st, maxW) {
    var self = this, out = [];
    this.apply(this.m, st);
    var m = this.m;
    String(str == null ? '' : str).split(/\r?\n/).forEach(function (para) {
      var words = para.replace(/\s+/g, ' ').trim().split(' '), line = '';
      for (var i = 0; i < words.length; i++) {
        var word = words[i], test = line ? line + ' ' + word : word;
        if (m.measureText(test).width <= maxW) { line = test; continue; }
        if (line) out.push(line);
        line = word;
        if (m.measureText(line).width > maxW) { // one unbroken run wider than the column
          var g = graphemes(line), part = '';
          for (var k = 0; k < g.length; k++) {
            if (part && m.measureText(part + g[k]).width > maxW) { out.push(part); part = g[k]; } else part += g[k];
          }
          line = part;
        }
      }
      out.push(line);
    });
    void self;
    return out;
  };
  Sheet.prototype.para = function (str, x, y, st, maxW, lh) {
    var lines = this.wrap(str, st, maxW);
    for (var i = 0; i < lines.length; i++) this.text(lines[i], x, y + i * lh, st, 'left', maxW);
    return y + lines.length * lh;
  };
  Sheet.prototype.render = function (h) {
    var canvas = makeCanvas(W, h), c = canvas.getContext('2d');
    c.fillStyle = PAPER; c.fillRect(0, 0, W, h);
    for (var i = 0; i < this.ops.length; i++) { c.save(); this.ops[i](c); c.restore(); }
    return canvas;
  };

  // --- stamps ---------------------------------------------------------
  function stampBox(sh, st, size) {
    var ws = { w: 700, s: size, f: F_HEAD, tr: 0.1 }, ss = { w: 600, s: Math.round(size * 0.46), f: F_HEAD, tr: 0.14 };
    var padX = size * 0.5, padY = size * 0.36, cap = size * 0.72, gap = st.sub ? size * 0.24 : 0, subCap = st.sub ? ss.s * 0.72 : 0;
    var ww = sh.width(st.word, ws) - ws.tr * size, sw = st.sub ? sh.width(st.sub, ss) - ss.tr * ss.s : 0;
    return {
      ws: ws, ss: ss, cap: cap, gap: gap, subCap: subCap, padY: padY,
      w: Math.ceil(Math.max(ww, sw) + 2 * padX), h: Math.ceil(padY * 2 + cap + gap + subCap)
    };
  }
  function seedOf(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  // st: {word, sub, color}; (cx, cy) is the centre; returns nothing, pushes one op
  Sheet.prototype.stamp = function (st, cx, cy, size, deg, box) {
    var sh = this, b = box || stampBox(this, st, size);
    this.ops.push(function (c) {
      var pad = 8, off = makeCanvas(b.w + pad * 2, b.h + pad * 2), o = off.getContext('2d');
      var lw = Math.max(3, size * 0.09), lw2 = Math.max(1.5, size * 0.03), inset = lw + size * 0.09;
      o.translate(pad, pad);
      o.strokeStyle = st.color; o.fillStyle = st.color; o.lineJoin = 'round';
      o.lineWidth = lw; roundRect(o, lw / 2, lw / 2, b.w - lw, b.h - lw, size * 0.08); o.stroke();
      o.lineWidth = lw2; roundRect(o, inset, inset, b.w - inset * 2, b.h - inset * 2, size * 0.04); o.stroke();
      sh.apply(o, b.ws); o.textAlign = 'center'; o.fillStyle = st.color;
      o.fillText(st.word, b.w / 2 + b.ws.tr * size / 2, b.padY + b.cap);
      if (st.sub) { sh.apply(o, b.ss); o.textAlign = 'center'; o.fillText(st.sub, b.w / 2 + b.ss.tr * b.ss.s / 2, b.padY + b.cap + b.gap + b.subCap); }
      // uneven ink: small bare patches, the same every time for the same stamp
      var seed = seedOf(st.word + '|' + st.sub) || 1;
      function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
      o.globalCompositeOperation = 'destination-out';
      var dots = Math.round(b.w * b.h / 150);
      for (var i = 0; i < dots; i++) {
        var r = rnd(); r = 0.5 + r * r * (size * 0.035);
        o.globalAlpha = 0.35 + rnd() * 0.65;
        o.beginPath(); o.arc(rnd() * b.w, rnd() * b.h, r, 0, 6.2832); o.fill();
      }
      for (var k = 0; k < 4; k++) {
        o.globalAlpha = 0.35; o.lineWidth = 0.8 + rnd() * 1.2; o.strokeStyle = '#000';
        var sx = rnd() * b.w, sy = rnd() * b.h;
        o.beginPath(); o.moveTo(sx, sy); o.lineTo(sx + (rnd() - 0.3) * size * 1.6, sy + (rnd() - 0.5) * size * 0.3); o.stroke();
      }
      c.translate(cx, cy); c.rotate(deg * Math.PI / 180);
      c.globalAlpha = 0.9;
      try { c.globalCompositeOperation = 'multiply'; } catch (e) { }
      c.drawImage(off, -off.width / 2, -off.height / 2);
    });
  };

  // --- shared furniture -------------------------------------------------
  var ST = {
    h1: { w: 700, s: 50, f: F_HEAD, tr: 0.06 },
    form: { w: 600, s: 34, f: F_HEAD, tr: 0.06 },
    h2: { w: 600, s: 37, f: F_HEAD, tr: 0.06 },
    label: { w: 600, s: 31, f: F_HEAD, tr: 0.06 },
    sect: { w: 700, s: 32, f: F_HEAD, tr: 0.08 },
    value: { w: 400, s: 35, f: F_TYPE },
    body: { w: 400, s: 37, f: F_TYPE },
    mod: { w: 700, s: 38, f: F_TYPE },
    small: { w: 600, s: 29, f: F_HEAD, tr: 0.08, alpha: 0.72 },
    foot: { w: 400, s: 27, f: F_TYPE, alpha: 0.78 }
  };

  function header(sh, form, heading, date) {
    var y = 132;
    var formW = form ? sh.width(form, ST.form) + 28 : 0;
    sh.text('BUREAU OF FALLEN RESOLUTIONS', MG, y, ST.h1, 'left', CW - formW);
    if (form) sh.text(form, W - MG, y, ST.form, 'right');
    y += 58;
    var dateW = date ? sh.width(date, ST.h2) + 28 : 0;
    if (sh.width(heading, ST.h2) <= CW - dateW) sh.text(heading, MG, y, ST.h2, 'left');
    else {
      var lines = sh.wrap(heading, ST.h2, CW - dateW);
      for (var i = 0; i < lines.length; i++) { sh.text(lines[i], MG, y, ST.h2, 'left', CW - dateW); if (i < lines.length - 1) y += 46; }
    }
    if (date) sh.text(date, W - MG, y, ST.h2, 'right');
    y += 26;
    sh.rect(MG, y, CW, 3, INK);
    sh.rect(MG, y + 8, CW, 1.5, INK);
    return y + 9.5;
  }
  // The footer names the page when the caller says where it lives (opts.address, no scheme): that is how a person
  // holding only the image finds the page again. Without one it prints as before.
  function footerText(address) {
    var a = typeof address === 'string' ? address.replace(/^[a-z]+:\/\//i, '').replace(/[?#].*$/, '').replace(/\s+/g, '').replace(/\/+$/, '') : '';
    if (a.length > 60) a = '';              // too long to stay legible on one line of the sheet
    return a ? a + ' \u00B7 the pilot is never the cause' : FOOTER;
  }
  function footer(sh, h, address) {
    sh.rect(MG, h - 112, CW, 2, RULE);
    sh.text(footerText(address), W / 2, h - 62, ST.foot, 'center', CW);
  }
  function faint(sh, y) { sh.rect(MG, y, CW, 2, RULE); }

  // one "LABEL ...... value" row; returns the next baseline
  var VX = MG + 352, VW = W - MG - VX, ROW = 50;
  function row(sh, y, label, value, opt) {
    opt = opt || {};
    var lab = up(label), ls = sh.fit(lab, ST.label, VX - MG - 40), lw = sh.width(lab, ls);
    sh.text(lab, MG, y, ls, 'left');
    sh.leader(MG + lw + 12, VX - 16, y);
    var val = String(value == null ? '' : value);
    if (opt.bar) {
      var lines = val ? sh.wrap(val, ST.value, VW) : [''];
      for (var i = 0; i < lines.length; i++) {
        var bw = val ? Math.min(VW, Math.max(60, sh.width(lines[i], ST.value))) : 330;
        sh.rect(VX, y + i * ROW - 28, bw, 35, INK);
      }
      return y + lines.length * ROW + 6;
    }
    if (opt.stamp) {
      var ss = { w: 700, s: 31, f: F_HEAD, tr: 0.08 }, t = up(val), tw = sh.width(t, ss) - ss.tr * ss.s;
      if (tw + 32 <= VW) {
        var bx = VX, by = y - 35, bw2 = tw + 32, bh = 46;
        sh.ops.push(function (c) {
          c.translate(bx, by + bh / 2); c.rotate(-1.3 * Math.PI / 180);
          c.globalAlpha = 0.92; c.strokeStyle = INK; c.lineWidth = 3;
          roundRect(c, 1.5, -bh / 2 + 1.5, bw2 - 3, bh - 3, 3); c.stroke();
          sh.apply(c, ss); c.fillStyle = INK; c.textAlign = 'left';
          c.fillText(t, 16, 11);
        });
        return y + ROW + 12;
      }
    }
    return sh.para(val, VX, y, ST.value, VW, ROW) + 6;
  }

  // --- the report -----------------------------------------------------
  function reportData(state, reportId, opts, extra) {
    opts = opts || {};
    var f = {}, k;
    for (k in opts) f[k] = opts[k];
    if (extra && typeof extra === 'object') for (k in extra) f[k] = extra[k];
    var redact = f.redact !== false;
    var reports = state && Array.isArray(state.reports) ? state.reports : [];
    var rep = byId(reports, reportId);
    if (!rep) for (var i = 0; i < reports.length; i++) if (reports[i] && reports[i].no === reportId) rep = reports[i];
    var flight = rep ? byId(state.flights, rep.flight) : null;
    var mod = rep ? byId(state.mods, rep.mod) : null;
    if (rep && !mod && Array.isArray(state.mods)) for (var j = 0; j < state.mods.length; j++) if (state.mods[j] && state.mods[j].report === rep.id) { mod = state.mods[j]; break; }
    // "Redact the subject" decides. Ticked (the default), the subject is barred, and so is the category of a flight
    // that is covered on screen. Unticked on purpose, the report prints as typed, covered on screen or not.
    var covered = redact;
    var pre = !!(rep && rep.kind === 'preflight');
    var notmine = !!(rep && rep.cause === 'notmine' && !pre);
    var d = { form: f.form === undefined ? 'FORM 7' : f.form, lines: [], redactAll: covered, address: f.address };

    var no = f.no != null ? String(f.no) : (rep ? String(rep.no || '') : '');
    d.heading = f.heading ? up(f.heading) : (/^\d{2}-\d{3,}$/.test(no) || !no ? (pre ? (f.inFlight ? 'ORDERED IN FLIGHT, NO. ' : 'PRE-FLIGHT ORDER NO. ') : 'INVESTIGATION NO. ') + no : up(no));
    d.date = f.date != null ? fmtDate(f.date) : (rep ? fmtDate(rep.date) : fmtDate(new Date()));

    var lines = [];
    if (Array.isArray(f.lines)) {
      f.lines.forEach(function (l) {
        if (!l) return;
        if (typeof l === 'string') { var m = /^(.*?)\s*\.{3,}\s*(.*)$/.exec(l); l = m ? { label: m[1], value: m[2] } : { label: '', value: l }; }
        lines.push({ label: String(l.label == null ? '' : l.label), value: l.value == null ? '' : String(l.value), bar: !!(l.redact || l.covered || l.bar) });
      });
    } else if (rep) {
      // the same rows, in the same order, as the report on the screen
      var words = flight && flight.words ? String(flight.words) : '';
      if (words) lines.push({ label: 'SUBJECT', value: '"' + words + '"' });
      else lines.push({ label: 'SUBJECT', value: 'NOT STATED', open: true });   // nothing was typed: nothing to bar
      if (flight) lines.push({ label: 'CATEGORY', value: up(areaLabel(flight)), bar: covered && isCovered(flight) });
      if (pre) lines.push({ label: f.inFlight ? 'TOOK OFF' : 'TAKE-OFF', value: flight && toDate(flight.started) ? fmtDate(flight.started) : 'DATE NOT RECORDED' });
      else if (rep.airborne != null && rep.airborne !== '') lines.push({ label: 'AIRBORNE', value: AIRBORNE[rep.airborne] || up(rep.airborne) });
      else if (rep.kind === 'crash' && flight && toDate(flight.started) && toDate(flight.downAt || rep.date)) lines.push({ label: 'AIRBORNE', value: 'TOOK OFF ' + fmtDate(flight.started, false) + '. REPORTED DOWN ' + fmtDate(rep.date || flight.downAt, false) + '.' });
      else lines.push({ label: 'AIRBORNE', value: 'NOT RECORDED' });
      if (rep.cause) lines.push({ label: pre ? 'LIKELIEST CAUSE' : 'PROBABLE CAUSE', value: causeName(rep.cause) });
      if (!notmine) lines.push({ label: 'CONTRIBUTING FACTOR', value: rep.cause2 ? causeName(rep.cause2) : 'NONE ENTERED' });
      if (!pre) {
        var prior = [];
        for (var p = 0; p < reports.length; p++) { if (reports[p] === rep) break; if (reports[p] && reports[p].cause && reports[p].kind !== 'preflight' && reports[p].flight === rep.flight) prior.push(reports[p]); }
        prior = prior.slice(-3);
        if (prior.length) lines.push({ label: 'PRIOR FINDINGS', value: prior.map(function (x) { return causeName(x.cause) + ' (' + x.no + ')'; }).join(', ') });
      }
    }
    var hasPilot = false, after = -1;
    lines.forEach(function (l, ix) {
      if (/^\s*subject\s*$/i.test(l.label) && covered && !l.open) l.bar = true;
      if (/pilot error/i.test(l.label)) { hasPilot = true; l.stamp = true; }
      if (/cause|factor/i.test(l.label)) after = ix;
    });
    if (!hasPilot) lines.splice(after >= 0 ? after + 1 : lines.length, 0, { label: 'PILOT ERROR', value: 'NOT ACCEPTED AS A FINDING', stamp: true });
    d.lines = lines;

    d.findingHead = f.findingHead ? up(f.findingHead) : (pre && f.finding == null ? 'ORDER' : 'FINDING');
    d.finding = f.finding != null ? String(f.finding)
      : pre ? (f.inFlight ? 'The Bureau orders one more modification to the airframe, in flight.' : 'The Bureau accepts January energy in one form only: installed modifications.')
        : (rep && CAUSES[rep.cause] ? CAUSES[rep.cause][1] : '');
    // the same cause as an earlier report: say so, as the screen does
    d.repeat = '';
    if (rep && !pre && !notmine && f.finding == null && !Array.isArray(f.lines)) {
      // "not enough" is said only of a modification that was actually installed; one merely ordered is called that
      var hit = null, wasIn = false, wasOrdered = false;
      for (var q = 0; q < reports.length; q++) {
        if (reports[q] === rep) break;
        // the same flight only, as on the screen: another flight's history is not this one's
        if (reports[q] && reports[q].kind !== 'preflight' && reports[q].flight === rep.flight && (reports[q].cause === rep.cause || reports[q].cause2 === rep.cause)) {
          hit = reports[q];
          var hm = byId(state.mods, hit.mod);
          if (hm && hm.flight !== rep.flight) hm = null;
          if (hm && toDate(hm.installedAt)) wasIn = true; else if (hm) wasOrdered = true;
        }
      }
      if (hit) d.repeat = wasIn
        ? 'REPEAT CAUSE. The earlier modification was not enough. That is information about the modification, not about the pilot.'
        : wasOrdered
          ? 'REPEAT CAUSE. A modification was ordered against it last time and has not been installed yet. That is information about the paperwork, not about the pilot.'
          : 'REPEAT CAUSE. No modification was installed against it last time. That is information about the paperwork, not about the pilot.';
    }

    var own = f.modTitle != null;             // the app passed its own printed modification
    if (notmine) mod = null;
    d.modHead = f.modHead ? up(f.modHead) : (own || mod ? (rep && rep.bolt ? 'ONE MORE BOLT ORDERED' : 'MODIFICATION ORDERED') : (notmine ? 'ORDER' : 'MODIFICATION'));
    d.modNo = f.modNo != null ? up(f.modNo) : (!own && mod && mod.n != null ? modNo(mod) : '');
    // a modification of a flight that is covered on screen would name it: with the subject redacted, its title is not drawn
    d.modTitle = own ? String(f.modTitle) : (mod ? (covered && isCovered(flight) ? 'COVERED' : covered && ownWords(mod) ? 'I' + OWN_WORDS.slice(1) : modTitle(mod)) : (notmine ? 'NO MODIFICATION ORDERED.' : (rep ? 'NONE ORDERED YET.' : '')));
    var kind = f.kind != null ? f.kind : (own ? '' : modKind(mod));
    d.modNote = KINDS[kind] || up(kind || '');
    d.stamp = f.stamp !== undefined ? parseStamp(f.stamp) : (own ? null : (mod ? modStamp(mod) : (notmine ? { word: 'RELEASED WITH HONOUR', sub: rep ? fmtShort(rep.date) : '' } : null)));
    if (d.stamp && !d.stamp.color) d.stamp.color = /^(RE-?INSTALLED|INSTALLED)$/.test(d.stamp.word) ? ORANGE : INK;
    return d;
  }

  function paintReport(d) {
    var sh = new Sheet(), y = header(sh, d.form, d.heading, d.date);
    y += 70;
    d.lines.forEach(function (l) { y = row(sh, y, l.label, l.value, l); });
    y -= 14;
    if (d.finding) {
      faint(sh, y); y += 62;
      sh.text(d.findingHead, MG, y, ST.sect, 'left', CW); y += 56;
      y = sh.para(d.finding, MG, y, ST.body, CW, 54);
      if (d.repeat) y = sh.para(d.repeat, MG, y + 16, ST.value, CW, ROW);
      y -= 14;
    }
    if (d.modTitle || d.stamp) {
      faint(sh, y); y += 62;
      var noW = d.modNo ? sh.width(d.modNo, ST.sect) + 28 : 0;
      sh.text(d.modHead, MG, y, ST.sect, 'left', CW - noW);
      if (d.modNo) sh.text(d.modNo, W - MG, y, ST.sect, 'right');
      y += 58;
      if (d.modTitle) y = sh.para(d.modTitle, MG, y, ST.mod, CW, 55);
      var noteY = y + 8;
      if (d.stamp) {
        var size = 66, box = stampBox(sh, d.stamp, size);
        while (box.w > CW * 0.74 && size > 30) { size -= 4; box = stampBox(sh, d.stamp, size); }
        var noteW = d.modNote ? sh.width(d.modNote, ST.small) : 0;
        var side = noteW + box.w + 60 <= CW;
        var top = y - 6 + (side ? 0 : (d.modNote ? 52 : 0));
        sh.stamp(d.stamp, W - MG - box.w / 2 - 22, top + box.h / 2 + 18, size, -6, box);
        if (d.modNote) sh.text(d.modNote, MG, noteY, ST.small, 'left', CW);
        y = top + box.h + 62;
      } else if (d.modNote) { sh.text(d.modNote, MG, noteY, ST.small, 'left', CW); y = noteY + 30; }
    }
    var h = Math.max(1350, Math.ceil(y + 150));
    footer(sh, h, d.address);
    return sh.render(h);
  }

  function reportImage(state, reportId, opts, extra) {
    return ensureFonts().then(function () {
      var d = reportData(state || {}, reportId, opts, extra);
      return toBlob(paintReport(d));
    });
  }

  // --- the interim / final report --------------------------------------
  function logData(state, o) {
    o = o || {};
    var d = { form: o.form || '', title: '', lines: [], mods: [], address: o.address };
    var now = new Date(), isFinal = now.getTime() >= new Date(2027, 5, 30).getTime();
    d.title = up(o.title || ((isFinal ? 'FINAL REPORT' : 'INTERIM REPORT') + ' AS OF ' + fmtDate(now)));
    var s = state || {}, mods = Array.isArray(s.mods) ? s.mods : [], reps = Array.isArray(s.reports) ? s.reports : [], fl = Array.isArray(s.flights) ? s.flights : [];
    if (Array.isArray(o.lines)) d.lines = o.lines.map(function (l) { return l == null ? '' : (typeof l === 'object' ? (l.heading != null ? '# ' + l.heading : l.label != null ? up(l.label) + ' .... ' + (l.value == null ? '' : l.value) : String(l.text || '')) : String(l)); });
    else {
      var inv = reps.filter(function (r) { return r && r.kind !== 'preflight'; });
      d.lines.push('INVESTIGATIONS OPENED .... ' + inv.length);
      var count = {}, order = [];
      reps.forEach(function (r) { if (!r) return; [r.cause, r.cause2].forEach(function (c) { if (!c) return; if (!count[c]) { count[c] = 0; order.push(c); } count[c]++; }); });
      order.sort(function (a, b) { return count[b] - count[a]; });
      if (order.length) { d.lines.push(''); d.lines.push('CAUSES FOUND'); order.forEach(function (c) { d.lines.push(causeName(c) + (count[c] > 1 ? ' (' + count[c] + ')' : '')); }); }
      // a flight that was not being tracked, reported after the file existed: its first report is not the file's first
      var reportedLater = function (f) {
        for (var i = 0; i < reps.length; i++) if (reps[i] && reps[i].flight === f.id && reps[i].kind !== 'preflight') return (reps[i].kind === 'crash' || reps[i] !== reps[0]) && toDate(reps[i].date) ? reps[i] : null;
        return null;
      };
      if (fl.length) {
        d.lines.push(''); d.lines.push('FLIGHTS');
        fl.forEach(function (f) {
          if (!f) return;
          var when = function (v, lead) { var t = fmtLow(v); return t ? lead + t : ''; };
          var st = f.status === 'airborne' ? 'AIRBORNE.' + when(f.started, ' Took off ') + (toDate(f.started) ? '.' : '') + (toDate(f.resumedAt) ? ' Back in the air ' + fmtLow(f.resumedAt) + '.' : '')
            : f.status === 'landed' ? (f.released ? 'RELEASED WITH HONOUR' : 'LANDED WITH HONOUR') + when(f.landedAt || f.downAt, ' ') + '.'
              : f.never && !toDate(f.downAt) ? 'DID NOT TAKE OFF.'
                : toDate(f.downAt) ? 'REPORTED DOWN' + when(f.downAt, ' ') + '.'
                  : reportedLater(f) ? 'REPORTED DOWN ' + fmtLow(reportedLater(f).date) + '.'
                    : 'WENT DOWN before this file was opened.';
          d.lines.push(areaLabel(f) + ': ' + st); // the person's own words are never drawn unless the app passes them
        });
      }
      var first = toDate(s.created) || (reps[0] && toDate(reps[0].date));
      var inPlace = mods.filter(function (m) { return m && m.status === 'installed'; });
      if (inPlace.length) { d.lines.push(''); d.lines.push('What is different on this airframe' + (first ? ' since ' + fmtDate(first) : '') + ':'); }
    }
    if (Array.isArray(o.mods)) d.mods = o.mods.map(function (m) { return m ? { title: String(m.title == null ? '' : m.title), note: m.kind ? (KINDS[m.kind] || up(m.kind)) : (m.note ? String(m.note) : ''), stamp: parseStamp(m.stamp) } : null; }).filter(Boolean);
    else if (!Array.isArray(o.lines)) d.mods = mods.filter(function (m) { return m && m.status === 'installed'; }).map(function (m) {
      return { title: modNo(m) + '  ' + modTitle(m), note: KINDS[modKind(m)] || '', stamp: modStamp(m) };
    });
    // redacted unless the caller says redact: false, as in the report
    if (o.redact !== false) mods.forEach(function (m) {
      if (!ownWords(m)) return;
      var typed = modNo(m) + '  ' + modTitle(m);
      d.lines = d.lines.map(function (l) { return l.split(typed).join(modNo(m) + ' (' + OWN_WORDS + ')'); });
      d.mods.forEach(function (x) { if (x.title === typed) x.title = modNo(m) + ': ' + OWN_WORDS; });
    });
    d.modsTitle = o.modsTitle ? up(o.modsTitle) : '';
    return d;
  }

  function paintLog(d) {
    var sh = new Sheet(), y = header(sh, d.form, d.title, ''), cut = false;
    y += 70;
    for (var i = 0; i < d.lines.length; i++) {
      if (y > MAX_H - 500) { cut = true; break; }
      var l = d.lines[i];
      if (!l.replace(/\s+/g, '')) { y += 26; continue; }
      var lead = /^(.{1,40}?)\s*\.{3,}\s*(.+)$/.exec(l);
      if (lead && sh.width(up(lead[1]), ST.label) <= VX - MG - 40) { y = row(sh, y, lead[1], lead[2]); continue; }
      // a heading: "# text", or a short line in capitals that opens a block (blank line before, text after)
      var mark = /^#\s+(.*)$/.exec(l), blank = function (t) { return t == null || !String(t).replace(/\s+/g, ''); };
      if (mark || (l === l.toUpperCase() && /[A-Z]/.test(l) && l.length <= 44 && !/[.:,;]$/.test(l.trim()) && (i === 0 || blank(d.lines[i - 1])) && !blank(d.lines[i + 1]))) {
        y += 14; sh.text(mark ? up(mark[1]) : l, MG, y, ST.sect, 'left', CW); y += 54; continue;
      }
      y = sh.para(l, MG, y, ST.value, CW, ROW) + 4;
    }
    if (d.mods.length && !cut) {
      y += 8;
      if (d.modsTitle) { y += 14; sh.text(d.modsTitle, MG, y, ST.sect, 'left', CW); y += 40; }
      faint(sh, y - 22);
      for (var k = 0; k < d.mods.length; k++) {
        if (y > MAX_H - 500) { cut = true; break; }
        var m = d.mods[k], size = 36, box = m.stamp ? stampBox(sh, m.stamp, size) : null;
        while (box && box.w > CW * 0.42 && size > 18) { size -= 2; box = stampBox(sh, m.stamp, size); }
        var tw = CW - (box ? box.w + 44 : 0), top = y;
        y += 38;
        var yy = sh.para(m.title, MG, y, ST.value, tw, ROW);
        if (m.note) { sh.text(m.note, MG, yy - 6, ST.small, 'left', tw); yy += 36; }
        var bottom = yy - 22;
        if (box) {
          var need = top + 18 + box.h + 26;
          sh.stamp(m.stamp, W - MG - box.w / 2 - 10, top + 20 + box.h / 2 + 6, size, k % 2 ? 4 : -5, box);
          if (bottom < need) bottom = need;
        }
        y = bottom;
        if (k < d.mods.length - 1) faint(sh, y);
        y += 22;
      }
    }
    if (cut) { y += 20; sh.text('CONTINUED IN THE FILE.', MG, y, ST.small, 'left', CW); y += 30; }
    var h = Math.max(1080, Math.ceil(y + 150));
    footer(sh, h, d.address);
    return sh.render(h);
  }

  function logImage(state, o) {
    return ensureFonts().then(function () { return toBlob(paintLog(logData(state, o))); });
  }

  /* ------------------------------------------------------------------ *
   * 4. Calendar file
   * ------------------------------------------------------------------ */

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(y, m, d) { return String(y) + pad2(m + 1) + pad2(d); }
  function icsText(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function fold(line) {
    var out = [], cur = '', bytes = 0, limit = 75;
    var chars = Array.from(line);
    for (var i = 0; i < chars.length; i++) {
      var cp = chars[i].codePointAt(0), n = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
      if (bytes + n > limit) { out.push(cur); cur = ' '; bytes = 1; }
      cur += chars[i]; bytes += n;
    }
    out.push(cur);
    return out.join('\r\n');
  }

  // one: a Date. Then the file holds that single day and nothing else.
  function ics(state, baseUrl, one, words) {
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    var url = String(baseUrl == null ? '' : baseUrl).replace(/[\u0000-\u001f\u007f]/g, '').trim();
    var cur = y * 12 + m, end = 2027 * 12 + 5, days = [], k;
    if (cur > end) for (k = cur + 1; k <= cur + 6; k++) days.push({ y: Math.floor(k / 12), m: k % 12, d: 1 });
    else {
      for (k = cur + 1; k <= end; k++) days.push({ y: Math.floor(k / 12), m: k % 12, d: 1 });
      days.push({ y: 2027, m: 5, d: 30, last: true });
    }
    if (one) days = [{ y: one.getFullYear(), m: one.getMonth(), d: one.getDate(), one: true }];
    var stamp = now.getUTCFullYear() + pad2(now.getUTCMonth() + 1) + pad2(now.getUTCDate()) + 'T' +
      pad2(now.getUTCHours()) + pad2(now.getUTCMinutes()) + pad2(now.getUTCSeconds()) + 'Z';
    var desc = one ? (words && words.desc ? words.desc + ' Is it still there? ' : '') + 'Stopped? Nothing is owed: ' + url + ' Still going? Move this entry six weeks on.'
      : 'One question per modification. Any answer is acceptable. Nothing is owed.' + (url ? ' ' + url : '');
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Sofa Did It//Bureau of Fallen Resolutions//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    days.forEach(function (e) {
      var next = new Date(e.y, e.m, e.d + 1);
      L.push('BEGIN:VEVENT');
      L.push('UID:' + (e.last ? 'final-report-' : e.one ? 'one-date-' : 'inspection-') + ymd(e.y, e.m, e.d) + '@thesofadidit');
      L.push('DTSTAMP:' + stamp);
      if (e.one) {   /* half past seven in the evening, wherever the phone is: an all-day entry shows no alert on many phones */
        L.push('DTSTART:' + ymd(e.y, e.m, e.d) + 'T' + (words && words.at || '193000'));
        L.push('DTEND:' + ymd(e.y, e.m, e.d) + 'T' + (words && words.at ? '161500' : '194500'));
      } else {
        L.push('DTSTART;VALUE=DATE:' + ymd(e.y, e.m, e.d));
        L.push('DTEND;VALUE=DATE:' + ymd(next.getFullYear(), next.getMonth(), next.getDate()));
      }
      L.push('SUMMARY:' + icsText(e.one ? (words && words.title) || 'The sofa did it: is it still there?' : e.last ? 'Bureau: final report' : 'Bureau inspection (the modifications, not the pilot)'));
      L.push('DESCRIPTION:' + icsText(desc));
      if (/^https?:\/\/\S+$/i.test(url)) L.push('URL:' + url);
      L.push('TRANSP:TRANSPARENT');
      if (e.one) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText((words && words.title) || 'The sofa did it: is it still there?'), 'TRIGGER:PT0M', 'END:VALARM');
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }

  /* ------------------------------------------------------------------ *
   * 5. Share, copy, download
   * ------------------------------------------------------------------ */

  function download(blob, filename) {
    var url = URL.createObjectURL(blob), a = doc.createElement('a');
    a.href = url; a.download = filename || 'file'; a.rel = 'noopener';
    a.style.position = 'fixed'; a.style.left = '-9999px'; a.style.top = '0';
    (doc.body || doc.documentElement).appendChild(a);
    a.click();
    setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 1000);
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) { } }, 60000);
  }

  function share(blob, filename) {
    return Promise.resolve().then(function () {
      if (typeof blob === 'string') blob = new Blob([blob], { type: 'text/plain;charset=utf-8' });
      filename = filename || 'bureau-report.png';
      var file = null;
      try { if (typeof File === 'function') file = new File([blob], filename, { type: blob.type || 'application/octet-stream' }); } catch (e) { file = null; }
      // A share sheet rarely lists a calendar; a calendar file is saved so the phone can open it.
      var cal = /calendar/i.test(blob.type || '') || /\.ics$/i.test(filename);
      var can = false;
      try { can = !!(!cal && file && nav && typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [file] })); } catch (e) { can = false; }
      // resolves to what actually happened: 'shared', 'downloaded', or 'cancelled' (the sheet was closed: nothing was saved)
      if (!can) { download(blob, filename); return 'downloaded'; }
      return nav.share({ files: [file] }).then(function () { return 'shared'; }, function (err) {
        if (err && err.name === 'AbortError') return 'cancelled';
        download(blob, filename);                           // e.g. NotAllowedError: the tap was too long ago
        return 'downloaded';
      });
    });
  }

  function copy(text) {
    text = String(text == null ? '' : text);
    function legacy() {
      try {
        var ta = doc.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.setAttribute('aria-hidden', 'true');
        ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '-9999px'; ta.style.opacity = '0'; ta.style.fontSize = '16px';
        var active = doc.activeElement;
        (doc.body || doc.documentElement).appendChild(ta);
        ta.focus(); ta.select();
        try { ta.setSelectionRange(0, text.length); } catch (e) { }
        var ok = false;
        try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
        ta.parentNode.removeChild(ta);
        try { if (active && active.focus) active.focus(); } catch (e) { }
        return !!ok;
      } catch (e) { return false; }
    }
    return Promise.resolve().then(function () {
      if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
        return nav.clipboard.writeText(text).then(function () { return true; }, function () { return legacy(); });
      }
      return legacy();
    }).catch(function () { return false; });
  }

  function downloadText(text, filename, mime) {
    try {
      download(new Blob([String(text == null ? '' : text)], { type: mime || 'text/plain;charset=utf-8' }), filename || 'file.txt');
      return true;
    } catch (e) { return false; }
  }

  root.BureauFile = {
    version: 1,
    encode: encode,
    decode: decode,
    reportImage: reportImage,
    logImage: logImage,
    ics: ics,
    share: share,
    copy: copy,
    downloadText: downloadText
  };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));
