/* ---- The record player: shows the latest episode's video, or plays just the sound on every page ----
   VIDEOS is YouTube's own list of the channel's full episodes, newest first, without Shorts. Nothing loads from YouTube until
   someone presses play. The sound comes from the podcast's Apple listing. Both pick up new episodes by themselves. */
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

function recordPlayer() {
  var e = onAir(), color = LABELS[(e ? e.n : 0) % LABELS.length], ring = 'The Vinyl Curriculum \u2022 ' + (e ? e.t : 'Podcast') + ' \u2022 ';
  return '<div class="deck" style="--label:' + color + '"><div class="stage"><div class="disc" aria-hidden="true"><svg class="spin" viewBox="0 0 400 400"><circle cx="200" cy="200" r="199" fill="#0c0c0e"/>' +
    [190, 183, 177, 170, 164, 157, 148, 142, 135, 129, 122, 116, 107, 101, 95].map(function (r, i) { return '<circle cx="200" cy="200" r="' + r + '" fill="none" stroke="#fff" stroke-opacity="' + (i % 3 ? 0.07 : 0.16) + '"/>'; }).join('') +
    '<circle class="lab" cx="200" cy="200" r="82"/><path id="lp" fill="none" d="M200 139a61 61 0 1 1-.01 0"/><text textLength="372" lengthAdjust="spacingAndGlyphs"><textPath href="#lp">' + esc(ring) + '</textPath></text>' +
    (e && e.n ? '<text class="no" x="200" y="180" text-anchor="middle">' + e.n + '</text>' : '') + '<circle cx="200" cy="200" r="7" fill="#0c0c0e"/></svg><i class="sheen"></i></div>' +
    '<button class="sleeve" data-radio="watch" aria-label="Watch the latest episode" tabindex="-1"><span class="art' + (cover ? '" style="background-image:url(&quot;' + esc(cover) + '&quot;)"' : ' none"') + '></span></button></div>' +
    '<div class="controls">' + (cued ?
      '<button class="go" data-radio="toggle"></button><div class="what"><b>' + esc(e.t) + '</b><span class="muted" data-time></span></div><button class="btn" data-radio="back" aria-label="Back 15 seconds">−15</button><button class="btn" data-radio="ahead" aria-label="Ahead 30 seconds">+30</button><input type="range" data-seek min="0" max="1000" value="0" aria-label="Place in the episode">' :
      '<button class="go" data-radio="watch" aria-label="Watch the latest episode"></button><div class="what"><b>' + esc(e ? e.t : 'The latest episode') + '</b><span class="muted" data-time></span></div>' + (e ? '<button class="btn" data-radio="toggle">Audio only</button>' : '')) +
    '<div class="opts"><button class="still" data-radio="still" aria-pressed="' + still + '">Stop the spinning</button>' + (cued ? '<button class="still" data-radio="watch">Watch the video instead</button>' : '') + '</div></div></div>';
}
function toggleRadio() {
  if (!radio.paused) { radio.pause(); return; }
  if (!latestEp && !cued) return;
  if (!cued || broken) { cued = cued || latestEp; broken = false; radio.src = cued.a; if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({title: cued.t, artist: 'The Vinyl Curriculum', artwork: cover ? [{src: cover, sizes: '600x600'}] : []}); }
  var p = radio.play(); if (p) p.catch(function () {});
}
function redeck() { var d = $('.deck'); if (d) d.outerHTML = recordPlayer(); }
function stopRadio() { radio.pause(); cued = null; broken = false; radio.removeAttribute('src'); radio.load(); dock.innerHTML = ''; }
function watch() {
  stopRadio(); redeck(); rolling = true;
  $('.hero').classList.add('watch');
  $('.sleeve').outerHTML = '<iframe class="screen" title="Video: the latest episode of The Vinyl Curriculum" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/videoseries?list=' + VIDEOS + '&autoplay=1&cc_load_policy=1&playsinline=1&rel=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin) + '"></iframe>';
  $('.controls').innerHTML = '<div class="opts"><button class="btn" data-radio="unwatch">Close the video</button><button class="still" data-radio="still" aria-pressed="' + still + '">Stop the spinning</button></div>';
  var f = $('.screen');
  f.onload = function () { f.contentWindow.postMessage('{"event":"listening","id":1}', 'https://www.youtube-nocookie.com'); }; // asks YouTube to say when it's playing or paused
  f.focus({preventScroll: true});
  f.scrollIntoView({block: 'nearest'});
}
window.addEventListener('message', function (ev) {
  var f = $('.screen'); if (!f || ev.source !== f.contentWindow || ev.origin !== 'https://www.youtube-nocookie.com') return;
  var d; try { d = JSON.parse(ev.data); } catch (e) { return; }
  var s = d && d.info && typeof d.info === 'object' ? d.info.playerState : undefined;
  if (s !== undefined) { rolling = s === 1 || s === 3; paintRadio(); }
});
function skip(by) { if (cued) radio.currentTime = Math.min(lengthOf(), Math.max(0, radio.currentTime + by)); }
// Brings the record, the buttons and the small player at the top in line with the sound.
function paintRadio() {
  if (!$('.screen')) rolling = false;
  var playing = !radio.paused, len = lengthOf(), at = radio.currentTime || 0, home = route().page === 'home', deck = $('.deck');
  document.body.classList.toggle('playing', (playing || rolling) && !still);
  if (deck) deck.classList.toggle('out', !!cued || !!$('.screen'));
  dock.hidden = !cued || home;
  if (!dock.hidden && !dock.firstChild) dock.innerHTML = '<button class="go" data-radio="toggle"></button><a href="#/"><b>' + esc(cued.t) + '</b></a><span class="muted" data-time></span><button class="shut" data-radio="stop" aria-label="Close the player">×</button>';
  document.querySelectorAll('.go[data-radio=toggle]').forEach(function (b) { b.setAttribute('aria-label', playing ? 'Pause' : 'Play'); b.classList.toggle('on', playing); });
  document.querySelectorAll('[data-time]').forEach(function (t) { var s = broken ? 'This episode didn’t load. Press play to try again.' : cued ? clockOf(at) + ' of ' + clockOf(len) : latestEp ? 'Latest episode, ' + Math.round(len / 60) + ' min' : ''; if (t.textContent !== s) t.textContent = s; });
  var r = $('[data-seek]'); if (r) { r.disabled = !cued; if (!r.matches(':active')) r.value = len ? at / len * 1000 : 0; r.style.setProperty('--at', r.value / 10 + '%'); r.setAttribute('aria-valuetext', clockOf(at) + ' of ' + clockOf(len)); }
}
document.addEventListener('click', function (ev) {
  var b = ev.target.closest && ev.target.closest('[data-radio]'); if (!b) return;
  var what = b.dataset.radio;
  if (what === 'still') { still = !still; b.setAttribute('aria-pressed', still); } else if (what === 'watch') watch(); else if (what === 'unwatch') { $('.hero').classList.remove('watch'); redeck(); $('.controls .go').focus(); }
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
