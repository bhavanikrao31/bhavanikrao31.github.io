var SOOTH_CONTROLS = [
  { id: "favourite", label: "Baby's favourite swing period (seconds)", min: 2, max: 8, step: 1, value: 3 },
  { id: "episodes", label: "Crying episodes", min: 20, max: 300, step: 10, value: 100 },
  { id: "base", label: "Best-case seconds to calm", min: 20, max: 120, step: 5, value: 60 },
  { id: "slope", label: "Extra seconds per 1 s of mismatch", min: 0, max: 30, step: 1, value: 15 },
  { id: "calmNoise", label: "Randomness in the seconds to calm", min: 0, max: 40, step: 1, value: 15 },
  { id: "epsilon", label: "Chance the learner tries a random speed", min: 0, max: 0.5, step: 0.05, value: 0.1 },
  { id: "runs", label: "Random repeats for the averages", min: 5, max: 100, step: 5, value: 40 },
  { id: "seed", label: "Random seed (same number = same baby moods)", min: 1, max: 50, step: 1, value: 1 }
];
var SPEEDS = [2, 3, 4, 6, 8];
var KEYS = ["fixed", "random", "learning"];
var LABELS = ["Fixed rocking (6 s)", "Random speed", "Self-learning"];
var curveChart = null, speedChart = null, avgChart = null;

// ----- small statistics helpers -----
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
function pm(a) { return fmtNum(mean(a)) + " +/- " + fmtNum(ci95(a)); }
function modeOf(a) {
  var c = {}, best = a[0], bc = 0;
  a.forEach(function (x) {
    c[x] = (c[x] || 0) + 1;
    if (c[x] > bc) { bc = c[x]; best = x; }
  });
  return best;
}
function runningAvg(a, w) {
  var out = [];
  for (var i = 0; i < a.length; i++) {
    var lo = Math.max(0, i - w + 1), s = 0;
    for (var j = lo; j <= i; j++) s += a[j];
    out.push(s / (i - lo + 1));
  }
  return out;
}
function nearestSpeed(fav) {
  var best = SPEEDS[0];
  SPEEDS.forEach(function (s) { if (Math.abs(s - fav) < Math.abs(best - fav)) best = s; });
  return best;
}

// the baby's good and bad moods: the same for every strategy (a fair test)
function makeDraws(episodes, calmNoise, seed) {
  var rand = mulberry32(seed * 3571 + 100);
  var d = [];
  for (var i = 0; i < episodes; i++) d.push(calmNoise * gauss(rand));
  return d;
}

// One cradle strategy facing a pretend baby for many crying episodes.
// fixed = always 6 s, random = any speed, learning = tries speeds and keeps
// using the one that calmed the baby fastest so far.
function soothRun(strategy, episodes, favourite, base, slope, draws, epsilon, seed) {
  var rand = mulberry32(seed * 1013 + 200);
  var k = SPEEDS.length;
  var totals = [], counts = [], times = [], chosen = [], j;
  for (j = 0; j < k; j++) { totals.push(0); counts.push(0); }
  for (var ep = 0; ep < episodes; ep++) {
    var pick;
    if (strategy === "fixed") {
      pick = SPEEDS.indexOf(6);
    } else if (strategy === "random") {
      pick = Math.floor(rand() * k);
    } else {
      var minCount = Math.min.apply(null, counts);
      if (minCount === 0) {
        pick = counts.indexOf(0);                 // try every speed once first
      } else if (rand() < epsilon) {
        pick = Math.floor(rand() * k);            // explore
      } else {
        pick = 0;
        var best = Infinity;
        for (j = 0; j < k; j++) {
          var avg = totals[j] / counts[j];
          if (avg < best) { best = avg; pick = j; }   // best so far
        }
      }
    }
    var t = Math.max(15, base + slope * Math.abs(SPEEDS[pick] - favourite) + draws[ep]);
    totals[pick] += t;
    counts[pick] += 1;
    times.push(t);
    chosen.push(SPEEDS[pick]);
  }
  return { times: times, chosen: chosen };
}

