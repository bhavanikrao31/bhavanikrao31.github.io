var STORY_CONTROLS = [
  { id: "cryLevel", label: "Cry loudness (how loud the loud part of a cry reads)", min: 50, max: 500, step: 10, value: 300 },
  { id: "fussFactor", label: "Fussing loudness (share of a cry's loudness)", min: 0.1, max: 0.9, step: 0.05, value: 0.35 },
  { id: "roomNoise", label: "Quiet-room noise", min: 0, max: 60, step: 1, value: 20 },
  { id: "noises", label: "Everyday noises per hour", min: 0, max: 120, step: 5, value: 30 },
  { id: "seed", label: "Random seed (same number = same story)", min: 1, max: 50, step: 1, value: 1 }
];
var BRAIN_CONTROLS = [
  { id: "fussTh", label: "Fussing level starts at", min: 5, max: 100, step: 1, value: 25 },
  { id: "cryTh", label: "Crying level starts at", min: 30, max: 250, step: 5, value: 80 },
  { id: "smoothS", label: "Average the sound over (seconds)", min: 1, max: 12, step: 1, value: 6 },
  { id: "levelS", label: "A higher level must last (seconds)", min: 1, max: 10, step: 1, value: 3 },
  { id: "releaseS", label: "A lower level must last (seconds)", min: 3, max: 40, step: 1, value: 15 },
  { id: "alertGapS", label: "At most one normal alert per (seconds)", min: 10, max: 180, step: 5, value: 60 },
  { id: "longS", label: "Long crying after (seconds)", min: 30, max: 300, step: 10, value: 120 },
  { id: "repeatS", label: "Urgent alert every (seconds)", min: 10, max: 120, step: 5, value: 60 }
];
var ALL = STORY_CONTROLS.concat(BRAIN_CONTROLS);
var NAMES3 = ["calm", "fussing", "crying"];
var hearChart = null, decideChart = null, gridChart = null;

// A pretend baby story made from REAL clips:
// calm, fussing, calm, crying, calm, long crying, calm.
function makeStory(seed, cryLevel, roomNoise, fussFactor, noisesPerHour) {
  var rand = mulberry32(seed * 6151 + 7);
  var gain = cryLevel / cryP90();
  var plan = [[0, 60], [1, 60], [0, 40], [2, 120], [0, 30], [2, 300], [0, 60]];
  var n = 0, i, j, k;
  plan.forEach(function (p) { n += Math.round(p[1] / STEP_S); });
  var state = new Uint8Array(n);
  var level = new Float64Array(n);
  var segs = [], pos = 0;
  plan.forEach(function (p) {
    var len = Math.round(p[1] / STEP_S);
    for (k = 0; k < len; k++) state[pos + k] = p[0];
    segs.push({ s: p[0], a: pos, b: pos + len - 1 });
    pos += len;
  });
  for (i = 0; i < n; i++) level[i] = roomNoise * rand();

  // fussing and crying: glue real cry clips together to fill the time
  segs.forEach(function (sg) {
    if (sg.s === 0) return;
    var factor = sg.s === 1 ? fussFactor : 1;
    var a = sg.a;
    while (a <= sg.b) {
      var clip = CLIPS.cry[Math.floor(rand() * CLIPS.cry.length)];
      for (j = 0; j < clip.length && a + j <= sg.b; j++) level[a + j] += clip[j] * gain * factor;
      a += clip.length;
    }
  });

  // a few real noises
  var nNoises = Math.round(noisesPerHour * (n * STEP_S / 3600));
  for (k = 0; k < nNoises; k++) {
    var nc = CLIPS.noise[Math.floor(rand() * CLIPS.noise.length)];
    var st = Math.floor(rand() * Math.max(1, n - nc.length));
    for (j = 0; j < nc.length && st + j < n; j++) level[st + j] += nc[j] * gain;
  }
  return { level: level, state: state };
}

