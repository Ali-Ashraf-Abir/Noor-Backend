const Chapter = require('../models/Chapter');
const User = require('../models/User');
const { calculateQuizXP, calculateLevel, updateStreak } = require('../services/xpService');

// @desc    Submit quiz answers
// @route   POST /quiz/submit
const submitQuiz = async (req, res) => {
  try {
    const { chapterId, answers } = req.body;

    if (!chapterId || !Array.isArray(answers)) {
      return res.status(400).json({ success: false, message: 'chapterId and answers array are required' });
    }

    // Find chapter and extract quiz sections
    const chapter = await Chapter.findById(chapterId);
    if (!chapter) {
      return res.status(404).json({ success: false, message: 'Chapter not found' });
    }

    const quizSections = chapter.sections.filter(s => s.type === 'quiz');
    if (quizSections.length === 0) {
      return res.status(400).json({ success: false, message: 'This chapter has no quiz' });
    }

    // Flatten all questions from all quiz sections
    const allQuestions = quizSections.flatMap(s => s.questions);

    if (answers.length !== allQuestions.length) {
      return res.status(400).json({
        success: false,
        message: `Expected ${allQuestions.length} answers, received ${answers.length}`
      });
    }

    // Grade the quiz
    let score = 0;
    const results = allQuestions.map((q, index) => {
      const isCorrect = answers[index] === q.answerIndex;
      if (isCorrect) score++;
      return {
        question: q.question,
        yourAnswer: q.options[answers[index]] || 'No answer',
        correctAnswer: q.options[q.answerIndex],
        isCorrect
      };
    });

    const total = allQuestions.length;
    const percentage = Math.round((score / total) * 100);
    const xpEarned = calculateQuizXP(score, total);

    // Update user
    const user = await User.findById(req.user.id);

    user.xp += xpEarned;

    const oldLevel = user.level;
    const levelData = calculateLevel(user.xp);
    user.level = levelData.level;
    user.levelTitle = levelData.levelTitle;
    const levelUp = levelData.level > oldLevel;

    const streakData = updateStreak(user);
    user.streak = streakData.streak;
    user.lastActiveDate = streakData.lastActiveDate;

    // Save quiz score
    user.quizScores.push({
      chapterId,
      score,
      total,
      percentage,
      xpEarned
    });

    await user.save();

    res.json({
      success: true,
      score,
      total,
      percentage,
      xpEarned,
      levelUp,
      newLevel: user.level,
      levelTitle: user.levelTitle,
      totalXP: user.xp,
      results
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { submitQuiz };