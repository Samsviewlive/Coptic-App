const $ = id => document.getElementById(id);
const MONTHS = ["Thout","Paopi","Hathor","Kiahk","Tobi","Meshir","Paremhat","Paremoude","Pashons","Paoni","Epip","Mesori","Nasie"];
// Spellings the data file may use for each month. Edit if your synaxarium_coptic.json differs.
const ALIASES = [["Tout","Thout","Tut"],["Baba","Paopi","Babah"],["Hatour","Hathor","Hator","Hatur"],["Kiahk","Koiak","Kyahk"],["Toba","Tobi","Tubah"],["Amshir","Meshir"],["Baramhat","Paremhat"],["Baramouda","Paremoude","Baramoudah","Baramundah"],["Bashans","Pashons","Pachans"],["Paona","Paoni","Baouna"],["Epep","Epip","Abib","Apip"],["Mesra","Mesori","Misra"],["Nasie","Nasi","Nesi"]];
const GM = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const EPOCH = 103605;
// Key = "monthIndex-day". Check against your church calendar; Easter-based feasts are not included yet.
const FEASTS = {"0-1":"Nayrouz (Coptic New Year)","0-17":"Feast of the Cross","3-29":"Nativity of Christ","4-6":"Circumcision of Christ","4-11":"Theophany","4-13":"Wedding at Cana","5-8":"Presentation of Christ in the Temple","6-10":"Finding of the Cross","6-29":"Annunciation","8-24":"Entry of the Lord into Egypt","10-5":"Feast of the Apostles","11-13":"Transfiguration","11-16":"Dormition of the Virgin"};

function toCoptic(d) {
  const days = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) + 719163;
  const year = Math.floor((4 * (days - EPOCH) + 1463) / 1461);
  const start = EPOCH - 1 + 365 * (year - 1) + Math.floor(year / 4) + 1;
  const month = Math.floor((days - start) / 30);
  return { year, month, day: days - start - month * 30 + 1 };
}
const fmt = d => { const c = toCoptic(d); return c.day + " " + MONTHS[c.month] + " " + c.year + " A.M."; };
const same = (a, b) => a.toDateString() === b.toDateString();
function getFast(d, c) {
  if ((c.month === 2 && c.day >= 16) || (c.month === 3 && c.day <= 28)) return "Nativity Fast";
  if (c.month === 11 && c.day <= 15) return "Fast of the Virgin";
  if (d.getDay() === 3 || d.getDay() === 5) return "Weekly fast (Wednesday and Friday)";
  return null;
}

let DATA = {};
fetch("synaxarium_coptic.json").then(r => r.json()).then(d => { DATA = d; renderDetail(); }).catch(() => {});
function entryFor(c) {
  for (const a of ALIASES[c.month]) { const e = DATA[c.day + " " + a]; if (e) return e; }
  return null;
}

let today = new Date(), vy = today.getFullYear(), vm = today.getMonth(), sel = new Date(today.getFullYear(), today.getMonth(), today.getDate());

function renderToday() { $("copticToday").textContent = fmt(today); $("gregToday").textContent = today.toDateString(); }

function renderGrid() {
  const g = $("grid"); g.innerHTML = "";
  $("monthTitle").textContent = GM[vm] + " " + vy;
  DOW.forEach(n => { const e = document.createElement("div"); e.className = "dow"; e.textContent = n; g.appendChild(e); });
  for (let i = 0; i < new Date(vy, vm, 1).getDay(); i++) { const e = document.createElement("div"); e.className = "cell empty"; g.appendChild(e); }
  for (let d = 1; d <= new Date(vy, vm + 1, 0).getDate(); d++) {
    const date = new Date(vy, vm, d), c = toCoptic(date), e = document.createElement("div");
    e.className = "cell" + (same(date, today) ? " today" : "") + (same(date, sel) ? " sel" : "") + (FEASTS[c.month + "-" + c.day] ? " feast" : "");
    e.innerHTML = d + "<small>" + (c.day === 1 ? c.day + " " + MONTHS[c.month] : c.day) + "</small>";
    e.onclick = () => { sel = date; renderGrid(); renderDetail(); };
    g.appendChild(e);
  }
}

