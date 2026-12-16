/* QuizArena Django admin color schemes.
   Pick a color in the sidebar; the whole admin (buttons, links,
   active menu, sidebar gradient) follows it and is remembered. */
(function () {
  var SCHEMES = {
    indigo: {
      name: "Indigo", accent: "#4f46e5", deep: "#1e1b4b",
      primary: ["238 242 255","224 231 255","199 210 254","165 180 252","129 140 248","99 102 241","79 70 229","67 56 202","55 48 163","49 46 129","30 27 75"]
    },
    emerald: {
      name: "Emerald", accent: "#059669", deep: "#022c22",
      primary: ["236 253 245","209 250 229","167 243 208","110 231 183","52 211 153","16 185 129","5 150 105","4 120 87","6 95 70","6 78 59","2 44 34"]
    },
    violet: {
      name: "Violet", accent: "#7c3aed", deep: "#2e1065",
      primary: ["245 243 255","237 233 254","221 214 254","196 181 253","167 139 250","139 92 246","124 58 237","109 40 217","91 33 182","76 29 149","46 16 101"]
    },
    rose: {
      name: "Rose", accent: "#e11d48", deep: "#4c0519",
      primary: ["255 241 242","255 228 230","254 205 211","253 164 175","251 113 133","244 63 94","225 29 72","190 18 60","159 18 57","136 19 55","76 5 25"]
    },
    amber: {
      name: "Amber", accent: "#d97706", deep: "#451a03",
      primary: ["255 251 235","254 243 199","253 230 138","252 211 77","251 191 36","245 158 11","217 119 6","180 83 9","146 64 14","120 53 15","69 26 3"]
    },
    sky: {
      name: "Sky", accent: "#0284c7", deep: "#082f49",
      primary: ["240 249 255","224 242 254","186 230 253","125 211 252","56 189 248","14 165 233","2 132 199","3 105 161","7 89 133","12 74 110","8 47 73"]
    }
  };
  var WEIGHTS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  var KEY = "quizarena-django-admin-scheme";

  function apply(id) {
    var scheme = SCHEMES[id] || SCHEMES.indigo;
    var root = document.documentElement;
    WEIGHTS.forEach(function (weight, i) {
      root.style.setProperty("--color-primary-" + weight, scheme.primary[i]);
    });
    root.style.setProperty("--qa-accent", scheme.accent);
    root.style.setProperty("--qa-deep", scheme.deep);
    try { localStorage.setItem(KEY, id); } catch (e) {}
    document.querySelectorAll(".qa-scheme-dot").forEach(function (dot) {
      dot.classList.toggle("qa-active", dot.dataset.scheme === id);
    });
    var label = document.querySelector(".qa-scheme-name");
    if (label) label.textContent = "Current: " + scheme.name;
  }

  function current() {
    try { return localStorage.getItem(KEY) || "indigo"; } catch (e) { return "indigo"; }
  }

  // Apply as early as possible to avoid a color flash
  apply(current());

  document.addEventListener("DOMContentLoaded", function () {
    apply(current());
    var sidebar = document.getElementById("nav-sidebar-inner");
    if (!sidebar || sidebar.querySelector(".qa-scheme-picker")) return;

    var picker = document.createElement("div");
    picker.className = "qa-scheme-picker";
    picker.innerHTML =
      "<p>Color Scheme</p>" +
      '<div class="qa-scheme-dots">' +
      Object.keys(SCHEMES).map(function (id) {
        return (
          '<button type="button" class="qa-scheme-dot" data-scheme="' + id +
          '" title="' + SCHEMES[id].name + '" aria-label="' + SCHEMES[id].name +
          ' color scheme" style="background:' + SCHEMES[id].accent + '"></button>'
        );
      }).join("") +
      "</div>" +
      '<p class="qa-scheme-name"></p>';

    picker.querySelectorAll(".qa-scheme-dot").forEach(function (dot) {
      dot.addEventListener("click", function () { apply(dot.dataset.scheme); });
    });
    sidebar.appendChild(picker);
    apply(current());
  });
})();
