const express = require('express');
const User = require('../models/User');
const Question = require('../models/Question');
const Answer = require('../models/Answer');
const { protect } = require('../middleware/auth');
const router = express.Router();

// Get user profile
router.get('/profile/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    const questions = await Question.find({ author: req.params.userId });
    const answers = await Answer.find({ author: req.params.userId }).populate('questionId', 'title');
    
    res.json({ user, questions, answers });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get dashboard for current user
router.get('/dashboard', protect, async (req, res) => {
  try {
    const questions = await Question.find({ author: req.user.id });
    const answers = await Answer.find({ author: req.user.id });
    const solvedCount = questions.filter(q => q.acceptedAnswer).length;
    
    res.json({
      user: req.user,
      stats: {
        totalQuestions: questions.length,
        totalAnswers: answers.length,
        solvedQuestions: solvedCount,
        reputation: req.user.reputation
      },
      recentQuestions: questions.slice(0, 5),
      recentAnswers: answers.slice(0, 5)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
