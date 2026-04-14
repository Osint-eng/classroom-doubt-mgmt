const express = require('express');
const Answer = require('../models/Answer');
const Question = require('../models/Question');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const router = express.Router();

// Add answer to question
router.post('/:questionId', protect, async (req, res) => {
  try {
    const { content } = req.body;
    const question = await Question.findById(req.params.questionId);
    if (!question) return res.status(404).json({ message: 'Question not found' });
    
    const answer = await Answer.create({
      questionId: req.params.questionId,
      author: req.user.id,
      content
    });
    
    // Increase reputation for answering
    await User.findByIdAndUpdate(req.user.id, { $inc: { reputation: 5 } });
    
    await answer.populate('author', 'name email role reputation');
    res.status(201).json(answer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Vote on answer
router.post('/:answerId/vote', protect, async (req, res) => {
  try {
    const { voteType } = req.body;
    const answer = await Answer.findById(req.params.answerId);
    if (!answer) return res.status(404).json({ message: 'Answer not found' });
    
    const existingVote = answer.voters.find(v => v.user.toString() === req.user.id);
    
    if (existingVote) {
      if (existingVote.voteType === 'up') answer.votes -= 1;
      if (existingVote.voteType === 'down') answer.votes += 1;
      answer.voters = answer.voters.filter(v => v.user.toString() !== req.user.id);
    }
    
    if (voteType === 'up') {
      answer.votes += 1;
      answer.voters.push({ user: req.user.id, voteType: 'up' });
      await User.findByIdAndUpdate(answer.author, { $inc: { reputation: 10 } });
    } else if (voteType === 'down') {
      answer.votes -= 1;
      answer.voters.push({ user: req.user.id, voteType: 'down' });
      await User.findByIdAndUpdate(answer.author, { $inc: { reputation: -5 } });
    }
    
    await answer.save();
    res.json({ votes: answer.votes, message: 'Vote recorded' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Accept answer (question owner only)
router.put('/:answerId/accept', protect, async (req, res) => {
  try {
    const answer = await Answer.findById(req.params.answerId);
    const question = await Question.findById(answer.questionId);
    
    if (question.author.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only question owner can accept answer' });
    }
    
    question.acceptedAnswer = answer._id;
    await question.save();
    await User.findByIdAndUpdate(answer.author, { $inc: { reputation: 15 } });
    
    res.json({ message: 'Answer accepted', acceptedAnswer: answer._id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
