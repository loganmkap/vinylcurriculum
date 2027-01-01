/* ---- The TV and the record player: the latest episode's video on an old TV, or just the sound on a record ----
   VIDEOS is YouTube's own list of the channel's full episodes, newest first, without Shorts. The TV starts by itself without
   sound, because browsers block sound until someone clicks. The sound comes from the podcast's Apple listing. Both pick up new episodes by themselves. */
var VIDEOS = 'UULFg0lzHfuehaMXFpZxR2oifQ', rolling = false;
var radio = document.getElementById('radio'), dock = document.getElementById('dock');
var latestEp = null, cued = null, broken = false, still = false;
try { latestEp = JSON.parse(localStorage.getItem('vc:latestEp')); } catch (e) {}
var LABELS = ['#E8A020', '#D9573B', '#4FA8A0', '#C9688F', '#7BA05B', '#5B84C4', '#D98032']; // the label's color changes with each episode

function newest(list) {
  var e = list.filter(function (x) { return x.kind === 'podcast-episode' && /^https:/.test(x.episodeUrl || ''); })
    .sort(function (a, b) { return new Date(b.releaseDate) - new Date(a.releaseDate); })[0], m = e && /^Ep\.?\s*0*(\d+)\s*[-:–]?\s*(.*)$/i.exec(e.trackName || '');
  if (!e) return;
  latestEp = {n: m ? +m[1] : 0, t: m && m[2] || e.trackName, a: e.episodeUrl, u: e.trackViewUrl, s: Math.round((e.trackTimeMillis || 0) / 1000)};
  save('latestEp', latestEp);
}
function clockOf(s) { s = Math.max(0, Math.floor(s || 0)); var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + ('0' + m).slice(-2) : m) + ':' + ('0' + s % 60).slice(-2); }
function onAir() { return cued || latestEp; } // what's playing stays put, even if a newer episode arrives
function lengthOf() { return isFinite(radio.duration) && radio.duration || (onAir() || {}).s || 0; }

