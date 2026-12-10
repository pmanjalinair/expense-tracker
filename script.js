const SYM = { INR: "₹", USD: "$", EUR: "€" };
const shiftDay = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const daysLeft = (d) => Math.round((new Date(d + "T00:00:00") - new Date().setHours(0, 0, 0, 0)) / 86400000);
const monthlyOf = (s) => (s.cycle === "Yearly" ? +s.amount / 12 : +s.amount);

const samples = () => [
  { id: "1", name: "Netflix", amount: 649, cycle: "Monthly", cat: "Entertainment", start: shiftDay(-90), next: shiftDay(2), method: "UPI", status: "Active" },
  { id: "2", name: "Spotify", amount: 119, cycle: "Monthly", cat: "Music", start: shiftDay(-150), next: shiftDay(5), method: "Credit Card", status: "Active" },
  { id: "3", name: "YouTube Premium", amount: 149, cycle: "Monthly", cat: "Entertainment", start: shiftDay(-60), next: shiftDay(10), method: "UPI", status: "Active" },
  { id: "4", name: "Amazon Prime", amount: 1499, cycle: "Yearly", cat: "Entertainment", start: shiftDay(-200), next: shiftDay(16), method: "Debit Card", status: "Active" },
  { id: "5", name: "Google One", amount: 1950, cycle: "Yearly", cat: "Cloud", start: shiftDay(-120), next: shiftDay(-1), method: "UPI", status: "Active" },
  { id: "6", name: "Canva", amount: 499, cycle: "Monthly", cat: "Productivity", start: shiftDay(-45), next: shiftDay(14), method: "Credit Card", status: "Active" },
  { id: "7", name: "Microsoft 365", amount: 6199, cycle: "Yearly", cat: "Productivity", start: shiftDay(-180), next: shiftDay(25), method: "UPI", status: "Cancelled" },
];

let subs = JSON.parse(localStorage.getItem("st_subs")) || samples();
let cfg = JSON.parse(localStorage.getItem("st_cfg")) || { name: "User", email: "user@mail.com", curr: "INR", theme: "light", rem: true };
let charts = {};

const fmt = (n) => `${SYM[cfg.curr] || "₹"}${Math.round(n || 0).toLocaleString("en-IN")}`;
const persist = () => { localStorage.setItem("st_subs", JSON.stringify(subs)); localStorage.setItem("st_cfg", JSON.stringify(cfg)); };

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg; el.classList.remove("hidden");
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.add("hidden"), 2500);
}

function go(page) {
  document.querySelectorAll(".page").forEach((p) => p.classList.toggle("active", p.id === `page-${page}`));
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.page === page));
  document.getElementById("pageTitle").textContent = page[0].toUpperCase() + page.slice(1);
  document.getElementById("sidebar").classList.remove("open");
  if (page === "analytics") renderAnalytics();
}

function renderDash() {
  document.body.classList.toggle("soft", cfg.theme === "soft");
  const active = subs.filter((s) => s.status === "Active");
  const mSpend = active.reduce((a, b) => a + monthlyOf(b), 0);
  const up = active.filter((s) => daysLeft(s.next) >= 0).sort((a, b) => new Date(a.next) - new Date(b.next));
  const wk = active.filter((s) => daysLeft(s.next) >= 0 && daysLeft(s.next) <= 7);

  kMonthly.textContent = fmt(mSpend);
  kActive.textContent = active.length;
  kUpcoming.textContent = up.length;
  kWeek.textContent = wk.length;

  dashUpcoming.innerHTML = up.slice(0, 4).map((s) => `<div class="item-row"><div><strong>${s.name}</strong><div class="muted">In ${daysLeft(s.next)}d</div></div><strong>${fmt(s.amount)}</strong></div>`).join("") || `<p class="muted">None</p>`;
  dashTop.innerHTML = [...active].sort((a, b) => monthlyOf(b) - monthlyOf(a)).slice(0, 4).map((s) => `<div class="item-row"><div><strong>${s.name}</strong><div class="muted">${s.cat}</div></div><strong>${fmt(monthlyOf(s))}/mo</strong></div>`).join("") || `<p class="muted">None</p>`;
}

function renderSubs() {
  const q = searchInput.value.toLowerCase(), c = catFilter.value, so = sortSelect.value;
  const list = subs.filter((s) => (s.name.toLowerCase().includes(q) || s.cat.toLowerCase().includes(q)) && (c === "All" || s.cat === c))
    .sort((a, b) => so === "high" ? monthlyOf(b) - monthlyOf(a) : so === "low" ? monthlyOf(a) - monthlyOf(b) : new Date(a.next) - new Date(b.next));

  subsGrid.innerHTML = list.length ? list.map((s) => `
    <div class="card sub-card">
      <div class="sub-top"><div class="avatar">${s.name.slice(0, 2).toUpperCase()}</div><div><strong>${s.name}</strong><div class="muted">${s.cat}</div></div><span class="pill ${s.status === "Active" ? "active-pill" : "cancel-pill"}">${s.status}</span></div>
      <div class="sub-price">${fmt(s.amount)} <span>/ ${s.cycle}</span></div>
      <div class="muted">Next: ${s.next} • ${s.method}</div>
      <div class="sub-btns"><button onclick="alert('${s.name}\\nStart: ${s.start}\\nNext: ${s.next}\\nMethod: ${s.method}\\nStatus: ${s.status}')">View</button><button onclick="openModal('${s.id}')">Edit</button><button onclick="delSub('${s.id}')">Delete</button></div>
    </div>`).join("") : `<div class="card muted">No subscriptions match.</div>`;
}

