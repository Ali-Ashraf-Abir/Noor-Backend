const mongoose = require("mongoose");

const tasbihSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name:      { type: String, required: true },          // e.g. "SubhanAllah"
  arabic:    { type: String, default: "" },             // e.g. "سُبْحَانَ اللَّهِ"
  target:    { type: Number, default: 33 },             // goal count
  count:     { type: Number, default: 0 },
  totalEver: { type: Number, default: 0 },              // cumulative all-time
  color:     { type: String, default: "#c9a84c" },
  isPreset:  { type: Boolean, default: false },
}, {
  timestamps: true,
});

module.exports = mongoose.model("Tasbih", tasbihSchema);