// Decides calm (0) / fussing (1) / crying (2) every 50 ms.
//  - going UP a level needs levelS seconds of proof
//  - going DOWN needs releaseS seconds, so short dips do not switch it off
//  - a normal alert is sent at most once every alertGapS seconds
function gradedBrain(level, fussTh, cryTh, smoothS, levelS, releaseS, alertGapS, longS, repeatS) {
  var n = level.length, i;
  var w = Math.max(1, Math.round(smoothS / STEP_S));
  var smooth = new Float64Array(n);
  var sum = 0;
  for (i = 0; i < n; i++) {
    sum += level[i];
    if (i >= w) sum -= level[i - w];
    smooth[i] = sum / Math.min(i + 1, w);
  }
  var confirmUp = Math.round(levelS / STEP_S);
  var confirmDown = Math.round(releaseS / STEP_S);
  var longN = Math.round(longS / STEP_S);
  var repeatN = Math.round(repeatS / STEP_S);
  var alertGapN = Math.round(alertGapS / STEP_S);
  var decided = new Uint8Array(n);
  var current = 0, candidate = 0, count = 0, cryStart = -1, lastAlert = -1;
  var log = [];

  for (i = 0; i < n; i++) {
    var raw = smooth[i] >= cryTh ? 2 : (smooth[i] >= fussTh ? 1 : 0);
    if (raw === current) { candidate = current; count = 0; }
    else if (raw === candidate) { count++; }
    else { candidate = raw; count = 1; }

    var need = candidate < current ? confirmDown : confirmUp;
    if (candidate !== current && count >= need) {
      current = candidate; count = 0;
      var t = Math.round(i * STEP_S);
      if (current === 1) {
        log.push({ t: t, text: "Fussing: lullaby on" });
        cryStart = -1;
      } else if (current === 2) {
        if (lastAlert < 0 || i - lastAlert >= alertGapN) {
          log.push({ t: t, text: "Crying: rocking + ALERT" });
          lastAlert = i;
        } else {
          log.push({ t: t, text: "Crying: rocking (alert already sent)" });
        }
        cryStart = i;
      } else {
        log.push({ t: t, text: "Calm: everything off" });
        cryStart = -1;
      }
    }
    if (current === 2 && cryStart >= 0) {
      if (i - cryStart >= longN && (lastAlert < 0 || i - lastAlert >= repeatN) && smooth[i] >= cryTh) {
        log.push({ t: Math.round(i * STEP_S), text: "LONG CRYING: urgent alert" });
        lastAlert = i;
      }
    }
    decided[i] = current;
  }
  return { smooth: smooth, decided: decided, log: log };
}

function update() {
  var v = readControls(ALL);
  var story = makeStory(v.seed, v.cryLevel, v.roomNoise, v.fussFactor, v.noises);
  var out = gradedBrain(story.level, v.fussTh, v.cryTh, v.smoothS, v.levelS, v.releaseS, v.alertGapS, v.longS, v.repeatS);
  var n = story.state.length, i;

  // rows = what the baby really did, columns = what the cradle decided
  var C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  var right = 0, sum = [0, 0, 0], cnt = [0, 0, 0];
  for (i = 0; i < n; i++) {
    var r = story.state[i], d = out.decided[i];
    C[r][d]++;
    if (r === d) right++;
    sum[r] += out.smooth[i];
    cnt[r]++;
  }
  var acc = 100 * right / n;
  var alerts = 0, urgent = 0;
  out.log.forEach(function (e) {
    if (e.text.indexOf("ALERT") >= 0) alerts++;
    if (e.text.indexOf("urgent") >= 0) urgent++;
  });
  var avg = sum.map(function (s, k) { return cnt[k] ? s / cnt[k] : 0; });
  var okPct = C.map(function (row, k) {
    var tot = row[0] + row[1] + row[2];
    return tot ? 100 * row[k] / tot : 0;
  });

  document.getElementById("respTiles").innerHTML =
    labTile("Right level", fmtNum(acc) + " %", "of the time", "good") +
    labTile("Alerts sent", alerts, "normal alerts (at most one per " + v.alertGapS + " s)", "info") +
    labTile("Urgent repeats", urgent, "during long crying", "warn") +
    labTile("Fussing recognised", Math.round(okPct[1]) + " %", "of the fussing time", "c2") +
    labTile("Crying recognised", Math.round(okPct[2]) + " %", "of the crying time", "bad");

  document.getElementById("plainWords").innerHTML =
    "<b>In plain words:</b> the cradle picked the right level <b>" + Math.round(acc) +
    " %</b> of the time. It recognised <b>" + Math.round(okPct[2]) + " %</b> of the crying and <b>" +
    Math.round(okPct[1]) + " %</b> of the fussing. It sent <b>" + alerts + "</b> alert" +
    (alerts === 1 ? "" : "s") + " and <b>" + urgent + "</b> urgent repeat" + (urgent === 1 ? "" : "s") +
    " during the long crying. Fussing is the hardest level, because loud fussing and soft crying look alike to a loudness-only sensor.";

  // ----- charts -----
  var blocks = Math.floor(n / 20), hear = [], truth = [], decided = [];
  for (var b = 0; b < blocks; b++) {
    hear.push({ x: b, y: Math.round(out.smooth[b * 20 + 10]) });
    truth.push({ x: b, y: story.state[b * 20] });
    decided.push({ x: b, y: out.decided[b * 20] + 0.04 });
  }
  hearChart.data.datasets[0].data = hear;
  hearChart.data.datasets[1].data = [{ x: 0, y: v.fussTh }, { x: blocks, y: v.fussTh }];
  hearChart.data.datasets[2].data = [{ x: 0, y: v.cryTh }, { x: blocks, y: v.cryTh }];
  hearChart.update();

  var marks = [];
  out.log.forEach(function (e) {
    if (e.text.indexOf("ALERT") >= 0 || e.text.indexOf("urgent") >= 0) marks.push({ x: e.t, y: 2.0 });
  });
  decideChart.data.datasets[0].data = truth;
  decideChart.data.datasets[1].data = decided;
  decideChart.data.datasets[2].data = marks;
  decideChart.update();

  for (var c = 0; c < 3; c++) {
    gridChart.data.datasets[c].data = [0, 1, 2].map(function (row) {
      return Math.round(C[row][c] * STEP_S);
    });
  }
  gridChart.update();

  // ----- tables -----
  var where = ["below " + v.fussTh, "between " + v.fussTh + " and " + v.cryTh, "above " + v.cryTh];
  var avgHtml = "";
  for (i = 0; i < 3; i++) {
    avgHtml += "<tr><td>Really " + NAMES3[i] + "</td><td>" + Math.round(avg[i]) +
               "</td><td>" + where[i] + "</td></tr>";
  }
  document.getElementById("avgBody").innerHTML = avgHtml;

  var logHtml = "";
  out.log.forEach(function (e) { logHtml += "<tr><td>" + e.t + "</td><td>" + e.text + "</td></tr>"; });
  document.getElementById("logBody").innerHTML =
    logHtml || '<tr><td colspan="2">Nothing happened.</td></tr>';

  var gridHtml = "";
  for (var rr = 0; rr < 3; rr++) {
    gridHtml += "<tr><td>Really " + NAMES3[rr] + "</td>";
    for (var cc = 0; cc < 3; cc++) {
      var secs = Math.round(C[rr][cc] * STEP_S);
      gridHtml += "<td" + (rr === cc ? ' style="font-weight:800;color:#2a9d78"' : "") + ">" + secs + "</td>";
    }
    gridHtml += "</tr>";
  }
  document.getElementById("gridBody").innerHTML = gridHtml;
}

