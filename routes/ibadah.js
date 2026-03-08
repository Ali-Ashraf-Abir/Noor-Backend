const express = require("express");
const router  = express.Router();


const {
  getSalahLogs, getTodayLog, upsertSalahLog, updateSinglePrayer,
  getTasbihs, createTasbih, incrementTasbih, resetTasbih, deleteTasbih,
} = require("../controllers/ibadahController");
const { protect } = require("../middleware/auth");

// ── Salah ──────────────────────────────────────────────────────────────────
router.get   ("/salah",         protect, getSalahLogs);
router.get   ("/salah/today",   protect, getTodayLog);
router.post  ("/salah",         protect, upsertSalahLog);
router.patch ("/salah/prayer",  protect, updateSinglePrayer);

// ── Tasbih ─────────────────────────────────────────────────────────────────
router.get   ("/tasbih",              protect, getTasbihs);
router.post  ("/tasbih",              protect, createTasbih);
router.patch ("/tasbih/:id/increment",protect, incrementTasbih);
router.patch ("/tasbih/:id/reset",    protect, resetTasbih);
router.delete("/tasbih/:id",          protect, deleteTasbih);

module.exports = router;

// In your app.js / server.js add:
// const ibadahRoutes = require("./routes/ibadah");
// app.use("/api", ibadahRoutes);