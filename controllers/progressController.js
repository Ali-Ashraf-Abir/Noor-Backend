const User = require('../models/User');
const Chapter = require('../models/Chapter');
const { calculateLevel } = require('../services/xpService');

// @desc    Get full user progress
// @route   GET /progress
const getProgress = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('completedChapters', 'title category estimatedReadingTime')
      .populate('quizScores.chapterId', 'title category');

    const totalChapters = await Chapter.countDocuments({ isPublished: true });
    const levelData = calculateLevel(user.xp);

    res.json({
      success: true,
      progress: {
        // ── Identity (added so frontend only needs one call) ──
        id:           user._id,
        username:     user.username,
        email:        user.email,
        isAdmin:      user.isAdmin,
        createdAt:    user.createdAt,

        // ── XP / Level ──
        xp:              user.xp,
        level:           user.level,
        levelTitle:      user.levelTitle,
        xpForNextLevel:  levelData.xpForNextLevel,
        nextLevelTitle:  levelData.nextLevelTitle,

        // ── Activity ──
        streak:          user.streak,
        lastActiveDate:  user.lastActiveDate,

        // ── Chapters ──
        completedChapters:     user.completedChapters,
        completedCount:        user.completedChapters.length,
        totalChapters,
        completionPercentage:  totalChapters > 0
          ? Math.round((user.completedChapters.length / totalChapters) * 100)
          : 0,

        // ── Quizzes ──
        quizScores:        user.quizScores,
        totalQuizzesTaken: user.quizScores.length,
        averageQuizScore:  user.quizScores.length > 0
          ? Math.round(
              user.quizScores.reduce((a, b) => a + b.percentage, 0) /
              user.quizScores.length
            )
          : 0,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getProgress };