function init() {
  buildControls(STORY_CONTROLS, "controls");
  buildControls(BRAIN_CONTROLS, "controls2");

  hearChart = new Chart(document.getElementById("hear"), {
    type: "line",
    data: {
      datasets: [
        { label: "What the cradle hears (average level)", data: [], borderColor: "#6C63FF", borderWidth: 1.4, pointRadius: 0 },
        { label: "Fussing starts", data: [], borderColor: "#FB8C00", borderWidth: 1.2, borderDash: [6, 4], pointRadius: 0 },
        { label: "Crying starts", data: [], borderColor: "#E53935", borderWidth: 1.2, borderDash: [6, 4], pointRadius: 0 }
      ]
    },
    options: {
      parsing: false, animation: false, responsive: true, maintainAspectRatio: false,
      scales: {
        x: { type: "linear", title: { display: true, text: "Time (seconds)" } },
        y: { beginAtZero: true, title: { display: true, text: "Level" } }
      },
      plugins: { legend: { position: "top" } }
    }
  });

  decideChart = new Chart(document.getElementById("decide"), {
    type: "line",
    data: {
      datasets: [
        { label: "What the baby really did", data: [], borderColor: "#E53935", borderWidth: 2, pointRadius: 0, stepped: true },
        { label: "What the cradle decided", data: [], borderColor: "#43A047", borderWidth: 2, pointRadius: 0, stepped: true },
        { label: "Alert sent", data: [], showLine: false, pointStyle: "triangle", pointRadius: 6,
          backgroundColor: "#1f2340", borderColor: "#1f2340" }
      ]
    },
    options: {
      parsing: false, animation: false, responsive: true, maintainAspectRatio: false,
      scales: {
        x: { type: "linear", title: { display: true, text: "Time (seconds)" } },
        y: {
          min: 0, max: 2,
          ticks: { stepSize: 1, callback: function (val) { return NAMES3[val] || ""; } }
        }
      },
      plugins: { legend: { position: "top" } }
    }
  });

  gridChart = new Chart(document.getElementById("grid"), {
    type: "bar",
    data: {
      labels: ["Really calm", "Really fussing", "Really crying"],
      datasets: [
        { label: "Cradle decided calm", data: [], backgroundColor: "rgba(67,160,71,0.85)" },
        { label: "Cradle decided fussing", data: [], backgroundColor: "rgba(251,140,0,0.85)" },
        { label: "Cradle decided crying", data: [], backgroundColor: "rgba(229,57,53,0.85)" }
      ]
    },
    options: {
      animation: false, responsive: true, maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, title: { display: true, text: "Seconds" } } },
      plugins: { legend: { position: "top" } }
    }
  });

  ALL.forEach(function (c) { document.getElementById(c.id).addEventListener("input", update); });
  update();
}

if (typeof CLIPS === "undefined" || typeof Chart === "undefined" || typeof mulberry32 === "undefined") {
  document.getElementById("main").insertAdjacentHTML("beforeend",
    '<div class="card bad"><b>Something is missing.</b> Check that <b>site/lib/chart.umd.js</b>, ' +
    "<b>site/brains.js</b> and <b>site/clips.js</b> exist.</div>");
} else {
  init();
}