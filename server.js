const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!ADMIN_PASSWORD || !SESSION_SECRET) {
  console.error("Set ADMIN_PASSWORD and SESSION_SECRET environment variables.");
  process.exit(1);
}

const dataFile = path.join(__dirname, "data.json");
const initial = {
  players: ["ممد", "اوشی", "رضا", "میلاد", "مهیار"].map(name => ({ name, negatives: 0 })),
  history: []
};
if (!fs.existsSync(dataFile)) fs.writeFileSync(dataFile, JSON.stringify(initial, null, 2), "utf8");

function readData() {
  try { return JSON.parse(fs.readFileSync(dataFile, "utf8")); }
  catch { return initial; }
}
function writeData(data) {
  const temp = dataFile + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(temp, dataFile);
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));
app.use(session({
  name: "league_admin",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/state", (req, res) => {
  const data = readData();
  res.json({ players: data.players, history: data.history.slice(-30).reverse(), isAdmin: !!req.session.isAdmin });
});
app.post("/api/login", (req, res) => {
  if (req.body.password !== ADMIN_PASSWORD) return res.status(401).json({ error: "رمز نادرست است." });
  req.session.isAdmin = true;
  res.json({ ok: true });
});
app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});
app.post("/api/minus", (req, res) => {
  if (!req.session.isAdmin) return res.status(403).json({ error: "فقط مدیر اجازه ثبت امتیاز دارد." });
  const { name, note } = req.body;
  const data = readData();
  const player = data.players.find(p => p.name === name);
  if (!player) return res.status(400).json({ error: "نام بازیکن معتبر نیست." });
  player.negatives += 1;
  data.history.push({ name, note: String(note || "ثبت تخلف").slice(0, 100), at: new Date().toISOString() });
  writeData(data);
  res.json({ ok: true });
});
app.post("/api/reset", (req, res) => {
  if (!req.session.isAdmin) return res.status(403).json({ error: "فقط مدیر اجازه صفرکردن امتیازها را دارد." });
  const data = readData();
  data.players.forEach(p => p.negatives = 0);
  data.history.push({ name: "مدیر", note: "امتیاز همه بازیکنان صفر شد", at: new Date().toISOString() });
  writeData(data);
  res.json({ ok: true });
});
app.listen(PORT, () => console.log(`Panel running on port ${PORT}`));
