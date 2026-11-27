var LOG_KEY = "cradleLog";

var NIGHT = [
  { start: "23:10", level: "Fussing", minutes: 2.5, calmed: 40, did: "Lullaby played" },
  { start: "00:45", level: "Crying", minutes: 6.0, calmed: 95, did: "Rocked and alert sent" },
  { start: "02:30", level: "Crying", minutes: 9.5, calmed: 180, did: "Rocked and alert sent" },
  { start: "04:05", level: "Fussing", minutes: 3.0, calmed: 55, did: "Lullaby played" },
  { start: "05:40", level: "Crying", minutes: 4.0, calmed: 70, did: "Rocked and alert sent" }
];

var STATUS = {
  calm: ["calm", "😴", "Baby is calm", "Last upset ended 2 h 16 min ago"],
  fuss: ["fuss", "😟", "Baby is fussing",
         "A lullaby is playing. The cradle is watching closely."],
  cry: ["cry", "😭", "Baby is crying",
        "Gentle rocking is on and your phone was alerted."]
};

var HEALTH = {
  ok: ["good", "✅ <b>All good.</b> WiFi, sound sensor and motor are working."],
  wifi: ["bad", "⚠️ <b>WiFi lost.</b> The cradle cannot reach the internet, so alerts will not arrive. Check the router and the cradle's power."],
  sensor: ["bad", "⚠️ <b>Sound sensor problem.</b> The cradle may not hear the baby. Check the sensor wires, then restart the cradle."],
  motor: ["bad", "⚠️ <b>Motor problem.</b> The cradle may not rock. Check that nothing blocks the arm and restart it. Watch the baby yourself until it is fixed."]
};

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}

function readLog() {
  try { return JSON.parse(localStorage.getItem(LOG_KEY)) || []; }
  catch (e) { return []; }
}

function saveLog(list) { localStorage.setItem(LOG_KEY, JSON.stringify(list)); }

function noteText() {
  var box = document.getElementById("noteBox");
  var text = box.value;
  box.value = "";
  return text;
}

function addLog(type, note) {
  var list = readLog();
  list.push({ t: new Date().toISOString(), type: type, note: note || "" });
  saveLog(list);
  renderLog();
  showToast("Saved: " + type);
}

function quick(text) {
  var list = readLog();
  list.push({ t: new Date().toISOString(), type: "Action", note: text });
  saveLog(list);
  renderLog();
  showToast(text + " (demo)");
}

function clearLog() {
  if (confirm("Delete all saved updates on this device?")) {
    localStorage.removeItem(LOG_KEY);
    renderLog();
  }
}

function agoText(iso) {
  var mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return mins + " min ago";
  return Math.floor(mins / 60) + " h " + (mins % 60) + " min ago";
}

function lastOf(list, type) {
  for (var i = list.length - 1; i >= 0; i--) {
    if (list[i].type === type) return list[i];
  }
  return null;
}

function renderLog() {
  var list = readLog();
  [["lastFed", "Fed"], ["lastDiaper", "Diaper"], ["lastSleep", "Asleep"]]
    .forEach(function (x) {
      var item = lastOf(list, x[1]);
      document.getElementById(x[0]).textContent =
        item ? agoText(item.t) : "not logged";
    });
  var rows = "";
  list.slice(-8).reverse().forEach(function (e) {
    var when = new Date(e.t).toLocaleString([], {
      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
    });
    rows += "<tr><td>" + when + "</td><td>" + escapeHtml(e.type) +
            "</td><td>" + escapeHtml(e.note) + "</td></tr>";
  });
  document.getElementById("logBody").innerHTML =
    rows || '<tr><td colspan="3">Nothing logged yet.</td></tr>';
}

function renderNight() {
  var cries = 0, minutes = 0, calm = 0, rows = "";
  NIGHT.forEach(function (e) {
    if (e.level === "Crying") cries++;
    minutes += e.minutes;
    calm += e.calmed;
    rows += "<tr><td>" + e.start + "</td><td>" + e.level + "</td><td>" +
            e.minutes + "</td><td>" + e.calmed + "</td><td>" + e.did + "</td></tr>";
  });
  document.getElementById("nightBody").innerHTML = rows;
  document.getElementById("tileCries").textContent = cries;
  document.getElementById("tileMinutes").textContent = Math.round(minutes);
  document.getElementById("tileCalm").textContent = Math.round(calm / NIGHT.length);
}

function setStatus() {
  var d = STATUS[document.getElementById("demoState").value];
  var card = document.getElementById("statusCard");
  card.className = "big-status " + d[0];
  card.innerHTML = '<div class="emoji">' + d[1] + '</div><div class="label">' +
                   d[2] + '</div><div class="sub">' + d[3] + "</div>";
}

function setHealth() {
  var d = HEALTH[document.getElementById("demoHealth").value];
  var card = document.getElementById("healthCard");
  card.className = "card " + d[0];
  card.innerHTML = d[1];
}

function snooze() {
  localStorage.setItem("snoozeUntil", String(Date.now() + 15 * 60000));
  renderSnooze();
  showToast("Alerts paused for 15 minutes (demo)");
}

function renderSnooze() {
  var until = Number(localStorage.getItem("snoozeUntil") || 0);
  var el = document.getElementById("snoozeCard");
  if (until > Date.now()) {
    var time = new Date(until).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    el.className = "card warn";
    el.innerHTML = "🔕 Alerts are paused until <b>" + time + "</b>.";
  } else {
    el.className = "";
    el.innerHTML = "";
  }
}

document.addEventListener("DOMContentLoaded", function () {
  setStatus();
  setHealth();
  renderNight();
  renderBars();
  renderLog();
  renderSnooze();
  document.getElementById("demoState").addEventListener("change", setStatus);
  document.getElementById("demoHealth").addEventListener("change", setHealth);
});

function renderBars() {
  var hours = [22, 23, 0, 1, 2, 3, 4, 5];
  var sums = hours.map(function () { return 0; });
  NIGHT.forEach(function (e) {
    var h = parseInt(e.start.split(":")[0], 10);
    var k = hours.indexOf(h);
    if (k >= 0) sums[k] += e.minutes;
  });
  var maxv = Math.max.apply(null, sums.concat([1]));
  var html = "";
  hours.forEach(function (h, k) {
    var px = Math.round(sums[k] / maxv * 110);
    html += '<div class="bar"><div class="num">' + (sums[k] ? sums[k] : "") +
            '</div><div class="fill" style="height:' + px + 'px"></div>' +
            '<div class="lab">' + String(h).padStart(2, "0") + ":00</div></div>";
  });
  document.getElementById("bars").innerHTML = html;
  document.getElementById("tileLast").textContent = "2 h 16 min ago";
}