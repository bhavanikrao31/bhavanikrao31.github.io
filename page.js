function T(s) {
  return String(s).replace(/\{\{REPO\}\}/g, REPO_URL)
                  .replace(/\{\{MATLAB\}\}/g, MATLAB_URL);
}
function esc(s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}
function niceHeader(h) { return h.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2"); }
function niceValue(v) {
  var n = Number(v);
  if (v !== "" && !isNaN(n)) return String(Math.round(n * 10) / 10);
  return esc(v);
}
function num(v) { return Number(v); }
function r1(x) { return Math.round(x * 10) / 10; }
function rowsOf(key) {
  return (typeof CRADLE_DATA !== "undefined" && CRADLE_DATA[key]) ? CRADLE_DATA[key] : [];
}

function tableHtml(key, title) {
  var rows = rowsOf(key);
  var head = title ? "<h3>" + title + "</h3>" : "";
  if (rows.length === 0) {
    return head + '<div class="card warn">Table not made yet (' + key +
      '). Run <b>python data\\make_site_data.py</b> after exporting the MATLAB tables.</div>';
  }
  var cols = Object.keys(rows[0]);
  var html = head + "<table><thead><tr>";
  cols.forEach(function (c) { html += "<th>" + niceHeader(c) + "</th>"; });
  html += "</tr></thead><tbody>";
  rows.forEach(function (r) {
    html += "<tr>";
    cols.forEach(function (c) { html += "<td>" + niceValue(r[c]) + "</td>"; });
    html += "</tr>";
  });
  return html + "</tbody></table>";
}

// ---------- number tiles and the plain-words box ----------
function tile(label, value, sub, cls) {
  return '<div class="tile ' + (cls || "") + '"><div class="k">' + label +
         '</div><div class="v">' + value + '</div><div class="s">' + sub + "</div></div>";
}
function wrap(tiles, words) {
  return '<div class="tiles">' + tiles + '</div><div class="card plain">' + words + "</div>";
}

function summaryDetection() {
  var rows = rowsOf("detection");
  if (rows.length < 3) return "";
  var cls = ["c1", "c2", "c3"], tiles = "";
  rows.forEach(function (r, i) {
    tiles += tile(esc(r.Setup) + ": rocking when calm", r1(num(r.RockingWhenCalmPct)) + " %",
      "missed cries " + r1(num(r.MissedCriesPct)) + " % · false starts " +
      r1(num(r.FalseStartsPerHour)) + " per hour", cls[i]);
  });
  var a = rows[0], b = rows[1], c = rows[2];
  var words = "<b>In plain words:</b> " + esc(a.Setup) + " missed <b>" + r1(num(a.MissedCriesPct)) +
    " %</b> of the cries and rocked <b>" + r1(num(a.RockingWhenCalmPct)) + " %</b> of the calm time. " +
    esc(b.Setup) + " was more sensitive but rocked <b>" + r1(num(b.RockingWhenCalmPct)) +
    " %</b> of the calm time, because it hears its own motor. " + esc(c.Setup) + " missed <b>" +
    r1(num(c.MissedCriesPct)) + " %</b> and rocked only <b>" + r1(num(c.RockingWhenCalmPct)) +
    " %</b> of the calm time.";
  return wrap(tiles, words);
}

function summaryResponse() {
  var rows = rowsOf("response_summary");
  if (rows.length < 1) return "";
  var r = rows[0];
  var tiles = tile("Right level", r1(num(r.RightLevelPct)) + " %", "of the time", "good") +
              tile("Alerts sent", num(r.Alerts), "normal alerts", "info") +
              tile("Urgent repeats", num(r.UrgentRepeats), "during long crying", "warn");
  var words = "<b>In plain words:</b> the cradle picked the right level about <b>" +
    Math.round(num(r.RightLevelPct)) + " %</b> of the time. It sent <b>" + num(r.Alerts) +
    "</b> alerts and <b>" + num(r.UrgentRepeats) + "</b> urgent repeats during the pretend baby's long crying.";
  return wrap(tiles, words);
}

function summarySoothing() {
  var rows = rowsOf("soothing");
  if (rows.length === 0) return "";
  var by = {}, order = [];
  rows.forEach(function (r) {
    var f = r.FavouriteSeconds;
    if (!by[f]) { by[f] = {}; order.push(f); }
    if (r.Strategy.indexOf("Fixed") === 0) by[f].fixed = num(r.Last20MeanSeconds);
    if (r.Strategy.indexOf("Self") === 0) by[f].learn = num(r.Last20MeanSeconds);
  });
  var tiles = "", faster = [], slower = [];
  order.forEach(function (f) {
    var d = by[f];
    if (d.fixed === undefined || d.learn === undefined) return;
    var gain = (d.fixed - d.learn) / d.fixed * 100;
    tiles += tile("Baby's favourite " + f + " s", Math.abs(Math.round(gain)) + " %",
      (gain >= 0 ? "faster" : "slower") + " than fixed rocking (" + r1(d.learn) + " s against " + r1(d.fixed) + " s)",
      gain >= 0 ? "good" : "warn");
    (gain >= 0 ? faster : slower).push(f + " s");
  });
  var words = "<b>In plain words:</b> the self-learning cradle calmed the pretend baby faster than fixed rocking when the favourite was " +
    (faster.join(", ") || "none") + ".";
  if (slower.length) {
    words += " It was slightly slower when the favourite was " + slower.join(", ") +
      ", because fixed rocking was already close to perfect and learning costs a few episodes of trying.";
  }
  return wrap(tiles, words);
}

function summaryHealth() {
  var rows = rowsOf("health");
  if (rows.length === 0) return "";
  var sum = 0, fast = rows[0], slow = rows[0];
  rows.forEach(function (r) {
    sum += num(r.DetectedPct);
    if (num(r.MeanDelaySeconds) < num(fast.MeanDelaySeconds)) fast = r;
    if (num(r.MeanDelaySeconds) > num(slow.MeanDelaySeconds)) slow = r;
  });
  var tiles = tile("Faults noticed", Math.round(sum / rows.length) + " %", "average over all fault types", "good") +
    tile("Fastest", r1(num(fast.MeanDelaySeconds)) + " s", esc(fast.Fault), "info") +
    tile("Slowest", r1(num(slow.MeanDelaySeconds)) + " s", esc(slow.Fault), "warn");
  var words = "<b>In plain words:</b> the cradle noticed <b>" + Math.round(sum / rows.length) +
    " %</b> of the faults. The fastest was '" + esc(fast.Fault) + "' (about " + r1(num(fast.MeanDelaySeconds)) +
    " s) and the slowest was '" + esc(slow.Fault) + "' (about " + r1(num(slow.MeanDelaySeconds)) + " s).";
  return wrap(tiles, words);
}

function summaryResults() {
  var rows = rowsOf("results");
  if (rows.length === 0) return "";
  var maxNoise = 0;
  rows.forEach(function (r) { if (num(r.MotorNoise) > maxNoise) maxNoise = num(r.MotorNoise); });
  var top = rows.filter(function (r) { return num(r.MotorNoise) === maxNoise; });
  var cls = ["c1", "c2", "c3"], tiles = "";
  top.forEach(function (r, i) {
    tiles += tile(esc(r.Setup) + " (motor noise " + maxNoise + ")", r1(num(r.RockingWhenCalmPct)) + " %",
      "rocking when the baby is calm", cls[i % 3]);
  });
  var words = "<b>In plain words:</b> when the cradle's own motor is loud (noise " + maxNoise + "), ";
  top.forEach(function (r, i) {
    words += esc(r.Setup) + " rocked <b>" + r1(num(r.RockingWhenCalmPct)) + " %</b> of the calm time" +
      (i < top.length - 1 ? ", " : ".");
  });
  var sw = rowsOf("sweep");
  if (sw.length > 0) {
    var low = sw[0];
    words += " When the loud part of a cry reads only <b>" + num(low.CryLevel) +
      "</b> on the sensor, today's cradle missed <b>" + r1(num(low.MissedToday)) +
      " %</b> of cries and listen-pause missed <b>" + r1(num(low.MissedListenPause)) + " %</b>.";
  }
  return wrap(tiles, words);
}

function summaryFor(page) {
  if (page === "detection") return summaryDetection();
  if (page === "response") return summaryResponse();
  if (page === "soothing") return summarySoothing();
  if (page === "health") return summaryHealth();
  if (page === "results") return summaryResults();
  return "";
}

// ---------- draw the page ----------
function renderPage() {
  var main = document.getElementById("main");
  var p = CONTENT[PAGE];
  if (!p) { main.innerHTML = "<p>Page not found.</p>"; return; }
  document.title = "Cradle Labs - " + p.title;

  var html = '<section class="hero"><h1>' + p.emoji + " " + p.title +
             "</h1><p>" + p.subtitle + "</p></section>";
  html += '<details class="guide" open><summary>📖 How to read this page</summary><ul>';
  p.howto.forEach(function (line) { html += "<li>" + T(line) + "</li>"; });
  html += "</ul></details>";
  html += '<div class="try"><b>👉 Try this:</b> ' + T(p.tryThis) + "</div>";
  html += summaryFor(PAGE);

  var blocks = p.blocks;
  for (var i = 0; i < blocks.length; i++) {
    var b = blocks[i], next = blocks[i + 1];
    if (b.type === "figure" && next && next.type === "table") {
      html += '<div class="pair"><div class="fig" data-src="figures/' + b.src +
              '" data-caption="' + b.caption + '"></div><div class="tablebox">' +
              tableHtml(next.key, next.title) + "</div></div>";
      i++;
      continue;
    }
    if (b.type === "heading") html += "<h2>" + b.text + "</h2>";
    if (b.type === "figure") {
      html += '<div class="fig" data-src="figures/' + b.src +
              '" data-caption="' + b.caption + '"></div>';
    }
    if (b.type === "table") html += '<div class="tablebox">' + tableHtml(b.key, b.title) + "</div>";
    if (b.type === "text") {
      html += '<div class="card ' + (b.style || "") + '">' + T(b.html) + "</div>";
    }
  }
  main.innerHTML = html;
}

renderPage();