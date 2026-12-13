const $ = id => document.getElementById(id);
const MONTHS = ["Thout","Paopi","Hathor","Koiak","Tobi","Meshir","Paremhat","Paremoude","Pashons","Paoni","Epip","Mesori","Nasie"];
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
fetch("synaxarium_coptic.json").then(r => r.json()).then(d => { DATA = d; renderDetail(); renderSyn(); }).catch(() => {});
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
  h += "<button id='openSyn'>Read the Synaxarion</button>";
  $("detail").innerHTML = h;
  $("openSyn").onclick = () => showPage("page-synaxarion");
}

let lang = "en", words = [];
function renderSyn() {
  const c = toCoptic(sel), a = (window.AUDIO || {})[c.month + "-" + c.day], e = entryFor(c), box = $("synText"), au = $("audio");
  $("synTitle").textContent = fmt(sel);
  box.innerHTML = ""; words = []; box.dir = lang === "ar" ? "rtl" : "ltr"; box.className = lang;
  if (a && a[lang]) {
    au.style.display = "block"; au.src = a[lang].src;
    words = a[lang].words.map(w => {
      const s = document.createElement("span"); s.className = "w"; s.textContent = w[0] + " ";
      s.onclick = () => { au.currentTime = w[1]; au.play(); };
      box.appendChild(s); return { t: w[1], el: s };
    });
  } else {
    au.removeAttribute("src"); au.style.display = "none";
    if (lang === "en" && e) box.innerHTML = e.description;
    else box.textContent = "No entry for this language yet.";
  }
}
$("audio").ontimeupdate = () => {
  const t = $("audio").currentTime; let k = -1;
  words.forEach((w, i) => { if (w.t <= t) k = i; });
  words.forEach((w, i) => w.el.classList.toggle("cur", i === k));
};
$("langEn").onclick = () => { lang = "en"; $("langEn").classList.add("on"); $("langAr").classList.remove("on"); renderSyn(); };
$("langAr").onclick = () => { lang = "ar"; $("langAr").classList.add("on"); $("langEn").classList.remove("on"); renderSyn(); };

function showPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === id));
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("active", b.dataset.page === id));
  if (id === "page-synaxarion") renderSyn();
}
document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => showPage(b.dataset.page));

const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let events = []; try { events = JSON.parse(localStorage.getItem("events") || "[]"); } catch (e) {}
function renderEv() {
  events.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  $("evList").innerHTML = events.map((e, i) => "<li><span><strong>" + e.type + "</strong> " + e.date + " " + e.time + "<br>" + esc(e.note) + "</span><button data-i='" + i + "'>Delete</button></li>").join("") || "<li class='muted'>No events yet.</li>";
}
$("evAdd").onclick = () => {
  if (!$("evDate").value) return;
  events.push({ type: $("evType").value, date: $("evDate").value, time: $("evTime").value, note: $("evNote").value });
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

renderToday(); renderGrid(); renderDetail(); renderEv(); renderSyn();