// many random babies for one favourite speed
function manyRuns(fav, v) {
  var last20 = [[], [], []], right = [], gains = [];
  var best = nearestSpeed(fav);
  for (var r = 0; r < v.runs; r++) {
    var sd = 1000 + r;
    var dr = makeDraws(v.episodes, v.calmNoise, sd);
    var l = [];
    for (var s = 0; s < 3; s++) {
      var res = soothRun(KEYS[s], v.episodes, fav, v.base, v.slope, dr, v.epsilon, sd);
      var m = mean(res.times.slice(-20));
      last20[s].push(m);
      l.push(m);
      if (s === 2) right.push(modeOf(res.chosen.slice(-20)) === best ? 1 : 0);
    }
    gains.push((l[0] - l[2]) / l[0] * 100);
  }
  return { last20: last20, right: right, gains: gains };
}

function update() {
  var v = readControls(SOOTH_CONTROLS);
  var draws = makeDraws(v.episodes, v.calmNoise, v.seed);
  var runs3 = KEYS.map(function (k) {
    return soothRun(k, v.episodes, v.favourite, v.base, v.slope, draws, v.epsilon, v.seed);
  });
  var first20 = runs3.map(function (r) { return mean(r.times.slice(0, 20)); });
  var last20 = runs3.map(function (r) { return mean(r.times.slice(-20)); });
  var all = runs3.map(function (r) { return mean(r.times); });
  var gain = (last20[0] - last20[2]) / last20[0] * 100;
  var settled = modeOf(runs3[2].chosen.slice(-20));

  var m = manyRuns(v.favourite, v);
  var mGain = mean(m.gains);

  document.getElementById("soothTiles").innerHTML =
    labTile("Self-learning vs fixed (this run)", Math.abs(Math.round(gain)) + " %",
      (gain >= 0 ? "faster" : "slower") + " in the last 20 episodes (" + fmtNum(last20[2]) +
      " s against " + fmtNum(last20[0]) + " s)", gain >= 0 ? "good" : "warn") +
    labTile("Average over " + v.runs + " random runs", Math.abs(Math.round(mGain)) + " %",
      (mGain >= 0 ? "faster" : "slower") + " (margin of error " + fmtNum(ci95(m.gains)) + ")",
      mGain >= 0 ? "good" : "warn") +
    labTile("Swing period it settled on", settled + " s", "the baby's favourite is " + v.favourite + " s", "info") +
    labTile("Learner found the best speed", Math.round(100 * mean(m.right)) + " %",
      "of the " + v.runs + " random runs", "c3");

  var words = "<b>In plain words:</b> in this run the self-learning cradle needed about <b>" +
    Math.round(last20[2]) + " s</b> to calm the baby (last 20 episodes), against <b>" +
    Math.round(last20[0]) + " s</b> for fixed rocking: <b>" + Math.abs(Math.round(gain)) + " %</b> " +
    (gain >= 0 ? "faster" : "slower") + ". Averaged over " + v.runs + " random runs it was <b>" +
    Math.abs(Math.round(mGain)) + " %</b> " + (mGain >= 0 ? "faster" : "slower") +
    ". It settled on a swing period of <b>" + settled + " s</b>; the baby's favourite is " + v.favourite + " s.";
  if (Math.abs(v.favourite - 6) <= 1) {
    words += " Fixed rocking (6 s) is already close to the baby's favourite here, so learning has little to gain and costs some episodes of trying other speeds.";
  }
  document.getElementById("plainWords").innerHTML = words;

  // ----- seconds to calm -----
  curveChart.data.datasets.forEach(function (ds, i) {
    ds.data = runningAvg(runs3[i].times, 10).map(function (y, x) {
      return { x: x + 1, y: Math.round(y * 10) / 10 };
    });
  });
  curveChart.update();

  var curveHtml = "";
  for (var i = 0; i < 3; i++) {
    curveHtml += "<tr><td>" + LABELS[i] + "</td><td>" + fmtNum(first20[i]) + "</td><td>" +
                 fmtNum(last20[i]) + "</td><td>" + fmtNum(all[i]) + "</td></tr>";
  }
  document.getElementById("curveBody").innerHTML = curveHtml;

  // ----- speeds the learner tried -----
  var counts = SPEEDS.map(function (s) {
    return runs3[2].chosen.filter(function (c) { return c === s; }).length;
  });
  speedChart.data.datasets[0].data = counts;
  speedChart.update();
  var speedHtml = "";
  SPEEDS.forEach(function (s, k) {
    speedHtml += "<tr><td>" + s + " s</td><td>" + counts[k] + "</td></tr>";
  });
  document.getElementById("speedBody").innerHTML = speedHtml;

  // ----- many random runs for four favourites -----
  var favs = [2, 3, 6, 8], avgHtml = "";
  avgChart.data.datasets.forEach(function (ds) { ds.data = []; });
  favs.forEach(function (f, fi) {
    var mm = manyRuns(f, v);
    for (var s = 0; s < 3; s++) {
      avgChart.data.datasets[s].data[fi] = Math.round(mean(mm.last20[s]) * 10) / 10;
      avgHtml += "<tr><td>" + f + " s</td><td>" + LABELS[s] + "</td><td>" + pm(mm.last20[s]) +
                 "</td><td>" + (s === 2 ? Math.round(100 * mean(mm.right)) + " %" : "-") + "</td></tr>";
    }
  });
  avgChart.update();
  document.getElementById("avgBody").innerHTML = avgHtml;
}

