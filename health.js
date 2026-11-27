var HEALTH_CONTROLS = [
  { id: "faultAt", label: "Fault starts at (second)", min: 60, max: 700, step: 10, value: 300 },
  { id: "faultLen", label: "Fault lasts (seconds)", min: 30, max: 400, step: 10, value: 180 },
  { id: "hbLimit", label: "WiFi lost after no heartbeat for (seconds)", min: 10, max: 60, step: 1, value: 15 },
  { id: "flatS", label: "Sensor dead after no change for (seconds)", min: 20, max: 180, step: 5, value: 60 },
  { id: "motionLimit", label: "Servo faulty if motion is below", min: 0.1, max: 0.8, step: 0.05, value: 0.3 },
  { id: "trials", label: "Random trials per fault", min: 10, max: 100, step: 5, value: 40 },
  { id: "seed", label: "Random seed (example run)", min: 1, max: 50, step: 1, value: 1 }
];
var RUN_S = 1200;
var KINDS = ["WiFi lost", "ESP32 restarted", "Sound sensor dead", "Servo not moving"];
var FAULTS = ["WiFi drop", "Sound sensor flatline", "Sound sensor stuck high", "Servo not moving", "ESP32 restart"];
var EXPECT = {
  "WiFi drop": "WiFi lost",
  "Sound sensor flatline": "Sound sensor dead",
  "Sound sensor stuck high": "Sound sensor dead",
  "Servo not moving": "Servo not moving",
  "ESP32 restart": "ESP32 restarted"
};
var SHORT = ["WiFi drop", "Sensor flat", "Sensor stuck", "Servo stuck", "Restart"];
var exampleChart = null, suiteChart = null;

function mean(a) {
  var s = 0;
  a.forEach(function (x) { s += x; });
  return a.length ? s / a.length : 0;
}
function ci95(a) {
  if (a.length < 2) return 0;
  var m = mean(a), s = 0;
  a.forEach(function (x) { s += (x - m) * (x - m); });
  return 1.96 * Math.sqrt(s / (a.length - 1)) / Math.sqrt(a.length);
}

// One pretend run of the cradle's self-check signals, one reading per second.
function healthSim(runS, fault, faultAt, faultLen, seed) {
  var rand = mulberry32(seed * 7507 + 300);
  var sound = new Float64Array(runS), motion = new Float64Array(runS);
  var cmd = new Uint8Array(runS), hb = new Uint8Array(runS), win = new Uint8Array(runS);
  var uptime = new Float64Array(runS);
  var i;
  for (i = 0; i < runS; i++) {
    sound[i] = 3 + 22 * rand();                                   // quiet room
    cmd[i] = (i % 240) < 120 ? 1 : 0;                             // rocking ordered 120 s on, 120 s off
    motion[i] = cmd[i] ? 1.0 + 0.15 * gauss(rand) : 0.02 + 0.02 * gauss(rand);
    hb[i] = (i % 5 === 0 && rand() > 0.05) ? 1 : 0;               // heartbeat every 5 s, 5 % lost
    uptime[i] = i;                                                // seconds since the cradle started
    win[i] = (i >= faultAt && i < faultAt + faultLen) ? 1 : 0;
  }
  if (fault === "Sound sensor flatline") {
    for (i = 0; i < runS; i++) if (win[i]) sound[i] = 0;
  } else if (fault === "Sound sensor stuck high") {
    for (i = 0; i < runS; i++) if (win[i]) sound[i] = 4000;
  } else if (fault === "Servo not moving") {
    for (i = 0; i < runS; i++) if (win[i] && cmd[i]) motion[i] = 0.05 + 0.03 * gauss(rand);
  } else if (fault === "WiFi drop") {
    for (i = 0; i < runS; i++) if (win[i]) hb[i] = 0;
  } else if (fault === "ESP32 restart") {
    var boot = 12;                                                // seconds to start up again
    for (i = 0; i < runS; i++) {
      win[i] = (i >= faultAt && i < faultAt + boot) ? 1 : 0;
      if (win[i]) hb[i] = 0;
      if (i >= faultAt + boot) uptime[i] = i - (faultAt + boot);
    }
  }
  return { sound: sound, cmd: cmd, motion: motion, hb: hb, uptime: uptime, win: win };
}

