const $ = id => document.getElementById(id);
let isAdmin = false;
async function api(url, body) {
  const res = await fetch(url, { method: body ? "POST" : "GET", headers: body ? {"Content-Type":"application/json"} : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "خطایی رخ داد.");
  return data;
}
function say(msg, good=false) { $("message").textContent = msg; $("message").style.color = good ? "#16805a" : "#b52f42"; }
function dateText(value) { try { return new Date(value).toLocaleString("fa-IR", { dateStyle:"short", timeStyle:"short" }); } catch { return ""; } }
function render(data) {
  isAdmin = data.isAdmin;
  $("adminBadge").textContent = isAdmin ? "مدیر فعال" : "حالت مشاهده";
  $("loginBox").hidden = isAdmin;
  $("adminBox").hidden = !isAdmin;
  const sorted = [...data.players].sort((a,b) => a.negatives-b.negatives || a.name.localeCompare(b.name,"fa"));
  $("players").innerHTML = sorted.map((p,i) => `
    <div class="player">
      <div class="rank">${i+1}</div><div class="name">${p.name}</div>
      <div class="count">${p.negatives} منفی<small>امتیاز منفی</small></div>
      <button class="minus" data-name="${p.name}" ${isAdmin ? "" : "disabled"} aria-label="ثبت منفی برای ${p.name}">−</button>
    </div>`).join("");
  $("players").querySelectorAll(".minus").forEach(btn => btn.addEventListener("click", async () => {
    const name = btn.dataset.name;
    if (!confirm(`برای ${name} یک امتیاز منفی ثبت شود؟`)) return;
    try { await api("/api/minus", {name, note:"ثبت تخلف"}); say(`یک منفی برای ${name} ثبت شد.`, true); await refresh(); }
    catch(e) { say(e.message); }
  }));
  $("history").innerHTML = data.history.length ? data.history.map(h => `<div class="history-item"><strong>${h.name} — ${h.note}</strong><span>${dateText(h.at)}</span></div>`).join("") : '<p class="muted">هنوز موردی ثبت نشده است.</p>';
}
async function refresh() { try { render(await api("/api/state")); } catch(e) { say(e.message); } }
$("loginBtn").addEventListener("click", async () => {
  try { await api("/api/login", {password:$("password").value}); $("password").value=""; say("ورود موفق بود.", true); await refresh(); }
  catch(e) { say(e.message); }
});
$("password").addEventListener("keydown", e => { if(e.key==="Enter") $("loginBtn").click(); });
$("logoutBtn").addEventListener("click", async () => { await api("/api/logout", {}); say("از مدیریت خارج شدی.", true); await refresh(); });
$("resetBtn").addEventListener("click", async () => {
  if (!confirm("امتیاز منفی همه بازیکنان صفر شود؟")) return;
  try { await api("/api/reset", {}); say("امتیازها صفر شدند.", true); await refresh(); } catch(e) { say(e.message); }
});
refresh();
setInterval(refresh, 8000);
