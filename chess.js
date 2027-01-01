// Chess against Logan and Jim, as in the phone app: they play, talk and grade like the hosts.
var CHESS_HOSTS = {
  logan: {name: 'Logan', rating: 1000, face: 'logan.jpg', about: 'Knows his openings. Will grade you.'},
  jim: {name: 'Jim', rating: 500, face: 'jim.jpg', about: '2nd place in a disco contest.'}
};
// Their catchphrases, running jokes and stories come from the show; the chess is new. {piece} and {grade} are filled in.
var CHESS_LINES = {
  logan: {
    hello: ["Welcome to the Vinyl Curriculum. Chess edition.", "All right, let's do this. I'll be grading your moves. Impartially, as always.", "DJ Big Milk is in the building. Your move, or mine. Let's see.", "I should warn you, I had my Wheaties this morning."],
    helloAgain: ["Oh, you're back. All right, let's go.", "Round two. I did my homework this time.", "Another game, another impartial grade."],
    took: ["I'll take that {piece}. Thank you.", "Your {piece} has left the building.", "Take a listen to that. That's the sound of your {piece} leaving.", "That {piece} was top tier. Was.", "One {piece}. Straight onto my playlist.", "Yoink."],
    gift: ["Did you mean to leave that {piece} there?", "A free {piece}? I'm not going to say no to that.", "You just gave me a {piece}. That's on you.", "I'll give that {piece} an A. The move, though? Not an A."],
    lost: ["Fair enough.", "Okay, that one's on me.", "There goes my {piece}. I have thick skin. I'm fine.", "I was kind of attached to that {piece}.", "All right, all right. I see you.", "That's okay. I didn't have a lot of plans for that {piece}."],
    oops: ["Wow. I just gave you my {piece}. We might have to cut that out.", "Nope. Didn't see that at all.", "I have a large head and somehow I still missed that.", "There are people who think I'm an absolute buffoon. That move helps them.", "Good Lord. My {piece}."],
    check: ["Check. Like a Clydesdale, I gallop gracefully.", "Check. You might want to do something about that.", "That's check. No big deal. Kind of a big deal.", "Check, and another impartial grade coming up right after this."],
    inCheck: ["Oh. Okay. Check. I see it.", "That's a little aggressive.", "Hey now. Leave my king out of this.", "Check? On the vinyl curriculum?"],
    castled: ["Castling. Very responsible.", "Nice and cozy in there. Respectable.", "Good for you. Safety first."],
    promoted: ["That's a brand new queen. Fresh off the press.", "New queen. This is the remix."],
    youPromoted: ["Oh great. Another queen.", "A second queen? You're not even going to share?"],
    goodGrade: ["I'm going to give that move {grade}.", "That move? Top tier. {grade}.", "Another impartial grade: {grade}. Well done.", "I'd put that move on my playlist. {grade}.", "I'd mow the lawn to that move. {grade}."],
    badGrade: ["That one didn't do it for me. {grade}.", "I don't hate it. I don't love it. {grade}.", "I'm not mowing the lawn to that. {grade}.", "I'm being honest and impartial here. {grade}."],
    story: ["I can ride a unicycle, you know. Doesn't help here at all.", "I wanted to join the circus as a kid. This feels close.", "For the record, Vanilla Ice got an A+ from me and I stand by it.", "I was really into magic for a while. I can't make your queen disappear, though.", "There are only two places I think this hard. In the car and mowing the lawn.", "I'm an old soul. I play old soul chess.", "This would go great with some Bleachers in the background.", "I can juggle. Three things. This game has thirty-two.", "My stripes on the lawn rival any stripes anywhere. My pawns, not so much.", "Jim says he's never wrong about music. Ask him about chess."],
    won: ["Checkmate! Final grade for Logan today: A+. Impartially.", "That's checkmate. Good game. Go tell Jim.", "And that's the end of class. Good game!", "Checkmate. Big Milk delivers."],
    beaten: ["You got me. Good game. I'm giving you the grade you earned.", "Well, that's checkmate. I've got thick skin. I'll be okay.", "Good game. You're ready for the big leagues. Or at least not for Jim, that wouldn't be fair.", "Fair enough. Rematch?"],
    draw: ["A draw. Solid B for both of us.", "Nobody wins, nobody loses. We'll call it a B."],
    resigned: ["You're out? Fair enough. Good game.", "I'll take it. Come back when you've done your homework."],
    takeBack: ["Sure, take it back. I'll pretend I didn't see that.", "A do-over? Fine. That's the magic of podcasting. We can cut it out.", "Take two. And we're rolling."],
    replyLuck: ["You too! You'll need it more than I will.", "Thanks. Good luck to you too."],
    replyNice: ["Thank you. I'll allow it.", "I know, right? Top tier.", "Even a Clydesdale has his moments."],
    replyOops: ["It happens. Usually to me.", "I'm not going to say anything. I'm just going to grade it.", "Oops is right."],
    replyStop: ["You sound like Jim.", "I will not be stopping.", "Did Jim put you up to this?"],
    replyThinking: ["Take your time. I'll be over here eating dry cereal.", "No rush. I've got nowhere to be."],
    replyGame: ["Good game! Thanks for playing.", "Good game. Now go listen to an episode."]
  },
  jim: {
    hello: ["Well, hey there. I'm fixing to play some chess.", "All right. Go easy on me. I'm 60 years old.", "Hey y'all. Let's see what you got.", "I did my homework for this one. Some of it."],
    helloAgain: ["Oh, you again. All right, come on.", "Back for more? I'm proud of you.", "I'm fixing to get you this time."],
    took: ["I'll take that {piece}. Thank you very much.", "Got your {piece}. I love it. I love it.", "That's one {piece} for the old guy.", "Bye bye, {piece}.", "You know what? I believe I'll have that {piece}."],
    gift: ["Now why would you leave that {piece} there?", "Are you kidding me? A free {piece}?", "Well, golly. Thank you for the {piece}.", "Is that {piece} for me? You shouldn't have."],
    lost: ["Stop it.", "Now that's just rude.", "Okay, well, that's hurtful on many levels.", "I needed that {piece}.", "You just took my {piece}. Just like that.", "All right. That's acceptable. I guess."],
    oops: ["Are you kidding me right now?", "Stop it. I did not see that.", "Golly. Not the {piece}.", "Well, that was the dumbest thing I've done all day.", "Good Lord. I wasn't even looking over there."],
    check: ["Check! Did you see that?", "Check. I'm fixing to win this thing.", "That's check. I'm as surprised as you are.", "Check. Now what are you going to do?"],
    inCheck: ["Check? Stop it right now.", "Hey. Leave my king alone.", "You're being rude.", "Well, that's aggressive."],
    castled: ["Look at you, castling. That's respectable.", "Now you're hiding. I see you.", "That's smart. I should've done that."],
    promoted: ["I got a new queen! Did you see that?", "All the way across the board. Who's old now?"],
    youPromoted: ["Another queen? Stop it.", "Now that's just showing off."],
    goodGrade: ["That's respectable. {grade}.", "I'm very proud of you. {grade}.", "Now that's a good one. {grade}.", "Logan would never give you this, but {grade}.", "I love that move. I love it. {grade}."],
    badGrade: ["Hmm. I'll give that one {grade}. And I'm a generous grader.", "You can do better than that. {grade}.", "I don't get it. {grade}.", "Did you do your homework? {grade}."],
    story: ["I won 2nd place in a disco contest once. In a Walmart parking lot. In Tupelo.", "You know what I won in that disco contest? A tape recorder.", "We'd go to the skating rink in Mississippi and there was no chess whatsoever.", "Logan always wants to grade everything. I just want to play.", "If this game were a song, you could dance to it.", "This would be better with some disco.", "I don't get the video games. This, I get. Sort of.", "Which one's the horse again? I'm kidding. Mostly.", "Every now and then I even know what I'm doing.", "I've got cowboy boots. I should've worn them for this.", "I'm listening. I'm not looking at the board, but I'm listening."],
    won: ["Checkmate! Are you kidding me? I won!", "I won! Somebody call Logan.", "That's checkmate. That's better than 2nd place in a disco contest.", "Well, how about that. Good game. I'm proud of both of us."],
    beaten: ["You got me. Good game. I'm very proud of you.", "Stop it. Is that checkmate? Well, good for you.", "Good game. Now go beat Logan. Please.", "All right, you earned that one. Rematch?"],
    draw: ["A draw? I'll take it. That's respectable.", "Nobody won? Well, that's okay. I had fun."],
    resigned: ["You're quitting? I was just getting going. I'll take it, though.", "I win? Well, all right then. Good game."],
    takeBack: ["Oh, go on. Take it back. I won't tell Logan.", "All right, one more try. I'm a generous grader.", "Go ahead. I wasn't looking anyway."],
    replyLuck: ["Thank you. I'm going to need it.", "Well, thank you. You too."],
    replyNice: ["Thank you! I don't get many compliments from Logan.", "Well, thank you. It was an accident.", "I know. I love it."],
    replyOops: ["Oh, that's okay. I do that all the time.", "Bless you for that one."],
    replyStop: ["Hey, that's my line.", "You stop it.", "I'm not stopping. I'm fixing to win."],
    replyThinking: ["Take your time. I've got all day.", "Go right ahead. I need to figure out what I'm doing anyway."],
    replyGame: ["Good game! That was a lot of fun.", "Good game. Y'all come back now."]
  }
};
var CHESS_REPLIES = [['Good luck!', 'replyLuck'], ['Nice move', 'replyNice'], ['Oops', 'replyOops'], ['Stop it!', 'replyStop'], ['Let me think', 'replyThinking']];

