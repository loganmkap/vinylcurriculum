/**
 * The Vinyl Curriculum: website data and listener grades.
 * Lives inside the "Vinyl Curriculum Listener Grades" sheet.
 * Reads the public track list and playlist doc. Only writes to this sheet.
 * To hide a listener's name from the site, type x in the Hide column.
 * @OnlyCurrentDoc
 */
var TRACKS = 'TRACK_LIST_SHEET_ID';
var NOTES = 'PLAYLIST_DOC_ID';
var HEAD = ['Updated', 'Device', 'Nickname', 'Song key', 'Grade', 'Episode', 'Song', 'Artist', 'Hide'];
var POINTS = {'A+':4.3,'A':4,'A-':3.7,'B+':3.3,'B':3,'B-':2.7,'C+':2.3,'C':2,'C-':1.7,'D+':1.3,'D':1,'D-':0.7,'F':0};

// Run this once to set up the sheet and approve access.
function setup() {
  sheet_();
  var d = loadData_(true);
  Logger.log(d.episodes.length + ' episodes, ' + d.songs.length + ' songs');
}

function doGet() {
  return json_({ data: loadData_(false), listeners: totals_() });
}

function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents);
    var device = String(b.device || ''), grade = String(b.grade || ''), key = String(b.key || '');
    if (!/^[\w-]{16,40}$/.test(device) || !(grade in POINTS)) return json_({ error: 'bad request' });
    var song = loadData_(false).songs.filter(function (s) { return s.k === key; })[0];
    if (!song) return json_({ error: 'unknown song' });
    var cache = CacheService.getScriptCache(), n = Number(cache.get('r' + device) || 0);
    if (n > 60) return json_({ error: 'slow down' });
    cache.put('r' + device, String(n + 1), 60);
    var nick = String(b.nick || '').replace(/[<>\u0000-\u001f]/g, '').replace(/^[\s=+@'-]+/, '').trim().slice(0, 24); // never a spreadsheet formula
    var lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      var sh = sheet_(), v = sh.getDataRange().getValues(), at = 0, hide = '';
      for (var i = 1; i < v.length; i++) {
        if (v[i][1] === device && v[i][8]) hide = v[i][8];
        if (v[i][1] === device && v[i][3] === key) at = i + 1;
      }
      var r = sh.getRange(at || v.length + 1, 1, 1, HEAD.length);
      r.setNumberFormat('@').setValues([[new Date().toISOString(), device, nick, key, grade, String(song.e), song.t, song.a, hide]]);
      SpreadsheetApp.flush();
    } finally { lock.releaseLock(); }
    cache.remove('totals');
    return json_({ ok: true, listeners: totals_() });
  } catch (err) { return json_({ error: 'could not save' }); }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName('Grades');
  if (!sh) { sh = ss.insertSheet('Grades', 0); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}

// Per song: how many of each grade. Plus the most active listeners.
function totals_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('totals');
  if (hit) return JSON.parse(hit);
  var v = sheet_().getDataRange().getValues().slice(1), songs = {}, people = {}, hidden = {};
  v.forEach(function (r) { if (r[8]) hidden[r[1]] = 1; });
  v.forEach(function (r) {
    if (!(r[4] in POINTS)) return;
    var s = songs[r[3]] = songs[r[3]] || {};
    s[r[4]] = (s[r[4]] || 0) + 1;
    if (!r[2] || hidden[r[1]]) return;
    var p = people[r[1]] = people[r[1]] || { c: 0, s: 0 };
    p.n = r[2]; p.c++; p.s += POINTS[r[4]];
  });
  var top = Object.keys(people).map(function (d) { var p = people[d]; return { n: p.n, c: p.c, g: p.s / p.c }; })
    .sort(function (a, b) { return b.c - a.c; }).slice(0, 10);
  var out = { songs: songs, top: top };
  var text = JSON.stringify(out);
  if (text.length < 90000) cache.put('totals', text, 60);
  return out;
}

function loadData_(fresh) {
  var cache = CacheService.getScriptCache(), hit = !fresh && cache.get('data');
  if (hit) return JSON.parse(hit);
  var props = PropertiesService.getScriptProperties();
  try {
    var base = 'https://docs.google.com/spreadsheets/d/' + TRACKS + '/gviz/tq?tqx=out:csv&headers=0&sheet=';
    var got = UrlFetchApp.fetchAll([base + encodeURIComponent('Songs Played'), base + encodeURIComponent('Shows and Links'),
      'https://docs.google.com/document/d/' + NOTES + '/export?format=html']);
    var d = buildData(got[0].getContentText('UTF-8'), got[1].getContentText('UTF-8'), got[2].getContentText('UTF-8'));
    if (d.songs.length < 100) throw new Error('track list looks empty');
    cache.put('data', JSON.stringify(d), 120);
    return d;
  } catch (err) {
    if (fresh) throw err;
    return { episodes: [], songs: [] };
  }
}