function renderDetail() {
  const c = toCoptic(sel), f = FEASTS[c.month + "-" + c.day], fast = getFast(sel, c), e = entryFor(c);
  let h = "<strong>" + sel.toDateString() + "</strong><br>" + fmt(sel);
  if (f) h += "<p class='tag feast'>Feast: " + f + "</p>";
  if (fast) h += "<p class='tag fast'>Fast: " + fast + "</p>";
  if (e && e.feasts && e.feasts.length) h += "<h3>Commemorated today</h3><ul>" + e.feasts.map(x => "<li>" + x + "</li>").join("") + "</ul>";
  $("detail").innerHTML = h;
}

let lang = "en", words = [], hymn = null;
let sec = null, lastK = -1;
function renderHymns() {
  $("sectionList").innerHTML = (window.HYMN_SECTIONS || []).map((s, i) =>
    "<button class='secCard' data-i='" + i + "'><img src='" + s.logo + "' alt=''><span>" + esc(s.title) + "</span></button>").join("");
}
function buildWords(list) {
  const box = $("synText"), au = $("audio");
  lastK = -1;
  return list.map(w => {
    const s = document.createElement("span"); s.className = "w"; s.textContent = w[0] + " ";
    s.onclick = () => { au.currentTime = w[1]; au.play(); };
    box.appendChild(s); return { t: w[1], el: s };
  });
}
function renderHymn() {
  const box = $("synText"), au = $("audio"), a = hymn && hymn[lang];
  const only = hymn && hymn.src;
  document.querySelector("#hymnView .langs").style.display = only ? "none" : "flex";
  if (only) {
    box.innerHTML = ""; words = []; box.dir = "ltr"; box.className = "en";
    au.style.display = "block"; au.src = hymn.src;
    const list = (window.HYMN_WORDS || {})[hymn.src];
    if (list && list.length) words = buildWords(list);
    else box.innerHTML = "<p class='muted'>The words for this hymn have not been added yet.</p>";
    return;
  }
  box.innerHTML = ""; words = []; box.dir = lang === "ar" ? "rtl" : "ltr"; box.className = lang;
  if (a) {
    au.style.display = "block"; au.src = a.src;
    words = a.words.map(w => {
      const s = document.createElement("span"); s.className = "w"; s.textContent = w[0] + " ";
      s.onclick = () => { au.currentTime = w[1]; au.play(); };
      box.appendChild(s); return { t: w[1], el: s };
    });
  } else {
    au.removeAttribute("src"); au.style.display = "none";
    box.textContent = "No text for this language yet.";
  }
}
$("sectionList").onclick = e => {
  const b = e.target.closest(".secCard");
  if (!b) return;
  sec = window.HYMN_SECTIONS[+b.dataset.i]; $("secTitle").textContent = sec.title;
  $("hymnItems").innerHTML = sec.hymns.length
    ? sec.hymns.map((h, i) => "<button class='hymnBtn' data-i='" + i + "'>" + esc(h.title) + "</button>").join("")
    : "<p class='muted'>No hymns added yet. Add them in hymns-data.js.</p>";
  $("sectionList").hidden = true; $("hymnList").hidden = false;
};
$("secBack").onclick = () => { $("hymnList").hidden = true; $("sectionList").hidden = false; };
$("hymnItems").onclick = e => {
  const i = e.target.dataset.i;
  if (i === undefined) return;
  hymn = sec.hymns[+i]; $("hymnTitle").textContent = hymn.title;
  $("hymnList").hidden = true; $("hymnView").hidden = false; renderHymn();
};
$("hymnBack").onclick = () => { $("audio").pause(); $("hymnView").hidden = true; $("hymnList").hidden = false; };
$("audio").onerror = () => {
  $("synText").textContent = "Could not load " + ($("audio").getAttribute("src") || "the audio file") + ". Check that the file is in the audio folder next to index.html.";
};
$("audio").ontimeupdate = () => {
  const t = $("audio").currentTime; let k = -1;
  words.forEach((w, i) => { if (w.t <= t) k = i; });
  words.forEach((w, i) => w.el.classList.toggle("cur", i === k));
  if (k !== lastK) { lastK = k; if (k >= 0) words[k].el.scrollIntoView({ block: "center", behavior: "smooth" }); }
};
$("langEn").onclick = () => { lang = "en"; $("langEn").classList.add("on"); $("langAr").classList.remove("on"); renderHymn(); };
$("langAr").onclick = () => { lang = "ar"; $("langAr").classList.add("on"); $("langEn").classList.remove("on"); renderHymn(); };

function showPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === id));
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("active", b.dataset.page === id));
}
document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => showPage(b.dataset.page));

const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Kinds of service shown when the event type is "Service". Add more names here.
const SERVICE_TYPES = ["Liturgy", "Other service"];
$("evService").innerHTML = SERVICE_TYPES.map(s => "<option>" + s + "</option>").join("");
const syncService = () => { $("evService").style.display = $("evType").value === "Service" ? "" : "none"; };
$("evType").onchange = syncService; syncService();
let events = []; try { events = JSON.parse(localStorage.getItem("events") || "[]"); } catch (e) {}
function renderEv() {
  events.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  $("evList").innerHTML = events.map((e, i) => "<li><span><strong>" + e.type + "</strong> " + e.date + " " + e.time + "<br>" + esc(e.note) + "</span><button data-i='" + i + "'>Delete</button></li>").join("") || "<li class='muted'>No events yet.</li>";
}
$("evAdd").onclick = () => {
  if (!$("evDate").value) return;
  events.push({ type: $("evType").value === "Service" ? "Service: " + $("evService").value : $("evType").value, date: $("evDate").value, time: $("evTime").value, note: $("evNote").value });
  try { localStorage.setItem("events", JSON.stringify(events)); } catch (e) {}
  $("evNote").value = ""; renderEv();
};
$("evList").onclick = e => {
  const i = e.target.dataset.i;
  if (i !== undefined) { events.splice(+i, 1); try { localStorage.setItem("events", JSON.stringify(events)); } catch (x) {} renderEv(); }
};
$("prev").onclick = () => { if (--vm < 0) { vm = 11; vy--; } renderGrid(); };
$("next").onclick = () => { if (++vm > 11) { vm = 0; vy++; } renderGrid(); };
setInterval(() => { const n = new Date(); if (!same(n, today)) { today = n; renderToday(); renderGrid(); } }, 60000);

renderToday(); renderGrid(); renderDetail(); renderEv(); renderHymns();

// Customization: appearance, text size and banner color are saved on the device.
let prefs = { theme: "auto", size: "medium", color: "blue" };
try { Object.assign(prefs, JSON.parse(localStorage.getItem("prefs") || "{}")); } catch (e) {}
const OPTS = [["optTheme", "theme"], ["optSize", "size"], ["optColor", "color"]];
function applyPrefs() {
  const r = document.documentElement;
  if (prefs.theme === "auto") r.removeAttribute("data-theme"); else r.dataset.theme = prefs.theme;
  r.dataset.size = prefs.size; r.dataset.accent = prefs.color;
  OPTS.forEach(([id, k]) => $(id).querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === prefs[k])));
}
OPTS.forEach(([id, k]) => $(id).onclick = e => {
  const b = e.target.closest("button");
  if (!b) return;
  prefs[k] = b.dataset.v;
  try { localStorage.setItem("prefs", JSON.stringify(prefs)); } catch (x) {}
  applyPrefs();
});
$("gear").onclick = () => { $("settings").hidden = false; };
$("setClose").onclick = () => { $("settings").hidden = true; };
$("settings").onclick = e => { if (e.target === $("settings")) $("settings").hidden = true; };
applyPrefs();
