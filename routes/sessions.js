const express = require('express');
const Session = require('../models/Session');
const auth = require('../middleware/auth');
const router = express.Router();

// GET /api/sessions - Get user's sessions
router.get('/', auth, async (req, res) => {
  try {
    const sessions = await Session.find({
      $or: [{ mentor: req.user._id }, { learner: req.user._id }]
    })
    .populate('mentor', 'name email')
    .populate('learner', 'name email')
    .sort({ date: 1 });

    const formatted = sessions.map(s => {
      const isMentor = s.mentor._id.toString() === req.user._id.toString();
      const partner = isMentor ? s.learner : s.mentor;
      const dateObj = new Date(s.date);

      return {
        id: s._id,
        title: s.title,
        partnerName: partner.name,
        role: isMentor ? 'Teaching' : 'Learning from',
        day: dateObj.getDate().toString().padStart(2, '0'),
        month: dateObj.toLocaleString('en', { month: 'short' }),
        time: s.time,
        status: s.status
      };
    });

    res.json(formatted);
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({ message: 'Server error getting sessions' });
  }
});

// POST /api/sessions - Create a new session
router.post('/', auth, async (req, res) => {
  try {
    const { title, partnerId, date, time, role } = req.body;

    const session = new Session({
      title,
      mentor: role === 'mentor' ? req.user._id : partnerId,
      learner: role === 'mentor' ? partnerId : req.user._id,
      date,
      time,
      status: 'upcoming'
    });

    await session.save();

    res.status(201).json({
      message: 'Session scheduled successfully!',
      session: {
        id: session._id,
        title: session.title,
        date: session.date,
        time: session.time,
        status: session.status
      }
    });
  } catch (error) {
    console.error('Create session error:', error);
    res.status(500).json({ message: 'Server error creating session' });
  }
});

// PUT /api/sessions/:id - Update session status
router.put('/:id', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const session = await Session.findById(req.params.id);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Only participants can update
    const isParticipant =
      session.mentor.toString() === req.user._id.toString() ||
      session.learner.toString() === req.user._id.toString();

    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized to update this session' });
    }

    session.status = status;
    await session.save();

    // If completed, increment sessions count for both users
    if (status === 'completed') {
      const User = require('../models/User');
      await User.updateMany(
        { _id: { $in: [session.mentor, session.learner] } },
        { $inc: { sessionsCompleted: 1, points: 50 } }
      );
    }

    res.json({ message: 'Session updated!', session });
  } catch (error) {
    console.error('Update session error:', error);
    res.status(500).json({ message: 'Server error updating session' });
  }
});

module.exports = router;
