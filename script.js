// Logo: use logo.png, then the Carrd copy, then plain text.
document.querySelectorAll('img[data-backup]').forEach(function (img) {
  function fail() {
    if (img.dataset.backup) {
      img.src = img.dataset.backup;
      delete img.dataset.backup;
    } else {
      var t = document.createElement('div');
      t.className = 'fallback';
      t.textContent = 'Vinyl Curriculum Podcast';
      img.replaceWith(t);
    }
  }
  img.addEventListener('error', fail);
  if (img.complete && !img.naturalWidth) fail();
});

// Studio clock
var clocks = document.querySelectorAll('[data-clock]');
function tick() {
  var t = new Date().toLocaleTimeString('en-US', { hour12: false, hourCycle: 'h23' });
  clocks.forEach(function (c) { c.textContent = t; });
}
if (clocks.length) { tick(); setInterval(tick, 1000); }

// Refresh the episode list from Apple's podcast directory.
// If it can't be reached, the list written in index.html stays.
var list = document.getElementById('rundown');
window.vcEpisodes = function (data) {
  var eps = ((data && data.results) || []).filter(function (e) {
    return e.wrapperType === 'podcastEpisode' && /^https:\/\/podcasts\.apple\.com\//.test(e.trackViewUrl || '');
  }).sort(function (a, b) { return new Date(b.releaseDate) - new Date(a.releaseDate); }).slice(0, 8);
  if (!eps.length) return;
  var rows = eps.map(function (e) {
    var m = /^Ep\.?\s*(\d+)\s*[:\-\u2013\u2014]\s*(.+)$/i.exec(e.trackName || '');
    var mins = Math.round((e.trackTimeMillis || 0) / 60000);
    var len = !mins ? '' : mins >= 60 ? Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm' : mins + 'm';
    var date = new Date(e.releaseDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' });
    var li = document.createElement('li'), a = document.createElement('a');
    a.href = e.trackViewUrl;
    [['num', m ? m[1] : ''], ['ttl', m ? m[2] : e.trackName], ['meta date', date], ['meta len', len]].forEach(function (p) {
      var s = document.createElement('span');
      s.className = p[0];
      s.textContent = p[1];
      a.appendChild(s);
    });
    li.appendChild(a);
    return li;
  });
  list.replaceChildren.apply(list, rows);
  document.getElementById('latest').href = eps[0].trackViewUrl;
};
if (list) {
  var s = document.createElement('script');
  s.src = 'https://itunes.apple.com/lookup?id=1824525754&entity=podcastEpisode&limit=12&callback=vcEpisodes';
  s.async = true;
  document.body.appendChild(s);
}
