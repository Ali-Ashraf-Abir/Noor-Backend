const mongoose = require("mongoose");

const prayerEntrySchema = new mongoose.Schema({
  name:   { type: String, enum: ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"], required: true },
  status: { type: String, enum: ["onTime", "late", "missed", "qadha"],       required: true },
  note:   { type: String, default: "" },
}, { _id: false });

const salahLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  date:   { type: String, required: true }, // "YYYY-MM-DD"
  prayers: [prayerEntrySchema],
}, {
  timestamps: true,
});

// One log per user per day
salahLogSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("SalahLog", salahLogSchema);