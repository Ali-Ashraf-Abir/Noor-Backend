const SalahLog = require("../models/SalahLog");
const Tasbih   = require("../models/Tasbih");

const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

// ─────────────────────────────────────────────────────────────────────────────
// SALAH TRACKER
// ─────────────────────────────────────────────────────────────────────────────

// GET /salah?days=30   → logs for last N days
const getSalahLogs = async (req, res) => {
  try {
    const days  = Math.min(parseInt(req.query.days) || 30, 365);
    const since = new Date();
    since.setDate(since.getDate() - days);
    const sinceStr = since.toISOString().slice(0, 10);

    const logs = await SalahLog.find({
      userId: req.user.id,
      date:   { $gte: sinceStr },
    }).sort({ date: -1 });

    // Build streak
    const logMap = Object.fromEntries(logs.map(l => [l.date, l]));
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const log = logMap[key];
      const allDone = log && PRAYERS.every(p =>
        log.prayers.some(pr => pr.name === p && pr.status !== "missed")
      );
      if (allDone) streak++;
      else if (i > 0) break; // allow today to be incomplete
    }

    // Stats over the fetched window
    let totalLogged = 0, totalMissed = 0, totalOnTime = 0, totalLate = 0, totalQadha = 0;
    logs.forEach(log => {
      log.prayers.forEach(p => {
        totalLogged++;
        if (p.status === "onTime") totalOnTime++;
        else if (p.status === "late")   totalLate++;
        else if (p.status === "missed") totalMissed++;
        else if (p.status === "qadha")  totalQadha++;
      });
    });

    res.json({
      success: true,
      streak,
      stats: { totalLogged, totalOnTime, totalLate, totalMissed, totalQadha },
      logs,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /salah/today  → today's log (or empty shell)
const getTodayLog = async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    let log = await SalahLog.findOne({ userId: req.user.id, date: today });
    if (!log) {
      log = { userId: req.user.id, date: today, prayers: [] };
    }
    res.json({ success: true, log });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /salah  → upsert today's full prayer array
// body: { date, prayers: [{ name, status, note }] }
const upsertSalahLog = async (req, res) => {
  try {
    const { date, prayers } = req.body;
    if (!date || !Array.isArray(prayers))
      return res.status(400).json({ success: false, message: "date and prayers[] required." });

    // Validate entries
    for (const p of prayers) {
      if (!PRAYERS.includes(p.name))
        return res.status(400).json({ success: false, message: `Invalid prayer name: ${p.name}` });
    }

    const log = await SalahLog.findOneAndUpdate(
      { userId: req.user.id, date },
      { $set: { prayers } },
      { upsert: true, new: true }
    );

    res.json({ success: true, log });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /salah/prayer  → update a single prayer in today's log
// body: { name, status, note? }
const updateSinglePrayer = async (req, res) => {
  try {
    const { name, status, note = "" } = req.body;
    if (!PRAYERS.includes(name))
      return res.status(400).json({ success: false, message: "Invalid prayer name." });

    const today = new Date().toISOString().slice(0, 10);
    let log = await SalahLog.findOne({ userId: req.user.id, date: today });

    if (!log) {
      log = new SalahLog({ userId: req.user.id, date: today, prayers: [] });
    }

    const idx = log.prayers.findIndex(p => p.name === name);
    if (idx >= 0) {
      log.prayers[idx] = { name, status, note };
    } else {
      log.prayers.push({ name, status, note });
    }
    await log.save();

    res.json({ success: true, log });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// TASBIH
// ─────────────────────────────────────────────────────────────────────────────

const PRESETS = [
  { name: "SubhanAllah",     arabic: "سُبْحَانَ اللَّهِ",          target: 33, color: "#7eb8a0" },
  { name: "Alhamdulillah",   arabic: "الْحَمْدُ لِلَّهِ",          target: 33, color: "#c9a84c" },
  { name: "Allahu Akbar",    arabic: "اللَّهُ أَكْبَرُ",            target: 34, color: "#b07fd4" },
  { name: "Astaghfirullah",  arabic: "أَسْتَغْفِرُ اللَّهَ",        target: 100, color: "#4db8a8" },
  { name: "La ilaha illallah", arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ", target: 100, color: "#d4845a" },
];

// GET /tasbih  → get all user tasbihs (seed presets on first call)
const getTasbihs = async (req, res) => {
  try {
    let tasbihs = await Tasbih.find({ userId: req.user.id }).sort({ createdAt: 1 });

    // Seed presets for new users
    if (tasbihs.length === 0) {
      const seeded = await Tasbih.insertMany(
        PRESETS.map(p => ({ ...p, userId: req.user.id, isPreset: true }))
      );
      tasbihs = seeded;
    }

    res.json({ success: true, tasbihs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /tasbih  → create custom tasbih
const createTasbih = async (req, res) => {
  try {
    const { name, arabic = "", target = 33, color = "#c9a84c" } = req.body;
    if (!name) return res.status(400).json({ success: false, message: "name required." });

    const tasbih = await Tasbih.create({ userId: req.user.id, name, arabic, target, color });
    res.status(201).json({ success: true, tasbih });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /tasbih/:id/increment  → +1 (or +n)
const incrementTasbih = async (req, res) => {
  try {
    const by = parseInt(req.body.by) || 1;
    const tasbih = await Tasbih.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $inc: { count: by, totalEver: by } },
      { new: true }
    );
    if (!tasbih) return res.status(404).json({ success: false, message: "Tasbih not found." });
    res.json({ success: true, tasbih });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /tasbih/:id/reset  → reset current count to 0
const resetTasbih = async (req, res) => {
  try {
    const tasbih = await Tasbih.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: { count: 0 } },
      { new: true }
    );
    if (!tasbih) return res.status(404).json({ success: false, message: "Tasbih not found." });
    res.json({ success: true, tasbih });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /tasbih/:id
const deleteTasbih = async (req, res) => {
  try {
    const tasbih = await Tasbih.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!tasbih) return res.status(404).json({ success: false, message: "Tasbih not found." });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getSalahLogs, getTodayLog, upsertSalahLog, updateSinglePrayer,
  getTasbihs, createTasbih, incrementTasbih, resetTasbih, deleteTasbih,
};