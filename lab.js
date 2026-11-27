// ---------- the sliders ----------
var ROOM_CONTROLS = [
  { id: "cryLevel", label: "Cry loudness (how loud the loud part of a cry reads)", min: 50, max: 500, step: 10, value: 300 },
  { id: "roomNoise", label: "Quiet-room noise", min: 0, max: 60, step: 1, value: 20 },
  { id: "nCries", label: "Number of real cries", min: 0, max: 8, step: 1, value: 3 },
  { id: "noises", label: "Everyday noises per hour", min: 0, max: 120, step: 5, value: 30 },
  { id: "minutes", label: "Minutes to simulate", min: 2, max: 20, step: 1, value: 10 },
  { id: "seed", label: "Random seed (same number = same room)", min: 1, max: 50, step: 1, value: 1 }
];
var CRADLE_CONTROLS = [
  { id: "thToday", label: "Today's cradle: threshold (NOISE_THRESHOLD)", min: 20, max: 600, step: 10, value: 200 },
  { id: "confirmS", label: "Noise needed to start, seconds (CRY_CONFIRM_MS)", min: 0.5, max: 6, step: 0.1, value: 1.5 },
  { id: "thSens", label: "More sensitive threshold", min: 20, max: 400, step: 10, value: 100 },
  { id: "motor", label: "Cradle's own motor noise while rocking", min: 0, max: 300, step: 10, value: 150 },
  { id: "calmS", label: "Quiet needed before a plain cradle stops (seconds)", min: 5, max: 60, step: 5, value: 30 },
  { id: "burstS", label: "Listen-pause: rock for (seconds)", min: 3, max: 30, step: 1, value: 10 },
  { id: "settleS", label: "Listen-pause: wait until still (seconds)", min: 1, max: 10, step: 1, value: 3 },
  { id: "listenS", label: "Listen-pause: listen for (seconds)", min: 1, max: 10, step: 1, value: 4 }
];
var ALL_CONTROLS = ROOM_CONTROLS.concat(CRADLE_CONTROLS);

var WINDOW_S = 0.05;     // one reading = 50 ms, like the ESP32
var GAP_S = 1.0, ADD = 3, SUB = 1, START_PTS = 40, RESUME_PTS = 40;
var NAMES = ["Today's cradle", "Sensitive plain", "Listen-pause"];
var CRY_P90 = 1;
var timelineChart = null, histChart = null, rockChart = null, scoreChart = null;

// The loud part (90th percent) of real cries is set to the "cry loudness".
function prepareClips() {
  var all = [];
  CLIPS.cry.forEach(function (row) { row.forEach(function (v) { all.push(v); }); });
  all.sort(function (a, b) { return a - b; });
  CRY_P90 = all[Math.min(all.length - 1, Math.ceil(0.9 * all.length) - 1)] || 1;
}

// ---------- build the pretend room from real clips ----------
function makeRoom(minutes, nCries, noisesPerHour, seed, cryLevel, roomNoise) {
  var rand = mulberry32(seed * 7919 + 13);
  var gain = cryLevel / CRY_P90;
  var n = Math.round(minutes * 60 / WINDOW_S);
  var level = new Float64Array(n);
  var isCry = new Uint8Array(n);
  var i, j, k;
  for (i = 0; i < n; i++) level[i] = roomNoise * rand();

  var nNoises = Math.round(noisesPerHour * minutes / 60);
  for (k = 0; k < nNoises; k++) {
    var clip = CLIPS.noise[Math.floor(rand() * CLIPS.noise.length)];
    var a = Math.floor(rand() * Math.max(1, n - clip.length));
    for (j = 0; j < clip.length && a + j < n; j++) level[a + j] += clip[j] * gain;
  }

  var episodes = [];
  for (k = 0; k < nCries; k++) {
    var pieces = 3 + Math.floor(rand() * 6);
    var episode = [];
    for (var p = 0; p < pieces; p++) {
      var cl = CLIPS.cry[Math.floor(rand() * CLIPS.cry.length)];
      for (j = 0; j < cl.length; j++) episode.push(cl[j] * gain);
    }
    var s = Math.floor(rand() * Math.max(1, n - episode.length));
    for (j = 0; j < episode.length && s + j < n; j++) {
      level[s + j] += episode[j];
      isCry[s + j] = 1;
    }
    episodes.push({ start: s * WINDOW_S, len: Math.min(episode.length, n - s) * WINDOW_S });
  }
  episodes.sort(function (x, y) { return x.start - y.start; });
  return { level: level, isCry: isCry, episodes: episodes, gain: gain };
}