// The cradle watches itself once per second and returns the alerts it raised.
function healthCheck(d, hbLimit, flatWindow, motionLimit) {
  var n = d.sound.length;
  var state = [false, false, false, false];
  var alerts = [];
  var lastHb = 0, lastUp = NaN, restartUntil = -1, cmdRun = 0, lastChange = 0;
  for (var i = 0; i < n; i++) {
    if (d.hb[i]) {
      if (!isNaN(lastUp) && d.uptime[i] < lastUp) restartUntil = i + 30;   // running time went back to zero
      lastUp = d.uptime[i];
      lastHb = i;
    }
    cmdRun = d.cmd[i] ? cmdRun + 1 : 0;
    if (i > 0 && Math.abs(d.sound[i] - d.sound[i - 1]) >= 2) lastChange = i;
    var conds = [false, false, false, false];
    conds[0] = (i - lastHb) > hbLimit;                              // no heartbeat for too long
    conds[1] = i <= restartUntil;                                   // just restarted
    conds[2] = (i >= flatWindow) && ((i - lastChange) >= flatWindow); // readings never change
    if (cmdRun >= 10 && i >= 9) {
      var s = 0;
      for (var k = i - 9; k <= i; k++) s += d.motion[k];
      conds[3] = (s / 10) < motionLimit;                            // ordered to rock, not moving
    }
    for (var q = 0; q < 4; q++) {
      if (conds[q] && !state[q]) alerts.push({ t: i, kind: KINDS[q] });   // a problem has just begun
      state[q] = conds[q];
    }
  }
  return alerts;
}

// many random trials for every fault, and for "nothing broken"
function suite(v) {
  var rows = [];
  FAULTS.forEach(function (f) {
    var delays = [];
    for (var k = 1; k <= v.trials; k++) {
      var r = mulberry32(1000 + k);
      var lo = 120, hi = Math.max(lo + 1, RUN_S - v.faultLen - 90);
      var at = lo + Math.floor(r() * (hi - lo + 1));
      var d = healthSim(RUN_S, f, at, v.faultLen, 5000 + k);
      var al = healthCheck(d, v.hbLimit, v.flatS, v.motionLimit);
      for (var j = 0; j < al.length; j++) {
        if (al[j].kind === EXPECT[f] && al[j].t >= at && al[j].t <= at + v.faultLen + 60) {
          delays.push(al[j].t - at);
          break;
        }
      }
    }
    rows.push({
      fault: f, detected: 100 * delays.length / v.trials,
      delay: delays.length ? mean(delays) : NaN, ci: ci95(delays)
    });
  });
  var total = 0;
  for (var q = 1; q <= v.trials; q++) {
    var d0 = healthSim(RUN_S, "none", 0, 0, 7000 + q);
    total += healthCheck(d0, v.hbLimit, v.flatS, v.motionLimit).length;
  }
  return { rows: rows, falsePerHour: total / (v.trials * RUN_S / 3600) };
}

function update() {
  var v = readControls(HEALTH_CONTROLS);
  var fault = document.getElementById("fault").value;
  var d = healthSim(RUN_S, fault, v.faultAt, v.faultLen, v.seed);
  var alerts = healthCheck(d, v.hbLimit, v.flatS, v.motionLimit);
  var su = suite(v);

  // ----- the example run -----
  var exTile, i;
  if (fault === "none") {
    exTile = labTile("This example run", alerts.length, "false alerts (nothing was broken)",
                     alerts.length === 0 ? "good" : "warn");
  } else {
    var want = EXPECT[fault], delay = NaN;
    for (i = 0; i < alerts.length; i++) {
      if (alerts[i].kind === want && alerts[i].t >= v.faultAt) { delay = alerts[i].t - v.faultAt; break; }
    }
    exTile = isNaN(delay)
      ? labTile("This example run", "Not noticed", "the cradle did not raise the '" + want + "' alert", "bad")
      : labTile("This example run", Math.round(delay) + " s", "to raise the '" + want + "' alert", "good");
  }
  var best = null, sumDet = 0;
  su.rows.forEach(function (r) {
    sumDet += r.detected;
    if (!isNaN(r.delay) && (best === null || r.delay < best.delay)) best = r;
  });
  var avgDet = sumDet / su.rows.length;

  document.getElementById("healthTiles").innerHTML = exTile +
    labTile("Faults noticed", Math.round(avgDet) + " %", "average over all five fault types (" + v.trials + " trials each)", avgDet >= 90 ? "good" : "warn") +
    labTile("Fastest to notice", best ? fmtNum(best.delay) + " s" : "n/a", best ? best.fault : "", "info") +
    labTile("False alerts when fine", (Math.round(su.falsePerHour * 100) / 100), "per hour with nothing broken", su.falsePerHour < 0.5 ? "good" : "warn");

  var words = "<b>In plain words:</b> the cradle noticed <b>" + Math.round(avgDet) +
    " %</b> of the faults. Faults that stop the heartbeat (WiFi or restart) are noticed within seconds, " +
    "sensor faults take about <b>" + v.flatS + " s</b> by design, and the servo check only works while rocking is ordered. " +
    "With nothing broken, it raised about <b>" + (Math.round(su.falsePerHour * 100) / 100) + "</b> false alerts per hour. " +
    "Try a shorter heartbeat limit or sensor window: faults are noticed sooner, but false alerts go up.";
  document.getElementById("plainWords").innerHTML = words;

  var faultPts = [], soundPts = [], motionPts = [], hbPts = [];
  for (i = 0; i < RUN_S; i++) {
    faultPts.push({ x: i, y: d.win[i] * 100 });
    soundPts.push({ x: i, y: Math.min(d.sound[i], 100) });
    motionPts.push({ x: i, y: Math.round(d.motion[i] * 50 * 10) / 10 });
    if (d.hb[i]) hbPts.push({ x: i, y: 12 });
  }
  exampleChart.data.datasets[0].data = faultPts;
  exampleChart.data.datasets[1].data = soundPts;
  exampleChart.data.datasets[2].data = motionPts;
  exampleChart.data.datasets[3].data = hbPts;
  exampleChart.data.datasets[4].data = alerts.map(function (a) { return { x: a.t, y: 95 }; });
  exampleChart.update();

  var alertHtml = "";
  alerts.forEach(function (a) { alertHtml += "<tr><td>" + a.t + "</td><td>" + a.kind + "</td></tr>"; });
  document.getElementById("alertBody").innerHTML =
    alertHtml || '<tr><td colspan="2">No alerts raised.</td></tr>';

  // ----- many random trials -----
  suiteChart.data.datasets[0].data = su.rows.map(function (r) {
    return isNaN(r.delay) ? 0 : Math.round(r.delay * 10) / 10;
  });
  suiteChart.update();
  var suiteHtml = "";
  su.rows.forEach(function (r) {
    suiteHtml += "<tr><td>" + r.fault + "</td><td>" + Math.round(r.detected) + " %</td><td>" +
      (isNaN(r.delay) ? "n/a" : fmtNum(r.delay) + " +/- " + fmtNum(r.ci)) + "</td></tr>";
  });
  document.getElementById("suiteBody").innerHTML = suiteHtml;
}

