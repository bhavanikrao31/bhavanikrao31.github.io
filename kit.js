// Shared helpers for the live pages (needs brains.js loaded first).
var _p90 = 0;

// The loud part (90th percent) of real cries is set to the "cry loudness".
function cryP90() {
  if (_p90 > 0) return _p90;
  var all = [];
  CLIPS.cry.forEach(function (row) { row.forEach(function (v) { all.push(v); }); });
  all.sort(function (a, b) { return a - b; });
  _p90 = all[Math.min(all.length - 1, Math.ceil(0.9 * all.length) - 1)] || 1;
  return _p90;
}

function buildControls(list, containerId) {
  var html = "";
  list.forEach(function (c) {
    html += '<div class="ctl"><label>' + c.label + ' <span class="val" id="' + c.id + 'Val">' +
            c.value + '</span></label><input type="range" id="' + c.id + '" min="' + c.min +
            '" max="' + c.max + '" step="' + c.step + '" value="' + c.value + '"></div>';
  });
  document.getElementById(containerId).innerHTML = html;
}

function readControls(list) {
  var v = {};
  list.forEach(function (c) {
    var box = document.getElementById(c.id);
    v[c.id] = Number(box.value);
    document.getElementById(c.id + "Val").textContent = box.value;
  });
  return v;
}

function labTile(label, value, sub, cls) {
  return '<div class="tile ' + (cls || "") + '"><div class="k">' + label +
         '</div><div class="v">' + value + '</div><div class="s">' + sub + "</div></div>";
}

function fmtNum(x) { return isNaN(x) ? "n/a" : String(Math.round(x * 10) / 10); }

// a bell-shaped random number (average 0, spread 1)
function gauss(rand) {
  var u = 1 - rand(), w = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * w);
}