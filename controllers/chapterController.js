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

    res.json({ success: true, count: chapters.length, chapters });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single chapter by ID (marks as read + awards XP)
// @route   GET /chapters/:id
const getChapter = async (req, res) => {
  try {
    const chapter = await Chapter.findById(req.params.id);
    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found' });
    }

    // Award XP for reading if user is authenticated
    let xpAwarded = 0;
    let levelUp = false;

    if (req.user) {
      const user = await User.findById(req.user.id);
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
    }

    res.json({
      success: true,
      chapter,
      xpAwarded,
      levelUp
    });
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