function init() {
  var sel = document.getElementById("fault");
  FAULTS.forEach(function (f) {
    var o = document.createElement("option");
    o.value = f; o.textContent = f;
    sel.appendChild(o);
  });
  var none = document.createElement("option");
  none.value = "none"; none.textContent = "None (no fault)";
  sel.appendChild(none);
  buildControls(HEALTH_CONTROLS, "controls");

  exampleChart = new Chart(document.getElementById("example"), {
    type: "line",
    data: {
      datasets: [
        { label: "Fault active", data: [], borderWidth: 0, backgroundColor: "rgba(239,83,80,0.22)",
          fill: true, stepped: true, pointRadius: 0 },
        { label: "Sound (capped at 100)", data: [], borderColor: "#6C63FF", borderWidth: 1, pointRadius: 0 },
        { label: "Motion x50", data: [], borderColor: "#43A047", borderWidth: 1, pointRadius: 0 },
        { label: "Heartbeat", data: [], showLine: false, pointRadius: 2, backgroundColor: "#FB8C00", borderColor: "#FB8C00" },
        { label: "Alert raised", data: [], showLine: false, pointStyle: "triangle", pointRadius: 8,
          backgroundColor: "#1f2340", borderColor: "#1f2340" }
      ]
    },
    options: {
      parsing: false, animation: false, responsive: true, maintainAspectRatio: false,
      scales: {
        x: { type: "linear", title: { display: true, text: "Time (seconds)" } },
        y: { min: 0, max: 105 }
      },
      plugins: { legend: { position: "top" } }
    }
  });

  suiteChart = new Chart(document.getElementById("suite"), {
    type: "bar",
    data: {
      labels: SHORT,
      datasets: [{ label: "Average seconds to notice the fault", data: [],
        backgroundColor: ["#1E88E5", "#6C63FF", "#8E7CFF", "#43A047", "#FB8C00"] }]
    },
    options: {
      animation: false, responsive: true, maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, title: { display: true, text: "Seconds (lower is better)" } } },
      plugins: { legend: { display: false } }
    }
  });

  HEALTH_CONTROLS.forEach(function (c) { document.getElementById(c.id).addEventListener("input", update); });
  sel.addEventListener("change", update);
  update();
}

if (typeof Chart === "undefined" || typeof mulberry32 === "undefined" || typeof gauss === "undefined") {
  document.getElementById("main").insertAdjacentHTML("beforeend",
    '<div class="card bad"><b>Something is missing.</b> Check that <b>site/lib/chart.umd.js</b>, ' +
    "<b>site/brains.js</b> and <b>site/kit.js</b> exist.</div>");
} else {
  init();
}