/* ---- shared with the site's first snapshot ---- */
function buildData(songsCsv, showsCsv, notesHtml) {
  function csv(t) {
    var rows = [[]], cell = '', q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += c; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { rows[rows.length - 1].push(cell); cell = ''; }
      else if (c === '\n') { rows[rows.length - 1].push(cell); cell = ''; rows.push([]); }
      else if (c !== '\r') cell += c;
    }
    rows[rows.length - 1].push(cell);
    return rows.map(function (r) { return r.map(function (x) { return x.trim(); }); });
  }
  function grade(x) {
    x = String(x || '').replace(/[\u2010-\u2015\u2212]/g, '-').trim();
    return /^(A[+-]?|[BCD][+-]?|F)$/.test(x) ? x : '';
  }
  function text(h) {
    return h.replace(/<[^>]+>/g, '').replace(/&nbsp;|\u00a0/g, ' ').replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(n); })
      .replace(/&#x([\da-f]+);/gi, function (_, n) { return String.fromCharCode(parseInt(n, 16)); })
      .replace(/&rsquo;/g, '\u2019').replace(/&lsquo;/g, '\u2018').replace(/&ldquo;/g, '\u201c').replace(/&rdquo;/g, '\u201d')
      .replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  }
  function slug(t) { return t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); }
  var named = [[/^unforgettable fire/i, 19], [/^the blues brothers/i, 20], [/^holiday special/i, 21], [/^year in review/i, 22]];
  var eps = {}, seen = {}, songs = [], term = '', label = '';
  function ep(n) { return eps[n] = eps[n] || { n: n, t: '', w: '', s: '', l: {}, g: [] }; }

  (notesHtml.match(/<(p|li|h\d)\b[\s\S]*?<\/\1>/g) || []).forEach(function (h) {
    var t = text(h), m;
    if ((m = /^SEMESTER \d+ \((.+?)\)/i.exec(t))) { term = m[1]; return; }
    if (!(m = /^Episode\s*(\d+)\s*:\s*(.+?)\s*\[/i.exec(t))) return;
    var e = ep(+m[1]), w = /^(.*?) with (.+)$/.exec(m[2]);
    e.t = w ? w[1] : m[2]; e.w = w ? w[2] : ''; e.s = term;
    (h.match(/href="[^"]+"/g) || []).forEach(function (a) {
      var u = a.slice(6, -1).replace(/&amp;/g, '&'), q = /[?&]q=([^&]+)/.exec(u);
      if (/google\.com\/url/.test(u) && q) u = decodeURIComponent(q[1]);
      var k = /^https:\/\/open\.spotify\.com\/playlist\//.test(u) ? 'sp' : /^https:\/\/music\.apple\.com\//.test(u) ? 'am'
        : /^https:\/\/(www\.|music\.)?youtube\.com\/playlist/.test(u) ? 'yt' : '';
      if (k && !e.l[k]) e.l[k] = k === 'sp' ? u.split('?')[0] : k === 'yt' ? 'https://www.youtube.com/playlist?list=' + (/[?&]list=([\w-]+)/.exec(u) || [])[1] : u;
    });
  });
  csv(showsCsv).forEach(function (r) {
    if (!/^\d+$/.test(r[0])) return;
    var e = ep(+r[0]);
    if (!e.t) e.t = r[1].replace(/^Ep\d+[:_]\s*/i, '');
    e.g = [grade(r[2]), grade(r[3]), grade(r[4])];
  });
  csv(songsCsv).forEach(function (r) {
    if (!/^\d+$/.test(r[0]) || !r[1]) return;
    var m = /^(?:ep)?\s*0*(\d+)/i.exec(r[3]), n = m ? +m[1] : 0;
    named.forEach(function (x) { if (x[0].test(r[3])) n = x[1]; });
    if (!n) return;
    // With two guests, the extra column is labeled with its guest's name on the row above.
    var who = ep(n).w, two = grade(r[10]), pair = [grade(r[9]), two];
    if (two && label && who.indexOf(label) === 0) pair.reverse();
    if (r[10] && !two) label = r[10];
    var s = { e: n, t: r[1], a: r[2], g: [grade(r[7]), grade(r[8])].concat(pair.filter(String)) };
    if (n === 40) { s.al = r[2]; s.a = 'Taylor Swift'; }
    var k = n + '-' + slug(r[1]), a = k, i = 2;
    while (seen[a]) a = k + '-' + i++;
    seen[a] = 1; s.k = a;
    songs.push(s);
  });
  return { episodes: Object.keys(eps).map(function (n) { return eps[n]; }).sort(function (a, b) { return b.n - a.n; }), songs: songs };
}