function renderUpcoming() {
  const list = subs.filter((s) => s.status === "Active").sort((a, b) => new Date(a.next) - new Date(b.next));
  timelineList.innerHTML = list.map((s) => {
    const d = daysLeft(s.next);
    const cls = d < 0 ? "late" : d <= 5 ? "soon" : "ok";
    const tag = d < 0 ? `Overdue (${-d}d)` : d === 0 ? "Due Today" : `${d}d left`;
    return `<div class="item-row ${cls}"><div><strong>${s.name}</strong><div class="muted">${s.next} • ${s.method}</div></div><div><strong>${fmt(s.amount)}</strong> <span class="muted">(${tag})</span></div></div>`;
  }).join("") || `<p class="muted">No active renewals.</p>`;
}

function renderAnalytics() {
  const active = subs.filter((s) => s.status === "Active");
  const m = active.reduce((a, b) => a + monthlyOf(b), 0);
  const top = [...active].sort((a, b) => monthlyOf(b) - monthlyOf(a))[0];
  aMonthly.textContent = fmt(m); aYearly.textContent = fmt(m * 12);
  aTop.textContent = top ? `${top.name} (${fmt(monthlyOf(top))})` : "—";

  const byCat = {}; active.forEach((s) => (byCat[s.cat] = (byCat[s.cat] || 0) + monthlyOf(s)));
  charts.cat?.destroy();
  charts.cat = new Chart(catChart, { type: "doughnut", data: { labels: Object.keys(byCat), datasets: [{ data: Object.values(byCat).map(Math.round), backgroundColor: ["#8175E8", "#35A879", "#F2A65A", "#E46B78"] }] } });

  charts.tr?.destroy();
  charts.tr = new Chart(trendChart, { type: "line", data: { labels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], datasets: [{ label: "Spend", data: [.8, .85, .9, .94, .98, 1].map((x) => Math.round(m * x)), borderColor: "#8175E8", tension: .35 }] } });
}

function openModal(id = "") {
  subForm.reset(); fId.value = id; fStart.value = shiftDay(0); fNext.value = shiftDay(30);
  modalTitle.textContent = id ? "Edit Subscription" : "Add Subscription";
  if (id) { const s = subs.find((x) => x.id === id); fName.value = s.name; fAmount.value = s.amount; fCycle.value = s.cycle; fCat.value = s.cat; fMethod.value = s.method; fStart.value = s.start; fNext.value = s.next; fStatus.value = s.status; }
  modal.classList.remove("hidden");
}

subForm.onsubmit = (e) => {
  e.preventDefault();
  if (!fName.value.trim() || +fAmount.value <= 0) return toast("Enter valid details.");
  const rec = { id: fId.value || String(Date.now()), name: fName.value.trim(), amount: +fAmount.value, cycle: fCycle.value, cat: fCat.value, method: fMethod.value, start: fStart.value, next: fNext.value, status: fStatus.value };
  subs = fId.value ? subs.map((s) => (s.id === fId.value ? rec : s)) : [...subs, rec];
  persist(); modal.classList.add("hidden"); renderAll(); toast("Saved.");
};

function delSub(id) {
  if (!confirm("Delete this subscription?")) return;
  subs = subs.filter((s) => s.id !== id);
  persist(); renderAll(); toast("Deleted.");
}

saveSetBtn.onclick = () => { cfg = { name: setName.value || "User", email: setEmail.value, curr: setCurr.value, theme: setTheme.value, rem: setRem.checked }; persist(); renderAll(); toast("Settings saved."); };
resetBtn.onclick = () => { subs = samples(); persist(); renderAll(); toast("Samples restored."); };
clearBtn.onclick = () => { if (confirm("Clear all subscriptions?")) { subs = []; persist(); renderAll(); toast("Cleared."); } };

document.querySelectorAll(".nav-btn").forEach((b) => (b.onclick = () => go(b.dataset.page)));
menuBtn.onclick = () => sidebar.classList.toggle("open");
addBtn.onclick = () => openModal();
cancelModal.onclick = () => modal.classList.add("hidden");
[searchInput, catFilter, sortSelect].forEach((el) => (el.oninput = el.onchange = renderSubs));

function renderAll() {
  setName.value = cfg.name; setEmail.value = cfg.email; setCurr.value = cfg.curr; setTheme.value = cfg.theme; setRem.checked = cfg.rem;
  renderDash(); renderSubs(); renderUpcoming();
  if (document.getElementById("page-analytics").classList.contains("active")) renderAnalytics();
}

lucide.createIcons();
renderAll();