// ---------- numbers for charts and tables ----------
function seriesFor(room) {
  var blocks = Math.floor(room.level.length / 20);
  var line = [], shade = [], maxv = 1;
  for (var b = 0; b < blocks; b++) {
    var mx = 0, cry = 0;
    for (var i = b * 20; i < b * 20 + 20; i++) {
      if (room.level[i] > mx) mx = room.level[i];
      if (room.isCry[i]) cry = 1;
    }
    line.push({ x: b, y: Math.round(mx) });
    shade.push({ x: b, y: cry });
    if (mx > maxv) maxv = mx;
  }
  shade.forEach(function (pt) { pt.y = pt.y * maxv; });
  return { line: line, shade: shade };
}

function makeHistogram(room) {
  var maxv = 0, i;
  for (i = 0; i < room.level.length; i++) if (room.level[i] > maxv) maxv = room.level[i];
  var width = Math.max(20, Math.ceil(maxv / 40 / 10) * 10);
  var nb = Math.floor(maxv / width) + 1;
  var a = new Array(nb).fill(0), b = new Array(nb).fill(0), na = 0, nc = 0;
  for (i = 0; i < room.level.length; i++) {
    var k = Math.floor(room.level[i] / width);
    if (room.isCry[i]) { b[k]++; nc++; } else { a[k]++; na++; }
  }
  var labels = [];
  for (var m = 0; m < nb; m++) labels.push(m * width);
  return {
    labels: labels,
    noCry: a.map(function (x) { return na ? Math.round(x / na * 1000) / 10 : 0; }),
    cry: b.map(function (x) { return nc ? Math.round(x / nc * 1000) / 10 : 0; })
  };
}

// one row of the "when each cradle rocked" chart: 0 or 1 for every second
function rowSeries(arr, y0) {
  var blocks = Math.floor(arr.length / 20), out = [];
  for (var b = 0; b < blocks; b++) {
    var on = 0;
    for (var i = b * 20; i < b * 20 + 20; i++) {
      if (arr[i]) { on = 1; break; }
    }
    out.push({ x: b, y: y0 + on });
  }
  return out;
}

function rowDataset(label, color, fillColor, y0) {
  return {
    label: label, data: [], borderColor: color, borderWidth: 1.5,
    pointRadius: 0, stepped: true,
    fill: { target: { value: y0 }, above: fillColor }
  };
}

