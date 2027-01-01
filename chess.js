// Chess: a full rules engine, a small computer opponent and the board.
var Chess = (function () {
  var N = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  var B = [[1, 1], [1, -1], [-1, 1], [-1, -1]], R = [[1, 0], [-1, 0], [0, 1], [0, -1]], K = B.concat(R);
  var VAL = {p: 100, n: 320, b: 330, r: 500, q: 900, k: 0};
  function start() { return {b: 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'.split(''), w: true, c: 'KQkq', e: -1, h: 0}; }
  function white(p) { return p < 'a'; }
  function hit(s, sq, byWhite) {
    var r = sq >> 3, f = sq & 7, d = byWhite ? 1 : -1, i, j, p;
    function at(y, x) { return y < 0 || y > 7 || x < 0 || x > 7 ? '' : s.b[y * 8 + x]; }
    function is(p, k) { return p === (byWhite ? k.toUpperCase() : k); }
    if (is(at(r + d, f - 1), 'p') || is(at(r + d, f + 1), 'p')) return true;
    for (i = 0; i < 8; i++) { if (is(at(r + N[i][0], f + N[i][1]), 'n') || is(at(r + K[i][0], f + K[i][1]), 'k')) return true; }
    for (i = 0; i < 8; i++) for (j = 1; j < 8; j++) {
      p = at(r + K[i][0] * j, f + K[i][1] * j);
      if (p === '') break; if (p === '.') continue;
      if (is(p, 'q') || is(p, i < 4 ? 'b' : 'r')) return true;
      break;
    }
    return false;
  }
  function check(s, w) { return hit(s, s.b.indexOf(w ? 'K' : 'k'), !w); }
  function play(s, m) {
    var b = s.b.slice(), p = b[m.f], c = s.c, e = -1;
    b[m.f] = '.'; b[m.t] = m.p ? (s.w ? m.p.toUpperCase() : m.p) : p;
    if (/p/i.test(p)) { if (m.t === s.e) b[m.t + (s.w ? 8 : -8)] = '.'; if (Math.abs(m.t - m.f) === 16) e = (m.t + m.f) / 2; }
    if (/k/i.test(p) && Math.abs(m.t - m.f) === 2) { var k = m.t > m.f; b[k ? m.t - 1 : m.t + 1] = b[k ? m.t + 1 : m.t - 2]; b[k ? m.t + 1 : m.t - 2] = '.'; }
    [[60, 'KQ'], [63, 'K'], [56, 'Q'], [4, 'kq'], [7, 'k'], [0, 'q']].forEach(function (x) { if (m.f === x[0] || m.t === x[0]) x[1].split('').forEach(function (l) { c = c.replace(l, ''); }); });
    return {b: b, w: !s.w, c: c, e: e, h: /p/i.test(p) || s.b[m.t] !== '.' ? 0 : s.h + 1};
  }
  function moves(s, caps) {
    var out = [], sq, r, f, p, t, i, j, y, x, q;
    function add(a, z, pr) { if (!caps || s.b[z] !== '.' || pr || (z === s.e && /p/i.test(s.b[a]))) out.push({f: a, t: z, p: pr}); }
    function foe(z) { return s.b[z] !== '.' && white(s.b[z]) !== s.w; }
    for (sq = 0; sq < 64; sq++) {
      p = s.b[sq]; if (p === '.' || white(p) !== s.w) continue;
      r = sq >> 3; f = sq & 7; t = p.toLowerCase();
      if (t === 'p') {
        var d = s.w ? -1 : 1, last = s.w ? 0 : 7, pawn = function (z) { if (z >> 3 === last) ['q', 'r', 'b', 'n'].forEach(function (k) { add(sq, z, k); }); else add(sq, z); };
        q = sq + d * 8;
        if (s.b[q] === '.') { pawn(q); if (r === (s.w ? 6 : 1) && s.b[q + d * 8] === '.') add(sq, q + d * 8); }
        if (f > 0 && (foe(q - 1) || q - 1 === s.e)) pawn(q - 1);
        if (f < 7 && (foe(q + 1) || q + 1 === s.e)) pawn(q + 1);
        continue;
      }
      var dirs = t === 'n' ? N : t === 'b' ? B : t === 'r' ? R : K, far = t === 'n' || t === 'k' ? 1 : 7;
      for (i = 0; i < dirs.length; i++) for (j = 1; j <= far; j++) {
        y = r + dirs[i][0] * j; x = f + dirs[i][1] * j;
        if (y < 0 || y > 7 || x < 0 || x > 7) break;
        q = y * 8 + x;
        if (s.b[q] === '.') add(sq, q); else { if (foe(q)) add(sq, q); break; }
      }
      if (t === 'k' && !caps && !hit(s, sq, !s.w)) {
        if (s.c.indexOf(s.w ? 'K' : 'k') > -1 && s.b[sq + 1] === '.' && s.b[sq + 2] === '.' && !hit(s, sq + 1, !s.w)) add(sq, sq + 2);
        if (s.c.indexOf(s.w ? 'Q' : 'q') > -1 && s.b[sq - 1] === '.' && s.b[sq - 2] === '.' && s.b[sq - 3] === '.' && !hit(s, sq - 1, !s.w)) add(sq, sq - 2);
      }
    }
    return out.filter(function (m) { return !check(play(s, m), s.w); });
  }
  function score(s) {
    var v = 0;
    for (var i = 0; i < 64; i++) {
      var p = s.b[i]; if (p === '.') continue;
      var w = white(p), t = p.toLowerCase(), r = w ? 7 - (i >> 3) : i >> 3, f = i & 7, c = 3.5 - Math.max(Math.abs(f - 3.5), Math.abs((i >> 3) - 3.5));
      var x = VAL[t] + (t === 'p' ? r * r * 2 + c * 5 : t === 'n' || t === 'b' ? c * 10 + (r ? 8 : 0) : t === 'k' ? -c * 12 - r * 8 : c * 2);
      v += w ? x : -x;
    }
    return s.w ? v : -v;
  }
  function order(s, l) { return l.sort(function (a, b) { return worth(b) - worth(a); }); function worth(m) { var c = s.b[m.t]; return (c === '.' ? 0 : 10 * VAL[c.toLowerCase()] - VAL[s.b[m.f].toLowerCase()] + 1000) + (m.p === 'q' ? 900 : 0); } }
  function quiet(s, a, b, d) {
    var v = score(s); if (v >= b || !d) return v; if (v > a) a = v;
    var l = order(s, moves(s, true));
    for (var i = 0; i < l.length; i++) { v = -quiet(play(s, l[i]), -b, -a, d - 1); if (v >= b) return v; if (v > a) a = v; }
    return a;
  }
  function search(s, d, a, b) {
    if (!d) return quiet(s, a, b, 3);
    var l = order(s, moves(s)); if (!l.length) return check(s, s.w) ? -99999 - d : 0;
    for (var i = 0; i < l.length; i++) { var v = -search(play(s, l[i]), d - 1, -b, -a); if (v >= b) return v; if (v > a) a = v; }
    return a;
  }
  function best(s, level) {
    var l = order(s, moves(s)), top = -1e9, pick = l[0], fuzz = [140, 30, 6][level];
    l.forEach(function (m) { var v = -search(play(s, m), [0, 1, 3][level], -1e6, 1e6 > top ? -top + fuzz : 1e6) + Math.random() * fuzz; if (v > top) { top = v; pick = m; } });
    return pick;
  }
  return {start: start, moves: moves, play: play, check: check, best: best, white: white};
})();

function chessPage() {
  var G = read('chess', null), sel = -1, busy = false, token = {};
  if (!G || !G.log) G = fresh(1);
  function fresh(level) { return {s: Chess.start(), log: [], seen: {}, level: level, last: null}; }
  function sq(i) { return 'abcdefgh'[i & 7] + (8 - (i >> 3)); }
  function over() {
    if (!Chess.moves(G.s).length) return Chess.check(G.s, G.s.w) ? (G.s.w && G.level < 3 ? 'Checkmate. The computer wins.' : G.level < 3 ? 'Checkmate. You win!' : 'Checkmate. ' + (G.s.w ? 'Black' : 'White') + ' wins.') : 'Stalemate. It’s a draw.';
    if (G.s.h > 99) return 'Draw: fifty moves without a capture or pawn move.';
    if (G.seen[key()] > 2) return 'Draw: the same position came up three times.';
    return /^[kKnNbB]{2,3}$/.test(G.s.b.join('').replace(/\./g, '')) ? 'Draw: not enough pieces left to win.' : '';
  }
  function key() { return G.s.b.join('') + G.s.w + G.s.c + G.s.e; }
  function move(m) {
    var p = G.s.b[m.f].toUpperCase(), cap = G.s.b[m.t] !== '.' || (p === 'P' && m.t === G.s.e), castle = p === 'K' && Math.abs(m.t - m.f) === 2;
    G.s = Chess.play(G.s, m); G.last = [m.f, m.t];
    G.log.push((castle ? (m.t > m.f ? 'O-O' : 'O-O-O') : (p === 'P' ? (cap ? sq(m.f)[0] : '') : p) + (cap ? 'x' : '') + sq(m.t) + (m.p ? '=' + m.p.toUpperCase() : '')) + (Chess.check(G.s, G.s.w) ? (Chess.moves(G.s).length ? '+' : '#') : ''));
    G.seen[key()] = (G.seen[key()] || 0) + 1; sel = -1; save('chess', G);
  }
  function computer() {
    if (G.level > 2 || G.s.w || over()) return;
    busy = true; draw(); var t = token;
    setTimeout(function () { if (t !== token || !$('.board')) return; move(Chess.best(G.s, G.level)); busy = false; draw(); }, 350);
  }
  view.innerHTML = '<div class="page chess"><div><h1>Chess</h1><div class="board" role="group" aria-label="Chess board"></div></div><div><div class="tools"><select id="level" aria-label="Opponent"><option value="0">Computer: easy</option><option value="1">Computer: medium</option><option value="2">Computer: hard</option><option value="3">Two players, one screen</option></select><button class="btn main" id="newgame">New game</button><button class="btn" id="undo">Undo</button></div><p class="turn" role="status"></p><ol class="moves"></ol></div></div>';
  $('#level').value = G.level;
  $('#level').onchange = function () { G.level = +this.value; token = {}; busy = false; save('chess', G); draw(); computer(); };
  $('#newgame').onclick = function () { token = {}; busy = false; sel = -1; G = fresh(+$('#level').value); save('chess', G); draw(); };
  $('#undo').onclick = function () {
    var n = G.level < 3 && G.s.w ? 2 : 1, h = G.hist || [];
    if (h.length < n) return;
    token = {}; busy = false; sel = -1;
    var back = h[h.length - n]; G.s = back.s; G.last = back.last; G.log = G.log.slice(0, back.n); G.seen = back.seen; G.hist = h.slice(0, -n); save('chess', G); draw();
  };
  var raw = move; move = function (m) { G.hist = (G.hist || []).concat({s: G.s, last: G.last, n: G.log.length, seen: Object.assign({}, G.seen)}).slice(-40); raw(m); };
  $('.board').onclick = function (ev) {
    var c = ev.target.closest('button'); if (!c || busy || over()) return;
    var i = +c.dataset.i, m = Chess.moves(G.s).filter(function (x) { return x.f === sel && x.t === i; })[0];
    if (m) { move(m); draw(); computer(); } else { sel = G.s.b[i] !== '.' && Chess.white(G.s.b[i]) === G.s.w && i !== sel ? i : -1; draw(); }
    var back = $('.board [data-i="' + i + '"]'); if (back) back.focus();
  };
  function draw() {
    var end = over(), go = sel < 0 ? [] : Chess.moves(G.s).filter(function (m) { return m.f === sel; }).map(function (m) { return m.t; });
    var chk = Chess.check(G.s, G.s.w) ? G.s.b.indexOf(G.s.w ? 'K' : 'k') : -1, names = {k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn'}, glyph = {k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟'};
    $('.board').innerHTML = G.s.b.map(function (p, i) {
      var l = p.toLowerCase();
      return '<button data-i="' + i + '" class="' + (((i >> 3) + i) % 2 ? 'dk' : 'lt') + (i === sel ? ' sel' : '') + (G.last && G.last.indexOf(i) > -1 ? ' last' : '') + (go.indexOf(i) > -1 ? ' go' : '') + (i === chk ? ' chk' : '') + '" aria-label="' + sq(i) + (p === '.' ? '' : ' ' + (Chess.white(p) ? 'white ' : 'black ') + names[l]) + '">' + (p === '.' ? '' : '<span class="' + (Chess.white(p) ? 'pw' : 'pb') + '">' + glyph[l] + '\ufe0e</span>') + '</button>';
    }).join('');
    $('.turn').textContent = end || (busy ? 'The computer is thinking…' : (G.level < 3 ? 'Your move.' : (G.s.w ? 'White' : 'Black') + ' to move.') + (chk > -1 ? ' Check!' : ''));
    var h = ''; for (var i = 0; i < G.log.length; i += 2) h += '<li><span>' + G.log[i] + '</span><span>' + (G.log[i + 1] || '') + '</span></li>';
    $('.moves').innerHTML = h; $('.moves').scrollTop = 1e6; $('#undo').disabled = !(G.hist || []).length;
  }
  draw(); computer();
}
