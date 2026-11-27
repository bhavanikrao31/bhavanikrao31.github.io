// ---------- Things you may change ----------
var REPO_URL = "https://github.com/bhavanikrao31/smart-cradle-research";
var MATLAB_URL = "https://matlab.https://drive.https://drive.mathworks.com/sharing/32f9b33d-6928-4236-a010-22044b13146e.com/sharing/32f9b33d-6928-4236-a010-22044b13146e.com";

var PAGES = [
  ["index.html", "👶 Parent Hub"],
  ["lab.html", "🧪 Live Lab"],
  ["detection.html", "🎧 Detection Lab"],
  ["response.html", "🔔 Smart Response"],
  ["soothing.html", "🌙 Smart Soothing"],
  ["health.html", "🩺 Cradle Health"],
  ["results.html", "📊 Research Results"],
  ["links.html", "🔗 Links and Data"]
];

function pageName() {
  var name = location.pathname.split("/").pop();
  return name === "" ? "index.html" : name;
}

function buildNav() {
  var here = pageName();
  var html = '<div class="brand">👶 Cradle Labs</div><div class="links">';
  PAGES.forEach(function (p) {
    var mark = p[0] === here ? ' class="active"' : "";
    html += '<a href="' + p[0] + '"' + mark + ">" + p[1] + "</a>";
  });
  html += "</div>";
  document.getElementById("nav").innerHTML = html;
}

function buildFooter() {
  document.getElementById("footer").innerHTML =
    "<p>Research prototype, not a medical device. Never rely on it alone, " +
    "never leave a baby unattended, and always place a baby on the back " +
    "to sleep. All results come from simulation or recorded sounds, not " +
    "from tests on babies.</p>" +
    '<p><a href="' + REPO_URL + '" target="_blank" rel="noopener">' +
    "Code repository (private until the paper is published)</a> · " +
    '<a href="' + MATLAB_URL + '" target="_blank" rel="noopener">' +
    "MATLAB Online (where the graphs are made)</a></p>";
}

function openLightbox(src) {
  var box = document.createElement("div");
  box.className = "lightbox";
  box.innerHTML = '<img src="' + src + '" alt="Figure">';
  box.onclick = function () { box.remove(); };
  document.body.appendChild(box);
}

// Every <div class="fig" data-src="..." data-caption="..."> becomes a picture.
function fillFigures() {
  document.querySelectorAll(".fig").forEach(function (box) {
    var src = box.getAttribute("data-src");
    var caption = box.getAttribute("data-caption") || "";
    var img = new Image();
    img.onload = function () {
      box.innerHTML = "";
      img.alt = caption;
      img.title = "Click to enlarge";
      img.onclick = function () { openLightbox(img.src); };
      box.appendChild(img);
      var cap = document.createElement("div");
      cap.className = "cap";
      cap.textContent = caption;
      box.appendChild(cap);
    };
    img.onerror = function () {
      box.innerHTML = '<div class="placeholder">📈 Figure not made yet' +
        "<br><small>" + src + "</small><br>" +
        "<small>It is made by a MATLAB script in the matlab folder.</small>" +
        "</div>";
    };
    img.src = src;
  });
}

function showToast(message) {
  var old = document.querySelector(".toast");
  if (old) old.remove();
  var t = document.createElement("div");
  t.className = "toast";
  t.textContent = message;
  document.body.appendChild(t);
  setTimeout(function () { t.remove(); }, 2500);
}

document.addEventListener("DOMContentLoaded", function () {
  buildNav();
  buildFooter();
  fillFigures();
});