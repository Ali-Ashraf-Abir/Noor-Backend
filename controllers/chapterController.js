const Chapter = require('../models/Chapter');
const User = require('../models/User');
const { XP_REWARDS, calculateLevel, updateStreak } = require('../services/xpService');

// @desc    Get all chapters (with optional filter)
// @route   GET /chapters
const getChapters = async (req, res) => {
  try {
    const filter = { isPublished: true };
    if (req.query.category) filter.category = req.query.category;

    const chapters = await Chapter.find(filter)
      .select('-sections')
      .sort({ category: 1, order: 1 });

    // Build a set of completed chapter IDs for the requesting user
    let completedIds = new Set();
    if (req.user) {
      const user = await User.findById(req.user.id).select('completedChapters');
      completedIds = new Set(user.completedChapters.map(id => id.toString()));
    }

    // Group chapters by category and mark locked status
    // A chapter is unlocked if: it's order 0/1 (first in category), OR the previous chapter is completed
    const categoryMap = {};
    for (const ch of chapters) {
      if (!categoryMap[ch.category]) categoryMap[ch.category] = [];
      categoryMap[ch.category].push(ch);
    }

    const enriched = chapters.map(ch => {
      const siblings = categoryMap[ch.category]; // already sorted by order
      const idx = siblings.findIndex(s => s._id.equals(ch._id));
      const isFirst = idx === 0;
      const prevCompleted = idx > 0 && completedIds.has(siblings[idx - 1]._id.toString());
      const isLocked = !isFirst && !prevCompleted;

      return { ...ch.toObject(), isLocked };
    });

    res.json({ success: true, count: enriched.length, chapters: enriched });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single chapter by ID (marks as read + awards XP)
// @route   GET /chapters/:id
// @desc    Get single chapter by ID (marks as read + awards XP)
// @route   GET /chapters/:id
const getChapter = async (req, res) => {
  try {
    const chapter = await Chapter.findById(req.params.id);
    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found' });
    }

    // ── Lock check ──────────────────────────────────────────────────────────
    if (req.user) {
      const user = await User.findById(req.user.id);
      const completedIds = new Set(user.completedChapters.map(id => id.toString()));

      // Find the previous chapter in the same category by order
      const prevChapter = await Chapter.findOne({
        category: chapter.category,
        order: { $lt: chapter.order },
        isPublished: true,
      }).sort({ order: -1 }); // closest predecessor

      if (prevChapter && !completedIds.has(prevChapter._id.toString())) {
        return res.status(403).json({
          success: false,
          message: 'Complete the previous chapter to unlock this one',
          lockedBy: prevChapter._id,
        });
      }

      // ── XP / completion logic (unchanged) ──────────────────────────────
      let xpAwarded = 0;
      let levelUp = false;
      const alreadyCompleted = user.completedChapters.includes(chapter._id);

      if (!alreadyCompleted) {
        user.completedChapters.push(chapter._id);
        user.xp += XP_REWARDS.READ_CHAPTER;
        xpAwarded = XP_REWARDS.READ_CHAPTER;

        const oldLevel = user.level;
        const levelData = calculateLevel(user.xp);
        user.level = levelData.level;
        user.levelTitle = levelData.levelTitle;
        if (levelData.level > oldLevel) levelUp = true;

        const streakData = updateStreak(user);
        user.streak = streakData.streak;
        user.lastActiveDate = streakData.lastActiveDate;

        await user.save();
      }

      return res.json({ success: true, chapter, xpAwarded, levelUp });
    }

    // Unauthenticated — return chapter but no XP, no lock check
    res.json({ success: true, chapter, xpAwarded: 0, levelUp: false });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get chapters by category slug
// @route   GET /chapters/category/:slug
const getChaptersByCategory = async (req, res) => {
  try {
    const chapters = await Chapter.find({
      category: req.params.slug,
      isPublished: true
    })
      .select('-sections')
      .sort({ order: 1 });

    res.json({ success: true, count: chapters.length, chapters });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Upload a new chapter (admin)
// @route   POST /chapters
const createChapter = async (req, res) => {
  try {
    const {
      title, subtitle, category, era, order,
      releaseDate, estimatedReadingTime, thumbnail,
      isPublished, sections
    } = req.body;

    if (!title || !category || !sections || !Array.isArray(sections)) {
      return res.status(400).json({ success: false, message: 'title, category, and sections (array) are required' });
    }

    // Validate section types
    const validTypes = ['story', 'keyFacts', 'character', 'quiz', 'lessons'];
    for (const section of sections) {
      if (!validTypes.includes(section.type)) {
        return res.status(400).json({
          success: false,
          message: `Invalid section type: "${section.type}". Must be one of: ${validTypes.join(', ')}`
        });
      }
    }

    const chapter = await Chapter.create({
      title, subtitle, category, era, order,
      releaseDate, estimatedReadingTime, thumbnail,
      isPublished: isPublished !== undefined ? isPublished : true,
      sections
    });

    res.status(201).json({ success: true, message: 'Chapter created successfully', chapter });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a chapter (admin)
// @route   PUT /chapters/:id
const updateChapter = async (req, res) => {
  try {
    const chapter = await Chapter.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found' });
    }
    res.json({ success: true, chapter });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a chapter (admin)
// @route   DELETE /chapters/:id
const deleteChapter = async (req, res) => {
  try {
    const chapter = await Chapter.findByIdAndDelete(req.params.id);
    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found' });
    }
    res.json({ success: true, message: 'Chapter deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getChapters,
  getChapter,
  getChaptersByCategory,
  createChapter,
  updateChapter,
  deleteChapter
};