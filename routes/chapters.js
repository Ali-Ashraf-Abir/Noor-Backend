const express = require('express');
const router = express.Router();
const {
  getChapters,
  getChapter,
  getChaptersByCategory,
  createChapter,
  updateChapter,
  deleteChapter
} = require('../controllers/chapterController');
const { protect, adminOnly } = require('../middleware/auth');

// Public routes (but optionally authenticated for XP)
router.get('/', getChapters);
router.get('/category/:slug', getChaptersByCategory);
router.get('/:id', protect, getChapter); // protect so we can award XP

// Admin routes
router.post('/', protect, adminOnly, createChapter);
router.put('/:id', protect, adminOnly, updateChapter);
router.delete('/:id', protect, adminOnly, deleteChapter);

module.exports = router;