// An old TV. Everything is drawn around the video and nothing covers it, as YouTube requires.
function television() {
  return '<div class="tv"><svg class="ears" viewBox="0 0 300 90" aria-hidden="true"><path d="M140 88 62 8M160 88 250 14" stroke="#8d8a84" stroke-width="4" stroke-linecap="round"/><circle cx="62" cy="8" r="6" fill="#c9c4ba"/><circle cx="250" cy="14" r="6" fill="#c9c4ba"/><path d="M118 90a32 22 0 0 1 64 0z" fill="#2b211a"/></svg>' +
    '<div class="cabinet"><div class="bezel"><button class="tube" data-radio="watch" aria-label="Watch the latest episode" tabindex="-1"><span class="bars"></span>' + '<img class="wide" src="covers/' + (latestEp && latestEp.n || latest().n) + '-wide.webp" alt="">' + '</button></div>' +
    '<div class="panel2" aria-hidden="true"><i class="knob big"></i><i class="knob"></i><i class="grille"></i><i class="lamp"></i></div></div><div class="legs" aria-hidden="true"><i></i><i></i></div></div>';
}
function recordPlayer() {
  var e = onAir(), color = LABELS[(e ? e.n : 0) % LABELS.length], ring = 'The Vinyl Curriculum \u2022 ' + (e ? e.t : 'Podcast') + ' \u2022 ';
  return '<div class="deck" style="--label:' + color + '">' + (!cued ? television() : '<div class="stage"><div class="disc" aria-hidden="true"><svg class="spin" viewBox="0 0 400 400"><circle cx="200" cy="200" r="199" fill="#0c0c0e"/>' +
    [190, 183, 177, 170, 164, 157, 148, 142, 135, 129, 122, 116, 107, 101, 95].map(function (r, i) { return '<circle cx="200" cy="200" r="' + r + '" fill="none" stroke="#fff" stroke-opacity="' + (i % 3 ? 0.07 : 0.16) + '"/>'; }).join('') +
    '<circle class="lab" cx="200" cy="200" r="82"/><path id="lp" fill="none" d="M200 139a61 61 0 1 1-.01 0"/><text textLength="372" lengthAdjust="spacingAndGlyphs"><textPath href="#lp">' + esc(ring) + '</textPath></text>' +
    (e && e.n ? '<text class="no" x="200" y="180" text-anchor="middle">' + e.n + '</text>' : '') + '<circle cx="200" cy="200" r="7" fill="#0c0c0e"/></svg><i class="sheen"></i></div>' +
    '<button class="sleeve" data-radio="toggle" aria-label="Play or pause" tabindex="-1"><span class="art' + '" style="background-image:url(covers/' + (onAir() && onAir().n || latest().n) + '.webp)' + (cover ? ',url(&quot;' + esc(cover) + '&quot;)' : '') + '"' + '></span></button></div>') +
    '<div class="controls">' + (cued ?
      '<button class="go" data-radio="toggle"></button><div class="what"><b>' + esc(e.t) + '</b><span class="muted" data-time></span></div><button class="btn" data-radio="back" aria-label="Back 15 seconds">−15</button><button class="btn" data-radio="ahead" aria-label="Ahead 30 seconds">+30</button><input type="range" data-seek min="0" max="1000" value="0" aria-label="Place in the episode">' :
      '<button class="go" data-radio="watch" aria-label="Watch the latest episode"></button><div class="what"><b>' + esc(e ? e.t : 'The latest episode') + '</b><span class="muted" data-time></span></div>' + (e ? '<button class="btn" data-radio="toggle">Audio only</button>' : '')) +
    (cued ? '<div class="opts"><button class="still" data-radio="still" aria-pressed="' + still + '">Stop the spinning</button><button class="still" data-radio="watch">Watch the video instead</button></div>' : '') + '</div></div>';
}
function toggleRadio() {
  if (!radio.paused) { radio.pause(); return; }
  if (!latestEp && !cued) return;
  if (!cued || broken) { cued = cued || latestEp; broken = false; radio.src = cued.a; if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({title: cued.t, artist: 'The Vinyl Curriculum', artwork: cover ? [{src: cover, sizes: '600x600'}] : []}); }
  var p = radio.play(); if (p) p.catch(function () {});
}
function redeck() { var d = $('.deck'); if (d) d.outerHTML = recordPlayer(); }
function stopRadio() { radio.pause(); cued = null; broken = false; radio.removeAttribute('src'); radio.load(); dock.innerHTML = ''; }
// Old TV static: fine gray grain whose overall brightness stays even, so it doesn't flash.
function snow(box) {
  var c = document.createElement('canvas'), x = c.getContext('2d'), last = 0;
  c.className = 'snow'; c.width = 160; c.height = 90; c.setAttribute('aria-hidden', 'true'); box.appendChild(c);
  var px = x.createImageData(160, 90);
  (function grain(t) {
    if (!c.isConnected) return;
    if (!last || t - last > 80) { last = t || 1; for (var i = 0; i < px.data.length; i += 4) { px.data[i] = px.data[i + 1] = px.data[i + 2] = 50 + Math.random() * 130; px.data[i + 3] = 255; } x.putImageData(px, 0, 0); }
    requestAnimationFrame(grain);
  })();
}
var calm = window.matchMedia ? matchMedia('(prefers-reduced-motion:reduce)') : {matches: false}, muted = false, begun = false;
function tell(what, args) { var f = $('.screen'); if (f) f.contentWindow.postMessage(JSON.stringify({event: 'command', func: what, args: args || []}), 'https://www.youtube-nocookie.com'); }
function tvControls() {
  $('.controls').innerHTML = muted ? '<button class="btn main" data-radio="sound">Turn on sound</button><div class="what"><b data-title></b><span class="muted" data-quiet></span></div><div class="opts"><button class="btn" data-radio="unwatch">Turn off the TV</button><button class="btn" data-radio="toggle">Audio only</button></div>' :
    '<div class="opts"><button class="btn" data-radio="unwatch">Turn off the TV</button></div>';
}
function watch(quiet) {
  if (!quiet) { stopRadio(); redeck(); save('tvoff', 0); $('.hero').classList.add('watch'); $('.tv').scrollIntoView({block: 'nearest'}); }
  muted = !!quiet; begun = false;
  var tube = $('.tube'); tvControls(); paintRadio();
  if (!calm.matches) snow(tube);
  setTimeout(function () {
    if (!tube.isConnected) return; // turned off or left the page during the static
    tube.outerHTML = '<iframe class="screen" title="Video: the latest episode of The Vinyl Curriculum" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/videoseries?list=' + VIDEOS + '&autoplay=1' + (quiet ? '&mute=1' : '') + '&cc_load_policy=1&playsinline=1&rel=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin) + '"></iframe>';
    var f = $('.screen');
    f.onload = function () { f.contentWindow.postMessage('{"event":"listening","id":1}', 'https://www.youtube-nocookie.com'); // asks YouTube to say when it's playing or paused
      // Phones sometimes load the video without starting it, so ask again.
      [800, 2500].forEach(function (ms) { setTimeout(function () { if (f.isConnected && !rolling && !begun) tell('playVideo'); }, ms); });
    };
    if (!quiet) f.focus({preventScroll: true});
    paintRadio();
  }, calm.matches ? 0 : quiet ? 1600 : 700);
}
// Starts the TV without sound once at least half of it can be seen. Not for anyone who turned it off,
// asked their device for less motion or less data, or is already listening.
function autoTV() {
  var tv = $('.tv'), net = navigator.connection;
  if (!tv || cued || calm.matches || (net && net.saveData) || read('tvoff', 0) || !window.IntersectionObserver) return;
  var inView = false, eye;
  function done() { eye.disconnect(); document.removeEventListener('visibilitychange', start); }
  function start() {
    if (!tv.isConnected || cued || $('.snow') || $('.screen')) { done(); return; }
    if (inView && !document.hidden) { done(); watch(true); } // a tab opened in the background starts when it's looked at
  }
  eye = new IntersectionObserver(function (seen) { inView = seen[seen.length - 1].intersectionRatio >= 0.5; start(); }, {threshold: [0, 0.5, 0.6, 0.8, 1]});
  eye.observe(tv); document.addEventListener('visibilitychange', start);
}
function soundOn() {
  muted = false; tell('unMute'); tell('setVolume', [100]); tell('seekTo', [0, true]); tell('playVideo');
  $('.hero').classList.add('watch'); tvControls(); paintRadio(); $('.tv').scrollIntoView({block: 'nearest'}); $('.controls button').focus({preventScroll: true});
}
window.addEventListener('message', function (ev) {
  var f = $('.screen'); if (!f || ev.source !== f.contentWindow || ev.origin !== 'https://www.youtube-nocookie.com') return;
  var d; try { d = JSON.parse(ev.data); } catch (e) { return; }
  var s = d && d.info && typeof d.info === 'object' ? d.info.playerState : undefined;
  // Someone used YouTube's own sound button.
  if (muted && d && d.info && d.info.muted === false && $('.screen')) { muted = false; $('.hero').classList.add('watch'); tvControls(); }
  if (s !== undefined) { rolling = s === 1 || s === 3; if (s === 1) begun = true; paintRadio(); }
});
function skip(by) { if (cued) radio.currentTime = Math.min(lengthOf(), Math.max(0, radio.currentTime + by)); }
// Brings the record, the buttons and the small player at the top in line with the sound.
function paintRadio() {
  if (!$('.screen')) rolling = false;
  var playing = !radio.paused, len = lengthOf(), at = radio.currentTime || 0, home = route().page === 'home', deck = $('.deck');
  document.body.classList.toggle('playing', playing && !still);
  if (deck) { deck.offsetWidth; deck.classList.toggle('out', !!cued); } // reading the width first lets the record slide out
  if ($('[data-title]')) $('[data-title]').textContent = latestEp ? latestEp.t : 'The latest episode';
  if ($('[data-quiet]')) $('[data-quiet]').textContent = rolling ? 'Playing without sound' : begun ? 'Paused' : $('.snow') ? 'Warming up…' : 'Press play on the screen if it doesn’t start';
  if ($('.tv')) $('.tv').classList.toggle('on', rolling);
  dock.hidden = !cued || home;
  if (!dock.hidden && !dock.firstChild) dock.innerHTML = '<button class="go" data-radio="toggle"></button><a href="#/"><b>' + esc(cued.t) + '</b></a><span class="muted" data-time></span><button class="shut" data-radio="stop" aria-label="Close the player">×</button>';
  document.querySelectorAll('.go[data-radio=toggle]').forEach(function (b) { b.setAttribute('aria-label', playing ? 'Pause' : 'Play'); b.classList.toggle('on', playing); });
  document.querySelectorAll('[data-time]').forEach(function (t) { var s = broken ? 'This episode didn’t load. Press play to try again.' : cued ? clockOf(at) + ' of ' + clockOf(len) : latestEp ? 'Latest episode, ' + Math.round(len / 60) + ' min' : ''; if (t.textContent !== s) t.textContent = s; });
  var r = $('[data-seek]'); if (r) { r.disabled = !cued; if (!r.matches(':active')) r.value = len ? at / len * 1000 : 0; r.style.setProperty('--at', r.value / 10 + '%'); r.setAttribute('aria-valuetext', clockOf(at) + ' of ' + clockOf(len)); }
}
document.addEventListener('click', function (ev) {
  var b = ev.target.closest && ev.target.closest('[data-radio]'); if (!b) return;
  var what = b.dataset.radio;
  if (what === 'still') { still = !still; b.setAttribute('aria-pressed', still); } else if (what === 'watch') watch(); else if (what === 'sound') soundOn(); else if (what === 'unwatch') { save('tvoff', 1); $('.hero').classList.remove('watch'); redeck(); $('.controls .go').focus(); }
  else if (what === 'toggle') { var first = !cued; toggleRadio(); if (first && $('.deck')) { redeck(); $('.controls .go').focus(); } } else if (what === 'back') skip(-15); else if (what === 'ahead') skip(30);
  else stopRadio();
  paintRadio();
});
document.addEventListener('input', function (ev) { if (ev.target.matches('[data-seek]') && cued) { radio.currentTime = ev.target.value / 1000 * lengthOf(); paintRadio(); } });
['play', 'pause', 'timeupdate', 'durationchange', 'ended'].forEach(function (n) { radio.addEventListener(n, paintRadio); });
radio.addEventListener('play', function () { player.pause(); });
document.getElementById('player').addEventListener('play', function () { radio.pause(); });
radio.addEventListener('error', function () { if (cued) { broken = true; radio.pause(); paintRadio(); } });

