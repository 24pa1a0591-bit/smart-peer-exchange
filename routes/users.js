const express = require('express');
const User = require('../models/User');
const auth = require('../middleware/auth');
const router = express.Router();

// GET /api/users/profile - Get current user's full profile
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      college: user.college,
      year: user.year,
      bio: user.bio,
      skillsToTeach: user.skillsToTeach,
      skillsToLearn: user.skillsToLearn,
      points: user.points,
      credits: user.credits,
      sessionsCompleted: user.sessionsCompleted,
      rating: user.rating,
      totalRatings: user.totalRatings,
      badges: user.badges,
      initials: user.getInitials(),
      isOnline: user.isOnline,
      createdAt: user.createdAt
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/users/profile - Update profile
router.put('/profile', auth, async (req, res) => {
  try {
    const allowedFields = ['name', 'college', 'year', 'bio', 'skillsToTeach', 'skillsToLearn'];
    const updates = {};

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true
    });

    res.json({
      message: 'Profile updated successfully!',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        college: user.college,
        year: user.year,
        bio: user.bio,
        skillsToTeach: user.skillsToTeach,
        skillsToLearn: user.skillsToLearn,
        points: user.points,
        credits: user.credits,
        sessionsCompleted: user.sessionsCompleted,
        rating: user.rating,
        badges: user.badges,
        initials: user.getInitials()
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error updating profile' });
  }
});

// GET /api/users/matches - Get skill-matched peers
router.get('/matches', auth, async (req, res) => {
  try {
    const currentUser = req.user;

    // Find users who teach what the current user wants to learn,
    // or want to learn what the current user teaches
    const allUsers = await User.find({ _id: { $ne: currentUser._id } });

    const matches = allUsers.map(user => {
      let relevanceScore = 0;

      // Check if this user teaches something current user wants to learn (high value)
      const teachMatches = [];
      currentUser.skillsToLearn.forEach(skill => {
        if (user.skillsToTeach.some(s => s.toLowerCase().includes(skill.toLowerCase()) || skill.toLowerCase().includes(s.toLowerCase()))) {
          relevanceScore += 20;
          teachMatches.push(skill);
        }
      });

      // Check if current user teaches something this user wants to learn (mutual benefit)
      const learnMatches = [];
      currentUser.skillsToTeach.forEach(skill => {
        if (user.skillsToLearn.some(s => s.toLowerCase().includes(skill.toLowerCase()) || skill.toLowerCase().includes(s.toLowerCase()))) {
          relevanceScore += 15;
          learnMatches.push(skill);
        }
      });

      // Bonus for higher rating (up to 10 points)
      relevanceScore += (user.rating || 0) * 2;

      // Bonus for experience (up to 10 points)
      relevanceScore += Math.min(user.sessionsCompleted / 3, 10);

      // Normalize to 60-99 range if there's any match, 40-60 if no direct match
      let matchPercentage;
      if (teachMatches.length > 0 || learnMatches.length > 0) {
        // Has skill overlap — score between 75 and 99
        matchPercentage = Math.min(75 + relevanceScore, 99);
      } else {
        // No direct overlap — still a potential peer, score 40-65
        matchPercentage = Math.min(40 + Math.round(relevanceScore / 2), 65);
      }

      // Determine role
      let role = 'Peer';
      const teachesWhatILearn = teachMatches.length > 0;
      const learnsWhatITeach = learnMatches.length > 0;

      if (teachesWhatILearn && !learnsWhatITeach) role = 'Mentor';
      else if (learnsWhatITeach && !teachesWhatILearn) role = 'Learner';
      else if (teachesWhatILearn && learnsWhatITeach) role = 'Peer Exchange';

      // Determine primary skill match
      let primarySkill = user.skillsToTeach[0] || user.skillsToLearn[0] || 'General';
      if (teachesWhatILearn) {
        const matched = user.skillsToTeach.find(s =>
          currentUser.skillsToLearn.some(sl => sl.toLowerCase().includes(s.toLowerCase()))
        );
        if (matched) primarySkill = matched;
      }

      return {
        id: user._id,
        name: user.name,
        email: user.email,
        college: user.college,
        role: `${role} • ${primarySkill}`,
        matchScore: matchPercentage,
        skillsToTeach: user.skillsToTeach,
        skillsToLearn: user.skillsToLearn,
        rating: user.rating,
        sessionsCompleted: user.sessionsCompleted,
        initials: user.getInitials(),
        isOnline: user.isOnline
      };
    });

    // Sort by match score descending
    matches.sort((a, b) => b.matchScore - a.matchScore);

    res.json(matches);
  } catch (error) {
    console.error('Matches error:', error);
    res.status(500).json({ message: 'Server error getting matches' });
  }
});

// GET /api/users/leaderboard - Get top users by points
router.get('/leaderboard', async (req, res) => {
  try {
    const users = await User.find()
      .sort({ points: -1 })
      .limit(10)
      .select('name college points skillsToTeach rating sessionsCompleted');

    const leaderboard = users.map((user, index) => ({
      rank: index + 1,
      id: user._id,
      name: user.name,
      college: user.college,
      points: user.points,
      primarySkill: user.skillsToTeach[0] || 'General',
      initials: user.getInitials()
    }));

    res.json(leaderboard);
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ message: 'Server error getting leaderboard' });
  }
});

// GET /api/users/:id - Get a specific user's public profile
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({
      id: user._id,
      name: user.name,
      college: user.college,
      year: user.year,
      bio: user.bio,
      skillsToTeach: user.skillsToTeach,
      skillsToLearn: user.skillsToLearn,
      points: user.points,
      sessionsCompleted: user.sessionsCompleted,
      rating: user.rating,
      badges: user.badges,
      initials: user.getInitials(),
      isOnline: user.isOnline
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