/* ---- One game against a host, saved after every move ---- */
// think(job, done) runs the engine and returns a function that cancels it. pace 0 skips the waiting, for tests.
function ChessMatch(host, store, think, changed, pace) {
  var M = this, turn = null, talk = [], used = [], losses = [], spoke = 0, slipped = false, seen = {}, legal = [];
  if (pace == null) pace = 1;
  M.host = host; M.white = true; M.moves = []; M.chat = []; M.typing = M.thinking = false; M.ending = null; M.onEnd = null;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function chance(p) { return Math.random() < p; }
  function playerMoves() { return Math.floor((M.moves.length + (M.white ? 1 : 0)) / 2); }

  function position(list) { var b = Chess.start(); list.forEach(function (m) { Chess.make(b, m); }); return b; }
  // Works everything out again from the list of moves.
  function replay() {
    var b = Chess.start(), ps = [];
    b.s.forEach(function (x, i) { if (x) ps.push({id: i, at: i, kind: Math.abs(x), white: x > 0}); });
    seen = {}; seen[Chess.key(b)] = 1;
    M.moves.forEach(function (m) {
      var gone = Math.abs(b.s[m.f]) === 1 && m.t === b.e ? m.t + (b.w ? -8 : 8) : m.t;
      ps = ps.filter(function (p) { return p.at !== gone; });
      var p = ps.find(function (x) { return x.at === m.f; });
      if (p.kind === 6 && Math.abs(m.t - m.f) === 2) { var r = m.t > m.f, k = ps.find(function (x) { return x.at === (r ? m.t + 1 : m.t - 2); }); k.at = r ? m.t - 1 : m.t + 1; }
      p.at = m.t; if (m.p) p.kind = m.p;
      Chess.make(b, m); var key = Chess.key(b); seen[key] = (seen[key] || 0) + 1;
    });
    M.board = b; M.pieces = ps; legal = Chess.moves(b);
  }
  function keep() { store.set(host, {white: M.white, moves: M.moves, losses: losses, chat: M.chat.slice(-60), used: used, ending: M.ending}); }
  function stop() {
    if (turn) turn(); turn = null; M.thinking = false;
    talk.forEach(clearTimeout); talk = []; M.typing = false;
  }
  function say(kind, piece, grade) {
    var all = CHESS_LINES[host][kind], left = all.filter(function (l) { return used.indexOf(l) < 0; }); if (!left.length) left = all;
    var line = left[Math.floor(Math.random() * left.length)];
    if (used.indexOf(line) < 0) used.push(line);
    spoke = M.moves.length;
    var g = grade ? (grade[0] === 'A' ? 'an ' : 'a ') + grade : 'a B';
    var text = line.replace('{piece}', piece ? Chess.NAMES[piece] : 'piece').replace('{grade}', g).replace(/([.?] )a(n?) (?=[A-F][+-]?\.)/g, '$1A$2 ');
    talk.forEach(clearTimeout); M.typing = false;
    talk = [setTimeout(function () { M.typing = true; changed(); }, pace * 500), setTimeout(function () {
      M.typing = false; M.chat.push({host: true, text: text}); keep(); changed();
    }, pace * (500 + Math.min(2200, 600 + text.length * 22)))];
  }
  function finish(outcome, reason, kind) {
    M.ending = {outcome: outcome, reason: reason}; keep();
    if (M.onEnd) M.onEnd(outcome);
    say(kind);
  }
  function play(m, gift) {
    var old = M.board, isHost = !M.myTurn(), victim = Chess.isCapture(old, m) ? Math.abs(old.s[m.t]) || 1 : 0;
    M.moves.push({f: m.f, t: m.t, p: m.p}); replay();
    if (!legal.length) {
      if (Chess.check(M.board)) { if (!isHost) losses.push(0); finish(isHost ? 'lost' : 'won', 'Checkmate', isHost ? 'won' : 'beaten'); }
      else finish('draw', 'Stalemate', 'draw');
    } else if (Chess.dead(M.board)) finish('draw', 'Not enough pieces to win', 'draw');
    else if (M.board.q >= 100) finish('draw', '50 moves without a capture', 'draw');
    else if (seen[Chess.key(M.board)] >= 3) finish('draw', 'Same position three times', 'draw');
    else { keep(); comment(m, old, isHost, victim, gift); }
    changed();
  }
  // Says something when there's something to say, but not after every move.
  function comment(m, old, isHost, victim, gift) {
    var quiet = M.moves.length - spoke, big = victim > 1, check = Chess.check(M.board);
    if (isHost) {
      if (m.p) return say('promoted');
      if (big && gift && chance(.85)) return say('gift', victim);
      if (big && (quiet >= 2 || victim === 5) && chance(.6)) return say('took', victim);
      if (check && quiet >= 3 && chance(.6)) return say('check');
      var last = losses[losses.length - 1];
      if (quiet >= 4 && last != null && chance(.45)) return say(last < 60 ? 'goodGrade' : 'badGrade', 0, ChessMatch.moveGrade(last));
      if (quiet >= 4 && chance(.35)) return say('story');
    } else {
      var slip = slipped; slipped = false;
      if (m.p) return say('youPromoted');
      if (big && slip && chance(.85)) return say('oops', victim);
      if (big && (quiet >= 2 || victim === 5) && chance(.6)) return say('lost', victim);
      if (check && quiet >= 3 && chance(.6)) return say('inCheck');
      if (Math.abs(old.s[m.f]) === 6 && Math.abs(m.t - m.f) === 2 && quiet >= 2 && chance(.7)) return say('castled');
    }
  }

  M.myTurn = function () { return !M.ending && M.board.w === M.white; };
  M.started = function () { return M.chat.length > 0 || M.moves.length > 0; };
  M.canTakeBack = function () { return !M.ending && M.moves.length >= (M.white ? 1 : 2); };
  M.targets = function (from) { return M.myTurn() ? legal.filter(function (m) { return m.f === from; }) : []; };
  // Pieces each side has taken, biggest first. A promoted pawn counts as the pawn it was.
  M.taken = function (byPlayer) {
    var theirs = M.pieces.filter(function (p) { return p.white !== (byPlayer === M.white); }), gone = [], extra = 0;
    function left(k) { return theirs.filter(function (p) { return p.kind === k; }).length; }
    [[5, 1], [4, 2], [3, 2], [2, 2]].forEach(function (x) { var n = left(x[0]); for (var i = n; i < x[1]; i++) gone.push(x[0]); extra += Math.max(0, n - x[1]); });
    for (var i = left(1) + extra; i < 8; i++) gone.push(1);
    return gone;
  };
  // Pawns' worth the player is up, or down if it's below zero.
  M.lead = function () { return M.pieces.reduce(function (n, p) { return n + (p.white === M.white ? 1 : -1) * [0, 1, 3, 3, 5, 9, 0][p.kind]; }, 0); };
  // The player's grade for the game. Too few moves means no grade.
  M.grade = function () {
    if (!M.ending || losses.length < 5) return '';
    var a = Math.floor(losses.reduce(function (n, l) { return n + Math.min(l, 500); }, 0) / losses.length);
    var g = [[20, 'A+'], [35, 'A'], [50, 'A-'], [65, 'B+'], [85, 'B'], [110, 'C+'], [150, 'C'], [1e9, 'D']].find(function (x) { return a < x[0]; })[1];
    return M.ending.outcome === 'won' && /[CD]/.test(g) ? 'B' : g;
  };
  M.start = function (white) {
    stop();
    var again = M.moves.length > 0 || M.ending;
    M.white = white; M.moves = []; losses = []; M.chat = []; used = []; M.ending = null; spoke = 0; slipped = false;
    replay(); keep(); say(again ? 'helloAgain' : 'hello'); M.resume(); changed();
  };
  // Picks up where the game was left. The host moves if it's their turn.
  M.resume = function () {
    if (M.ending || M.myTurn() || turn) return;
    M.thinking = true;
    var wait = 1000 * pace * (M.moves.length < 8 ? rnd(.7, 1.6) : rnd(1, 3.2)), began = Date.now(), timer, off = false, cancel;
    turn = function () { off = true; clearTimeout(timer); if (cancel) cancel(); };
    cancel = think({host: host, moves: M.moves, judge: playerMoves() > losses.length}, function (r) {
      if (off) return;
      timer = setTimeout(function () {
        if (off || !r.move) return;
        if (r.loss != null) losses.push(r.loss);
        turn = null; M.thinking = false; slipped = r.slip >= 200;
        play(r.move, (r.loss || 0) >= 200);
      }, Math.max(0, wait - (Date.now() - began)));
    });
  };
  M.move = function (m) {
    if (!M.myTurn() || !legal.some(function (x) { return x.f === m.f && x.t === m.t && x.p === m.p; })) return;
    play(m, false); M.resume(); changed();
  };
  M.takeBack = function () {
    if (!M.canTakeBack()) return;
    stop();
    do M.moves.pop(); while (position(M.moves).w !== M.white);
    losses = losses.slice(0, playerMoves()); slipped = false; spoke = Math.min(spoke, M.moves.length);
    replay(); keep(); say('takeBack'); changed();
  };
  M.resign = function () { if (M.ending) return; stop(); finish('lost', 'You resigned', 'resigned'); changed(); };
  M.send = function (text, answer) { M.chat.push({host: false, text: text}); keep(); say(answer); changed(); };
  M.close = stop;

  var old = store.get(host);
  if (old && old.moves) try {
    M.white = old.white; M.moves = old.moves; replay();
    losses = old.losses; M.chat = old.chat; used = old.used; M.ending = old.ending; spoke = M.moves.length;
  } catch (e) { M.white = true; M.moves = []; }
  replay();
}
ChessMatch.moveGrade = function (l) { return l < 15 ? 'A' : l < 35 ? 'A-' : l < 60 ? 'B+' : l < 100 ? 'B' : l < 150 ? 'C+' : l < 250 ? 'C-' : 'D'; };

