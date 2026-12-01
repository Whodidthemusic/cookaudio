/* CRATESTATION live demo for cookaudio.app.
   The plugin, redrawn on a canvas and playing records from the open archive (archive.org) with Web Audio.
   Saving, drag-out and key lock live only in the full version. */
(function () {
  'use strict';
  var host = document.getElementById('cs-demo');
  if (!host || !window.AudioContext && !window.webkitAudioContext || !window.fetch) return;

  var A = './assets/';
  var W = 1120, H = 880, RECEIVER_H = 270, PADS_Y = 710;
  var DIAL_MIN = 88, DIAL_MAX = 108, LOCK = 0.2;
  var LP = 'collection:unlockedrecordings', NET = 'collection:netlabels';

  var STATIONS = [
    [88.9, '88.9 THE VELVET', 'SOUL', LP + ' AND (subject:soul OR subject:gospel OR subject:blues)', ''],
    [89.7, '89.7 THE PULPIT', 'GOSPEL', LP + ' AND (subject:gospel OR subject:spirituals OR subject:religious OR subject:choir)', ''],
    [90.5, '90.5 THE BEDROOM', 'R&B', LP + ' AND (subject:blues OR subject:soul OR subject:rhythm)', ''],
    [91.3, '91.3 THE FRONT PORCH', 'BLUES', LP + ' AND subject:blues', ''],
    [92.1, '92.1 THE COUNTDOWN', 'BILLBOARD', LP, 'downloads desc'],
    [92.9, '92.9 THE BAG', 'FUNK', NET + ' AND (subject:funk OR subject:soul OR subject:groove)', ''],
    [93.7, '93.7 THE DOLLAR BIN', 'HIDDEN GEMS', LP, 'downloads asc'],
    [94.5, '94.5 THE CYPHER', 'HIP-HOP', NET + ' AND (subject:hiphop OR subject:rap OR subject:beats)', ''],
    [95.3, '95.3 THE COOKOUT', 'CLASSIC', LP + ' AND (subject:popular OR subject:vocal OR subject:orchestra)', ''],
    [96.1, '96.1 THE MIRRORBALL', 'DISCO', NET + ' AND (subject:disco OR subject:house OR subject:dance)', ''],
    [96.9, '96.9 THE MULLET', 'ROCK', NET + ' AND subject:rock', ''],
    [97.7, '97.7 THE BOOM', 'DRUMS', NET + ' AND (subject:breakbeat OR subject:drums OR subject:percussion OR subject:breaks)', ''],
    [98.5, '98.5 THE FLANNEL', 'GRUNGE', NET + ' AND (subject:grunge OR subject:alternative OR subject:indie)', ''],
    [99.3, '99.3 THE BASEMENT', 'LO-FI', NET + ' AND (subject:lofi OR subject:downtempo OR subject:instrumental)', ''],
    [100.1, '100.1 THE SUGAR RUSH', 'POP', NET + ' AND subject:pop', ''],
    [100.9, '100.9 THE CIRCUIT', 'ELECTRONIC', NET + ' AND (subject:electronic OR subject:techno OR subject:electro)', ''],
    [101.7, '101.7 THE ROAD RAGE', 'ANGRY', NET + ' AND (subject:punk OR subject:metal OR subject:hardcore)', ''],
    [102.5, '102.5 THE HAMMOCK', 'CHILL', NET + ' AND (subject:ambient OR subject:chillout OR subject:chill)', ''],
    [103.3, '103.3 THE ISLAND', 'REGGAE', NET + ' AND (subject:reggae OR subject:dub)', ''],
    [104.1, '104.1 THE PASSPORT', 'WORLD', LP + ' AND (subject:latin OR subject:folk OR subject:world OR subject:international)', ''],
    [104.9, '104.9 THE TURTLENECK', 'JAZZ', LP + ' AND subject:jazz', ''],
    [105.7, '105.7 THE SHELLAC', 'OLD 78s', 'collection:georgeblood', ''],
    [106.5, '106.5 THE WHEEL', 'RANDOM', LP, ''],
    [107.3, '107.3 THE CREDITS', 'SOUNDTRACK', LP + ' AND (subject:soundtrack OR subject:soundtracks OR subject:film OR subject:motion)', '']
  ];

  // ---------- colours and fonts ----------
  var C = { amber: '#ff9a2e', amberDim: '#d9801f', needle: '#ff4a22', teal: '#5dffc9', grey: '#c0c0c0', navy: '#000080',
            webTeal: '#008080', waveTeal: '#35b6b0', marker: '#ffb030', cream: '#d9c4a0', label: '#ffcc66' };
  var FACE = "Bahnschrift, 'DIN Alternate', 'Arial Narrow', Arial, sans-serif";
  var VERDANA = "Verdana, Geneva, Tahoma, sans-serif";
  function face(px, bold) { return (bold === false ? '' : 'bold ') + px + 'px ' + FACE; }
  function web(px, bold, fam) { return (bold ? 'bold ' : '') + px + 'px ' + (fam || VERDANA); }

  // ---------- layout (the plugin's design grid) ----------
  var R = function (x, y, w, h) { return { x: x, y: y, w: w, h: h }; };
  var inside = function (r, p) { return p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h; };
  var TUNING_BOX = R(42, 46, 132, 131.5), VOLUME_BOX = R(946, 46, 132, 131.5);
  var TUNING_C = { x: 108, y: 112 }, VOLUME_C = { x: 1012, y: 112 }, KNOB_R = 54;
  var SCALE_X = 212, SCALE_W = 478;
  var DIRECTORY = R(14, 282, 580, 416), NOW = R(606, 282, 500, 84), SAMPLER = R(606, 376, 500, 322);
  var WAVE = R(616, 402, 480, 84), CHIP = R(880, 592, 216, 32), STATUS = R(616, 666, 480, 30), CUT = R(470, 716, 180, 22);
  function keyRect(i) { return R(172 + i * 98.25 - 3, 201, 94.25, 48); }
  function buttonRect(b) {
    if (b <= 3) return R(616 + b * 122, 496, 114, 40);
    if (b <= 7) return R(616 + (b - 4) * 122, 544, 114, 40);
    return R(660 + (b - 8) * 106, 592, 102, 32);
  }
  function lengthRect(i) { return R(906 + i * 64, 380, 62, 19); }
  function timingRect(i) { return i === 3 ? R(978, 632, 118, 26) : R(660 + i * 106, 632, 102, 26); }
  function padRect(p) { return R(26 + p * 135, 742, 123, 124); }
  function pitchRect(p, part) {
    var r = padRect(p), y = r.y + r.h - 21;
    if (part === 0) return R(r.x + r.w - 62, y, 15, 15);
    if (part === 2) return R(r.x + r.w - 22, y, 15, 15);
    return R(r.x + r.w - 47, y, 25, 15);
  }
  function rowRect(i) { return R(DIRECTORY.x + 2 + Math.floor(i / 12) * 288, 326 + (i % 12) * 26, 288, 26); }
  var LABELS = ['', '', '', '', 'Chop selection', 'Randomize chops', 'Save sample', 'Save + chops', 'Whole record', 'Selection'];

  // ---------- state ----------
  var S = {
    freq: 97.7, vol: 0.7, presets: STATIONS.slice(0, 8).map(function (s) { return s[0]; }),
    activeKey: -1, heldKey: -1, heldSince: 0, heldStored: false,
    rec: null, loading: false, playing: false, offset: 0, startedAt: 0,
    slices: [], bars: 2, cut: true, pitch: [0, 0, 0, 0, 0, 0, 0, 0], matchTempo: false, tempo: 90,
    markA: 0.2, markB: 0.4, sounding: [], message: '', messageUntil: 0, flash: '', flashUntil: 0,
    started: false, held: -1, heldPad: -1, padPeaks: [], padPeaksFor: ''
  };
  try {
    var saved = JSON.parse(localStorage.getItem('cs-demo-presets') || 'null');
    if (saved && saved.length === 8) S.presets = saved.map(Number);
  } catch (e) { }
  function savePresets() { try { localStorage.setItem('cs-demo-presets', JSON.stringify(S.presets)); } catch (e) { } }

  function tenth(f) { return Math.round(f * 10) / 10; }
  function stationAt(f) {
    var best = -1, d = 1e9;
    for (var i = 0; i < STATIONS.length; i++) { var x = Math.abs(STATIONS[i][0] - f); if (x < d) { d = x; best = i; } }
    return d <= LOCK + 0.001 ? best : -1;
  }
  function dialKey(f) { var s = stationAt(f); return s >= 0 ? s : 1000 + Math.round(f * 10); }
  function say(text, ms) { S.message = text; S.messageUntil = performance.now() + (ms || 4000); }
  function flash(text) { S.flash = text; S.flashUntil = performance.now() + 1600; }

  // ---------- canvas ----------
  var fallback = host.querySelector('img');
  var canvas = document.createElement('canvas');
  canvas.className = 'shot cs-canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', 'Playable CRATESTATION demo. Click to tune in, keys 1 to 8 play the pads, left and right arrows tune the dial.');
  canvas.style.cssText = 'width:100%;height:auto;aspect-ratio:1120/880;display:none;touch-action:pan-y;outline:none;cursor:default;border-radius:6px';
  var ctx = canvas.getContext('2d');
  var img = {};
  var ready = false;

  function loadImage(name) {
    return new Promise(function (ok, bad) { var i = new Image(); i.decoding = 'async'; i.onload = function () { ok(i); }; i.onerror = bad; i.src = A + name; });
  }
  function boot() {
    Promise.all(['cs-demo-plate-up.webp', 'cs-demo-plate-down.webp', 'cs-demo-knob-tuning.webp', 'cs-demo-knob-volume.webp'].map(loadImage))
      .then(function (l) {
        img.up = l[0]; img.down = l[1]; img.tune = l[2]; img.vol = l[3];
        host.insertBefore(canvas, host.firstChild);
        canvas.style.display = 'block';
        if (fallback) fallback.style.display = 'none';
        ready = true;
        say('Click anywhere on the radio to tune in. Keys 1 to 8 play the pads.', 600000);
        draw();
      })
      .catch(function () { /* keep the picture */ });
  }
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { seen.disconnect(); boot(); } }, { rootMargin: '400px' });
    seen.observe(host);
  } else boot();

  // ---------- audio ----------
  var ac = null, master, mainGain, mainSrc = null, hiss = null, hissGain, noiseBuf;
  var voices = [];
  function audio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = S.vol * S.vol; master.connect(ac.destination);
    mainGain = ac.createGain(); mainGain.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    hissGain = ac.createGain(); hissGain.gain.value = 0;
    var hp = ac.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 3200; hp.Q.value = 0.4;
    hiss = ac.createBufferSource(); hiss.buffer = noiseBuf; hiss.loop = true;
    hiss.connect(hp); hp.connect(hissGain); hissGain.connect(master); hiss.start();
    return ac;
  }
  function setHiss(on) {
    if (!ac) return;
    var t = ac.currentTime;
    hissGain.gain.cancelScheduledValues(t);
    hissGain.gain.setTargetAtTime(on ? 0.035 : 0, t, on ? 0.08 : 0.03);
  }
  // a short burst of static, different every time
  function fuzz() {
    if (!ac) return;
    var t = ac.currentTime, len = 0.08 + Math.random() * 0.22;
    var s = ac.createBufferSource(); s.buffer = noiseBuf;
    var f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600 + Math.random() * 3400; f.Q.value = 0.3 + Math.random() * 2.5;
    var g = ac.createGain(); var peak = 0.05 + Math.random() * 0.09;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 1.5, len + 0.05);
  }

  function tempoRatio() {
    if (!S.matchTempo || !S.rec || !S.rec.bpm) return 1;
    var r = S.tempo / S.rec.bpm;
    while (r > 1.414) r *= 0.5;
    while (r < 0.707) r *= 2;
    return r;
  }
  function position() {   // seconds into the record
    if (!S.rec) return 0;
    if (!S.playing || !ac) return S.offset;
    return Math.min(S.rec.buffer.duration, S.offset + (ac.currentTime - S.startedAt) * tempoRatio());
  }
  function stopMain() {
    if (mainSrc) { try { mainSrc.onended = null; mainSrc.stop(); } catch (e) { } mainSrc = null; }
  }
  function play() {
    if (!S.rec) return;
    audio();
    stopMain();
    if (S.offset >= S.rec.buffer.duration - 0.05) S.offset = 0;
    var src = ac.createBufferSource(); src.buffer = S.rec.buffer; src.playbackRate.value = tempoRatio();
    src.connect(mainGain);
    var t = ac.currentTime;
    mainGain.gain.cancelScheduledValues(t); mainGain.gain.setValueAtTime(0, t); mainGain.gain.linearRampToValueAtTime(1, t + 0.02);
    src.start(t, S.offset);
    S.startedAt = t; S.playing = true; mainSrc = src;
    src.onended = function () { if (mainSrc === src) { S.playing = false; S.offset = 0; mainSrc = null; next(); } };
    setHiss(false);
  }
  function stop() {
    if (S.playing) S.offset = position();
    S.playing = false;
    if (ac && mainSrc) { var t = ac.currentTime; mainGain.gain.setTargetAtTime(0, t, 0.01); var s = mainSrc; mainSrc = null; s.onended = null; setTimeout(function () { try { s.stop(); } catch (e) { } }, 60); }
  }
  function seek(sec) { var was = S.playing; stop(); S.offset = Math.max(0, Math.min(sec, S.rec.buffer.duration - 0.1)); if (was) play(); }
  function retempo() { if (S.playing) { S.offset = position(); play(); } }

  function padOn(p, vel) {
    if (!S.rec) return;
    audio();
    padOff(p, true);
    var sl = S.slices[p]; if (!sl) return;
    var buf = S.rec.buffer, rate = tempoRatio() * Math.pow(2, S.pitch[p] / 12);
    var src = ac.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
    var g = ac.createGain(); var t = ac.currentTime, len = (sl[1] - sl[0]);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel || 1, t + 0.003);
    var dur = len / rate;
    g.gain.setValueAtTime(vel || 1, t + Math.max(0.004, dur - 0.004)); g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(g); g.connect(master);
    src.start(t, sl[0], len);
    var v = { src: src, gain: g };
    voices[p] = v; S.sounding[p] = true;
    src.onended = function () { if (voices[p] === v) { voices[p] = null; S.sounding[p] = false; } };
  }
  function padOff(p, hard) {
    var v = voices[p]; if (!v || !ac) return;
    if (!hard && !S.cut) return;          // cut itself off: the whole chop plays out
    var t = ac.currentTime;
    v.gain.gain.cancelScheduledValues(t); v.gain.gain.setValueAtTime(v.gain.gain.value, t); v.gain.gain.linearRampToValueAtTime(0, t + 0.008);
    try { v.src.stop(t + 0.012); } catch (e) { }
    voices[p] = null; S.sounding[p] = false;
  }

  // ---------- records from the open archive ----------
  var counts = {}, history = {}, loadToken = 0, settle = null, abortCtl = null;
  function pageOf(q, sort, start, rows) {
    var u = 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q + ' AND format:"VBR MP3"') +
            '&fl%5B%5D=identifier&rows=' + rows + '&start=' + start + '&output=json';
    if (sort) u += '&sort%5B%5D=' + encodeURIComponent(sort);
    return u;
  }
  function getJSON(u, sig) { return fetch(u, { signal: sig }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }); }
  function seconds(v) {
    if (v == null) return 0;
    var s = String(v);
    if (s.indexOf(':') >= 0) { return s.split(':').reduce(function (a, b) { return a * 60 + (parseFloat(b) || 0); }, 0); }
    return parseFloat(s) || 0;
  }
  function first(v) { return Array.isArray(v) ? (v[0] || '') : (v || ''); }

  function pickRecord(key, attempt, sig) {
    var station = key < 1000;
    var q = station ? STATIONS[key][3] : LP, sort = station ? STATIONS[key][4] : '';
    var group = q + '|' + sort;
    var count = counts[group] ? Promise.resolve(counts[group]) :
      getJSON(pageOf(q, sort, 0, 0), sig).then(function (j) {
        var n = j.response && j.response.numFound || 0;
        if (n <= 0 && q.indexOf(' AND') > 0) { q = q.split(' AND')[0]; group = q + '|' + sort; return getJSON(pageOf(q, sort, 0, 0), sig).then(function (k) { return k.response.numFound || 0; }); }
        return n;
      }).then(function (n) { counts[group] = n; return n; });
    return count.then(function (n) {
      if (!n) throw new Error('nothing on this station');
      var limit = Math.max(1, Math.min(9500, sort ? Math.min(n, 3000) : n));
      var start = station ? Math.floor(Math.random() * limit) : ((key * 2654435761 + attempt * 40503) >>> 0) % limit;
      return getJSON(pageOf(q, sort, start, 1), sig);
    }).then(function (j) {
      var doc = j.response && j.response.docs && j.response.docs[0];
      if (!doc) throw new Error('no record');
      return getJSON('https://archive.org/metadata/' + encodeURIComponent(doc.identifier), sig).then(function (m) { return { id: doc.identifier, meta: m }; });
    }).then(function (x) {
      var files = (x.meta.files || []).filter(function (f) {
        var size = parseInt(f.size || '0', 10), len = seconds(f.length);
        return /mp3/i.test(f.format || '') && size >= 200000 && size <= 60000000 && (!len || (len >= 45 && len <= 1500));
      });
      if (!files.length) throw new Error('no audio in that item');
      var quick = files.filter(function (f) { return parseInt(f.size, 10) <= 12 * 1048576; });
      var pool = quick.length ? quick : files;
      var f = pool[station ? Math.floor(Math.random() * pool.length) : 0];
      var md = x.meta.metadata || {};
      var artist = first(f.artist) || first(f.creator) || first(md.creator);
      var title = first(f.title) || (pool.length > 1 || !first(md.title) ? f.name.split('/').pop().replace(/\.[^.]+$/, '') : first(md.title));
      var path = f.name.split('/').map(encodeURIComponent).join('/');
      var urls = [];
      if (x.meta.d1 && x.meta.dir) urls.push('https://' + x.meta.d1 + x.meta.dir + '/' + path);
      urls.push('https://archive.org/download/' + encodeURIComponent(x.id) + '/' + path);
      return { id: x.id, name: (artist ? artist + ' - ' : '') + title, year: String(first(md.date) || first(md.year) || '').slice(0, 4), urls: urls };
    });
  }

  // the first few minutes are plenty to dig through, and arrive much faster than the whole file
  function fetchAudio(urls, sig) {
    var i = 0;
    function attempt(useRange) {
      var u = urls[Math.min(i, urls.length - 1)];
      var opts = { signal: sig };
      if (useRange) opts.headers = { Range: 'bytes=0-3999999' };
      return fetch(u, opts).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
        .then(function (data) { return decode(data); })
        .catch(function (e) {
          if (sig.aborted) throw e;
          if (useRange) return attempt(false);
          if (++i < urls.length) return attempt(true);
          throw e;
        });
    }
    return attempt(true);
  }
  function decode(data) {
    return new Promise(function (ok, bad) {
      var p = audio().decodeAudioData(data, ok, bad);
      if (p && p.then) p.then(ok, bad);
    });
  }

  var inflight = { key: -1, autoplay: false };
  function loadFor(key, fresh, autoplay) {
    if (autoplay === undefined) autoplay = true;
    var h = history[key] || (history[key] = { list: [], at: -1, attempts: 0 });
    if (!fresh && h.at >= 0 && h.list[h.at]) { inflight.key = -1; if (autoplay) install(h.list[h.at], true); return; }
    if (!fresh && inflight.key === key) { inflight.autoplay = inflight.autoplay || autoplay; if (autoplay) { S.loading = true; setHiss(true); say('Tuning in...', 600000); } return; }
    var token = ++loadToken;
    if (abortCtl) abortCtl.abort();
    abortCtl = new AbortController();
    var sig = abortCtl.signal;
    inflight = { key: key, autoplay: autoplay };

    if (autoplay) { S.loading = true; stop(); S.rec = null; setHiss(true); say('Tuning in...', 600000); }
    var tries = 0;
    (function go() {
      pickRecord(key, h.attempts++, sig).then(function (ref) {
        if (token !== loadToken) return;
        say('Pulling ' + ref.name + '...', 600000);
        return fetchAudio(ref.urls, sig).then(function (buffer) {
          if (token !== loadToken) return;
          var rec = analyse(buffer, ref);
          h.list = h.list.slice(0, h.at + 1); h.list.push(rec); h.at = h.list.length - 1;
          if (h.list.length > 6) { h.list.shift(); h.at--; }
          estimateKey(rec);
          var play = inflight.autoplay;
          inflight.key = -1;
          if (play) install(rec, true);
        });
      }).catch(function (e) {
        if (token !== loadToken || sig.aborted) return;
        if (++tries < 4) { go(); return; }
        inflight.key = -1;
        if (!inflight.autoplay) return;
        S.loading = false; setHiss(false);
        say('No signal: the open archive did not answer. Try another station or press next.', 8000);
      });
    })();
  }
  function install(rec, autoplay) {
    S.rec = rec; S.loading = false; S.offset = 0;
    defaultChops();
    say('', 0);
    if (autoplay) play(); else setHiss(false);
    setTimeout(prefetch, 1500);
  }
  // line up the next record on this dial spot in the background, so Next is instant
  var prefetching = false;
  function prefetch() {
    var key = dialKey(tenth(S.freq)), h = history[key];
    if (prefetching || !h || h.at < h.list.length - 1 || inflight.key >= 0) return;
    prefetching = true;
    var ctl = new AbortController();
    pickRecord(key, h.attempts++, ctl.signal).then(function (ref) { return fetchAudio(ref.urls, ctl.signal).then(function (buf) {
      var rec = analyse(buf, ref); estimateKey(rec);
      var hh = history[key]; if (hh) hh.list.push(rec);
    }); }).catch(function () { }).then(function () { prefetching = false; });
  }
  function retune() {
    clearTimeout(settle);
    var key = dialKey(tenth(S.freq));
    settle = setTimeout(function () { if (S.started) loadFor(key, false); }, 350);
  }
  function next() {
    var key = dialKey(tenth(S.freq)), h = history[key];
    if (h && h.at < h.list.length - 1) { h.at++; install(h.list[h.at], true); return; }
    loadFor(key, true);
  }
  function back() {
    var key = dialKey(tenth(S.freq)), h = history[key];
    if (S.rec && position() > 3) { seek(0); return; }
    if (h && h.at > 0) { h.at--; install(h.list[h.at], true); return; }
    flash('NO EARLIER RECORD');
  }

  // ---------- analysis: peaks, tempo, key ----------
  function analyse(buffer, ref) {
    var sr = buffer.sampleRate, n = buffer.length, ch = buffer.numberOfChannels;
    var L = buffer.getChannelData(0), Rr = ch > 1 ? buffer.getChannelData(1) : L;
    var bins = 480, peaks = new Float32Array(bins);
    for (var b = 0; b < bins; b++) {
      var s0 = Math.floor(b * n / bins), s1 = Math.floor((b + 1) * n / bins), m = 0;
      for (var i = s0; i < s1; i += 4) { var v = Math.abs(L[i]) + Math.abs(Rr[i]); if (v > m) m = v; }
      peaks[b] = m * 0.5;
    }
    var rec = { buffer: buffer, sr: sr, name: ref.name, year: ref.year, peaks: peaks, bpm: 0, beat0: 0, key: '' };
    // tempo from the first minute: onset strength autocorrelation, as in the plugin
    var span = Math.min(n, Math.floor(sr * 60)), hop = Math.max(1, Math.round(sr / 200)), rate = sr / hop, frames = Math.floor(span / hop);
    if (frames > rate * 8) {
      var e = new Float32Array(frames);
      for (var f = 0; f < frames; f++) { var acc = 0, base = f * hop; for (var k = 0; k < hop; k += 2) { var x = (L[base + k] + Rr[base + k]) * 0.5; acc += x * x; } e[f] = acc / (hop / 2); }
      for (var pass = 0; pass < 2; pass++) {
        var avg = new Float32Array(frames), run = 0;
        for (f = 0; f < frames; f++) { run += e[f]; if (f >= 8) run -= e[f - 8]; avg[f] = Math.max(0, run) / 8; }
        e = avg;
      }
      var on = new Float32Array(frames), prev = 0, mean = 0;
      for (f = 0; f < frames; f++) { var le = Math.log(1 + 1000 * e[f]); on[f] = Math.max(0, le - prev); prev = le; mean += on[f]; }
      mean /= frames; for (f = 0; f < frames; f++) on[f] -= mean;
      var acf = function (lag) { if (lag <= 0 || lag >= frames) return 0; var s = 0; for (var q = 0; q + lag < frames; q++) s += on[q] * on[q + lag]; return s / (frames - lag); };
      var lagMin = Math.floor(rate * 60 / 180), lagMax = Math.ceil(rate * 60 / 60), best = 0, bestLag = 0;
      for (var lag = lagMin; lag <= lagMax; lag++) {
        var bpm = 60 * rate / lag, w = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 100) / 0.7, 2));
        var sc = (acf(lag) + 0.5 * acf(2 * lag) + 0.25 * acf(3 * lag)) * w;
        if (sc > best) { best = sc; bestLag = lag; }
      }
      if (bestLag > 0 && best > 0) {
        var y0 = acf(bestLag - 1), y1 = acf(bestLag), y2 = acf(bestLag + 1), den = y0 - 2 * y1 + y2;
        var fine = Math.abs(den) > 1e-12 ? Math.max(-0.5, Math.min(0.5, 0.5 * (y0 - y2) / den)) : 0;
        var L2 = bestLag + fine;
        rec.bpm = 60 * rate / L2;
        var bp = -1e30, ph = 0;
        for (var off = 0; off < bestLag; off++) { var s2 = 0; for (var t = off; t < frames; t += L2) s2 += on[Math.floor(t)]; if (s2 > bp) { bp = s2; ph = off; } }
        rec.beat0 = ph / rate;
      }
    }
    return rec;
  }
  // key: chroma from an FFT over the first 40 seconds, matched to major/minor profiles
  function estimateKey(rec) {
    setTimeout(function () {
      try {
        var buf = rec.buffer, sr = buf.sampleRate, L = buf.getChannelData(0), N = 8192, hopK = 8192;
        var span = Math.min(buf.length, Math.floor(sr * 40)), chroma = new Float64Array(12);
        var re = new Float64Array(N), im = new Float64Array(N), win = new Float64Array(N);
        for (var i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
        for (var start = 0; start + N <= span; start += hopK) {
          for (i = 0; i < N; i++) { re[i] = L[start + i] * win[i]; im[i] = 0; }
          fft(re, im);
          for (var k = 1; k < N / 2; k++) {
            var fr = k * sr / N; if (fr < 55 || fr > 2000) continue;
            var mag = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
            var pc = ((Math.round(12 * Math.log2(fr / 440)) + 9) % 12 + 12) % 12;
            chroma[pc] += mag;
          }
        }
        var maj = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
        var min = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
        var names = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
        var corr = function (p, r) { var mx = 0, my = 0, q; for (q = 0; q < 12; q++) { mx += chroma[(q + r) % 12]; my += p[q]; } mx /= 12; my /= 12;
          var sxy = 0, sxx = 0, syy = 0; for (q = 0; q < 12; q++) { var a = chroma[(q + r) % 12] - mx, b = p[q] - my; sxy += a * b; sxx += a * a; syy += b * b; } return sxy / Math.sqrt(sxx * syy + 1e-12); };
        var best = -2, key = '';
        for (var r = 0; r < 12; r++) {
          var a = corr(maj, r), b = corr(min, r);
          if (a > best) { best = a; key = names[r] + ' maj'; }
          if (b > best) { best = b; key = names[r] + ' min'; }
        }
        rec.key = key;
      } catch (e) { }
    }, 30);
  }
  function fft(re, im) {
    var n = re.length, i, j = 0, k, t;
    for (i = 1; i < n; i++) { var bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (var len = 2; len <= n; len <<= 1) {
      var ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (i = 0; i < n; i += len) {
        var cr = 1, ci = 0;
        for (k = 0; k < len / 2; k++) {
          var ar = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, ai = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
          re[i + k + len / 2] = re[i + k] - ar; im[i + k + len / 2] = im[i + k] - ai; re[i + k] += ar; im[i + k] += ai;
          t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
        }
      }
    }
  }

  // ---------- chops ----------
  function chopLen() { var r = S.rec; return r.bpm ? 60 / r.bpm * 4 * S.bars : 2 * S.bars; }
  function defaultChops() {
    var r = S.rec, len = r.buffer.duration, chop = Math.min(chopLen(), len * 0.5), lo = 0.2 * len;
    if (r.bpm) { var beat = 60 / r.bpm; lo = r.beat0 + Math.ceil((0.2 * len - r.beat0) / beat) * beat; if (lo + 8 * chop > len) lo = r.beat0; }
    var step = lo + 8 * chop <= len ? chop : Math.max(0, (len - lo - chop) / 7);
    S.markA = lo / len; S.markB = Math.min(len, lo + 7 * step + chop) / len;
    S.slices = [];
    for (var p = 0; p < 8; p++) { var s = lo + step * p; S.slices.push([s, Math.min(len, s + chop)]); }
  }
  function randomizeChops() {
    var r = S.rec; if (!r) return;
    var len = r.buffer.duration, chop = Math.min(chopLen(), len * 0.5), starts = [];
    if (r.bpm) {
      var beat = 60 / r.bpm;
      [beat * 4, beat].some(function (step) { starts = []; for (var s = r.beat0; s + chop <= len; s += step) starts.push(s); return starts.length >= 16; });
    }
    if (starts.length < 9) { starts = []; for (var i = 0; i < 64; i++) starts.push((len - chop) * i / 63); }
    for (i = starts.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = starts[i]; starts[i] = starts[j]; starts[j] = t; }
    var nx = 0;
    for (var p = 0; p < 8; p++) {
      if (Math.abs(starts[nx % starts.length] - S.slices[p][0]) < 0.01) nx++;
      var st = starts[nx++ % starts.length];
      S.slices[p] = [st, Math.min(len, st + chop)];
    }
    say(r.bpm ? 'Randomized all 8 chops on the beat grid.' : 'Randomized all 8 chops.');
  }
  function chopSelection() {
    var r = S.rec; if (!r) return;
    var len = r.buffer.duration, lo = Math.min(S.markA, S.markB) * len, hi = Math.max(S.markA, S.markB) * len, w = Math.max(hi - lo, 0.16);
    for (var p = 0; p < 8; p++) S.slices[p] = [lo + w * p / 8, Math.min(len, lo + w * (p + 1) / 8)];
    say('Split the marked range into 8 chops.');
  }
  function setBars(b) {
    S.bars = b; if (!S.rec) return;
    var len = S.rec.buffer.duration, c = chopLen();
    for (var p = 0; p < 8; p++) S.slices[p][1] = Math.min(len, S.slices[p][0] + c);
  }

  // ---------- controls ----------
  function setFreq(f, noFuzz) {
    f = Math.max(DIAL_MIN, Math.min(DIAL_MAX, tenth(f)));
    if (f === S.freq) return;
    var before = dialKey(S.freq);
    S.freq = f;
    if (!noFuzz && dialKey(f) !== before) fuzz();
    if (dialKey(f) !== before) { stop(); S.rec = null; S.loading = S.started; if (S.started) setHiss(true); retune(); }
  }
  function setVolume(v) { S.vol = Math.max(0, Math.min(1, v)); if (ac) master.gain.setTargetAtTime(S.vol * S.vol, ac.currentTime, 0.02); }
  function start() {
    if (S.started) return;
    S.started = true;
    audio();
    loadFor(dialKey(tenth(S.freq)), false, true);
  }
  // pointing at the radio starts fetching its record, so the first click plays at once
  canvas.addEventListener('pointerenter', function () {
    if (!ready || S.started) return;
    try { audio(); } catch (e) { return; }
    loadFor(dialKey(tenth(S.freq)), false, false);
  });

  var drag = null;
  function toDesign(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function padAt(p) { for (var i = 0; i < 8; i++) if (inside(padRect(i), p)) return i; return -1; }

  canvas.addEventListener('pointerdown', function (e) {
    if (!ready) return;
    var p = toDesign(e);
    canvas.focus({ preventScroll: true });
    audio();
    var wasStarted = S.started;
    start();
    var i;
    drag = { kind: '', x: e.clientX, y: e.clientY, start: 0, id: e.pointerId };
    if (dist(p, TUNING_C) <= KNOB_R) { drag.kind = 'tune'; drag.start = S.freq; }
    else if (dist(p, VOLUME_C) <= KNOB_R) { drag.kind = 'vol'; drag.start = S.vol; }
    else if (p.y >= 90 && p.y <= 175 && p.x >= SCALE_X - 8 && p.x <= SCALE_X + SCALE_W + 8) { setFreq(DIAL_MIN + (p.x - SCALE_X) / SCALE_W * (DIAL_MAX - DIAL_MIN)); drag.kind = 'dial'; }
    else if ((i = [0, 1, 2, 3, 4, 5, 6, 7].filter(function (k) { return inside(keyRect(k), p); })[0]) !== undefined) {
      drag.kind = 'key'; S.heldKey = i; S.heldSince = performance.now(); S.heldStored = false;
    }
    else if ((i = STATIONS.findIndex(function (s, k) { return inside(rowRect(k), p); })) >= 0) { setFreq(STATIONS[i][0]); S.activeKey = -1; }
    else if (inside(WAVE, p) && S.rec) {
      var x = (p.x - WAVE.x) / WAVE.w;
      if (Math.abs(x - S.markA) * WAVE.w < 7) drag.kind = 'markA';
      else if (Math.abs(x - S.markB) * WAVE.w < 7) drag.kind = 'markB';
      else { seek(x * S.rec.buffer.duration); drag.kind = 'seek'; }
    }
    else if ([0, 1, 2].some(function (k) { if (inside(lengthRect(k), p)) { setBars([1, 2, 4][k]); return true; } return false; })) { }
    else if ((i = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (b) { return inside(buttonRect(b), p); })[0]) !== undefined) { drag.kind = 'button'; S.held = i; }
    else if (inside(timingRect(0), p)) { S.matchTempo = !S.matchTempo; retempo(); say(S.matchTempo ? 'Matching the record to ' + S.tempo + ' BPM, turntable style.' : 'Records play at their own tempo.'); }
    else if (inside(timingRect(1), p)) { drag.kind = 'tempo'; drag.start = S.tempo; }
    else if (inside(timingRect(2), p)) say('Key lock is in the full version: download it below.');
    else if (inside(CHIP, p)) say('Saving and dragging into your DAW are in the full version.');
    else if (inside(CUT, p)) { S.cut = !S.cut; say(S.cut ? 'Cut itself on: pads play while held.' : 'Cut itself off: the whole chop plays out.'); }
    else {
      for (i = 0; i < 8; i++) {
        if (inside(pitchRect(i, 0), p)) { S.pitch[i] = Math.max(-12, S.pitch[i] - 1); return; }
        if (inside(pitchRect(i, 2), p)) { S.pitch[i] = Math.min(12, S.pitch[i] + 1); return; }
        if (inside(pitchRect(i, 1), p)) { S.pitch[i] = 0; return; }
      }
      if ((i = padAt(p)) >= 0) { drag.kind = 'pad'; S.heldPad = i; padOn(i, 1); }
    }
    if (drag.kind && drag.kind !== 'pad' && drag.kind !== 'button' && drag.kind !== 'key') { try { canvas.setPointerCapture(e.pointerId); } catch (x) { } }
    if (drag.kind === 'tune' || drag.kind === 'vol' || drag.kind === 'tempo' || drag.kind === 'markA' || drag.kind === 'markB' || drag.kind === 'dial') e.preventDefault();
    if (!wasStarted) say('Tuning in...', 600000);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag || !drag.kind) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y, sc = W / canvas.getBoundingClientRect().width, p = toDesign(e);
    if (drag.kind === 'tune') { setFreq(drag.start + (dx - dy) * sc * 0.05); S.activeKey = -1; }
    else if (drag.kind === 'vol') setVolume(drag.start + (dx - dy) * sc / 160);
    else if (drag.kind === 'tempo') S.tempo = Math.max(50, Math.min(200, Math.round(drag.start - dy * sc / 4)));
    else if (drag.kind === 'dial') setFreq(DIAL_MIN + (p.x - SCALE_X) / SCALE_W * (DIAL_MAX - DIAL_MIN));
    else if (drag.kind === 'markA' || drag.kind === 'markB') { var v = Math.max(0, Math.min(1, (p.x - WAVE.x) / WAVE.w)); if (drag.kind === 'markA') S.markA = v; else S.markB = v; }
    else if (drag.kind === 'seek' && S.rec) { S.offset = Math.max(0, Math.min(1, (p.x - WAVE.x) / WAVE.w)) * S.rec.buffer.duration; if (S.playing) { play(); } }
  });
  function release(e) {
    if (!drag) return;
    var p = e ? toDesign(e) : { x: -1, y: -1 };
    if (drag.kind === 'pad' && S.heldPad >= 0) { padOff(S.heldPad); S.heldPad = -1; }
    if (drag.kind === 'tempo') retempo();
    if (drag.kind === 'key' && S.heldKey >= 0) {
      if (!S.heldStored) { S.activeKey = S.heldKey; setFreq(S.presets[S.heldKey]); }
      S.heldKey = -1;
    }
    if (drag.kind === 'button' && S.held >= 0) {
      var b = S.held; S.held = -1;
      if (inside(buttonRect(b), p)) {
        if (b === 0) back(); else if (b === 1) { if (S.rec) play(); } else if (b === 2) stop(); else if (b === 3) next();
        else if (b === 4) chopSelection(); else if (b === 5) randomizeChops();
        else say('Saving is in the full version: download it below.');
      }
    }
    drag = null;
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', function () { if (drag && drag.kind !== 'pad') drag = null; });
  canvas.addEventListener('wheel', function (e) {
    var p = toDesign(e), d = e.deltaY < 0 ? 1 : -1, i;
    if (dist(p, TUNING_C) <= KNOB_R || (p.y < 200 && p.x > SCALE_X - 10 && p.x < SCALE_X + SCALE_W + 10)) { start(); setFreq(S.freq + d * 0.1); S.activeKey = -1; }
    else if (dist(p, VOLUME_C) <= KNOB_R) setVolume(S.vol + d * 0.03);
    else if (inside(timingRect(1), p)) { S.tempo = Math.max(50, Math.min(200, S.tempo + d)); retempo(); }
    else if ((i = padAt(p)) >= 0) S.pitch[i] = Math.max(-12, Math.min(12, S.pitch[i] + d));
    else return;
    e.preventDefault();
  }, { passive: false });

  var keyDown = {};
  canvas.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var n = '12345678'.indexOf(e.key);
    if (n >= 0) { if (!keyDown[n]) { keyDown[n] = true; start(); padOn(n, 1); } e.preventDefault(); return; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { start(); setFreq(S.freq + (e.key === 'ArrowRight' ? 0.1 : -0.1)); S.activeKey = -1; e.preventDefault(); }
    else if (e.key === ' ') { start(); if (S.playing) stop(); else play(); e.preventDefault(); }
  });
  canvas.addEventListener('keyup', function (e) { var n = '12345678'.indexOf(e.key); if (n >= 0) { keyDown[n] = false; padOff(n); } });
  canvas.addEventListener('blur', function () { for (var n = 0; n < 8; n++) if (keyDown[n]) { keyDown[n] = false; padOff(n); } });

  // ---------- drawing ----------
  function text(t, r, align, font, colour) {
    ctx.font = font; ctx.fillStyle = colour; ctx.textBaseline = 'middle';
    var x = align === 'right' ? r.x + r.w : align === 'center' ? r.x + r.w / 2 : r.x;
    ctx.textAlign = align || 'left';
    ctx.fillText(t, x, r.y + r.h / 2, r.w > 0 ? r.w : undefined);
  }
  function glow(t, r, align, colour) {
    ctx.save(); ctx.globalAlpha = 0.22;
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { text(t, R(r.x + d[0], r.y + d[1], r.w, r.h), align, ctx.font, colour); });
    ctx.restore(); text(t, r, align, ctx.font, colour);
  }
  function fill(r, c) { ctx.fillStyle = c; ctx.fillRect(r.x, r.y, r.w, r.h); }
  function bevel(r, sunken, t) {
    t = t || 2;
    fill(R(r.x, r.y, r.w, t), sunken ? '#555' : '#fff'); fill(R(r.x, r.y, t, r.h), sunken ? '#555' : '#fff');
    fill(R(r.x, r.y + r.h - t, r.w, t), sunken ? '#fff' : '#555'); fill(R(r.x + r.w - t, r.y, t, r.h), sunken ? '#fff' : '#555');
  }
  function fromDown(r) { var s = img.down.width / W; ctx.drawImage(img.down, r.x * s, r.y * s, r.w * s, r.h * s, r.x, r.y, r.w, r.h); }
  function knob(sheet, v, box) {
    var i = Math.max(0, Math.min(63, Math.round(v * 63))), fw = sheet.width / 8, fh = sheet.height / 8;
    ctx.drawImage(sheet, (i % 8) * fw, Math.floor(i / 8) * fh, fw, fh, box.x, box.y, box.w, box.h);
  }
  function timeText(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

  function drawDigits(freq) {
    var segs = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
    var dx = [722, 757, 792, 836], y = 80, w = 27, h = 50, t = 5.2, gap = 1.2, hm = h / 2, shear = 0.12, base = y + h;
    var tenths = Math.round(freq * 10), dg = [Math.floor(tenths / 1000), Math.floor(tenths / 100) % 10, Math.floor(tenths / 10) % 10, tenths % 10];
    ctx.beginPath();
    function quad(x0, y0, x1, y1) {
      var px = function (x, yy) { return [x + (base - yy) * shear, yy]; };
      var a = px(x0, y0), b = px(x1, y0), c = px(x1, y1), d = px(x0, y1);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
    }
    for (var d = 0; d < 4; d++) {
      if (d === 0 && dg[0] === 0) continue;
      var x = dx[d], sgs = segs[dg[d]];
      for (var k = 0; k < sgs.length; k++) {
        switch (sgs[k]) {
          case 'a': quad(x + t + gap, y, x + w - t - gap, y + t); break;
          case 'g': quad(x + t + gap, y + hm - t / 2, x + w - t - gap, y + hm + t / 2); break;
          case 'd': quad(x + t + gap, y + h - t, x + w - t - gap, y + h); break;
          case 'f': quad(x, y + gap, x + t, y + hm - gap); break;
          case 'b': quad(x + w - t, y + gap, x + w, y + hm - gap); break;
          case 'e': quad(x, y + hm + gap, x + t, y + h - gap); break;
          case 'c': quad(x + w - t, y + hm + gap, x + w, y + h - gap); break;
        }
      }
    }
    quad(825, y + 44, 830.5, y + 50);
    ctx.strokeStyle = 'rgba(93,255,201,0.16)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = C.teal; ctx.fill();
  }

  function drawReceiver(now) {
    var freq = tenth(S.freq), st = stationAt(freq);
    ctx.drawImage(img.up, 0, 0, W, RECEIVER_H);
    var holds = function (k) { return k >= 0 && Math.abs(S.presets[k] - freq) < 0.05; };
    var lit = -1;
    if (S.heldKey >= 0) lit = S.heldKey; else if (holds(S.activeKey)) lit = S.activeKey; else for (var i = 0; i < 8 && lit < 0; i++) if (holds(i)) lit = i;
    if (lit >= 0) fromDown(keyRect(lit));
    if (S.playing) fromDown(R(900, 24, 24, 24));
    if (S.sounding.some(Boolean)) fromDown(R(989, 24, 24, 24));
    knob(img.tune, (freq - DIAL_MIN) / (DIAL_MAX - DIAL_MIN), TUNING_BOX);
    knob(img.vol, S.vol, VOLUME_BOX);

    ctx.font = face(19);
    var title = now < S.flashUntil ? S.flash : st >= 0 ? STATIONS[st][1] : freq.toFixed(1) + ' MHz';
    glow(title, R(SCALE_X, 73, SCALE_W, 22), 'left', C.amber);
    var nx = SCALE_X + (freq - DIAL_MIN) / (DIAL_MAX - DIAL_MIN) * SCALE_W;
    fill(R(nx - 4, 97, 8, 70), 'rgba(255,74,34,0.18)'); fill(R(nx - 2.2, 97.5, 4.4, 69), 'rgba(255,74,34,0.45)'); fill(R(nx - 1.1, 98, 2.2, 68), '#ff7a5a');
    ctx.font = face(10.5);
    glow(!S.started ? 'CLICK TO TUNE IN' : S.loading ? 'TUNING' : S.playing ? 'ON AIR' : 'STOPPED', R(SCALE_X, 169, 160, 14), 'left', C.amberDim);
    glow(st >= 0 ? STATIONS[st][2] : 'LOOSE RECORD', R(SCALE_X + SCALE_W - 220, 169, 220, 14), 'right', C.amberDim);
    drawDigits(freq);
    ctx.font = face(8.5); glow('STEREO', R(876, 82, 60, 12), 'left', C.teal);
    var rec = S.loading ? null : S.rec, tr = tempoRatio();
    var keyName = rec && rec.key ? shiftKey(rec.key, S.matchTempo ? Math.round(12 * Math.log2(tr)) : 0).toUpperCase() : '--';
    ctx.font = face(11);
    glow('KEY  ' + keyName, R(722, 145, 110, 14), 'left', C.teal);
    glow('BPM  ' + (rec && rec.bpm ? Math.round(rec.bpm * tr) : '--'), R(722, 165, 110, 14), 'left', C.teal);
    glow('VOL  ' + Math.round(S.vol * 10), R(826, 165, 90, 14), 'right', C.teal);
  }
  function shiftKey(k, semis) {
    var names = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], tonic = k.split(' ')[0], i = names.indexOf(tonic);
    return i < 0 ? k : names[((i + semis) % 12 + 12) % 12] + k.slice(tonic.length);
  }

  function drawMiddle(now) {
    var freq = tenth(S.freq), st = stationAt(freq), rec = S.loading ? null : S.rec;
    fill(R(0, RECEIVER_H, W, PADS_Y - RECEIVER_H), C.grey);
    // directory
    fill(DIRECTORY, '#fff'); bevel(DIRECTORY, false);
    fill(R(DIRECTORY.x + 2, 284, DIRECTORY.w - 4, 22), C.navy);
    text(':: STATION DIRECTORY ::', R(24, 284, 300, 22), 'left', web(12.5, true), '#fff');
    text('24 stations, and a song at every spot between them', R(250, 284, 336, 22), 'right', web(11), '#fff');
    fill(R(DIRECTORY.x + 2, 306, DIRECTORY.w - 4, 20), C.webTeal);
    for (var col = 0; col < 2; col++) {
      var cx = DIRECTORY.x + 2 + col * 288;
      text('STATION', R(cx + 30, 306, 150, 20), 'left', web(10.5, true), '#fff');
      text('PLAYS', R(cx + 180, 306, 100, 20), 'right', web(10.5, true), '#fff');
    }
    for (var i = 0; i < STATIONS.length; i++) {
      var r = rowRect(i);
      fill(r, i === st ? '#ffe9a8' : ((i % 12) % 2 ? '#f1f1f1' : '#fff'));
      fill(R(r.x, r.y + r.h - 1, r.w, 1), '#e4e4e4');
      var onKeys = '';
      for (var k = 0; k < 8; k++) if (Math.abs(S.presets[k] - STATIONS[i][0]) < 0.05) onKeys += (k + 1);
      text(onKeys, R(r.x + 4, r.y, 26, r.h), 'center', web(9.5, true), '#8a4b00');
      ctx.font = web(14.5, false, "'Times New Roman', Times, serif");
      text(STATIONS[i][1], R(r.x + 30, r.y, 168, r.h), 'left', ctx.font, '#0000cc');
      var tw = Math.min(168, ctx.measureText(STATIONS[i][1]).width);
      fill(R(r.x + 30, r.y + r.h / 2 + 8, tw, 1), '#0000cc');
      text(STATIONS[i][2], R(r.x + 190, r.y, 82, r.h), 'right', web(9.5, true), '#000');
      var ready = history[i] && history[i].list.length > 0;
      fill(R(r.x + 276, r.y + r.h / 2 - 3, 6, 6), ready ? '#18a418' : '#d0d0d0');
    }
    fill(R(DIRECTORY.x + 289.5, 306, 1, 332), '#c8c8c8');
    ctx.font = web(10.5); ctx.fillStyle = '#333'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    wrap('Click a station to tune in. Drag the TUNING knob (or use the arrow keys) to find the records between stations. Hold a preset key to store wherever the dial is.', 24, 646, 560, 14);

    // now playing
    fill(NOW, '#000'); bevel(NOW, true);
    var line = function (n) { return R(616, 288 + n * 18, 480, 18); };
    text(S.loading ? '*** TUNING IN... ***' : S.playing ? '*** NOW PLAYING ***' : S.started ? '*** STOPPED ***' : '*** CLICK TO TUNE IN ***', line(0), 'left', web(13.5, true, "'Courier New', Courier, monospace"), '#ffcc00');
    var mono = web(13.5, false, "'Courier New', Courier, monospace");
    text(st >= 0 ? STATIONS[st][1] + '  [' + STATIONS[st][2] + ']' : freq.toFixed(1) + ' MHz  [loose record]', line(1), 'left', mono, '#33ff66');
    text(rec ? rec.name + (rec.year ? ' (' + rec.year + ')' : '') : '...', line(2), 'left', mono, '#fff');
    if (rec) text('Key: ' + (rec.key ? 'est. ' + rec.key : '--') + ' | Tempo: ' + (rec.bpm ? 'est. ' + Math.round(rec.bpm) + ' BPM' : '--') +
                  (S.matchTempo && rec.bpm ? ' > ' + Math.round(rec.bpm * tempoRatio()) : '') + ' | ' + timeText(rec.buffer.duration), line(3), 'left', mono, '#33ff66');

    // sampler
    fill(SAMPLER, '#1a120b'); bevel(SAMPLER, true);
    text('WAVEFORM', R(616, 382, 200, 16), 'left', web(10.5, true), C.label);
    text('CHOP LENGTH', R(790, 380, 110, 19), 'right', web(10.5, true), C.label);
    [1, 2, 4].forEach(function (b, n) {
      var lr = lengthRect(n), on = S.bars === b;
      fill(lr, on ? '#f3a630' : C.grey); bevel(lr, on, 1.5);
      text(['1 BAR', '2 BARS', '4 BARS'][n], lr, 'center', web(9.5, true), '#000');
    });
    drawWave(rec);
    for (var b = 0; b < 10; b++) {
      var lit = (b === 1 && S.playing) || (b === 2 && !S.playing && !S.loading && S.started) || b === 8;
      var dis = b === 6 || b === 7 || b === 9;
      var br = buttonRect(b), down = S.held === b;
      fill(br, dis ? '#9a948c' : lit ? '#f3a630' : C.grey); bevel(br, down || lit);
      if (b <= 3) transportIcon(br, b, down);
      else text(LABELS[b], R(br.x + (down ? 1 : 0), br.y + (down ? 1 : 0), br.w, br.h), 'center', web(11.5, b === 6 || b === 7), dis ? '#4a4540' : '#000');
    }
    text('SAVE', R(616, 592, 44, 32), 'left', web(10.5, true), C.label);
    fill(CHIP, '#3a3027'); bevel(CHIP, false, 1.5);
    text('saving is in the full version', CHIP, 'center', web(10.5, true), '#8a7a66');
    text('TIMING', R(616, 632, 44, 26), 'left', web(10.5, true), C.label);
    var t0 = timingRect(0); fill(t0, S.matchTempo ? '#f3a630' : C.grey); bevel(t0, S.matchTempo); text('Match tempo', t0, 'center', web(11.5), '#000');
    var t2 = timingRect(2); fill(t2, '#9a948c'); bevel(t2, false); text('Key lock', t2, 'center', web(11.5), '#4a4540');
    var t1 = timingRect(1); fill(t1, '#0b0f0d'); bevel(t1, true, 1.5);
    ctx.font = face(11.5); text('TEMPO ' + S.tempo, R(t1.x + 6, t1.y, t1.w - 12, t1.h), 'left', ctx.font, C.teal);
    ctx.fillStyle = 'rgba(93,255,201,0.55)'; var ax = t1.x + t1.w - 12, cy = t1.y + t1.h / 2;
    ctx.beginPath(); ctx.moveTo(ax - 4, cy - 2); ctx.lineTo(ax + 4, cy - 2); ctx.lineTo(ax, cy - 7); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(ax - 4, cy + 2); ctx.lineTo(ax + 4, cy + 2); ctx.lineTo(ax, cy + 7); ctx.closePath(); ctx.fill();
    text(S.matchTempo ? (rec && rec.bpm ? Math.round(rec.bpm) + ' > ' + Math.round(rec.bpm * tempoRatio()) + ' BPM' : 'waiting for a record') : 'own tempo',
         timingRect(3), 'right', web(10), C.cream);
    var note = now < S.messageUntil && S.message ? S.message : 'Demo: records stream live from the open archive. Pads: click, or keys 1 to 8.';
    ctx.font = web(10.5); ctx.fillStyle = C.cream; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    wrap(note, STATUS.x, STATUS.y, STATUS.w, 14, 2);
  }
  function wrap(t, x, y, w, lh, maxLines) {
    var words = t.split(' '), line = '', n = 0;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > w && line) { ctx.fillText(line, x, y); y += lh; line = words[i]; if (maxLines && ++n >= maxLines) return; }
      else line = test;
    }
    if (line) ctx.fillText(line, x, y);
  }
  function transportIcon(r, b, down) {
    var cx = r.x + r.w / 2 + (down ? 1 : 0), cy = r.y + r.h / 2 + (down ? 1 : 0), h = 8;
    ctx.fillStyle = '#000'; ctx.beginPath();
    var tri = function (x, right) { if (right) { ctx.moveTo(x, cy - h); ctx.lineTo(x, cy + h); ctx.lineTo(x + 13, cy); } else { ctx.moveTo(x + 13, cy - h); ctx.lineTo(x + 13, cy + h); ctx.lineTo(x, cy); } ctx.closePath(); };
    if (b === 0) { ctx.rect(cx - 16, cy - h, 3.5, h * 2); tri(cx - 12, false); tri(cx + 1, false); }
    else if (b === 1) { ctx.moveTo(cx - 7, cy - h - 1); ctx.lineTo(cx - 7, cy + h + 1); ctx.lineTo(cx + 10, cy); ctx.closePath(); }
    else if (b === 2) ctx.rect(cx - h, cy - h, h * 2, h * 2);
    else { tri(cx - 14, true); tri(cx - 1, true); ctx.rect(cx + 12.5, cy - h, 3.5, h * 2); }
    ctx.fill();
  }
  function drawWave(rec) {
    fill(WAVE, '#0c0704');
    if (!rec) { text(S.loading ? 'tuning in...' : S.started ? 'no record on the platter' : 'click the radio to tune in', WAVE, 'center', web(11), C.cream); return; }
    var lo = Math.min(S.markA, S.markB), hi = Math.max(S.markA, S.markB), x0 = WAVE.x, w = WAVE.w, mid = WAVE.y + WAVE.h / 2, half = WAVE.h * 0.46, len = rec.buffer.duration;
    fill(R(x0 + lo * w, WAVE.y, (hi - lo) * w, WAVE.h), 'rgba(255,176,48,0.16)');
    var peak = 0.0001, pk = rec.peaks, i;
    for (i = 0; i < pk.length; i++) if (pk[i] > peak) peak = pk[i];
    ctx.fillStyle = C.waveTeal;
    for (i = 0; i < pk.length; i++) { var hh = Math.max(0.5, pk[i] / peak * half); ctx.fillRect(x0 + i * w / pk.length, mid - hh, w / pk.length + 0.15, hh * 2); }
    ctx.font = web(8, true);
    for (var p = 0; p < 8; p++) {
      var sl = S.slices[p]; if (!sl) continue;
      var sx = x0 + sl[0] / len * w, sw = Math.max(2, (sl[1] - sl[0]) / len * w), on = S.sounding[p];
      fill(R(sx, WAVE.y + 11, sw, WAVE.h - 11), on ? 'rgba(255,241,168,0.30)' : 'rgba(255,241,168,0.10)');
      fill(R(sx, WAVE.y + 11, 1.2, WAVE.h - 11), '#fff1a8');
      fill(R(sx, WAVE.y + WAVE.h - 2, sw, 2), '#fff1a8');
      var fl = R(sx, WAVE.y + 11 + (p % 2) * 10, 9, 9.5);
      fill(fl, '#fff1a8'); text(String(p + 1), fl, 'center', ctx.font, '#000');
    }
    [S.markA, S.markB].forEach(function (m) {
      var mx = x0 + m * w;
      fill(R(mx - 1.3, WAVE.y, 2.6, WAVE.h), C.marker);
      ctx.fillStyle = C.marker; ctx.beginPath(); ctx.moveTo(mx - 6, WAVE.y); ctx.lineTo(mx + 6, WAVE.y); ctx.lineTo(mx, WAVE.y + 9); ctx.closePath(); ctx.fill();
    });
    fill(R(x0 + position() / len * w - 0.75, WAVE.y, 1.5, WAVE.h), 'rgba(255,255,255,0.9)');
  }

  function drawPads() {
    var g = ctx.createLinearGradient(0, PADS_Y, 0, H); g.addColorStop(0, '#e2e3e1'); g.addColorStop(1, '#b2b4b2');
    ctx.fillStyle = g; ctx.fillRect(0, PADS_Y, W, H - PADS_Y);
    fill(R(0, PADS_Y, W, 3), '#6c6e6c');
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (var y = PADS_Y + 4; y < H; y += 2) ctx.fillRect(0, y, W, 1);
    ctx.font = face(10); text('SAMPLE PADS', R(26, 720, 300, 16), 'left', ctx.font, '#2c2d2b');
    text('CLICK, OR KEYS 1 - 8', R(142, 720, 260, 16), 'left', face(9, false), 'rgba(44,45,43,0.65)');
    text('MIDI 36 - 43', R(794, 720, 300, 16), 'right', face(10), '#2c2d2b');
    roundRect(CUT, 4, '#2a2a28', '#8a8c8a');
    var lamp = R(CUT.x + 9, CUT.y + CUT.h / 2 - 4, 8, 8);
    if (S.cut) { ctx.fillStyle = 'rgba(255,154,0,0.33)'; ctx.beginPath(); ctx.arc(lamp.x + 4, lamp.y + 4, 7, 0, 7); ctx.fill(); }
    ctx.fillStyle = S.cut ? '#ffb030' : '#5c3a12'; ctx.beginPath(); ctx.arc(lamp.x + 4, lamp.y + 4, 4, 0, 7); ctx.fill();
    text(S.cut ? 'CUT ITSELF  ON' : 'CUT ITSELF  OFF', R(CUT.x + 24, CUT.y, CUT.w - 24, CUT.h), 'left', face(10), '#e9e9e6');

    var rec = S.loading ? null : S.rec;
    var sig = rec ? rec.name + S.slices.map(function (s) { return s[0].toFixed(3) + s[1].toFixed(3); }).join() : '';
    if (sig !== S.padPeaksFor) {
      S.padPeaksFor = sig; S.padPeaks = [];
      if (rec) for (var p = 0; p < 8; p++) {
        var L = rec.buffer.getChannelData(0), sr = rec.sr, s0 = Math.floor(S.slices[p][0] * sr), s1 = Math.floor(S.slices[p][1] * sr), cols = [];
        for (var c = 0; c < 28; c++) { var a = s0 + Math.floor((s1 - s0) * c / 28), b2 = s0 + Math.floor((s1 - s0) * (c + 1) / 28), m = 0; for (var q = a; q < b2; q += 3) { var v = Math.abs(L[q]); if (v > m) m = v; } cols.push(m); }
        S.padPeaks.push(cols);
      }
    }
    var recordPeak = 0.0001; if (rec) for (var j = 0; j < rec.peaks.length; j++) recordPeak = Math.max(recordPeak, rec.peaks[j]);
    for (p = 0; p < 8; p++) {
      var r = padRect(p), on = S.sounding[p];
      roundRect(R(r.x, r.y + 3, r.w, r.h), 6, 'rgba(0,0,0,0.35)');
      roundRect(r, 6, on ? '#6a4520' : '#241a12', '#5a4634');
      text(String(p + 1), R(r.x + 9, r.y + 7, r.w - 18, 16), 'left', face(14), '#ffb347');
      text('N' + (36 + p), R(r.x + 9, r.y + 7, r.w - 18, 16), 'right', face(9.5), '#d9c4a0');
      if (rec && S.padPeaks[p]) {
        var cell = 3.75, rows = 8, gw = cell * 28, gx = r.x + r.w / 2 - gw / 2, midY = r.y + 34 + rows * cell;
        var pp = Math.max.apply(null, S.padPeaks[p]), scale = Math.max(pp, recordPeak * 0.2);
        ctx.fillStyle = '#3a2a1c'; for (c = 0; c < 28; c++) ctx.fillRect(gx + c * cell, midY - cell / 2 + 0.4, cell - 0.8, cell - 0.8);
        ctx.fillStyle = on ? '#ffb347' : C.waveTeal;
        for (c = 0; c < 28; c++) { var nn = Math.max(0, Math.min(rows, Math.round(S.padPeaks[p][c] / scale * rows))); for (var k = -nn; k <= nn; k++) ctx.fillRect(gx + c * cell, midY + k * cell - cell / 2 + 0.4, cell - 0.8, cell - 0.8); }
        var speed = tempoRatio() * Math.pow(2, S.pitch[p] / 12);
        text(((S.slices[p][1] - S.slices[p][0]) / speed).toFixed(2) + ' s', R(r.x + 9, r.y + r.h - 20, 60, 14), 'left', web(9), '#d9c4a0');
      }
      [0, 2].forEach(function (part) {
        var b = pitchRect(p, part);
        roundRect(b, 2.5, '#3a2a1c', '#6a5440');
        fill(R(b.x + b.w / 2 - 3.5, b.y + b.h / 2 - 0.75, 7, 1.5), '#d9c4a0');
        if (part === 2) fill(R(b.x + b.w / 2 - 0.75, b.y + b.h / 2 - 3.5, 1.5, 7), '#d9c4a0');
      });
      text((S.pitch[p] > 0 ? '+' : '') + S.pitch[p], pitchRect(p, 1), 'center', face(10), S.pitch[p] ? '#ffb347' : '#8a7a66');
    }
  }
  function roundRect(r, rad, fillC, strokeC) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(r.x, r.y, r.w, r.h, rad); else ctx.rect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = fillC; ctx.fill();
    if (strokeC) { ctx.strokeStyle = strokeC; ctx.lineWidth = 1; ctx.stroke(); }
  }

  var visible = true, lastDraw = 0;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(host);
  function draw() {
    var cw = canvas.clientWidth || 1, dpr = Math.min(2, window.devicePixelRatio || 1);
    var bw = Math.round(cw * dpr), bh = Math.round(bw * H / W);
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    ctx.setTransform(bw / W, 0, 0, bh / H, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    var now = performance.now();
    drawReceiver(now); drawMiddle(now); drawPads();
  }
  function loop(t) {
    requestAnimationFrame(loop);
    if (!ready || !visible) return;
    if (S.heldKey >= 0 && !S.heldStored && t - S.heldSince > 650) {
      S.presets[S.heldKey] = tenth(S.freq); S.heldStored = true; S.activeKey = S.heldKey; savePresets();
      flash('STORED ' + tenth(S.freq).toFixed(1) + ' ON ' + (S.heldKey + 1));
    }
    if (t - lastDraw < 33) return;
    lastDraw = t;
    draw();
  }
  requestAnimationFrame(loop);
  // stop everything if the visitor leaves the tab
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stop(); for (var n = 0; n < 8; n++) padOff(n, true); setHiss(false); } });
})();
