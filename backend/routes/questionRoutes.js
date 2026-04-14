const express = require('express');
const Question = require('../models/Question');
const { protect, roleCheck } = require('../middleware/auth');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { search, subject, tags, sort = 'newest' } = req.query;
    let query = {};
    if (search) query.$text = { $search: search };
    if (subject) query.subject = subject;
    if (tags) query.tags = { $in: tags.split(',') };
    
    let sortOption = { createdAt: -1 };
    if (sort === 'mostVotes') sortOption = { votes: -1 };
    
    const questions = await Question.find(query).populate('author', 'name email role reputation').sort(sortOption);
    res.json(questions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/', protect, roleCheck('student'), async (req, res) => {
  try {
    const { title, description, tags, subject } = req.body;
    const question = await Question.create({ title, description, tags: tags?.split(',').map(t => t.trim()), subject, author: req.user.id });
    res.status(201).json(question);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const question = await Question.findById(req.params.id).populate('author', 'name email role reputation');
    if (!question) return res.status(404).json({ message: 'Question not found' });
    res.json(question);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
