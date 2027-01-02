// Paste the web app address here to share listener grades. Empty = grades stay on the visitor's device.
var API = 'https://script.google.com/macros/s/AKfycby0DYhoJSCyfZFE-7t2Ml5ArDq50z9RGgHPmHvMsiCEZC_Mz3IBrKHBDjfSqrB5PdGo/exec';

var P = {'A+':4.3,'A':4,'A-':3.7,'B+':3.3,'B':3,'B-':2.7,'C+':2.3,'C':2,'C-':1.7,'D+':1.3,'D':1,'D-':0.7,'F':0};
var KEYS = Object.keys(P);
var data = {episodes: [], songs: []}, crowd = {songs: {}, top: []}, feed = {}, note = '';
var view = document.getElementById('view'), player = document.getElementById('player');

function $(s, r) { return (r || document).querySelector(s); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function read(k, d) { try { return JSON.parse(localStorage.getItem('vc:' + k)) || d; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem('vc:' + k, JSON.stringify(v)); } catch (e) {} }
var mine = read('mine', {}), art = read('art2', {}), cover = read('cover', ''), device = read('device', '');
if (!device) { device = Array.from(crypto.getRandomValues(new Uint8Array(12)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); save('device', device); }

function avg(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
function letter(p) { return p == null ? '–' : KEYS.reduce(function (b, k) { return Math.abs(P[k] - p) < Math.abs(P[b] - p) ? k : b; }, 'F'); }
function pts(list) { return list.filter(Boolean).map(function (g) { return P[g]; }); }
function songsOf(n) { return data.songs.filter(function (s) { return s.e === n; }); }
function epOf(n) { return data.episodes.find(function (e) { return e.n === n; }); }
function crowdPts(s) { var c = crowd.songs[s.k] || {}, o = []; KEYS.forEach(function (k) { for (var i = 0; i < (c[k] || 0); i++) o.push(P[k]); }); return o; }
function link(s) { return '#/' + s.e + '/' + s.k; }
function out(u) { return ' href="' + esc(u) + '" target="_blank" rel="noopener"'; }

/* ---- Apple lookups: episode links, album art, previews ----
   Apple's terms (performance-partners.apple.com/search-api): album art and clips only appear beside an Apple badge that links
   to the music, clips are streamed and credited to iTunes, and lookups stay under about 20 a minute. So art is only shown,
   and only looked up, for the song that's open. */
var BADGE = 'https://toolbox.marketingtools.apple.com/api/v2/badges/listen-on-apple-music/badge/en-us';
// How long to wait before asking Apple again, in ms. At most 15 lookups in any minute.
function hold() { var t = read('asked', []).filter(function (x) { return x > Date.now() - 60000; }); return t.length < 15 ? 0 : t[t.length - 15] + 60000 - Date.now(); }
function asked() { save('asked', read('asked', []).concat(Date.now()).slice(-15)); }
var jid = 0;
function jsonp(url, done) {
  var name = 'vcj' + (++jid), s = document.createElement('script'), t = setTimeout(function () { end(null); }, 9000);
  function end(d) { if (!window[name]) return; clearTimeout(t); window[name] = null; s.remove(); done(d); }
  window[name] = end; s.onerror = function () { end(null); };
  s.src = url + '&callback=' + name; document.body.appendChild(s);
}
function loadFeed() {
  if (hold()) { setTimeout(loadFeed, hold()); return; }
  asked();
  jsonp('https://itunes.apple.com/lookup?id=1824525754&entity=podcastEpisode&limit=200', function (d) {
    newest((d && d.results) || []);
    ((d && d.results) || []).forEach(function (e) {
      // The show's own artwork.
      if (e.kind === 'podcast' && /^https:/.test(e.artworkUrl600 || '')) { cover = e.artworkUrl600; save('cover', cover); }
      var m = /^Ep\.?\s*0*(\d+)/i.exec(e.trackName || '');
      if (!m || feed[m[1]] || !/^https:\/\/podcasts\.apple\.com\//.test(e.trackViewUrl || '')) return;
      feed[m[1]] = {u: e.trackViewUrl, m: Math.round((e.trackTimeMillis || 0) / 60000),
        d: new Date(e.releaseDate).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago'})};
    });
    if (route().page === 'show') side(); else if (route().page === 'home' && data.songs.length) keep(home);
  });
}
function plain(t) { return t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]+/g, '').trim(); }
var next = null, busy = false;
function wantArt(s) { next = s && !(s.k in art) ? s : null; pump(); }
function pump() {
  if (busy || !next) return;
  busy = true;
  if (hold()) { setTimeout(function () { busy = false; pump(); }, hold()); return; }
  asked();
  var s = next; next = null;
  var title = s.t.replace(/\(.*?\)| - .*$/g, '').trim() || s.t;
  var who = s.a.replace(/\(.*?\)/g, '').split(/,|feat\.|w\//)[0].trim();
  jsonp('https://itunes.apple.com/search?media=music&entity=song&limit=8&term=' + encodeURIComponent(title + ' ' + who), function (d) {
    if (d) {
      var hit = d.results.find(function (r) {
        var a = plain(r.artistName || ''), b = plain(who), t = plain(r.trackName || ''), w = plain(title);
        return (a.indexOf(b) > -1 || b.indexOf(a) > -1) && (t.indexOf(w) > -1 || w.indexOf(t) > -1);
      });
      art[s.k] = hit && /^https:\/\/music\.apple\.com\//.test(hit.trackViewUrl || '') ? {i: hit.artworkUrl100, p: hit.previewUrl, u: hit.trackViewUrl, b: hit.trackPrice > 0} : 0;
      save('art2', art); paintArt(s);
    }
    busy = false; pump();
  });
}
function paintArt(s) {
  document.querySelectorAll('[data-art="' + s.k + '"]').forEach(function (el) { artOn(el, art[s.k], el.dataset.big); });
  if (cur && cur.k === s.k) songLinks();
}
function artOn(el, a, big) {
  if (a && a.i) { el.style.backgroundImage = 'url("' + a.i.replace('100x100', big ? '600x600' : '100x100') + '")'; el.classList.remove('none'); }
}

/* ---- Song info, charts and connections, from Wikipedia ---- */
var wiki = read('wiki2', {}), links = read('links', {});
var MUSIC = /\b(singer|musician|band|album|song|rapper|songwriter|recording|group|vocalist|duo|discography|composer|musical)\b/i;
var MONTH = '(January|February|March|April|May|June|July|August|September|October|November|December)';
function lead(a) { return a.replace(/\(.*?\)/g, '').split(/,|\bfeat\.?|\bw\//i)[0].trim(); }
function bare(t) { return t.replace(/\(.*?\)| - .*$/g, '').trim() || t; }
function wikiSearch(q, more) {
  return fetch('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&generator=search&gsrnamespace=0&gsrlimit=8&prop=extracts' + (more || '') +
    '&exintro=1&explaintext=1&exlimit=max&gsrsearch=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (d) {
      return ((d.query && d.query.pages) || []).sort(function (a, b) { return a.index - b.index; }).filter(function (p) { return p.extract && !/disambiguation/i.test(p.title); });
    });
}
function sentences(t) {
  return t.replace(/\s+/g, ' ').replace(/\b(Vol|No|Mr|Mrs|Dr|Jr|Sr|St|feat|ft|vs|[A-Z])\. /g, '$1.\u00a0').split(/(?<=[.!?]["”]?) (?=[A-Z"“])/)
    .map(function (x) { return x.replace(/\u00a0/g, ' ').trim(); }).filter(function (x) { return x.split(' ').length > 4 && x.length < 420; });
}
function findSong(s) {
  var title = plain(bare(s.t)), who = lead(s.a), words = plain(who).split(' ').filter(function (w) { return w.length > 3; });
  return wikiSearch(bare(s.t) + ' ' + who + ' song').then(function (ps) {
    return ps.find(function (p) {
      var x = plain(p.extract);
      return plain(bare(p.title)) === title && MUSIC.test(p.extract) && words.filter(function (w) { return x.indexOf(w) > -1; }).length >= Math.min(2, words.length);
    });
  });
}
function findArtist(a) {
  var name = lead(a), key = plain(name).replace(/^the /, '');
  return wikiSearch(name + ' musician band', '|categories&cllimit=max').then(function (ps) {
    var fit = ps.filter(function (p) { return MUSIC.test(p.extract.slice(0, 500)) && plain(bare(p.title)).replace(/^the /, '') === key; });
    return fit[0];
  });
}
var NUM = {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10};
function digest(song, artist) {
  var o = {c: [], f: []}, st = song ? sentences(song.extract) : [], at = artist ? sentences(artist.extract) : [];
  function pick(list, rx) { return list.find(function (x) { return rx.test(x); }); }
  if (song) {
    var y = /\b(19[2-9]\d|20[0-2]\d)\b/.exec(song.extract);
    if (y) o.c.push(['From ' + y[1], 'y']);
    var ch = pick(st, /\b(charts?|charted|Billboard|peaked|peaking|Hot 100|number[- ]one|top (ten|40|10)|platinum)\b/i);
    if (ch) {
      var m = /(?:\bnumber|\bno\.|#)[ -]?(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten)\b/i.exec(ch);
      o.c.push([m ? 'Charted at #' + (NUM[m[1].toLowerCase()] || m[1]) : /platinum/i.test(ch) ? 'Platinum' : /top (ten|10)/i.test(ch) ? 'Top 10' : /top 40/i.test(ch) ? 'Top 40' : 'Charted', 'h']);
    }
    var aw = pick(st, /\b(Grammy|Hall of Fame|Academy Award|Brit Award|MTV Video Music Award)/);
    if (aw) o.c.push([(/Hall of Fame/.test(aw) ? 'Hall of Fame' : /Grammy/.test(aw) ? 'Grammy' : 'Award') + (/nominat/i.test(aw) && !/\bwon\b|winning/i.test(aw) ? ' nominee' : ''), 'w']);
    var extra = pick(st.slice(1), /\b(inspired|originally|recorded|written|produced|influence)\b/i);
    [['The song', st[0]], ['On the charts', ch], ['Awards', aw], ['Behind it', extra]].forEach(function (r) {
      if (r[1] && !o.f.some(function (x) { return x[1] === r[1]; })) o.f.push(r);
    });
    o.u = song.title;
  }
  if (at[0]) { o.f.push(['The artist', at[0]]); o.v = artist.title; }
  return o;
}
function wikiUrl(t) { return 'https://en.wikipedia.org/wiki/' + encodeURIComponent(t.replace(/ /g, '_')); }
function info(s) {
  var el = $('#info'); if (!el || cur !== s) return;
  var o = wiki[s.k];
  if (!o) {
    el.innerHTML = '<h2>Charts and song info</h2><p class="muted">Looking it up…</p>';
    Promise.all([findSong(s), findArtist(s.a)]).then(function (r) { wiki[s.k] = digest(r[0], r[1]); save('wiki2', wiki); info(s); }).catch(function () { if (cur === s && $('#info')) $('#info').innerHTML = '<h2>Charts and song info</h2><p class="muted">Wikipedia didn’t answer. Open the song again to retry.</p>'; });
    return;
  }
  el.innerHTML = '<h2>Charts and song info</h2>' + (o.c.length ? '<div class="chips">' + o.c.map(function (c) { return '<span class="chip ' + c[1] + '">' + esc(c[0]) + '</span>'; }).join('') + '</div>' : '') +
    (o.f.length ? '<dl class="facts">' + o.f.map(function (f) { return '<dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd>'; }).join('') + '</dl><p class="note">From Wikipedia: ' + [o.u, o.v].filter(Boolean).map(function (t) { return '<a' + out(wikiUrl(t)) + '>' + esc(t) + '</a>'; }).join(', ') + '. Text used under <a' + out('https://creativecommons.org/licenses/by-sa/4.0/') + '>CC BY-SA 4.0</a>, shortened.</p>' : '<p class="muted">Nothing on Wikipedia for this one.</p>');
}
// What an episode's artists have in common: birthdays, years, awards and schools.
function connect(n) {
  if (links[n]) { drawLinks(n); return; }
  var names = [], facts = [];
  songsOf(n).forEach(function (s) { var a = lead(s.a); if (a && names.indexOf(a) < 0) names.push(a); });
  names = names.slice(0, 8);
  if (names.length < 2) return;
  names.reduce(function (p, a) {
    return p.then(function () { if (shown !== n) throw 0; return findArtist(a); }).then(function (x) {
      if (!x || facts.some(function (f) { return f.p === x.title; })) return;
      var b = new RegExp('born[^()]{0,40}?' + MONTH + ' (\\d{1,2}), (\\d{4})').exec(x.extract), y = /(?:formed|founded)[^.]{0,60}? in (?:\w+ )?(\d{4})/.exec(x.extract);
      facts.push({a: a, p: x.title, d: b && b[1] + ' ' + b[2], y: b ? b[3] : y && y[1], c: (x.categories || []).map(function (c) { return c.title.replace('Category:', ''); })});
    });
  }, Promise.resolve()).then(function () {
    var o = [];
    function group(key, say) {
      var g = {};
      facts.forEach(function (f) { [].concat(key(f) || []).forEach(function (k) { (g[k] = g[k] || []).push(f); }); });
      Object.keys(g).filter(function (k) { return g[k].length > 1; }).sort(function (a, b) { return g[b].length - g[a].length; }).slice(0, 2).forEach(function (k) {
        var w = g[k].map(function (f) { return f.a; }), last = w.pop();
        o.push([say(k), w.join(', ') + ' and ' + last]);
      });
    }
    group(function (f) { return f.d; }, function (k) { return 'Share a birthday, ' + k; });
    group(function (f) { return f.y; }, function (k) { return 'Born or formed in ' + k; });
    group(function (f) { return f.c.filter(function (c) { return /Grammy|Brit Award|Hall of Fame|Mercury Prize|MTV|University|College|School|Conservat|Supergroup/.test(c) && !/Articles|Wikipedia|short desc/i.test(c); }); }, function (k) { return k; });
    links[n] = o; save('links', links); drawLinks(n);
  }).catch(function () {});
}
function drawLinks(n) {
  var el = $('#links'); if (!el || shown !== n || !links[n].length) return;
  el.innerHTML = '<h3>Connections</h3><ul class="conn">' + links[n].map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span class="muted">' + esc(x[1]) + '</span></li>'; }).join('') + '</ul>';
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
      '</select>' + (list.length ? '<a class="btn" href="#/grade/' + e.n + '">Grade this episode</a>' : '') + '</div><ol></ol></section><section class="mid"></section><aside class="side"></aside>' +
      '<div class="foot"><button class="btn" id="prev">Previous</button><p>The show does not claim ownership of copyrighted music played during the program.</p><button class="btn main" id="next">Next song</button></div></div>';
    $('#pick').onchange = function () { location.hash = '#/' + this.value; };
    $('#prev').onclick = function () { step(-1); }; $('#next').onclick = function () { step(1); };
    side();
  }
  rundown(); song(); wantArt(cur);
}
function step(d) { var i = list.indexOf(cur) + d; if (list[i]) location.hash = link(list[i]); }
function rundown() {
  $('.run ol').innerHTML = list.map(function (s, i) {
    return '<li><button data-k="' + s.k + '"' + (s === cur ? ' aria-current="true"' : '') + '><span class="n">' + (i + 1) + '</span><span><span class="t">' + esc(s.t) +
      '</span><span class="a">' + esc(s.a) + '</span></span><span class="mine" title="Your grade">' + (mine[s.k] || '') + '</span></button></li>';
  }).join('') || '<li class="wait">No songs listed for this episode.</li>';
  $('.run ol').onclick = function (ev) { var b = ev.target.closest('button'); if (b) location.hash = '#/' + shown + '/' + b.dataset.k; };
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
    '</div><div class="nick"><label for="nick">Nickname</label><input type="text" id="nick" maxlength="24" autocomplete="nickname" placeholder="Optional" aria-describedby="nickhint" value="' + esc(read('nick', '')) + '"></div><p class="muted hint" id="nickhint">Your grades count toward the public averages. A nickname can appear on the site, so don’t use your full name. <a href="#/privacy">Privacy</a></p><p class="note" role="status">' + esc(note) + '</p></div><div class="panel" id="info"></div>';
  artOn($('.now .art'), art[s.k], 1); songLinks(); info(s); note = '';
  $('#nick').onchange = function () { save('nick', this.value.trim()); };
  $('.keys').onclick = function (ev) { var b = ev.target.closest('button'); if (b) grade(s, b.dataset.g); };
}
function songLinks() {
  var el = $('#sl'), a = art[cur.k], q = encodeURIComponent(cur.t + ' ' + cur.a);
  if (!el) return;
  el.innerHTML = (a ? '<a class="apple"' + out(a.u) + '><img src="' + BADGE + '" alt="Listen on Apple Music" height="40"></a>' + (a.p ? '<button class="btn main" id="play">Play a clip</button>' : '') +
    (a.b ? '<a class="btn"' + out(a.u + (a.u.indexOf('?') < 0 ? '?' : '&') + 'app=itunes') + '>Buy on iTunes</a>' : '') +
    '<p class="credit">' + (a.p ? 'Album art and clip' : 'Album art') + ' provided courtesy of iTunes. Apple and Apple Music are trademarks of Apple Inc., registered in the U.S. and other countries.</p>' : '') +
    '<a class="btn"' + out('https://open.spotify.com/search/' + q) + '>Spotify</a><a class="btn"' + out('https://www.youtube.com/results?search_query=' + q) + '>YouTube</a>';
  if ($('#play')) $('#play').onclick = function () {
    if (!player.paused) { player.pause(); return; }
    player.src = a.p; player.play();
  };
}
player.onplay = function () { if ($('#play')) $('#play').textContent = 'Stop'; };
player.onpause = player.onended = function () { if ($('#play')) $('#play').textContent = 'Play a clip'; };
function grade(s, g) {
  save('nick', $('#nick').value.trim()); note = API ? 'Saving…' : 'Saved on this device.';
  send(s, g, function (ok) { note = ok ? 'Your grade is in.' : 'That didn’t reach the grade book. Tap your grade to try again.'; if (cur === s && $('.mid')) song(); });
  rundown(); song();
}
function post(k, g) {
  return fetch(API, {method: 'POST', body: JSON.stringify({device: device, nick: read('nick', ''), key: k, grade: g})}).then(function (r) { return r.json(); });
}
function send(s, g, done) {
  mine[s.k] = g; save('mine', mine);
  if (!API) return;
  post(s.k, g).then(function (r) {
    if (!r.ok) throw 0;
    crowd = r.listeners; done(true);
  }).catch(function () { done(false); });
}
function side() {
  var el = $('.side'), e = epOf(shown), f = feed[shown]; if (!el || !e) return;
  var q = encodeURIComponent('Vinyl Curriculum ' + e.t);
  function row(u, t) { return u ? '<li><a' + out(u) + '>' + t + '<span class="muted" aria-hidden="true">↗</span></a></li>' : ''; }
  function fin(n, g) { return g ? '<dt>' + n + '</dt><dd class="mono">' + g + '</dd>' : ''; }
  var g = e.g || [];
  el.innerHTML = jacket(e.n) + '<h2>' + esc(e.t) + '</h2><p class="muted">Episode ' + e.n + (e.w ? ' with ' + esc(e.w) : '') + '</p><dl>' + (f ? '<dt>Released</dt><dd>' + f.d + '</dd><dt>Length</dt><dd>' + f.m + ' min</dd>' : '') +
    fin('Logan’s grade for the songs', g[0]) + fin('Jim’s grade for Logan', g[1]) + fin('Guest’s grade for the songs', g[2]) + '</dl>' +
    '<h3>Hear the episode</h3><ul>' + row(f && f.u, 'Apple Podcasts') + row('https://open.spotify.com/show/0n7vC1gHj9lV7riPteKLLi', 'Spotify') + row('https://www.youtube.com/@VinylCurriculum/search?query=' + encodeURIComponent(e.t), 'YouTube') + row('https://www.iheart.com/podcast/1333-the-vinyl-curriculum-284309048/', 'iHeartRadio') + row('https://music.amazon.com/podcasts/c1616092-0c70-4970-9ab7-5b198cf71f96/the-vinyl-curriculum', 'Amazon Music') + '</ul>' +
    (e.l.sp || e.l.am || e.l.yt ? '<h3>Hear the full songs</h3><ul>' + row(e.l.sp, 'Spotify playlist') + row(e.l.am, 'Apple Music playlist') + row(e.l.yt, 'YouTube playlist') + '</ul>' : '') +
    '<div id="links"></div><h3>About the show</h3><p class="muted">Jim plays songs, mostly from before Logan was born. Logan hears them with fresh ears and grades every one.</p><div class="links"><a class="btn"' + out('https://www.instagram.com/vinylcurriculum') + '>Instagram</a><a class="btn"' + out('https://www.tiktok.com/@vinylcurriculum') + '>TikTok</a><a class="btn"' + out('https://www.facebook.com/share/1GLQY2zNQz/') + '>Facebook</a><a class="btn" href="mailto:vinylcurriculum@gmail.com">Email</a></div>';
  connect(shown);
}

/* ---- Home ---- */
function latest() { return data.episodes.find(function (e) { return songsOf(e.n).length; }); }
function home() {
  if ($('.screen') || $('.snow')) { paintRadio(); return; } // don't interrupt a video that's playing
  var e = latest(), ss = songsOf(e.n), f = feed[e.n];
  var fight = data.songs.filter(function (s) { return s.g[0] && s.g[1]; }).sort(function (a, b) { return Math.abs(P[b.g[0]] - P[b.g[1]]) - Math.abs(P[a.g[0]] - P[a.g[1]]); }).slice(0, 12);
  fight = fight[Math.floor(Date.now() / 864e5) % fight.length];
  view.innerHTML = '<div class="page home"><div class="hero"><div><h1>Jim brings the records. Logan grades them. Your turn.</h1><p>The Vinyl Curriculum is a weekly music podcast where every episode is a lesson in a new era, genre or artist. Hear the songs, see the hosts’ grades, and add your own.</p><div class="links"><a class="btn main" href="#/grade">Grade the latest episode</a><a class="btn" ' + out(f ? f.u : 'https://podcasts.apple.com/us/podcast/the-vinyl-curriculum/id1824525754') + '>Apple Podcasts</a></div></div>' +
    recordPlayer() + '</div>' +
    '<div class="trio"><a class="panel" href="#/' + e.n + '"><h2>Latest episode</h2><p class="big">' + esc(e.t) + '</p><p class="muted">Episode ' + e.n + (e.w ? ' with ' + esc(e.w) : '') + ', ' + ss.length + ' songs</p></a>' +
    '<a class="panel" href="#/chess"><h2>Chess</h2><p class="big">Play Logan or Jim</p><p class="muted">Two bots that play and talk like the hosts</p></a>' +
    (fight ? '<a class="panel" href="' + link(fight) + '"><h2>Argument of the day</h2><p class="big">' + esc(fight.t) + '</p><p class="muted">Logan gave it ' + fight.g[0] + '. Jim gave it ' + fight.g[1] + '. Who’s right?</p></a>' : '') + '</div>' +
    shortsRow() + gradeWall() + '<h2 class="term">Recent episodes</h2><div class="cards six">' + data.episodes.slice(1, 7).map(card).join('') + '</div><p class="links"><a class="btn" href="#/episodes">All ' + data.episodes.length + ' episodes</a><a class="btn" href="#/stats">See the stats</a></p>' +
    '<footer><p>' + [['Apple Podcasts', 'https://podcasts.apple.com/us/podcast/the-vinyl-curriculum/id1824525754'], ['Spotify', 'https://open.spotify.com/show/0n7vC1gHj9lV7riPteKLLi'], ['YouTube', 'https://www.youtube.com/@VinylCurriculum'], ['Instagram', 'https://www.instagram.com/vinylcurriculum'], ['TikTok', 'https://www.tiktok.com/@vinylcurriculum'], ['Facebook', 'https://www.facebook.com/share/1GLQY2zNQz/']].map(function (l) { return '<a' + out(l[1]) + '>' + l[0] + '</a>'; }).join('') + '<a href="mailto:vinylcurriculum@gmail.com">Email</a><a href="#/privacy">Privacy and accessibility</a></p><p class="muted">The show does not claim ownership of copyrighted music played during the program.</p></footer></div>';
  paintRadio(); hangWall(); autoTV();
}
// Each episode's square cover is covers/<number>.webp. An episode with no file yet shows the show's own artwork.
function jacket(n, cls) { return '<img class="jacket' + (cls ? ' ' + cls : '') + '" src="covers/' + n + '.webp" alt="" width="500" height="500" loading="lazy">'; }
document.addEventListener('error', function (ev) {
  var i = ev.target; if (i.tagName !== 'IMG' || !i.matches('.jacket,.wide')) return;
  i.classList.remove('wide');
  if (cover && i.src !== cover) i.src = cover; else i.remove();
}, true);
function card(e, i, all, to) {
  var ss = songsOf(e.n), a = avg(pts(ss.map(function (s) { return s.g[0]; })));
  return '<a class="card" href="#/' + (to || '') + e.n + '"><span class="sleeve2">' + jacket(e.n) + '</span><span class="num">Episode ' + e.n + '</span><b>' + esc(e.t) + '</b><span class="muted">' + (e.w ? 'with ' + esc(e.w) + '<br>' : '') + ss.length + ' songs' + (a == null || to ? '' : ', Logan’s average ' + letter(a)) + '</span></a>';
}

/* ---- Grade songs: the latest episode, or any other at #/grade/<number> ----
   Listeners grade every song first. The hosts' grades only appear after Submit. */
var draft = read('draft', {}), turned = read('turned', {}), queue = read('queue', []), sending = 0, stuck = false;
function gradable() { return data.episodes.filter(function (e) { return songsOf(e.n).length; }); }
function graded(n) { return !!turned[n] && songsOf(n).every(function (s) { return mine[s.k]; }); }
// The next ungraded episodes: older ones first, then back around to the newest.
function toGrade(n) {
  var all = gradable(), at = all.findIndex(function (e) { return e.n === n; });
  return all.slice(at + 1).concat(all.slice(0, at)).filter(function (e) { return !graded(e.n); });
}
function picker(e) {
  return '<div class="epick"><label for="epick">Episode</label><select id="epick">' + gradable().map(function (x) {
    return '<option value="' + x.n + '"' + (x.n === e.n ? ' selected' : '') + '>' + x.n + ': ' + esc(x.t) + (graded(x.n) ? ' (graded)' : '') + '</option>';
  }).join('') + '</select></div>';
}
function pickable() { $('#epick').onchange = function () { location.hash = '#/grade/' + this.value; }; }
function gradePage() {
  var want = epOf(route().n), e = want && songsOf(want.n).length ? want : latest(), ss = songsOf(e.n), over = graded(e.n);
  function has(i) { return ss.some(function (s) { return s.g[i]; }); }
  var hosts = [has(0) && 'Logan', has(1) && 'Jim'].filter(Boolean).join(' and ');
  function mark(s) { return draft[s.k] || mine[s.k]; }
  function left() { return ss.filter(function (s) { return !mark(s); }).length; }
  var about = 'Episode ' + e.n + (e.w ? ' with ' + esc(e.w) : '');
  if (over) { results(e, ss, about); return; }
  view.innerHTML = '<div class="page"><h1>' + (e === latest() ? 'Grade the latest episode' : 'Grade episode ' + e.n) + '</h1><p class="muted">Grade every song, then submit' + (hosts ? ' to see what ' + hosts + ' gave them' + (/and/.test(hosts) ? ' and whose taste is closer to yours' : '') : '') + '.</p>' + picker(e) +
    '<div class="gradehead">' + jacket(e.n, 'small') + '<div><h2>' + esc(e.t) + '</h2><p class="muted">' + about + ', ' + ss.length + ' songs</p></div></div><ol class="ballot">' + ss.map(function (s) {
      return '<li data-k="' + s.k + '"><div class="what"><b>' + esc(s.t) + '</b><span class="muted">' + esc(s.a) + '</span></div><div class="pickg">' + KEYS.map(function (g) { return '<button data-g="' + g + '" aria-pressed="' + (mark(s) === g) + '" aria-label="' + g + ' for ' + esc(s.t) + '">' + g + '</button>'; }).join('') + '</div></li>';
    }).join('') + '</ol><div class="nick"><label for="nick">Nickname</label><input type="text" id="nick" maxlength="24" autocomplete="nickname" placeholder="Optional" aria-describedby="nickhint" value="' + esc(read('nick', '')) + '"><p class="muted hint" id="nickhint">Your grades count toward the public averages. A nickname can appear on the site, so don’t use your full name. <a href="#/privacy">Privacy</a></p></div><div class="turnin"><p class="muted" id="left" role="status"></p><button class="btn main" id="submit">Submit grades</button></div></div>';
  function count() {
    var n = left();
    $('#submit').disabled = n > 0;
    $('#left').textContent = n ? n + (n === 1 ? ' song' : ' songs') + ' left to grade' : 'All ' + ss.length + ' songs graded';
  }
  count(); pickable();
  $('#nick').onchange = function () { save('nick', this.value.trim()); };
  $('.ballot').onclick = function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    draft[b.closest('li').dataset.k] = b.dataset.g; save('draft', draft);
    b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    count();
  };
  $('#submit').onclick = function () {
    if (left()) return;
    save('nick', $('#nick').value.trim());
    ss.forEach(function (s) { mine[s.k] = mark(s); delete draft[s.k]; if (API && queue.indexOf(s.k) < 0) queue.push(s.k); });
    turned[e.n] = 1; save('mine', mine); save('draft', draft); save('turned', turned); save('queue', queue);
    justIn = true; gradePage(); justIn = false; // the cartoons only pop in right after Submit
    window.scrollTo(0, 0); view.scrollTop = 0; $('#verdict').focus({preventScroll: true});
    flush();
  };
}
// Whose grades are nearer the listener's, over the songs both hosts graded.
function taste(ss) {
  var both = ss.filter(function (s) { return s.g[0] && s.g[1] && mine[s.k]; });
  function gap(i) { return avg(both.map(function (s) { return Math.abs(P[mine[s.k]] - P[s.g[i]]); })); }
  function same(i) { return both.filter(function (s) { return mine[s.k] === s.g[i]; }).length; }
  return {n: both.length, logan: gap(0), jim: gap(1), same: [same(0), same(1)]};
}
// The cartoon hosts react to how far the listener's grades were from their own, in grade points.
// Pictures are in reactions/<host>-<mood>.webp. Change what they say here.
var SAYS = {
  logan: {happy: 'Now that’s good taste!', upset: 'We need to talk about these grades.', angry: 'See me after class.', queasy: 'I don’t feel so good.'},
  jim: {happy: 'Finally, someone gets it!', upset: 'That’s not how I heard it.', angry: 'Did we hear the same songs?', queasy: 'I need to lie down.'}
}, justIn = false;
// The closer host is easier to please. When it's nearly a tie, the other host is at most one step grumpier.
function moods(t) {
  function step(gap, cuts) { return cuts.filter(function (c) { return gap >= c; }).length; }
  var near = Math.min(t.logan, t.jim), best = step(near, [1, 1.5, 2.5]), out = {};
  ['logan', 'jim'].forEach(function (h) {
    var n = t[h] - near < 0.005 ? best : Math.max(best, step(t[h], [0.35, 0.55, 1.5]));
    out[h] = ['happy', 'upset', 'angry', 'queasy'][t[h] - near < 0.2 ? Math.min(n, best + 1) : n];
  });
  return out;
}
function cast(all) {
  return '<div class="cast' + (justIn ? ' enter' : '') + '">' + Object.keys(all).map(function (h) {
    var m = all[h], name = h === 'logan' ? 'Logan' : 'Jim';
    return '<figure><figcaption><span class="hush">' + name + ' says: </span>' + SAYS[h][m] + '</figcaption><img src="reactions/' + h + '-' + m + '.webp" alt="Cartoon of ' + name + ' looking ' + m + '" width="456" height="536"></figure>';
  }).join('') + '</div>';
}

/* ---- A picture of the result to share or save ----
   Drawn in the listener's browser, 1080x1350. It goes nowhere unless they share it, and never shows a nickname. */
function resultTitle(who, me) {
  return who === 'both' ? (me ? 'I’m' : 'You’re') + ' right between Logan and Jim' : (me ? 'My' : 'Your') + ' taste is closer to ' + (who === 'logan' ? 'Logan' : 'Jim') + '’s';
}
function drawResult(e, t, who) {
  var all = moods(t), ink = '#2A1A0E', c = document.createElement('canvas'), x = c.getContext('2d');
  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
  function font(size, weight) { x.font = (weight || 800) + ' ' + size + 'px "Bricolage Grotesque", system-ui, sans-serif'; }
  function box(l, y, w, h, r) { x.beginPath(); x.moveTo(l + r, y); x.arcTo(l + w, y, l + w, y + h, r); x.arcTo(l + w, y + h, l, y + h, r); x.arcTo(l, y + h, l, y, r); x.arcTo(l, y, l + w, y, r); x.closePath(); }
  function lines(s, max) { // wraps, then evens out two lines
    var out = [''];
    s.split(' ').forEach(function (w) { var l = out[out.length - 1], n = l ? l + ' ' + w : w; if (l && x.measureText(n).width > max) out.push(w); else out[out.length - 1] = n; });
    return out.length === 2 && max > 200 ? even(s, max, out) : out;
  }
  function even(s, max, was) {
    var w = s.split(' '), best = was, gap = Infinity;
    for (var i = 1; i < w.length; i++) {
      var a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), wa = x.measureText(a).width, wb = x.measureText(b).width;
      if (Math.max(wa, wb) <= max && Math.abs(wa - wb) < gap) { gap = Math.abs(wa - wb); best = [a, b]; }
    }
    return best;
  }
  function fit(s, size, weight, max) { do { font(size, weight); size -= 2; } while (x.measureText(s).width > max && size > 20); }
  c.width = 1080; c.height = 1350;
  var fonts = document.fonts ? Promise.all(['800', '600'].map(function (w) { return document.fonts.load(w + ' 60px "Bricolage Grotesque"'); })).catch(function () {}) : 0;
  return Promise.all([load('logo.webp'), load('reactions/logan-' + all.logan + '.webp'), load('reactions/jim-' + all.jim + '.webp'), fonts]).then(function (got) {
    x.fillStyle = '#F4EAD8'; x.fillRect(0, 0, 1080, 1350);
    ['#E8A020', '#D9573B', '#4FA8A0'].forEach(function (col, i) { x.fillStyle = col; x.fillRect(0, i * 12, 1080, 12); x.fillRect(0, 1186 + i * 12, 1080, 12); });
    x.textAlign = 'center'; x.textBaseline = 'middle';
    var lw = 690, lh = lw * got[0].height / got[0].width; x.drawImage(got[0], 540 - lw / 2, 118 - lh / 2, lw, lh);
    x.fillStyle = ink; font(82);
    lines(resultTitle(who, true), 940).forEach(function (l, i, a) { x.fillText(l, 540, 292 + (i - (a.length - 1) / 2) * 86); });
    ['logan', 'jim'].forEach(function (h, i) {
      var l = 80 + i * 480, mid = l + 220, name = i ? 'Jim' : 'Logan';
      x.save(); box(l, 532, 440, 517, 36); x.clip(); x.drawImage(got[i + 1], l, 532, 440, 517); x.restore();
      font(34, 800);
      var say = lines(SAYS[h][all[h]], 380), bh = say.length * 40 + 36, by = 512 - bh;
      x.fillStyle = '#fff'; x.strokeStyle = ink; x.lineWidth = 4; x.lineJoin = 'round';
      box(l, by, 440, bh, 28); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(mid - 20, by + bh - 2); x.lineTo(mid, by + bh + 24); x.lineTo(mid + 20, by + bh - 2); x.fill();
      x.beginPath(); x.moveTo(mid - 20, by + bh); x.lineTo(mid, by + bh + 24); x.lineTo(mid + 20, by + bh); x.stroke();
      x.fillStyle = ink; say.forEach(function (s, k) { x.fillText(s, mid, by + 18 + 20 + k * 40); });
      font(46); x.fillText(t.same[i] + ' of ' + t.n, mid, 1092);
      font(30, 600); x.fillText('same grades as ' + name, mid, 1138);
    });
    x.fillStyle = ink; x.fillRect(0, 1222, 1080, 128);
    var ep = 'Episode ' + e.n + ': ' + e.t; x.fillStyle = '#F4EAD8'; fit(ep, 34, 600, 980); x.fillText(ep, 540, 1260);
    x.fillStyle = '#F0B34A'; font(40); x.fillText('Grade it at vinylcurriculum.com', 540, 1311);
    return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no(); }, 'image/jpeg', 0.92); });
  });
}
function openShare(e, t, who) {
  var d = $('.sharer'), url = '', file = null, name = 'vinyl-curriculum-episode-' + e.n + '.jpg', all = moods(t);
  if (d) d.remove();
  d = document.createElement('dialog'); d.className = 'sharer'; d.setAttribute('aria-labelledby', 'sharename');
  d.innerHTML = '<div class="sharein"><h2 id="sharename">Share your result</h2><div class="shot"><p class="muted" role="status">Drawing your picture…</p></div><div class="sharebar"></div></div>';
  document.body.appendChild(d);
  function bar(h) { $('.sharebar', d).innerHTML = h + '<button class="btn" data-do="close">Close</button>'; }
  function shut() { if (d.open) d.close(); }
  function say(s) { var p = $('.sharesay', d); if (p) p.textContent = s; }
  d.onclick = function (ev) {
    var b = ev.target.closest('[data-do]'), what = b && b.dataset.do;
    if (ev.target === d || what === 'close') shut();
    else if (what === 'save') say('Look for ' + name + ' in your downloads.');
    else if (what === 'share') navigator.share({files: [file]}).catch(function (er) { if (!er || er.name !== 'AbortError') say('Sharing didn’t work here. Try Save picture.'); });
  };
  d.addEventListener('close', function () { removeEventListener('hashchange', shut); if (url) setTimeout(function () { URL.revokeObjectURL(url); }, 60000); d.remove(); var b = $('#share'); if (b) b.focus({preventScroll: true}); });
  addEventListener('hashchange', shut);
  bar(''); d.showModal();
  drawResult(e, t, who).then(function (blob) {
    if (!d.open) return;
    var can = false; url = URL.createObjectURL(blob);
    try { file = new File([blob], name, {type: 'image/jpeg'}); can = !!(navigator.canShare && navigator.canShare({files: [file]})); } catch (er) {}
    $('.shot', d).innerHTML = '<img src="' + url + '" width="1080" height="1350" alt="' + esc(resultTitle(who, true) + '. Logan looks ' + all.logan + ' and Jim looks ' + all.jim + '. I gave ' + t.same[0] + ' of ' + t.n + ' songs the same grade as Logan, and ' + t.same[1] + ' of ' + t.n + ' the same as Jim. Episode ' + e.n + ', ' + e.t + '.') + '">';
    bar((can ? '<button class="btn main" data-do="share">Share</button>' : '') + '<a class="btn' + (can ? '' : ' main') + '" data-do="save" href="' + url + '" download="' + name + '">Save picture</a>');
    $('.sharebar', d).insertAdjacentHTML('afterend', '<p class="muted sharesay" role="status"></p>');
    $('.sharebar .main', d).focus();
  }).catch(function () { if (d.open) $('.shot', d).innerHTML = '<p role="alert">The picture couldn’t be made. Check your connection and try again.</p>'; });
}
function results(e, ss, about) {
  var t = taste(ss), d = t.logan - t.jim, who = !t.n ? '' : Math.abs(d) < 0.005 ? 'both' : d < 0 ? 'logan' : 'jim';
  var guests = (e.w || 'Guest').split(/ and /), places = 1;
  // Close results get more decimal places, so the two averages never look the same.
  if (who && who !== 'both') while (places < 3 && t.logan.toFixed(places) === t.jim.toFixed(places)) places++;
  // Early episodes only have Logan's grades, so the listener is compared with him alone.
  var his = who ? [] : ss.filter(function (s) { return s.g[0]; }), apart = avg(his.map(function (s) { return Math.abs(P[mine[s.k]] - P[s.g[0]]); }));
  var alone = his.length && {logan: apart < 0.5 ? 'happy' : apart < 1 ? 'upset' : apart < 1.5 ? 'angry' : 'queasy'}, more = toGrade(e.n);
  function times(n) { return n === 1 ? '1 song' : n + ' songs'; }
  view.innerHTML = '<div class="page"><section class="verdict">' + '<div><h1 id="verdict" tabindex="-1">' +
    (who ? resultTitle(who) : !alone ? 'Your grades are in' : 'You and Logan ' + (apart < 0.5 ? 'think alike' : apart < 1 ? 'don’t quite agree' : 'don’t agree')) + '</h1><p class="muted">' +
    (who ? 'You gave the same grade as Logan on ' + times(t.same[0]) + ' and as Jim on ' + times(t.same[1]) + '. On average you were ' + t.logan.toFixed(places) + ' grade points from Logan and ' + t.jim.toFixed(places) + ' from Jim.' : alone ? 'You gave the same grade as Logan on ' + times(his.filter(function (s) { return mine[s.k] === s.g[0]; }).length) + '. On average you were ' + apart.toFixed(1) + ' grade points apart. Jim’s grades for this episode aren’t posted.' : 'Logan and Jim’s grades for these songs aren’t posted yet.') + '</p><div class="links">' +
    (who ? '<button class="btn main" id="share">Share my result</button>' : '') + (more.length ? '<a class="btn' + (who ? '' : ' main') + '" href="#/grade/' + more[0].n + '">Grade another episode</a>' : '') + '</div></div>' + (who ? cast(moods(t)) : alone ? cast(alone) : '') + '</section>' +
    picker(e) + '<div class="gradehead">' + jacket(e.n, 'small') + '<div><h2>' + esc(e.t) + '</h2><p class="muted">' + about + '</p></div><button class="btn" id="redo">Change my grades</button></div><p class="note" id="saved" role="status"></p><ol class="ballot done">' + ss.map(function (s) {
      var c = crowdPts(s);
      return '<li><div class="what"><b>' + esc(s.t) + '</b><span class="muted">' + esc(s.a) + '</span></div><div class="marks">' + badge('You', mine[s.k], 'you') + badge('Logan', s.g[0]) + badge('Jim', s.g[1]) +
        s.g.slice(2).map(function (g, i) { return badge(guests[i] || 'Guest', g); }).join('') + (c.length ? badge('Listeners (' + c.length + ')', letter(avg(c))) : '') + '</div></li>';
    }).join('') + '</ol><h2 class="term">' + (more.length ? 'More episodes to grade' : 'You’ve graded every episode') + '</h2>' + (more.length ? '<div class="cards six">' + more.slice(0, 6).map(function (x) { return card(x, 0, 0, 'grade/'); }).join('') + '</div>' : '') + '</div>';
  pickable();
  if (who) $('#share').onclick = function () { openShare(e, t, who); };
  $('#redo').onclick = function () { delete turned[e.n]; save('turned', turned); gradePage(); window.scrollTo(0, 0); view.scrollTop = 0; $('.pickg button').focus({preventScroll: true}); };
  saved();
}
function saved() {
  var el = $('#saved'); if (!el) return;
  el.textContent = !API ? 'Saved on this device.' : stuck ? 'Some grades didn’t reach the grade book. ' : queue.length ? 'Saving your grades…' : 'Your grades are in the grade book.';
  if (stuck) { el.insertAdjacentHTML('beforeend', '<button class="btn">Try again</button>'); $('button', el).onclick = flush; }
}
// Sends waiting grades a few at a time. Any that fail stay in line, and are sent again on the next visit.
function flush() {
  if (!API || sending) return;
  var todo = queue.slice(), bad = false; stuck = false; saved();
  function next() {
    var k = todo.shift();
    if (!k) { if (!sending) { stuck = bad; if (route().page === 'grade' && $('#saved')) keep(gradePage); } return; }
    var g = mine[k]; sending++;
    post(k, g).then(function (r) {
      if (!r.ok && r.error !== 'unknown song') throw 0;
      if (r.ok) crowd = r.listeners;
      if (mine[k] === g) { queue = queue.filter(function (x) { return x !== k; }); save('queue', queue); }
    }).catch(function () { bad = true; }).then(function () { sending--; next(); });
  }
  next(); next(); next();
}
function keep(draw) { var y = view.scrollTop, w = window.scrollY; draw(); view.scrollTop = y; window.scrollTo(0, w); }
setInterval(function () { if (API && !document.hidden && $('#saved') && !queue.length) pull(); }, 20000);

