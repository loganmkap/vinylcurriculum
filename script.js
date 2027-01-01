// Paste the web app address here to share listener grades. Empty = grades stay on the visitor's device.
var API = '';

var P = {'A+':4.3,'A':4,'A-':3.7,'B+':3.3,'B':3,'B-':2.7,'C+':2.3,'C':2,'C-':1.7,'D+':1.3,'D':1,'D-':0.7,'F':0};
var KEYS = Object.keys(P);
var data = {episodes: [], songs: []}, crowd = {songs: {}, top: []}, feed = {}, note = '';
var view = document.getElementById('view'), player = document.getElementById('player');

function $(s, r) { return (r || document).querySelector(s); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function read(k, d) { try { return JSON.parse(localStorage.getItem('vc:' + k)) || d; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem('vc:' + k, JSON.stringify(v)); } catch (e) {} }
var mine = read('mine', {}), art = read('art', {}), device = read('device', '');
if (!device) { device = Array.from(crypto.getRandomValues(new Uint8Array(12)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); save('device', device); }

function avg(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
function letter(p) { return p == null ? '–' : KEYS.reduce(function (b, k) { return Math.abs(P[k] - p) < Math.abs(P[b] - p) ? k : b; }, 'F'); }
function pts(list) { return list.filter(Boolean).map(function (g) { return P[g]; }); }
function songsOf(n) { return data.songs.filter(function (s) { return s.e === n; }); }
function epOf(n) { return data.episodes.find(function (e) { return e.n === n; }); }
function crowdPts(s) { var c = crowd.songs[s.k] || {}, o = []; KEYS.forEach(function (k) { for (var i = 0; i < (c[k] || 0); i++) o.push(P[k]); }); return o; }
function link(s) { return '#/' + s.e + '/' + s.k; }
function out(u) { return ' href="' + esc(u) + '" target="_blank" rel="noopener"'; }

/* ---- Apple lookups: episode links, album art, previews ---- */
var jid = 0;
function jsonp(url, done) {
  var name = 'vcj' + (++jid), s = document.createElement('script'), t = setTimeout(function () { end(null); }, 9000);
  function end(d) { if (!window[name]) return; clearTimeout(t); window[name] = null; s.remove(); done(d); }
  window[name] = end; s.onerror = function () { end(null); };
  s.src = url + '&callback=' + name; document.body.appendChild(s);
}
function loadFeed() {
  jsonp('https://itunes.apple.com/lookup?id=1824525754&entity=podcastEpisode&limit=200', function (d) {
    ((d && d.results) || []).forEach(function (e) {
      var m = /^Ep\.?\s*0*(\d+)/i.exec(e.trackName || '');
      if (!m || feed[m[1]] || !/^https:\/\/podcasts\.apple\.com\//.test(e.trackViewUrl || '')) return;
      feed[m[1]] = {u: e.trackViewUrl, m: Math.round((e.trackTimeMillis || 0) / 60000),
        d: new Date(e.releaseDate).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago'})};
    });
    if (route().page === 'show') side();
  });
}
function plain(t) { return t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]+/g, '').trim(); }
var queue = [], busy = false;
function wantArt(list) { queue = list.filter(function (s) { return !(s.k in art); }); pump(); }
function pump() {
  if (busy || !queue.length) return;
  busy = true;
  var s = queue.shift(), title = s.t.replace(/\(.*?\)| - .*$/g, '').trim() || s.t;
  var who = s.a.replace(/\(.*?\)/g, '').split(/,|feat\.|w\//)[0].trim();
  jsonp('https://itunes.apple.com/search?media=music&entity=song&limit=8&term=' + encodeURIComponent(title + ' ' + who), function (d) {
    if (d) {
      var hit = d.results.find(function (r) {
        var a = plain(r.artistName || ''), b = plain(who), t = plain(r.trackName || ''), w = plain(title);
        return (a.indexOf(b) > -1 || b.indexOf(a) > -1) && (t.indexOf(w) > -1 || w.indexOf(t) > -1);
      });
      art[s.k] = hit ? {i: hit.artworkUrl100, p: hit.previewUrl, u: hit.trackViewUrl} : 0;
      save('art', art); paintArt(s);
    }
    busy = false; setTimeout(pump, 250);
  });
}
function paintArt(s) {
  document.querySelectorAll('[data-art="' + s.k + '"]').forEach(function (el) { artOn(el, art[s.k], el.dataset.big); });
  if (cur && cur.k === s.k) songLinks();
}
function artOn(el, a, big) {
  if (a && a.i) { el.style.backgroundImage = 'url("' + a.i.replace('100x100', big ? '600x600' : '100x100') + '")'; el.classList.remove('none'); }
}

/* ---- Show dashboard ---- */
var cur = null, list = [], shown = 0;
function show(n, key) {
  var e = epOf(n) || data.episodes.find(function (x) { return songsOf(x.n).length; });
  if (!e) return;
  list = songsOf(e.n);
  cur = list.find(function (s) { return s.k === key; }) || list[0] || null;
  if (shown !== e.n || !$('.dash')) {
    shown = e.n;
    view.innerHTML = '<div class="dash"><section class="run" aria-label="Rundown"><div class="pick"><select id="pick" aria-label="Choose an episode">' +
      data.episodes.map(function (x) { return '<option value="' + x.n + '"' + (x === e ? ' selected' : '') + '>Ep ' + x.n + ': ' + esc(x.t) + '</option>'; }).join('') +
      '</select></div><ol></ol></section><section class="mid"></section><aside class="side"></aside>' +
      '<div class="foot"><button class="btn" id="prev">Previous</button><p>The show does not claim ownership of copyrighted music played during the program.</p><button class="btn main" id="next">Next song</button></div></div>';
    $('#pick').onchange = function () { location.hash = '#/' + this.value; };
    $('#prev').onclick = function () { step(-1); }; $('#next').onclick = function () { step(1); };
    side();
  }
  rundown(); song(); wantArt(cur ? [cur].concat(list) : []);
}
function step(d) { var i = list.indexOf(cur) + d; if (list[i]) location.hash = link(list[i]); }
function rundown() {
  $('.run ol').innerHTML = list.map(function (s, i) {
    return '<li><button data-k="' + s.k + '"' + (s === cur ? ' aria-current="true"' : '') + '><span class="n">' + (i + 1) + '</span><span class="art none" data-art="' + s.k + '"></span><span><span class="t">' + esc(s.t) +
      '</span><span class="a">' + esc(s.a) + '</span></span><span class="mine" title="Your grade">' + (mine[s.k] || '') + '</span></button></li>';
  }).join('') || '<li class="wait">No songs listed for this episode.</li>';
  $('.run ol').onclick = function (ev) { var b = ev.target.closest('button'); if (b) location.hash = '#/' + shown + '/' + b.dataset.k; };
  document.querySelectorAll('.run [data-art]').forEach(function (el) { artOn(el, art[el.dataset.art]); });
}
function badge(name, g, cls) { return '<div class="badge ' + (cls || '') + '"><b>' + (g || '–') + '</b><span>' + esc(name) + '</span></div>'; }
function song() {
  var mid = $('.mid'), s = cur; player.pause();
  if (!s) { mid.innerHTML = ''; return; }
  var i = list.indexOf(s), e = epOf(s.e), c = crowdPts(s), guests = (e.w || 'Guest').split(/ and /);
  $('#prev').disabled = i < 1; $('#next').disabled = i >= list.length - 1;
  mid.innerHTML = '<div class="now"><div class="art none" data-big="1" data-art="' + s.k + '"></div><div><span class="count">Song ' + (i + 1) + ' of ' + list.length + '</span><h1>' + esc(s.t) +
    '</h1><p class="by">' + esc(s.a) + (s.al ? ', ' + esc(s.al) : '') + '</p><div class="links" id="sl"></div></div></div><div class="badges">' +
    badge('Logan', s.g[0]) + badge('Jim', s.g[1]) + s.g.slice(2).map(function (g, j) { return badge(guests[j] || 'Guest', g); }).join('') +
    badge(c.length ? 'Listeners (' + c.length + ')' : 'Listeners', c.length ? letter(avg(c)) : '') + badge('You', mine[s.k], 'you') +
    '</div><div class="panel"><h2>What’s your grade?</h2><div class="keys">' +
    KEYS.map(function (g) { return '<button data-g="' + g + '" aria-pressed="' + (mine[s.k] === g) + '">' + g + '</button>'; }).join('') +
    '</div><div class="nick"><label for="nick">Nickname</label><input type="text" id="nick" maxlength="24" autocomplete="nickname" placeholder="Optional" value="' + esc(read('nick', '')) + '"></div><p class="note" role="status">' + esc(note) + '</p></div>';
  artOn($('.now .art'), art[s.k], 1); songLinks(); note = '';
  $('#nick').onchange = function () { save('nick', this.value.trim()); };
  $('.keys').onclick = function (ev) { var b = ev.target.closest('button'); if (b) grade(s, b.dataset.g); };
}
function songLinks() {
  var el = $('#sl'), a = art[cur.k], q = encodeURIComponent(cur.t + ' ' + cur.a);
  if (!el) return;
  el.innerHTML = (a && a.p ? '<button class="btn main" id="play">Play a clip</button>' : '') + (a && a.u ? '<a class="btn"' + out(a.u) + '>Apple Music</a>' : '') +
    '<a class="btn"' + out('https://open.spotify.com/search/' + q) + '>Spotify</a><a class="btn"' + out('https://www.youtube.com/results?search_query=' + q) + '>YouTube</a>';
  if ($('#play')) $('#play').onclick = function () {
    if (!player.paused) { player.pause(); return; }
    player.src = a.p; player.play();
  };
}
player.onplay = function () { if ($('#play')) $('#play').textContent = 'Stop'; };
player.onpause = player.onended = function () { if ($('#play')) $('#play').textContent = 'Play a clip'; };
function grade(s, g) {
  mine[s.k] = g; save('mine', mine); save('nick', $('#nick').value.trim());
  note = API ? 'Saving…' : 'Saved on this device.';
  rundown(); song();
  if (!API) return;
  fetch(API, {method: 'POST', body: JSON.stringify({device: device, nick: read('nick', ''), key: s.k, grade: g})}).then(function (r) { return r.json(); }).then(function (r) {
    if (!r.ok) throw 0;
    crowd = r.listeners; note = 'Your grade is in.';
  }).catch(function () { note = 'That didn’t reach the grade book. Tap your grade to try again.'; }).then(function () { if (cur === s && $('.mid')) song(); });
}
function side() {
  var el = $('.side'), e = epOf(shown), f = feed[shown]; if (!el || !e) return;
  var q = encodeURIComponent('Vinyl Curriculum ' + e.t);
  function row(u, t) { return u ? '<li><a' + out(u) + '>' + t + '<span class="muted" aria-hidden="true">↗</span></a></li>' : ''; }
  function fin(n, g) { return g ? '<dt>' + n + '</dt><dd class="mono">' + g + '</dd>' : ''; }
  var g = e.g || [];
  el.innerHTML = '<h2>' + esc(e.t) + '</h2><p class="muted">Episode ' + e.n + (e.w ? ' with ' + esc(e.w) : '') + '</p><dl>' + (f ? '<dt>Released</dt><dd>' + f.d + '</dd><dt>Length</dt><dd>' + f.m + ' min</dd>' : '') +
    fin('Logan’s grade for the songs', g[0]) + fin('Jim’s grade for Logan', g[1]) + fin('Guest’s grade for the songs', g[2]) + '</dl>' +
    '<h3>Hear the episode</h3><ul>' + row(f && f.u, 'Apple Podcasts') + row('https://open.spotify.com/show/0n7vC1gHj9lV7riPteKLLi', 'Spotify') + row('https://www.youtube.com/@VinylCurriculum/search?query=' + encodeURIComponent(e.t), 'YouTube') + row('https://www.iheart.com/podcast/1333-the-vinyl-curriculum-284309048/', 'iHeartRadio') + row('https://music.amazon.com/podcasts/c1616092-0c70-4970-9ab7-5b198cf71f96/the-vinyl-curriculum', 'Amazon Music') + '</ul>' +
    (e.l.sp || e.l.am || e.l.yt ? '<h3>Hear the full songs</h3><ul>' + row(e.l.sp, 'Spotify playlist') + row(e.l.am, 'Apple Music playlist') + row(e.l.yt, 'YouTube playlist') + '</ul>' : '') +
    '<h3>About the show</h3><p class="muted">Jim plays songs, mostly from before Logan was born. Logan hears them with fresh ears and grades every one.</p><div class="links"><a class="btn"' + out('https://www.instagram.com/vinylcurriculum') + '>Instagram</a><a class="btn"' + out('https://www.tiktok.com/@vinylcurriculum') + '>TikTok</a><a class="btn"' + out('https://www.facebook.com/share/1GLQY2zNQz/') + '>Facebook</a><a class="btn" href="mailto:vinylcurriculum@gmail.com">Email</a></div>';
}

/* ---- Episodes ---- */
function episodes() {
  var h = '<div class="page"><h1>Episodes</h1>', t = null;
  data.episodes.forEach(function (e) {
    if (e.s !== t) { h += (t === null ? '' : '</div>') + '<h2 class="term">' + esc(e.s || 'More') + '</h2><div class="cards">'; t = e.s; }
    var n = songsOf(e.n).length, a = avg(pts(songsOf(e.n).map(function (s) { return s.g[0]; })));
    h += '<a class="card" href="#/' + e.n + '"><span class="num">' + e.n + '</span><b>' + esc(e.t) + '</b><span class="muted">' + (e.w ? 'with ' + esc(e.w) + '<br>' : '') + n + ' songs' + (a == null ? '' : ', Logan’s average ' + letter(a)) + '</span></a>';
  });
  view.innerHTML = h + '</div></div>';
}

/* ---- Grade book ---- */
function songsPage() {
  view.innerHTML = '<div class="page"><h1>Grade book</h1><p class="muted">Every song played on the show. Pick one to add your grade.</p><div class="tools"><input type="search" id="q" placeholder="Search songs, artists or episodes" aria-label="Search"><select id="by" aria-label="Sort by"><option value="new">Newest first</option><option value="l">Logan’s best</option><option value="j">Jim’s best</option><option value="c">Listeners’ best</option></select></div><div class="scroll"><table><thead><tr><th>Song</th><th>Episode</th><th>Logan</th><th>Jim</th><th>Guest</th><th>Listeners</th><th>You</th></tr></thead><tbody></tbody></table></div></div>';
  function draw() {
    var q = plain($('#q').value), by = $('#by').value;
    var rows = data.songs.filter(function (s) { return plain(s.t + ' ' + s.a + ' ' + (epOf(s.e) || {}).t).indexOf(q) > -1; });
    var v = {new: function (s) { return s.e; }, l: function (s) { return s.g[0] ? P[s.g[0]] : -1; }, j: function (s) { return s.g[1] ? P[s.g[1]] : -1; }, c: function (s) { var a = avg(crowdPts(s)); return a == null ? -1 : a; }}[by];
    rows.sort(function (a, b) { return v(b) - v(a); });
    $('tbody').innerHTML = rows.map(function (s) {
      var c = crowdPts(s);
      return '<tr><td><a href="' + link(s) + '"><b>' + esc(s.t) + '</b><br><span class="muted">' + esc(s.a) + '</span></a></td><td>' + s.e + '</td>' +
        [s.g[0], s.g[1], s.g.slice(2).join(' / '), c.length ? letter(avg(c)) : '', mine[s.k]].map(function (g) { return '<td class="g">' + (g || '') + '</td>'; }).join('') + '</tr>';
    }).join('') || '<tr><td colspan="7" class="muted">No songs match that search.</td></tr>';
  }
  $('#q').oninput = $('#by').onchange = draw; draw();
}

/* ---- Stats ---- */
function stats() {
  var S = data.songs, L = pts(S.map(function (s) { return s.g[0]; })), J = pts(S.map(function (s) { return s.g[1]; }));
  var C = []; S.forEach(function (s) { C = C.concat(crowdPts(s)); });
  function tile(v, t) { return '<div class="tile"><b>' + v + '</b><span>' + t + '</span></div>'; }
  function rows(a, f) { return '<ul class="list">' + a.map(function (s) { return '<li><a href="' + link(s) + '"><span>' + esc(s.t) + '<small>' + esc(s.a) + '</small></span><span class="g">' + f(s) + '</span></a></li>'; }).join('') + '</ul>'; }
  var who = [['Logan', L], ['Jim', J]]; if (C.length > 9) who.push(['Listeners', C]);
  var bands = ['A', 'B', 'C', 'D', 'F'], dist = who.map(function (w) { return bands.map(function (b) { return 100 * w[1].filter(function (p) { return letter(p)[0] === b; }).length / (w[1].length || 1); }); });
  var max = Math.max.apply(null, [].concat.apply([1], dist));
  var all = S.map(function (s) { return {s: s, p: pts(s.g).concat(crowdPts(s))}; }).filter(function (x) { return x.p.length > 2; });
  var best = all.slice().sort(function (a, b) { return avg(b.p) - avg(a.p) || b.p.length - a.p.length; }).slice(0, 8).map(function (x) { return x.s; });
  var split = S.filter(function (s) { return s.g[0] && s.g[1]; }).sort(function (a, b) { return Math.abs(P[b.g[0]] - P[b.g[1]]) - Math.abs(P[a.g[0]] - P[a.g[1]]); }).slice(0, 8);
  var eps = data.episodes.map(function (e) { return {e: e, a: avg(pts(songsOf(e.n).map(function (s) { return s.g[0]; })))}; }).filter(function (x) { return x.a != null; }).reverse();
  var my = S.filter(function (s) { return mine[s.k]; });
  function gap(i) { var d = my.filter(function (s) { return s.g[i]; }).map(function (s) { return Math.abs(P[mine[s.k]] - P[s.g[i]]); }); return d.length ? avg(d) : null; }
  var gl = gap(0), gj = gap(1), match = gl == null && gj == null ? '' : gl != null && gj != null && Math.abs(gl - gj) < .01 ? 'You’re split evenly between Logan and Jim.' : 'Your ears are closest to ' + (gj == null || (gl != null && gl < gj) ? 'Logan’s' : 'Jim’s') + '.';
  var guests = [];
  data.episodes.forEach(function (e) {
    if (!e.w) return;
    var names = e.w.split(/ and /);
    names.forEach(function (n, i) { var a = avg(pts(songsOf(e.n).map(function (s) { return s.g[2 + i]; }))); guests.push({n: n, e: e, a: a == null && e.g[2] ? P[e.g[2]] : a}); });
  });
  view.innerHTML = '<div class="page"><h1>Stats</h1><div class="tiles">' + tile(S.length, 'songs played') + tile(data.episodes.length, 'episodes') + tile(letter(avg(L)), 'Logan’s average') + tile(letter(avg(J)), 'Jim’s average') + tile(C.length, 'listener grades') + '</div><div class="grid2">' +
    '<div class="panel wide"><h2>Who’s the tougher grader?</h2><p class="muted">Share of each person’s grades, by letter</p><div class="legend">' + who.map(function (w, i) { return '<span><i style="background:var(--c' + i + ')"></i>' + w[0] + '</span>'; }).join('') + '</div><div class="cols">' +
    bands.map(function (b, k) { return '<div class="col">' + who.map(function (w, i) { return '<i style="background:var(--c' + i + ');height:' + (94 * dist[i][k] / max) + '%" data-tip="' + w[0] + ': ' + Math.round(dist[i][k]) + '% ' + b + ' grades"></i>'; }).join('') + '</div>'; }).join('') + '</div><div class="axis">' + bands.map(function (b) { return '<span>' + b + '</span>'; }).join('') + '</div></div>' +
    '<div class="panel wide"><h2>Logan’s average, episode by episode</h2><p class="muted">Pick a bar to open that episode</p><div class="cols eps">' + eps.map(function (x) { return '<a href="#/' + x.e.n + '" aria-label="Episode ' + x.e.n + ', ' + letter(x.a) + '" data-tip="Ep ' + x.e.n + ': ' + esc(x.e.t) + ', ' + letter(x.a) + '"><i style="height:' + (x.a / 4.3 * 100) + '%"></i></a>'; }).join('') + '</div><div class="axis"><span style="text-align:left">Ep ' + (eps[0] || {e: {}}).e.n + '</span><span style="text-align:right">Ep ' + (eps[eps.length - 1] || {e: {}}).e.n + '</span></div></div>' +
    '<div class="panel"><h2>Top of the class</h2><p class="muted">Highest average, with at least three grades</p>' + rows(best, function (s) { return letter(avg(pts(s.g).concat(crowdPts(s)))); }) + '</div>' +
    '<div class="panel"><h2>Biggest arguments</h2><p class="muted">Where Logan and Jim are furthest apart</p>' + rows(split, function (s) { return 'L ' + s.g[0] + ' &nbsp;J ' + s.g[1]; }) + '</div>' +
    '<div class="panel wide"><h2>Guests</h2><p class="muted">Who sat in, and how they graded their episode’s songs</p><ul class="list two">' + guests.map(function (x) { return '<li><a href="#/' + x.e.n + '"><span>' + esc(x.n) + '<small>Ep ' + x.e.n + ': ' + esc(x.e.t) + '</small></span><span class="g">' + (x.a == null ? '' : letter(x.a)) + '</span></a></li>'; }).join('') + '</ul></div>' +
    '<div class="panel"><h2>Your report card</h2>' + (my.length ? '<p class="muted">' + my.length + (my.length === 1 ? ' song' : ' songs') + ' graded, average ' + letter(avg(pts(my.map(function (s) { return mine[s.k]; })))) + '. ' + match + '</p>' + rows(my.slice(-5).reverse(), function (s) { return mine[s.k]; }) : '<p class="muted">Grade a few songs and see whose taste you share.</p><div class="links"><a class="btn main" href="#/">Start grading</a></div>') + '</div>' +
    '<div class="panel"><h2>Most active listeners</h2>' + (crowd.top.length ? '<ul class="list">' + crowd.top.map(function (p) { return '<li><div><span>' + esc(p.n) + '<small>' + p.c + (p.c === 1 ? ' song' : ' songs') + ' graded</small></span><span class="g">' + letter(p.g) + '</span></div></li>'; }).join('') + '</ul>' : '<p class="muted">Nobody yet. Add a nickname when you grade a song to show up here.</p>') + '</div></div></div>';
}

/* ---- Routing ---- */
function route() {
  var h = location.hash.replace(/^#\/?/, '').split('/');
  return /^(episodes|songs|stats)$/.test(h[0]) ? {page: h[0]} : {page: 'show', n: +h[0] || 0, k: h[1]};
}
function go(keep) {
  var r = route(); if (!data.songs.length) return;
  document.querySelectorAll('nav a').forEach(function (a) { if (a.dataset.tab === r.page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  tip.hidden = true;
  if (r.page !== 'show') { player.pause(); cur = null; }
  if (r.page === 'show') show(r.n, r.k); else ({episodes: episodes, songs: songsPage, stats: stats})[r.page]();
  if (keep !== true) { window.scrollTo(0, 0); view.scrollTop = 0; }
}
window.addEventListener('hashchange', go);

var tip = document.getElementById('tip');
function tipOn(ev) {
  var t = ev.target.closest && ev.target.closest('[data-tip]');
  tip.hidden = !t; if (!t) return;
  tip.textContent = t.dataset.tip;
  var r = t.getBoundingClientRect(), x = ev.clientX || r.left, y = ev.clientY || r.top;
  tip.style.left = Math.min(x + 12, innerWidth - 250) + 'px'; tip.style.top = Math.max(8, y - 46) + 'px';
}
document.addEventListener('mousemove', tipOn); document.addEventListener('focusin', tipOn);

(function () {
  var img = $('.logo img');
  function fail() { if (img.dataset.backup) { img.src = img.dataset.backup; delete img.dataset.backup; } else img.replaceWith('Vinyl Curriculum'); }
  img.addEventListener('error', fail); if (img.complete && !img.naturalWidth) fail();
  function tick() { $('#clock').textContent = new Date().toLocaleTimeString('en-US', {hourCycle: 'h23'}); }
  tick(); setInterval(tick, 1000);
})();

function use(d, l) {
  var fresh = d && d.songs && d.songs.length && JSON.stringify(d) !== JSON.stringify(data);
  if (fresh) { data = d; shown = 0; }
  if (l) crowd = l;
  var typing = document.activeElement && /INPUT|SELECT/.test(document.activeElement.tagName);
  if ((fresh || l) && !typing) go(true);
}
fetch('data.json').then(function (r) { return r.json(); }).then(function (d) { if (!data.songs.length) use(d); }).catch(function () {
  if (!API) view.innerHTML = '<p class="wait">The songs didn’t load. Refresh the page to try again.</p>';
});
if (API) fetch(API).then(function (r) { return r.json(); }).then(function (r) { use(r.data, r.listeners); }).catch(function () {});
loadFeed();
