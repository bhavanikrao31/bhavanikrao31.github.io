// The three cradle brains and the scorer, written in JavaScript.
var STEP_S = 0.05;   // one reading = 50 ms, like the ESP32

// seeded random numbers (same seed = same numbers)
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The simple brain (like the ESP32 code): noise above the threshold for a
// while = crying. While rocking it also hears its own motor.
function plainBrain(level, threshold, confirmS, gapS, calmS, motorNoise, seed) {
  var rand = mulberry32(seed * 104729 + 1);
  var n = level.length;
  var confirm = Math.round(confirmS / STEP_S);
  var gap = Math.round(gapS / STEP_S);
  var calm = Math.round(calmS / STEP_S);
  var rocking = new Uint8Array(n);
  var starts = [];
  var on = false, loudStart = -1, lastLoud = -1;
  for (var i = 0; i < n; i++) {
    var heard = level[i];
    if (on) heard += motorNoise * rand();          // the cradle hears itself
    if (heard > threshold) {
      lastLoud = i;
      if (loudStart < 0) loudStart = i;
    }
    if (loudStart >= 0 && i - lastLoud > gap) loudStart = -1;
    if (!on && loudStart >= 0 && i - loudStart >= confirm) {
      on = true;
      starts.push(i);
    }
    if (on && lastLoud >= 0 && i - lastLoud > calm) {
      on = false;
      loudStart = -1;
    }
    rocking[i] = on ? 1 : 0;
  }
  return { rocking: rocking, starts: starts };
}

// Listen-pause: rock in bursts, ignore sound while the motor moves, then
// pause and listen. A score (not a timer) decides if it is crying.
function listenBrain(level, threshold, add, sub, startPts, resumePts, burstS, settleS, listenS) {
  var n = level.length;
  var burst = Math.round(burstS / STEP_S);
  var settle = Math.round(settleS / STEP_S);
  var listen = Math.round(listenS / STEP_S);
  var rocking = new Uint8Array(n);
  var starts = [];
  var on = false, pausing = false, points = 0, timer = 0;
  for (var i = 0; i < n; i++) {
    var loud = level[i] > threshold;
    if (!on) {
      points = loud ? points + add : Math.max(0, points - sub);
      if (points >= startPts) {
        on = true; pausing = false; points = 0; timer = 0;
        starts.push(i);
      }
    } else if (!pausing) {
      timer++;
      if (timer >= burst) { pausing = true; points = 0; timer = 0; }
    } else {
      timer++;
      if (timer > settle) {
        points = loud ? points + add : Math.max(0, points - sub);
        if (points >= resumePts) {
          pausing = false; points = 0; timer = 0;       // still crying: rock again
        } else if (timer >= settle + listen) {
          on = false; pausing = false; points = 0;      // quiet: baby is calm
        }
      }
    }
    rocking[i] = (on && !pausing) ? 1 : 0;
  }
  return { rocking: rocking, starts: starts };
}

// Scores a brain against the truth (when a baby really cried).
function scoreBrain(rocking, isCry, starts, minutes) {
  var n = isCry.length, cries = 0, missed = 0, delays = [], i = 0;
  while (i < n) {
    if (isCry[i]) {
      var a = i;
      while (i < n && isCry[i]) i++;
      var b = i - 1, first = -1;
      cries++;
      for (var k = a; k <= b; k++) {
        if (rocking[k]) { first = k - a; break; }
      }
      if (first < 0) missed++;
      else if (first > 0) delays.push(first * STEP_S);
    } else {
      i++;
    }
  }
  var falseStarts = 0;
  starts.forEach(function (s) { if (!isCry[s]) falseStarts++; });
  var wasted = 0;
  for (i = 0; i < n; i++) if (rocking[i] && !isCry[i]) wasted++;
  var delay = NaN;
  if (delays.length) {
    delay = delays.reduce(function (x, y) { return x + y; }, 0) / delays.length;
  }
  return {
    cries: cries,
    missedPct: cries ? 100 * missed / cries : 0,
    delay: delay,
    falsePerHour: falseStarts * 60 / minutes,
    wastedPct: 100 * wasted / n
  };
}

// Lists each stretch of rocking (for the table).
function sessionsOf(rocking, isCry, label) {
  var rows = [], n = rocking.length, i = 0;
  while (i < n) {
    if (rocking[i]) {
      var a = i, during = false;
      while (i < n && rocking[i]) {
        if (isCry[i]) during = true;
        i++;
      }
      rows.push({ setup: label, start: a * STEP_S, len: (i - a) * STEP_S, cry: during });
    } else {
      i++;
    }
  }
  return rows;
}