const express = require('express');
const Feedback = require('../models/Feedback');
const User = require('../models/User');
const auth = require('../middleware/auth');
const router = express.Router();

// POST /api/feedback - Submit feedback
router.post('/', auth, async (req, res) => {
  try {
    const { toUserId, sessionTitle, rating, tags, comment, recommend } = req.body;

    if (!toUserId || !rating) {
      return res.status(400).json({ message: 'Recipient and rating are required' });
    }

    const feedback = new Feedback({
      fromUser: req.user._id,
      toUser: toUserId,
      sessionTitle: sessionTitle || 'General Session',
      rating,
      tags: tags || [],
      comment: comment || '',
      recommend: recommend || ''
    });

    await feedback.save();

    // Update recipient's average rating
    const allFeedbacks = await Feedback.find({ toUser: toUserId });
    const avgRating = allFeedbacks.reduce((sum, f) => sum + f.rating, 0) / allFeedbacks.length;

    await User.findByIdAndUpdate(toUserId, {
      rating: Math.round(avgRating * 10) / 10,
      totalRatings: allFeedbacks.length,
      $inc: { points: 20 }
    });

    // Give points to feedback giver
    await User.findByIdAndUpdate(req.user._id, { $inc: { points: 10 } });

    res.status(201).json({
      message: 'Feedback submitted successfully! Thank you.',
      feedback: {
        id: feedback._id,
        rating: feedback.rating,
        tags: feedback.tags,
        comment: feedback.comment,
        createdAt: feedback.createdAt
      }
    });
  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({ message: 'Server error submitting feedback' });
  }
});

// GET /api/feedback/:userId - Get feedback for a user
router.get('/:userId', async (req, res) => {
  try {
    const feedbacks = await Feedback.find({ toUser: req.params.userId })
      .populate('fromUser', 'name')
      .sort({ createdAt: -1 })
      .limit(20);

    const formatted = feedbacks.map(f => ({
      id: f._id,
      fromName: f.fromUser.name,
      fromInitials: f.fromUser.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2),
      sessionTitle: f.sessionTitle,
      rating: f.rating,
      tags: f.tags,
      comment: f.comment,
      recommend: f.recommend,
      createdAt: f.createdAt,
      timeAgo: getTimeAgo(f.createdAt)
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({ message: 'Server error getting feedback' });
  }
});

// Helper: time ago string
function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
  const weeks = Math.floor(days / 7);
  return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
}

module.exports = router;