/* ---- The grade wall: every song on the show as a colored tile ---- */
var wallBy = 'Logan', wallStart = 0;
function gradeWall() {
  return '<section class="mural"><div class="muralhead"><div><h2>The wall of grades</h2><p class="muted">Every song from every episode, oldest to newest. The brighter the tile, the better the grade.</p></div><div class="by" role="group" aria-label="Whose grades to show">' +
    ['Logan', 'Jim', 'Listeners'].map(function (n) { return '<button data-by="' + n + '" aria-pressed="' + (n === wallBy) + '">' + n + '</button>'; }).join('') + '</div></div><div class="tiles2" aria-hidden="true"></div><p class="muted wallnote"><span role="status"></span> <a href="#/songs">See them all in the Grade book</a></p></section>';
}
function paintWall() {
  var box = $('.tiles2'); if (!box) return;
  var all = data.songs.slice().sort(function (a, b) { return a.e - b.e; }), n = 0;
  function of(s) { var c; return wallBy === 'Logan' ? s.g[0] : wallBy === 'Jim' ? s.g[1] : (c = crowdPts(s)).length ? letter(avg(c)) : ''; }
  if (box.children.length !== all.length) box.innerHTML = all.map(function (s, i) { return '<a tabindex="-1" href="' + link(s) + '" style="--i:' + i + '"></a>'; }).join('');
  all.forEach(function (s, i) {
    var g = of(s), a = box.children[i]; if (g) n++;
    a.className = g ? 'on' : ''; a.style.setProperty('--v', g ? Math.round(8 + 92 * Math.pow(P[g] / 4.3, 2.4)) + '%' : '0%');
    a.dataset.tip = s.t + ', ' + s.a + (g ? ': ' + g : ': no grade yet');
  });
  $('.wallnote span').textContent = n ? n + ' of ' + all.length + ' songs graded by ' + (wallBy === 'Listeners' ? 'listeners.' : wallBy + '.') : 'No listener grades yet. Yours could be the first tile.';
}
function hangWall() {
  paintWall();
  var box = $('.tiles2');
  $('.by').onclick = function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    wallBy = b.dataset.by; this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); paintWall();
  };
  if (wallStart || !window.IntersectionObserver) return;
  box.classList.add('wait2');
  new IntersectionObserver(function (seen, me) { if (seen.some(function (x) { return x.isIntersecting; })) { me.disconnect(); if (box.isConnected) { wallStart = 1; box.classList.replace('wait2', 'rise'); } } }, {threshold: 0.15}).observe(box);
}
