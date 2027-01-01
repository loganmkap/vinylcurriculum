// Chess: the rules, and how Logan and Jim pick their moves. The same engine as the phone app.
// Runs on the page for the rules, and as a background worker for the thinking.
// Squares run 0-63 from a1 to h8. White pieces are positive, black negative. 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king.
var Chess = (function () {
  var NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], LETTERS = ' nbrq', VALUES = [0, 100, 320, 330, 500, 900, 0], MATE = 100000;
  var KEPT = []; for (var z = 0; z < 64; z++) KEPT.push(15);
  KEPT[0] = 13; KEPT[7] = 14; KEPT[4] = 12; KEPT[56] = 7; KEPT[63] = 11; KEPT[60] = 3;

  function name(s) { return 'abcdefgh'[s & 7] + ((s >> 3) + 1); }
  function parse(fen) {
    var p = fen.split(' '), b = {s: new Int8Array(64), w: p[1] === 'w', c: 0, e: -1, q: +p[4] || 0, k: [4, 60]}, r = 7, f = 0;
    p[0].split('').forEach(function (x) {
      if (x === '/') { r--; f = 0; } else if (+x) f += +x; else {
        var v = 'pnbrqk'.indexOf(x.toLowerCase()) + 1, white = x < 'a';
        if (v === 6) b.k[white ? 0 : 1] = r * 8 + f;
        b.s[r * 8 + f++] = white ? v : -v;
      }
    });
    'KQkq'.split('').forEach(function (x, i) { if (p[2].indexOf(x) > -1) b.c |= 1 << i; });
    if (p[3] !== '-') b.e = 'abcdefgh'.indexOf(p[3][0]) + (p[3][1] - 1) * 8;
    return b;
  }
  function start() { return parse('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'); }
  function copy(b) { return {s: b.s.slice(), w: b.w, c: b.c, e: b.e, q: b.q, k: b.k.slice()}; }

  /* ---- Moving ---- */
  function make(b, m) {
    var s = b.s, f = m.f, t = m.t, p = s[f], g = p > 0 ? 1 : -1, a = p * g, u = {x: s[t], c: b.c, e: b.e, q: b.q};
    s[f] = 0; s[t] = m.p ? m.p * g : p; b.q++;
    if (a === 1) { b.q = 0; if (t === b.e) s[t - 8 * g] = 0; }
    if (u.x) b.q = 0;
    b.e = a === 1 && Math.abs(t - f) === 16 ? (f + t) / 2 : -1;
    if (a === 6) {
      b.k[g > 0 ? 0 : 1] = t;
      if (t - f === 2) { s[t - 1] = s[t + 1]; s[t + 1] = 0; }
      if (f - t === 2) { s[t + 1] = s[t - 2]; s[t - 2] = 0; }
    }
    b.c &= KEPT[f] & KEPT[t]; b.w = !b.w;
    return u;
  }
  function unmake(b, m, u) {
    b.w = !b.w;
    var s = b.s, f = m.f, t = m.t, g = b.w ? 1 : -1, p = m.p ? g : s[t], a = p * g;
    s[f] = p; s[t] = u.x;
    if (a === 1 && t === u.e) s[t - 8 * g] = -g;
    if (a === 6) {
      b.k[g > 0 ? 0 : 1] = f;
      if (t - f === 2) { s[t + 1] = s[t - 1]; s[t - 1] = 0; }
      if (f - t === 2) { s[t - 2] = s[t + 1]; s[t + 1] = 0; }
    }
    b.c = u.c; b.e = u.e; b.q = u.q;
  }
  function after(b, m) { var n = copy(b); make(n, m); return n; }
  function isCapture(b, m) { return b.s[m.t] !== 0 || (m.t === b.e && Math.abs(b.s[m.f]) === 1); }

  /* ---- Finding moves ---- */
  function reach(steps, slides) {
    var all = [];
    for (var q = 0; q < 64; q++) all.push(steps.map(function (d) {
      var line = [], f = (q & 7) + d[0], r = (q >> 3) + d[1];
      while (f >= 0 && f < 8 && r >= 0 && r < 8) { line.push(r * 8 + f); if (!slides) break; f += d[0]; r += d[1]; }
      return line;
    }).filter(function (l) { return l.length; }));
    return all;
  }
  function flat(l) { return l.map(function (x) { return [].concat.apply([], x); }); }
  var STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  var ROOK = reach(STRAIGHT, true), BISHOP = reach(DIAGONAL, true), QUEEN = reach(STRAIGHT.concat(DIAGONAL), true);
  var KING = flat(reach(STRAIGHT.concat(DIAGONAL), false));
  var KNIGHT = flat(reach([[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], false));

  function attacked(b, q, byWhite) {
    var s = b.s, g = byWhite ? 1 : -1, f = q & 7, r = (q >> 3) - g, i, j, l, x;
    if (r >= 0 && r < 8 && ((f > 0 && s[r * 8 + f - 1] === g) || (f < 7 && s[r * 8 + f + 1] === g))) return true;
    for (l = KNIGHT[q], i = 0; i < l.length; i++) if (s[l[i]] === 2 * g) return true;
    for (l = KING[q], i = 0; i < l.length; i++) if (s[l[i]] === 6 * g) return true;
    for (i = 0; i < ROOK[q].length; i++) for (l = ROOK[q][i], j = 0; j < l.length; j++) { x = s[l[j]]; if (x) { if (x === 4 * g || x === 5 * g) return true; break; } }
    for (i = 0; i < BISHOP[q].length; i++) for (l = BISHOP[q][i], j = 0; j < l.length; j++) { x = s[l[j]]; if (x) { if (x === 3 * g || x === 5 * g) return true; break; } }
    return false;
  }
  function check(b) { return attacked(b, b.k[b.w ? 0 : 1], !b.w); }

  // Every move the pieces can make, including ones that would leave the king in check.
  function rough(b, caps) {
    var out = [], s = b.s, g = b.w ? 1 : -1;
    function pawn(f, t) { if (t < 8 || t > 55) for (var k = 5; k > 1; k--) out.push({f: f, t: t, p: k}); else out.push({f: f, t: t, p: 0}); }
    function step(f, l) { for (var i = 0; i < l.length; i++) { var x = s[l[i]] * g; if (x < 0 || (!x && !caps)) out.push({f: f, t: l[i], p: 0}); } }
    function slide(f, lines) {
      for (var i = 0; i < lines.length; i++) for (var j = 0, l = lines[i]; j < l.length; j++) {
        var x = s[l[j]] * g;
        if (!x) { if (!caps) out.push({f: f, t: l[j], p: 0}); continue; }
        if (x < 0) out.push({f: f, t: l[j], p: 0});
        break;
      }
    }
    for (var f = 0; f < 64; f++) {
      var k = s[f] * g; if (k <= 0) continue;
      if (k === 1) {
        var a = f + 8 * g, file = f & 7;
        if (!s[a]) {
          if (!caps || a < 8 || a > 55) pawn(f, a);
          if (!caps && f >> 3 === (g > 0 ? 1 : 6) && !s[a + 8 * g]) out.push({f: f, t: a + 8 * g, p: 0});
        }
        if (file > 0 && (s[a - 1] * g < 0 || a - 1 === b.e)) pawn(f, a - 1);
        if (file < 7 && (s[a + 1] * g < 0 || a + 1 === b.e)) pawn(f, a + 1);
      } else if (k === 2) step(f, KNIGHT[f]);
      else if (k === 3) slide(f, BISHOP[f]);
      else if (k === 4) slide(f, ROOK[f]);
      else if (k === 5) slide(f, QUEEN[f]);
      else {
        step(f, KING[f]);
        var c = b.w ? b.c & 3 : b.c >> 2;
        if (caps || !c || attacked(b, f, !b.w)) continue;
        if (c & 1 && !s[f + 1] && !s[f + 2] && s[f + 3] === 4 * g && !attacked(b, f + 1, !b.w)) out.push({f: f, t: f + 2, p: 0});
        if (c & 2 && !s[f - 1] && !s[f - 2] && !s[f - 3] && s[f - 4] === 4 * g && !attacked(b, f - 1, !b.w)) out.push({f: f, t: f - 2, p: 0});
      }
    }
    return out;
  }
  function safe(b, white) { return !attacked(b, b.k[white ? 0 : 1], !white); }
  function moves(b) {
    var n = copy(b), w = b.w;
    return rough(b).filter(function (m) { var u = make(n, m), ok = safe(n, w); unmake(n, m, u); return ok; });
  }
  // What makes two positions the same for the repetition rule.
  function key(b) {
    var take = b.e >= 0 && moves(b).some(function (m) { return m.t === b.e && Math.abs(b.s[m.f]) === 1; });
    return b.s.join('') + (b.w ? 'w' : 'b') + b.c + ',' + (take ? b.e : -1);
  }
  // Not enough pieces left for anyone to win.
  function dead(b) {
    var l = Array.from(b.s).filter(function (x) { return x && Math.abs(x) !== 6; }).map(Math.abs);
    return !l.length || (l.length === 1 && (l[0] === 2 || l[0] === 3));
  }
  function bare(b) { for (var i = 0; i < 64; i++) { var x = b.s[i]; if (x && x !== 6 && x !== -6) return false; } return true; }

  /* ---- Judging a position, from the side to move, in hundredths of a pawn ---- */
  // Where each kind of piece likes to stand, seen from its own side with the far rank first.
  var TABLES = [
    [],
    [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5,
     0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30,
     -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10,
     -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
     -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5,
     0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
     -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20]
  ];
  var ENDKING = [
    -50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30,
     -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50
  ];
  function evaluate(b) {
    var v = 0, wf = 0, bf = 0, wb = 0, bb = 0, s = b.s;
    for (var i = 0; i < 64; i++) {
      var p = s[i]; if (!p) continue;
      var k = p > 0 ? p : -p; if (k === 6) continue;
      if (p > 0) { v += VALUES[k] + TABLES[k][i ^ 56]; if (k > 1) wf += VALUES[k]; if (k === 3) wb++; }
      else { v -= VALUES[k] + TABLES[k][i]; if (k > 1) bf += VALUES[k]; if (k === 3) bb++; }
    }
    if (wb > 1) v += 30;
    if (bb > 1) v -= 30;
    var w = b.k[0], x = b.k[1];
    v += bf > 1400 ? TABLES[6][w ^ 56] : ENDKING[w ^ 56];
    v -= wf > 1400 ? TABLES[6][x] : ENDKING[x];
    // Far ahead with little left: push the other king to the edge and walk ours over.
    if (Math.abs(v) > 400 && Math.min(wf, bf) < 400) {
      var win = v > 0 ? w : x, lose = v > 0 ? x : w;
      var edge = Math.abs(2 * (lose & 7) - 7) + Math.abs(2 * (lose >> 3) - 7);
      var apart = Math.abs((win & 7) - (lose & 7)) + Math.abs((win >> 3) - (lose >> 3));
      v += (v > 0 ? 1 : -1) * (edge * 6 - apart * 5);
    }
    return b.w ? v : -v;
  }

  /* ---- Searching ---- */
  // Best captures first, which lets the search skip far more.
  function order(l, b) {
    var caps = [], quiet = [];
    l.forEach(function (m) {
      var x = Math.abs(b.s[m.t]);
      if (x) caps.push([m, VALUES[x] * 10 - Math.abs(b.s[m.f])]); else if (m.p === 5) caps.push([m, 8000]); else quiet.push(m);
    });
    return caps.sort(function (a, c) { return c[1] - a[1]; }).map(function (x) { return x[0]; }).concat(quiet);
  }
  function search(b, depth, alpha, beta, ply) {
    if (depth <= 0) return settle(b, alpha, beta, 6);
    if (b.q >= 100 || bare(b)) return 0;
    var best = -MATE, any = false, w = b.w, l = order(rough(b), b);
    for (var i = 0; i < l.length; i++) {
      var u = make(b, l[i]);
      if (!safe(b, w)) { unmake(b, l[i], u); continue; }
      any = true;
      var v = -search(b, depth - 1, -beta, -alpha, ply + 1);
      unmake(b, l[i], u);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return any ? best : check(b) ? -MATE + ply : 0;
  }
  // Plays out the captures, so a position isn't judged halfway through a trade.
  function settle(b, alpha, beta, left) {
    var still = evaluate(b), best = still, w = b.w;
    if (still >= beta || !left) return still;
    if (still > alpha) alpha = still;
    var l = order(rough(b, true), b);
    for (var i = 0; i < l.length; i++) {
      var m = l[i], gain = VALUES[Math.abs(b.s[m.t]) || 1] + (m.p ? VALUES[m.p] : 0);
      if (still + gain + 200 < alpha) continue;
      var u = make(b, m);
      if (!safe(b, w)) { unmake(b, m, u); continue; }
      var v = -settle(b, -beta, -alpha, left - 1);
      unmake(b, m, u);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }
  // What the side to move wins by trading pieces on one square.
  function exchange(b, q) {
    var x = Math.abs(b.s[q]); if (!x || x === 6) return 0;
    var l = moves(b).filter(function (m) { return m.t === q; }); if (!l.length) return 0;
    var cheap = l.reduce(function (a, m) { return VALUES[Math.abs(b.s[m.f])] < VALUES[Math.abs(b.s[a.f])] ? m : a; });
    return Math.max(0, VALUES[x] - exchange(after(b, cheap), q));
  }
  // How much worse the move was than the best one. 0 is as good as it gets.
  function loss(b, m) {
    function clamp(v) { return Math.max(-1000, Math.min(1000, v)); }
    return Math.max(0, clamp(search(copy(b), 3, -MATE, MATE, 0)) - clamp(-search(after(b, m), 2, -MATE, MATE, 1)));
  }

  /* ---- The hosts ---- */
  // They make the mistakes people make: most turns they think a few moves ahead, and now and then they only
  // look at their own idea and miss what's coming. noise: how far off their feel for a position is.
  var STYLES = {
    logan: {depth: 3, noise: 55, careless: 0.28, seesMate: 0.97, openings: [
      'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5 e1g1',
      'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3',
      'e2e4 e7e5 g1f3 d7d6 d2d4',
      'e2e4 c7c5 g1f3 d7d6 d2d4',
      'e2e4 e7e6 d2d4 d7d5 b1c3',
      'e2e4 c7c6 d2d4 d7d5 b1c3',
      'e2e4 d7d5 e4d5 d8d5 b1c3',
      'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5',
      'd2d4 g8f6 c2c4 e7e6 b1c3',
      'e2e4 e7e5 d1h5 b8c6 f1c4 g7g6 h5f3 g8f6',
      'e2e4 e7e5 f1c4 g8f6 d2d3 b8c6']},
    jim: {depth: 1, noise: 180, careless: 0.75, seesMate: 0.5, openings: [
      'e2e4 e7e5 d1h5',
      'e2e4 e7e5 f1c4',
      'e2e4 d7d6',
      'e2e4 e7e6',
      'd2d4 d7d5 c1f4',
      'd2d4 d7d5 b1c3',
      'g1f3 d7d5']}
  };
  function uci(m) { return name(m.f) + name(m.t) + (m.p ? LETTERS[m.p - 1] : ''); }
  function gaussian() { return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); }
  function choose(b, history, seen, style) {
    var l = moves(b); if (l.length < 2) return l[0];
    var played = history.map(uci).join(' '), known = style.openings.filter(function (o) { return !played || o.indexOf(played + ' ') === 0; });
    if (known.length) {
      var next = known[Math.floor(Math.random() * known.length)].split(' ')[history.length];
      var book = l.find(function (m) { return uci(m) === next; }); if (book) return book;
    }
    var win = l.find(function (m) { var n = after(b, m); return check(n) && !moves(n).length; });
    if (win && Math.random() < style.seesMate) return win;
    var careless = Math.random() < style.careless, best = null, felt = 0, top = -MATE;
    order(l, b).forEach(function (m) {
      var n = after(b, m), v;
      // Careless: sees what the piece does on its new square, and nothing else.
      if (careless) v = -evaluate(n) - exchange(n, m.t);
      else { v = -search(n, style.depth - 1, -MATE, -(top - 500), 1); top = Math.max(top, v); }
      if (dead(n) || n.q >= 100 || seen[key(n)]) v = Math.min(v, 0);
      var f = v + style.noise * gaussian();
      if (!best || f > felt) { best = m; felt = f; }
    });
    return best;
  }
  // The host's turn: how much the player's last move gave away, the host's move, and how much that one gives away.
  function think(job) {
    var b = start(), seen = {}, before = null;
    seen[key(b)] = 1;
    job.moves.forEach(function (m) { before = copy(b); make(b, m); var k = key(b); seen[k] = (seen[k] || 0) + 1; });
    var m = choose(b, job.moves, seen, STYLES[job.host]);
    return {id: job.id, loss: job.judge && before ? loss(before, job.moves[job.moves.length - 1]) : null, move: m, slip: m ? loss(b, m) : 0};
  }
  return {NAMES: NAMES, name: name, parse: parse, start: start, copy: copy, make: make, unmake: unmake, after: after, isCapture: isCapture,
    check: check, moves: moves, key: key, dead: dead, loss: loss, think: think};
})();
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = function (ev) { self.postMessage(Chess.think(ev.data)); };
