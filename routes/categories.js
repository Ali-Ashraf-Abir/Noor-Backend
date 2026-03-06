const express = require('express');
const router = express.Router();
const {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory
} = require('../controllers/categoryController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', getCategories);
router.get('/:slug', getCategory);
router.post('/', protect, adminOnly, createCategory);
router.put('/:slug', protect, adminOnly, updateCategory);
router.delete('/:slug', protect, adminOnly, deleteCategory);

module.exports = router;