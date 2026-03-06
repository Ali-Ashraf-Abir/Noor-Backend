// XP rewards
const XP_REWARDS = {
  READ_CHAPTER: 20,
  COMPLETE_QUIZ: 50,
  PERFECT_QUIZ: 100
};

// Level thresholds and titles
const LEVELS = [
  { level: 1,  minXP: 0,    title: 'Beginner' },
  { level: 2,  minXP: 100,  title: 'Seeker' },
  { level: 3,  minXP: 250,  title: 'Learner' },
  { level: 4,  minXP: 500,  title: 'Student' },
  { level: 5,  minXP: 800,  title: 'Devoted Student' },
  { level: 6,  minXP: 1200, title: 'Knowledgeable' },
  { level: 7,  minXP: 1700, title: 'Informed' },
  { level: 8,  minXP: 2300, title: 'Learned' },
  { level: 9,  minXP: 3000, title: 'Advanced' },
  { level: 10, minXP: 4000, title: 'Scholar' },
  { level: 11, minXP: 5500, title: 'Senior Scholar' },
  { level: 12, minXP: 7500, title: 'Master' }
];

/**
 * Calculate level and title from total XP
 */
const calculateLevel = (totalXP) => {
  let currentLevel = LEVELS[0];

  for (const lvl of LEVELS) {
    if (totalXP >= lvl.minXP) {
      currentLevel = lvl;
    } else {
      break;
    }
  }

  const nextLevel = LEVELS.find(l => l.level === currentLevel.level + 1);
  const xpForNext = nextLevel ? nextLevel.minXP - totalXP : 0;

  return {
    level: currentLevel.level,
    levelTitle: currentLevel.title,
    xpForNextLevel: xpForNext,
    nextLevelTitle: nextLevel ? nextLevel.title : 'Max Level'
  };
};

/**
 * Calculate XP earned from a quiz
 */
const calculateQuizXP = (score, total) => {
  const percentage = (score / total) * 100;

  if (percentage === 100) {
    return XP_REWARDS.PERFECT_QUIZ;
  } else if (percentage >= 50) {
    return XP_REWARDS.COMPLETE_QUIZ;
  } else {
    return Math.floor(XP_REWARDS.COMPLETE_QUIZ * (percentage / 100));
  }
};

/**
 * Update streak based on last active date
 */
const updateStreak = (user) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (!user.lastActiveDate) {
    return { streak: 1, lastActiveDate: today };
  }

  const lastActive = new Date(user.lastActiveDate);
  lastActive.setHours(0, 0, 0, 0);

  const diffDays = Math.floor((today - lastActive) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    // Same day - no change
    return { streak: user.streak, lastActiveDate: user.lastActiveDate };
  } else if (diffDays === 1) {
    // Consecutive day - increment streak
    return { streak: user.streak + 1, lastActiveDate: today };
  } else {
    // Streak broken
    return { streak: 1, lastActiveDate: today };
  }
};

module.exports = {
  XP_REWARDS,
  LEVELS,
  calculateLevel,
  calculateQuizXP,
  updateStreak
};