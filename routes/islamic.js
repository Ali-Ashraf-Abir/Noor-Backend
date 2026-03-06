// routes/islamic.js
const express = require("express");
const router = express.Router();

const ISLAMIC_BASE = "https://islamicapi.com/api/v1";
const HADITH_BASE  = "https://hadithapi.com/api";

// Prayer times
router.get("/prayer-time", async (req, res) => {
  const { lat, lon, method = 3, school = 1 } = req.query;
  const url = `${ISLAMIC_BASE}/prayer-time/?lat=${lat}&lon=${lon}&method=${method}&school=${school}&api_key=${process.env.ISLAMIC_API_KEY}`;
  const data = await fetch(url).then(r => r.json());
  res.json(data);
});

// Fasting
router.get("/fasting", async (req, res) => {
  const { lat, lon, method = 3, date = "" } = req.query;
  const dateQ = date ? `&date=${date}` : "";
  const url = `${ISLAMIC_BASE}/fasting/?lat=${lat}&lon=${lon}&method=${method}&api_key=${process.env.ISLAMIC_API_KEY}${dateQ}`;
  const data = await fetch(url).then(r => r.json());
  res.json(data);
});

// Asma ul Husna
router.get("/names", async (req, res) => {
  const { language = "en" } = req.query;
  const url = `${ISLAMIC_BASE}/asma-ul-husna/?language=${language}&api_key=${process.env.ISLAMIC_API_KEY}`;
  const data = await fetch(url).then(r => r.json());
  res.json(data);
});

// Hadiths
router.get("/hadiths", async (req, res) => {
  const q = new URLSearchParams({ ...req.query, apiKey: process.env.HADITH_API_KEY });
  const data = await fetch(`${HADITH_BASE}/hadiths?${q}`).then(r => r.json());
  res.json(data);
});

// Chapters
router.get("/hadiths/:bookSlug/chapters", async (req, res) => {
  const { bookSlug } = req.params;
  const url = `${HADITH_BASE}/${bookSlug}/chapters?apiKey=${process.env.HADITH_API_KEY}`;
  const data = await fetch(url).then(r => r.json());
  res.json(data);
});

module.exports = router;