function quant(sorted, p) {
  if (sorted.length === 0) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

function fmtNum(x) { return isNaN(x) ? "n/a" : String(Math.round(x * 10) / 10); }

function labTile(label, value, sub, cls) {
  return '<div class="tile ' + (cls || "") + '"><div class="k">' + label +
         '</div><div class="v">' + value + '</div><div class="s">' + sub + "</div></div>";
}

// ---------- redraw everything ----------
function update() {
  var v = {};
  ALL_CONTROLS.forEach(function (c) {
    var box = document.getElementById(c.id);
    v[c.id] = Number(box.value);
    document.getElementById(c.id + "Val").textContent = box.value;
  });
  var room = makeRoom(v.minutes, v.nCries, v.noises, v.seed, v.cryLevel, v.roomNoise);

  // ----- the three cradles hear the same room -----
  var today = plainBrain(room.level, v.thToday, v.confirmS, GAP_S, v.calmS, v.motor, v.seed);
  var sens = plainBrain(room.level, v.thSens, v.confirmS, GAP_S, v.calmS, v.motor, v.seed);
  var lp = listenBrain(room.level, v.thSens, ADD, SUB, START_PTS, RESUME_PTS, v.burstS, v.settleS, v.listenS);
  var brains = [today, sens, lp];
  var res = brains.map(function (b) {
    return scoreBrain(b.rocking, room.isCry, b.starts, v.minutes);
  });

  var cls = ["c1", "c2", "c3"], tilesHtml = "";
  res.forEach(function (r, i) {
    var startText = isNaN(r.delay) ? "start time n/a" : "starts in " + fmtNum(r.delay) + " s";
    tilesHtml += labTile(NAMES[i] + ": rocking when calm", fmtNum(r.wastedPct) + " %",
      "missed " + fmtNum(r.missedPct) + " % of cries · " + fmtNum(r.falsePerHour) +
      " false starts per hour · " + startText, cls[i]);
  });
  document.getElementById("cradleTiles").innerHTML = tilesHtml;

  var words = "<b>In plain words:</b> today's cradle misses <b>" + Math.round(res[0].missedPct) +
    "%</b> of cries and rocks <b>" + Math.round(res[0].wastedPct) + "%</b> of the calm time. " +
    "The more sensitive plain cradle misses <b>" + Math.round(res[1].missedPct) + "%</b> but rocks <b>" +
    Math.round(res[1].wastedPct) + "%</b> of the calm time, because it hears its own motor. " +
    "Listen-pause misses <b>" + Math.round(res[2].missedPct) + "%</b> and rocks <b>" +
    Math.round(res[2].wastedPct) + "%</b> of the calm time.";
  if (v.nCries === 0) words += " (There are no real cries in this room, so every cradle misses 0%.)";
  document.getElementById("plainWords").innerHTML = words;

  rockChart.data.datasets[0].data = rowSeries(room.isCry, 3.9);
  rockChart.data.datasets[1].data = rowSeries(today.rocking, 2.6);
  rockChart.data.datasets[2].data = rowSeries(sens.rocking, 1.3);
  rockChart.data.datasets[3].data = rowSeries(lp.rocking, 0);
  rockChart.update();

  var rows = [];
  brains.forEach(function (b, i) {
    rows = rows.concat(sessionsOf(b.rocking, room.isCry, NAMES[i]));
  });
  var sessionHtml = "";
  rows.slice(0, 60).forEach(function (r) {
    sessionHtml += "<tr><td>" + r.setup + "</td><td>" + Math.round(r.start) + "</td><td>" +
                   Math.round(r.len) + "</td><td>" + (r.cry ? "Yes" : "No") + "</td></tr>";
  });
  if (rows.length > 60) sessionHtml += '<tr><td colspan="4">… and ' + (rows.length - 60) + " more</td></tr>";
  document.getElementById("sessions").innerHTML =
    sessionHtml || '<tr><td colspan="4">No cradle rocked in this room.</td></tr>';

  scoreChart.data.datasets[0].data = res.map(function (r) { return Math.round(r.wastedPct * 10) / 10; });
  scoreChart.data.datasets[1].data = res.map(function (r) { return Math.round(r.missedPct * 10) / 10; });
  scoreChart.update();

  var scoreHtml = "";
  res.forEach(function (r, i) {
    scoreHtml += "<tr><td>" + NAMES[i] + "</td><td>" + fmtNum(r.falsePerHour) + "</td><td>" +
                 fmtNum(r.missedPct) + "</td><td>" + fmtNum(r.delay) + "</td><td>" +
                 fmtNum(r.wastedPct) + "</td></tr>";
  });
  document.getElementById("scoreBody").innerHTML = scoreHtml;

  // ----- the room itself -----
  var calm = [], crying = [], loudest = 0, cryCount = 0, i;
  for (i = 0; i < room.level.length; i++) {
    if (room.level[i] > loudest) loudest = room.level[i];
    if (room.isCry[i]) { crying.push(room.level[i]); cryCount++; }
    else calm.push(room.level[i]);
  }
  calm = Float64Array.from(calm).sort();
  crying = Float64Array.from(crying).sort();

  document.getElementById("tiles").innerHTML =
    labTile("Readings", room.level.length.toLocaleString(), "one every 50 ms (" + v.minutes + " minutes)", "info") +
    labTile("Time with a real cry", Math.round(100 * cryCount / room.level.length) + " %", room.episodes.length + " crying episodes", "bad") +
    labTile("Typical quiet level", Math.round(quant(calm, 0.5)), "median reading with no cry", "good") +
    labTile("Loudest reading", Math.round(loudest), "gain used: " + room.gain.toFixed(0) + " per unit", "warn");

  var s = seriesFor(room);
  timelineChart.data.datasets[0].data = s.shade;
  timelineChart.data.datasets[1].data = s.line;
  timelineChart.update();

  var h = makeHistogram(room);
  histChart.data.labels = h.labels;
  histChart.data.datasets[0].data = h.noCry;
  histChart.data.datasets[1].data = h.cry;
  histChart.update();

  var epHtml = "";
  room.episodes.forEach(function (e) {
    epHtml += "<tr><td>" + Math.round(e.start) + "</td><td>" + Math.round(e.len) + "</td></tr>";
  });
  document.getElementById("episodes").innerHTML =
    epHtml || '<tr><td colspan="2">No cries in this room.</td></tr>';

  function row(name, val) { return "<tr><td>" + name + "</td><td>" + val + "</td></tr>"; }
  document.getElementById("stats").innerHTML =
    row("Quiet moments: typical (median)", Math.round(quant(calm, 0.5))) +
    row("Quiet moments: 95th percentile", Math.round(quant(calm, 0.95))) +
    row("Crying: middle (median)", crying.length ? Math.round(quant(crying, 0.5)) : "no cry") +
    row("Crying: loud part (90th percentile)", crying.length ? Math.round(quant(crying, 0.9)) : "no cry") +
    row("Loudest reading", Math.round(loudest));
}

// ---------- start ----------
function buildControls(list, containerId) {
  var html = "";
  list.forEach(function (c) {
    html += '<div class="ctl"><label>' + c.label + ' <span class="val" id="' + c.id + 'Val">' +
            c.value + '</span></label><input type="range" id="' + c.id + '" min="' + c.min +
            '" max="' + c.max + '" step="' + c.step + '" value="' + c.value + '"></div>';
  });
  document.getElementById(containerId).innerHTML = html;
}

function init() {
  prepareClips();
  buildControls(ROOM_CONTROLS, "controls");
  buildControls(CRADLE_CONTROLS, "controls2");

  timelineChart = new Chart(document.getElementById("timeline"), {
    type: "line",
    data: {
      datasets: [
        { label: "Real crying", data: [], borderWidth: 0, backgroundColor: "rgba(239,83,80,0.22)",
          fill: true, stepped: true, pointRadius: 0 },
        { label: "Sensor reading (loudest in each second)", data: [], borderColor: "#6C63FF",
          borderWidth: 1.2, pointRadius: 0 }
      ]
    },
    options: {
      parsing: false, animation: false, responsive: true, maintainAspectRatio: false,
      scales: {
        x: { type: "linear", title: { display: true, text: "Time (seconds)" } },
        y: { beginAtZero: true, title: { display: true, text: "Sensor reading" } }
      },
      plugins: { legend: { position: "top" } }
    }
  });

  rockChart = new Chart(document.getElementById("rock"), {
    type: "line",
    data: {
      datasets: [
        rowDataset("Real cry", "#E53935", "rgba(229,57,53,0.35)", 3.9),
        rowDataset("Today's cradle", "#1E88E5", "rgba(30,136,229,0.35)", 2.6),
        rowDataset("Sensitive plain", "#FB8C00", "rgba(251,140,0,0.35)", 1.3),
        rowDataset("Listen-pause", "#43A047", "rgba(67,160,71,0.35)", 0)
      ]
    },
    options: {
      parsing: false, animation: false, responsive: true, maintainAspectRatio: false,
      scales: {
        x: { type: "linear", title: { display: true, text: "Time (seconds)" } },
        y: { display: false, min: -0.2, max: 5.1 }
      },
      plugins: { legend: { position: "top" } }
    }
  });

  scoreChart = new Chart(document.getElementById("score"), {
    type: "bar",
    data: {
      labels: NAMES,
      datasets: [
        { label: "Rocking when baby is calm (%)", data: [], backgroundColor: "rgba(251,140,0,0.85)" },
        { label: "Missed cries (%)", data: [], backgroundColor: "rgba(239,83,80,0.85)" }
      ]
    },
    options: {
      animation: false, responsive: true, maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, title: { display: true, text: "Percent (lower is better)" } } },
      plugins: { legend: { position: "top" } }
    }
  });

  histChart = new Chart(document.getElementById("hist"), {
    type: "bar",
    data: {
      labels: [],
      datasets: [
        { label: "No cry", data: [], backgroundColor: "rgba(63,167,214,0.75)" },
        { label: "Crying", data: [], backgroundColor: "rgba(239,83,80,0.75)" }
      ]
    },
    options: {
      animation: false, responsive: true, maintainAspectRatio: false,
      scales: {
        x: { title: { display: true, text: "Sensor reading" } },
        y: { beginAtZero: true, title: { display: true, text: "Share of readings (%)" } }
      },
      plugins: { legend: { position: "top" } }
    }
  });

  ALL_CONTROLS.forEach(function (c) {
    document.getElementById(c.id).addEventListener("input", update);
  });
  update();
}

if (typeof CLIPS === "undefined" || typeof Chart === "undefined" || typeof plainBrain === "undefined") {
  document.getElementById("main").insertAdjacentHTML("beforeend",
    '<div class="card bad"><b>Something is missing.</b> Check that <b>site/lib/chart.umd.js</b> and ' +
    "<b>site/brains.js</b> exist, and that you ran <b>python data\\make_clips_js.py</b> to create <b>site/clips.js</b>.</div>");
} else {
  init();
}