/* ---- The pages ---- */
var chessStore = {get: function (h) { return read('chess-' + h, null); }, set: function (h, g) { save('chess-' + h, g); }};
var chessNow = null, chessWorker = null, chessJob = 0;
function chessThink(job, done) {
  // A cancelled worker is thrown away, so it doesn't finish a thought nobody is waiting for.
  var id = job.id = ++chessJob, w = chessWorker = chessWorker || new Worker('chess-engine.js?v=7'), live = true;
  w.onmessage = function (ev) { if (ev.data.id === id) { live = false; done(ev.data); } };
  w.onerror = function () { if (!live) return; live = false; w.terminate(); if (chessWorker === w) chessWorker = null; done(Chess.think(job)); };
  w.postMessage(job);
  return function () { if (live) { live = false; w.terminate(); if (chessWorker === w) chessWorker = null; } };
}
function chessFace(h) { return '<img class="face" src="' + CHESS_HOSTS[h].face + '" alt="" width="240" height="240">'; }
function chessSide() { var s = read('chess-side', 'white'); return s === 'random' ? Math.random() < .5 : s === 'white'; }
window.addEventListener('hashchange', function () { if (chessNow) { chessNow.close(); chessNow = null; } });

function chessPage() {
  if (chessNow) { chessNow.close(); chessNow = null; }
  var h = location.hash.split('/')[2];
  if (CHESS_HOSTS.hasOwnProperty(h)) chessGame(h); else chessLobby();
}
function chessLobby() {
  var side = read('chess-side', 'white');
  function count(n, one, many) { n = n || 0; return n + ' ' + (n === 1 ? one : many); }
  view.innerHTML = '<div class="page lobby"><h1>Chess</h1><p class="muted">Two bots that play and talk like Logan and Jim.</p><div class="foes">' + Object.keys(CHESS_HOSTS).map(function (h) {
    var x = CHESS_HOSTS[h], g = chessStore.get(h), r = read('chess-record', {})[h];
    var note = g && !g.ending && g.moves.length ? 'Game in progress' : r ? 'You: ' + count(r.won, 'win', 'wins') + ', ' + count(r.lost, 'loss', 'losses') + (r.draw ? ', ' + count(r.draw, 'draw', 'draws') : '') : '';
    return '<a class="foe" href="#/chess/' + h + '">' + chessFace(h) + '<span><b>' + x.name + '</b><span class="muted">Plays around ' + x.rating + '</span><span>' + x.about + '</span>' + (note ? '<span class="note">' + note + '</span>' : '') + '</span></a>';
  }).join('') + '</div><fieldset class="sides"><legend>You play</legend>' + ['white', 'black', 'random'].map(function (s) {
    return '<label><input type="radio" name="side" value="' + s + '"' + (s === side ? ' checked' : '') + '><span>' + s[0].toUpperCase() + s.slice(1) + '</span></label>';
  }).join('') + '</fieldset></div>';
  $('.sides').onchange = function (ev) { save('chess-side', ev.target.value); };
}
function chessGame(h) {
  var host = CHESS_HOSTS[h], GLYPH = ' ♟♞♝♜♛♚', sel = -1, drag = null, ghost = false, shownChat = null, announced = 0, M;
  function glyph(k) { return GLYPH[k] + '\ufe0e'; }
  view.innerHTML = '<div class="page match"><h1 class="hush">Chess against ' + host.name + '</h1><div class="top"><a class="btn" href="#/chess">Opponents</a><span></span><button class="btn" id="back" type="button">Take back</button><button class="btn" id="resign" type="button">Resign</button></div>' +
    '<div class="who foerow">' + chessFace(h) + '<div><b>' + host.name + ' <small>' + host.rating + ' · bot</small></b><div class="taken"></div></div><span class="state muted"></span></div>' +
    '<div class="board" role="group" aria-label="Chess board"></div>' +
    '<div class="chat" role="log" aria-label="Chat with ' + host.name + '" tabindex="0"></div><div class="under"></div>' +
    '<div class="who merow"><div><b>You</b><div class="taken"></div></div><span class="state"></span></div><p class="hush" role="status"></p>' +
    '<dialog id="ask"><h2></h2><div class="links"></div></dialog></div>';
  var board = $('.board'), chat = $('.chat'), under = $('.under'), ask = $('#ask'), squares = [], men = {};

  function spot(i) { return M.white ? [i & 7, 7 - (i >> 3)] : [7 - (i & 7), i >> 3]; }
  function build() {
    board.innerHTML = ''; squares = []; men = {};
    for (var n = 0; n < 64; n++) {
      var i = M.white ? (7 - (n >> 3)) * 8 + (n & 7) : (n >> 3) * 8 + 7 - (n & 7), b = document.createElement('button');
      b.type = 'button'; b.dataset.i = i;
      if (!(n & 7)) b.dataset.rank = (i >> 3) + 1;
      if (n > 55) b.dataset.file = 'abcdefgh'[i & 7];
      squares[i] = b; board.appendChild(b);
    }
  }
  function mine(i) { var x = M.board.s[i]; return M.myTurn() && x !== 0 && x > 0 === M.white; }
  function choose(title, options) {
    ask.querySelector('h2').textContent = title;
    var box = ask.querySelector('.links'); box.innerHTML = '';
    options.forEach(function (o, n) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (n ? '' : ' main'); b.textContent = o[0];
      b.onclick = function () { ask.close(); if (o[1]) o[1](); }; box.appendChild(b);
    });
    ask.showModal();
  }
  function attempt(f, t) {
    var l = M.targets(f).filter(function (m) { return m.t === t; });
    sel = -1;
    if (l.length > 1) choose('Turn your pawn into', l.map(function (m) { var n = Chess.NAMES[m.p]; return [n[0].toUpperCase() + n.slice(1), function () { M.move(m); }]; }));
    else if (l.length) return M.move(l[0]);
    draw();
  }
  function tap(i) { if (mine(i)) { sel = sel === i ? -1 : i; draw(); } else if (sel > -1) attempt(sel, i); }

  // Tap a piece then a square, or drag it there.
  function squareAt(ev) {
    var r = board.getBoundingClientRect(), x = Math.floor((ev.clientX - r.left) / r.width * 8), y = Math.floor((ev.clientY - r.top) / r.height * 8);
    return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : M.white ? (7 - y) * 8 + x : y * 8 + 7 - x;
  }
  board.onclick = function (ev) { var b = ev.target.closest('button'); if (ghost) { ghost = false; return; } if (b) tap(+b.dataset.i); };
  board.onpointerdown = function (ev) { ghost = false; var i = squareAt(ev); drag = ev.button === 0 && i > -1 && mine(i) ? {i: i, x: ev.clientX, y: ev.clientY, id: ev.pointerId, on: false} : null; };
  board.onpointermove = function (ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    if (!drag.on) {
      if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 8) return;
      if (!mine(drag.i)) { drag = null; return; }
      drag.on = true; sel = drag.i; board.setPointerCapture(ev.pointerId); draw();
    }
    var p = M.pieces.find(function (q) { return q.at === drag.i; }), r = board.getBoundingClientRect(), s = r.width / 8; if (!p) return;
    men[p.id].classList.add('held');
    men[p.id].style.transform = 'translate(' + (ev.clientX - r.left - s / 2) + 'px,' + (ev.clientY - r.top - s * (ev.pointerType === 'touch' ? 1.1 : .5)) + 'px) scale(' + (ev.pointerType === 'touch' ? 1.5 : 1.15) + ')';
  };
  function drop(ev, cancelled) {
    var d = drag; drag = null; if (!d || !d.on) return;
    ghost = true; setTimeout(function () { ghost = false; }, 0);
    var to = cancelled ? -1 : squareAt(ev);
    if (to > -1 && to !== d.i) attempt(d.i, to); else draw();
  }
  board.onpointerup = function (ev) { drop(ev, false); };
  board.onpointercancel = function (ev) { drop(ev, true); };

  function row(el, isHost) {
    var lead = isHost ? -M.lead() : M.lead(), t = el.querySelector('.taken');
    t.innerHTML = '<span aria-hidden="true">' + M.taken(!isHost).map(glyph).join('') + '</span>' + (lead > 0 ? ' <small>+' + lead + '</small>' : '');
  }
  function draw() {
    if (chessNow !== M) return;
    if (sel > -1 && !mine(sel)) sel = -1;
    var go = sel < 0 ? [] : M.targets(sel).map(function (m) { return m.t; }), last = M.moves[M.moves.length - 1], check = Chess.check(M.board), king = check ? M.board.k[M.board.w ? 0 : 1] : -1;
    squares.forEach(function (b, i) {
      var x = M.board.s[i], can = go.indexOf(i) > -1;
      b.className = ((i & 7) + (i >> 3)) % 2 ? 'lt' : 'dk';
      if (last && (last.f === i || last.t === i)) b.classList.add('last');
      if (i === king) b.classList.add('chk');
      if (i === sel) b.classList.add('sel');
      if (can) b.classList.add(x ? 'hit' : 'go');
      if (mine(i)) b.classList.add('mine');
      b.setAttribute('aria-pressed', i === sel);
      b.setAttribute('aria-label', Chess.name(i) + (x ? ', ' + (x > 0 ? 'white ' : 'black ') + Chess.NAMES[Math.abs(x)] : '') + (can ? ', can move here' : ''));
    });
    var keep = {};
    M.pieces.forEach(function (p) {
      var el = men[p.id], at = spot(p.at); keep[p.id] = 1;
      if (!el) { el = men[p.id] = document.createElement('span'); el.setAttribute('aria-hidden', 'true'); board.appendChild(el); }
      el.className = 'man ' + (p.white ? 'w' : 'b'); el.textContent = glyph(p.kind);
      el.style.transform = 'translate(' + at[0] * 100 + '%,' + at[1] * 100 + '%)';
    });
    Object.keys(men).forEach(function (id) { if (!keep[id]) { men[id].remove(); delete men[id]; } });

    row($('.foerow'), true); row($('.merow'), false);
    $('.foerow .state').textContent = M.thinking ? 'Thinking' : '';
    var me = $('.merow .state'); me.textContent = M.myTurn() ? (check ? 'You’re in check' : 'Your move') : ''; me.classList.toggle('red', check);
    $('#back').disabled = !M.canTakeBack(); $('#resign').disabled = !!M.ending || !M.moves.length;
    if (last && M.moves.length !== announced && M.board.w === M.white) $('.hush').textContent = host.name + ' moved ' + Chess.name(last.f) + ' to ' + Chess.name(last.t) + (check ? '. You’re in check.' : '');
    announced = M.moves.length;

    var now = M.chat.length + '|' + M.typing + '|' + (M.chat.length ? M.chat[M.chat.length - 1].text : '');
    if (now !== shownChat) {
      shownChat = now;
      chat.innerHTML = M.chat.map(function (l) { return '<p class="' + (l.host ? 'them' : 'me') + '">' + (l.host ? chessFace(h) : '') + '<span>' + esc(l.text) + '</span></p>'; }).join('') +
        (M.typing ? '<p class="them dots" aria-label="' + host.name + ' is typing">' + chessFace(h) + '<span><i></i><i></i><i></i></span></p>' : '');
      chat.scrollTop = chat.scrollHeight;
    }
    var mode = M.ending ? 'end' : 'play';
    if (under.dataset.mode !== mode) { under.dataset.mode = mode; if (M.ending) result(); else replies(); }
  }
  function replies() {
    under.innerHTML = '<div class="quick">' + CHESS_REPLIES.map(function (r, i) { return '<button type="button" data-r="' + i + '">' + r[0] + '</button>'; }).join('') + '</div>';
    under.onclick = function (ev) { var b = ev.target.closest('[data-r]'); if (b) M.send(CHESS_REPLIES[b.dataset.r][0], CHESS_REPLIES[b.dataset.r][1]); };
  }
  function result() {
    var o = M.ending.outcome, g = M.grade();
    under.innerHTML = '<div class="result"><div><h2>' + (o === 'won' ? 'You won!' : o === 'lost' ? host.name + ' won' : 'It’s a draw') + '</h2><span class="muted">' + M.ending.reason + '</span></div>' +
      (g ? '<div class="mark"><span class="muted">Your grade</span><b>' + g + '</b></div>' : '') + '</div><div class="links"><button class="btn main" id="again" type="button">Rematch</button><button class="btn" id="share" type="button">Share</button></div>';
    under.onclick = null;
    $('#again').onclick = function () { M.start(read('chess-side', 'white') === 'random' ? chessSide() : !M.white); build(); draw(); };
    $('#share').onclick = function () {
      var text = (o === 'won' ? 'I beat' : o === 'lost' ? 'I lost to' : 'I drew with') + ' the ' + host.name + ' chess bot from The Vinyl Curriculum' + (g ? ' and got a grade of ' + g : '') + '. Can you do better?', url = 'https://vinylcurriculum.com/#/chess', b = this;
      if (navigator.share) navigator.share({text: text, url: url}).catch(function () {});
      else navigator.clipboard.writeText(text + ' ' + url).then(function () { b.textContent = 'Copied'; }, function () { b.textContent = 'Couldn’t copy'; });
    };
  }

  M = chessNow = new ChessMatch(h, chessStore, chessThink, draw);
  M.onEnd = function (o) { var r = read('chess-record', {}); r[h] = r[h] || {}; r[h][o] = (r[h][o] || 0) + 1; save('chess-record', r); };
  $('#back').onclick = function () { sel = -1; M.takeBack(); };
  $('#resign').onclick = function () { choose('Give up this game?', [['Keep playing'], ['Resign', function () { M.resign(); }]]); };
  if (M.started() && !M.ending) M.resume(); else if (!M.ending) M.start(chessSide());
  build(); draw();
}