function init() {
  buildControls(SOOTH_CONTROLS, "controls");
  var colors = ["#E53935", "#FB8C00", "#43A047"];

  curveChart = new Chart(document.getElementById("curve"), {
    type: "line",
    data: {
      datasets: LABELS.map(function (l, i) {
        return { label: l, data: [], borderColor: colors[i], borderWidth: 1.8, pointRadius: 0 };
      })
    },
    options: {
      parsing: false, animation: false, responsive: true, maintainAspectRatio: false,
      scales: {
        x: { type: "linear", title: { display: true, text: "Crying episode" } },
        y: { title: { display: true, text: "Seconds to calm (running average, lower is better)" } }
      },
      plugins: { legend: { position: "top" } }
    }
  });

  speedChart = new Chart(document.getElementById("speeds"), {
    type: "bar",
    data: {
      labels: SPEEDS.map(function (s) { return s + " s"; }),
      datasets: [{ label: "Times the learner tried this swing period", data: [], backgroundColor: "rgba(108,99,255,0.85)" }]
    },
    options: {
      animation: false, responsive: true, maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, title: { display: true, text: "Times tried" } },
                x: { title: { display: true, text: "Swing period" } } },
      plugins: { legend: { position: "top" } }
    }
  });

  avgChart = new Chart(document.getElementById("avg"), {
    type: "bar",
    data: {
      labels: ["Favourite 2 s", "Favourite 3 s", "Favourite 6 s", "Favourite 8 s"],
      datasets: LABELS.map(function (l, i) {
        return { label: l, data: [], backgroundColor: colors[i] };
      })
    },
    options: {
      animation: false, responsive: true, maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, title: { display: true, text: "Seconds to calm, last 20 episodes" } } },
      plugins: { legend: { position: "top" } }
    }
  });

  SOOTH_CONTROLS.forEach(function (c) {
    document.getElementById(c.id).addEventListener("input", update);
  });
  update();
}

if (typeof Chart === "undefined" || typeof mulberry32 === "undefined" || typeof gauss === "undefined") {
  document.getElementById("main").insertAdjacentHTML("beforeend",
    '<div class="card bad"><b>Something is missing.</b> Check that <b>site/lib/chart.umd.js</b>, ' +
    "<b>site/brains.js</b> and <b>site/kit.js</b> exist.</div>");
} else {
  init();
}