/* ---- Episodes ---- */
function episodes() {
  var h = '<div class="page"><h1>Episodes</h1>', t = null;
  data.episodes.forEach(function (e) {
    if (e.s !== t) { h += (t === null ? '' : '</div>') + '<h2 class="term">' + esc(e.s || 'More') + '</h2><div class="cards">'; t = e.s; }
    h += card(e);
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

/* ---- Privacy and accessibility ---- */
function privacyPage() {
  var mail = '<a href="mailto:vinylcurriculum@gmail.com">vinylcurriculum@gmail.com</a>';
  view.innerHTML = '<div class="page prose"><h1>Privacy and accessibility</h1><p class="muted">Last updated January 1, 2027</p>' +
    '<h2>What we save when you grade a song</h2><p>Your grade, the song, the time, your nickname if you typed one, and a random code that stands for your browser. The code lets you change a grade later without signing up. We keep this in a private Google Sheet.</p><p>Anyone can see the grade totals. The nicknames of the most active listeners also appear on the Stats page, so please don’t use your full name.</p>' +
    '<h2>What stays on your device</h2><p>Your own grades, chess games, light or dark mode, and saved song details are kept in your browser. If you make a picture of your result, your browser draws it, and it only goes where you share it. Clearing this site’s data in your browser removes them.</p>' +
    '<h2>Other services this site uses</h2><p>The site has no ads and no visitor tracking of its own. Some parts come from other companies, which can see your internet address when your browser asks for them, and have their own privacy policies:</p><ul><li>GitHub hosts the site</li><li>Google supplies the fonts and stores the grades</li><li>Apple supplies podcast details, album art and song clips</li><li>Wikipedia supplies song facts</li><li>YouTube plays the episode videos and Shorts. The latest episode starts without sound on the home page. If you turn off the TV, it stays off on your next visit</li><li>Spotify’s podcast service streams the episode if you choose audio only</li></ul>' +
    '<h2>Remove your grades</h2><p>Email ' + mail + ' with the nickname you used, and we’ll take your grades out. If you didn’t use one, tell us which songs you graded and when.</p>' +
    '<h2>Accessibility</h2><p>We want everyone to be able to use this site, and we aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2, level AA. If something doesn’t work for you, or you need something in another format, email ' + mail + ' and tell us which page you were on.</p>' +
    '<h2>Copyright</h2><p>Songs, album art and artist names belong to their owners. If you own something here and have a concern, email ' + mail + '.</p></div>';
}

/* ---- Stats ---- */
// The same numbers as a chart, for anyone who can't see or hover over it.
function numbers(head, rows) {
  return '<details class="numbers"><summary>See the numbers</summary><table><thead><tr>' + head.map(function (h) { return '<th scope="col">' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
    rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th>' + r.slice(1).map(function (c) { return '<td class="g">' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></details>';
}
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
    '<div class="panel wide"><h2>Who’s the tougher grader?</h2><p class="muted">Share of each person’s grades, by letter</p><div class="legend">' + who.map(function (w, i) { return '<span><i style="background:var(--c' + i + ')"></i>' + w[0] + '</span>'; }).join('') + '</div><div class="cols" aria-hidden="true">' +
    bands.map(function (b, k) { return '<div class="col">' + who.map(function (w, i) { return '<i style="background:var(--c' + i + ');height:' + (94 * dist[i][k] / max) + '%" data-tip="' + w[0] + ': ' + Math.round(dist[i][k]) + '% ' + b + ' grades"></i>'; }).join('') + '</div>'; }).join('') + '</div><div class="axis" aria-hidden="true">' + bands.map(function (b) { return '<span>' + b + '</span>'; }).join('') + '</div>' + numbers(['Grade'].concat(who.map(function (w) { return w[0]; })), bands.map(function (b, k) { return [b].concat(who.map(function (w, i) { return Math.round(dist[i][k]) + '%'; })); })) + '</div>' +
    '<div class="panel wide"><h2>Logan’s average, episode by episode</h2><p class="muted">Oldest to newest</p><div class="cols eps" aria-hidden="true">' + eps.map(function (x) { return '<span data-tip="Ep ' + x.e.n + ': ' + esc(x.e.t) + ', ' + letter(x.a) + '"><i style="height:' + (x.a / 4.3 * 100) + '%"></i></span>'; }).join('') + '</div><div class="axis" aria-hidden="true"><span style="text-align:left">Ep ' + (eps[0] || {e: {}}).e.n + '</span><span style="text-align:right">Ep ' + (eps[eps.length - 1] || {e: {}}).e.n + '</span></div>' + numbers(['Episode', 'Logan’s average'], eps.map(function (x) { return ['<a href="#/' + x.e.n + '">' + x.e.n + ', ' + esc(x.e.t) + '</a>', letter(x.a)]; })) + '</div>' +
    '<div class="panel"><h2>Top of the class</h2><p class="muted">Highest average, with at least three grades</p>' + rows(best, function (s) { return letter(avg(pts(s.g).concat(crowdPts(s)))); }) + '</div>' +
    '<div class="panel"><h2>Biggest arguments</h2><p class="muted">Where Logan and Jim are furthest apart</p>' + rows(split, function (s) { return 'L ' + s.g[0] + ' &nbsp;J ' + s.g[1]; }) + '</div>' +
    '<div class="panel wide"><h2>Guests</h2><p class="muted">Who sat in, and how they graded their episode’s songs</p><ul class="list two">' + guests.map(function (x) { return '<li><a href="#/' + x.e.n + '"><span>' + esc(x.n) + '<small>Ep ' + x.e.n + ': ' + esc(x.e.t) + '</small></span><span class="g">' + (x.a == null ? '' : letter(x.a)) + '</span></a></li>'; }).join('') + '</ul></div>' +
    '<div class="panel"><h2>Your report card</h2>' + (my.length ? '<p class="muted">' + my.length + (my.length === 1 ? ' song' : ' songs') + ' graded, average ' + letter(avg(pts(my.map(function (s) { return mine[s.k]; })))) + '. ' + match + '</p>' + rows(my.slice(-5).reverse(), function (s) { return mine[s.k]; }) : '<p class="muted">Grade a few songs and see whose taste you share.</p><div class="links"><a class="btn main" href="#/grade">Start grading</a></div>') + '</div>' +
    '<div class="panel"><h2>Most active listeners</h2>' + (crowd.top.length ? '<ul class="list">' + crowd.top.map(function (p) { return '<li><div><span>' + esc(p.n) + '<small>' + p.c + (p.c === 1 ? ' song' : ' songs') + ' graded</small></span><span class="g">' + letter(p.g) + '</span></div></li>'; }).join('') + '</ul>' : '<p class="muted">Nobody yet. Add a nickname when you grade a song to show up here.</p>') + '</div></div></div>';
}

/* ---- Routing ---- */
function route() {
  var h = location.hash.replace(/^#\/?/, '').split('/');
  if (h[0] === 'live') h[0] = 'grade'; // the page's old address
  return /^(grade|episodes|songs|stats|chess|privacy)$/.test(h[0]) ? {page: h[0], n: +h[1] || 0} : +h[0] ? {page: 'show', n: +h[0], k: h[1]} : {page: 'home'};
}
function go(stay) {
  var r = route(), tab = r.page === 'show' ? 'episodes' : r.page; if (!data.songs.length) return;
  document.querySelectorAll('nav a').forEach(function (a) { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  tip.hidden = true;
  var ep = (r.page === 'show' || r.page === 'grade') && epOf(r.n);
  var name = {grade: ep ? 'Grade ' + ep.t : 'Grade songs', episodes: 'Episodes', songs: 'Grade book', stats: 'Stats', chess: 'Chess', privacy: 'Privacy and accessibility'}[r.page] || (ep && ep.t);
  document.title = name ? name + ' | The Vinyl Curriculum' : 'The Vinyl Curriculum | Every episode, every song, every grade';
  if (r.page !== 'show') { player.pause(); cur = null; shown = 0; }
  var draw = r.page === 'show' ? function () { show(r.n, r.k); } : {home: home, grade: gradePage, episodes: episodes, songs: songsPage, stats: stats, chess: chessPage, privacy: privacyPage}[r.page];
  if (stay === true) { if (r.page !== 'chess') keep(draw); else if (!$('.page', view)) draw(); return; }
  draw(); window.scrollTo(0, 0); view.scrollTop = 0; paintRadio();
  // Tell screen readers and keyboards that the page changed.
  var h = $('h1', view); if (h) { h.tabIndex = -1; h.focus({preventScroll: true}); }
}
window.addEventListener('hashchange', go);
$('.skip').onclick = function (ev) { ev.preventDefault(); view.focus(); };

var tip = document.getElementById('tip');
function tipOn(ev) {
  var t = ev.target.closest && ev.target.closest('[data-tip]');
  tip.hidden = !t; if (!t) return;
  tip.textContent = t.dataset.tip;
  var r = t.getBoundingClientRect(), x = ev.clientX || r.left, y = ev.clientY || r.top;
  tip.style.left = Math.min(x + 12, innerWidth - 250) + 'px'; tip.style.top = Math.max(8, y - 46) + 'px';
}
document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') tip.hidden = true; });
document.addEventListener('mousemove', tipOn); document.addEventListener('focusin', tipOn);

(function () {
  var img = $('.logo img');
  function fail() { img.replaceWith('Vinyl Curriculum'); }
  img.addEventListener('error', fail); if (img.complete && !img.naturalWidth) fail();
  function tick() { $('#clock').textContent = new Date().toLocaleTimeString('en-US', {hourCycle: 'h23'}); }
  tick(); setInterval(tick, 1000);
  var mode = $('#mode'), root = document.documentElement;
  function paint(light) {
    if (light) root.dataset.theme = 'light'; else delete root.dataset.theme;
    mode.setAttribute('aria-checked', light);
    $('meta[name=theme-color]').content = light ? '#FFFFFF' : '#141416';
  }
  paint(root.dataset.theme === 'light');
  mode.onclick = function () { var light = root.dataset.theme !== 'light'; save('theme', light ? 'light' : 'dark'); paint(light); };
  // Keep other open tabs in step.
  addEventListener('storage', function (ev) { if (ev.key === 'vc:theme') paint(read('theme', 'dark') === 'light'); });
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
function pull() { fetch(API).then(function (r) { return r.json(); }).then(function (r) { use(r.data, r.listeners); }).catch(function () {}); }
if (API) { pull(); flush(); }
loadFeed();
