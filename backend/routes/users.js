const express = require('express');
const User = require('../models/User');
const Post = require('../models/Post');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users/me
// @desc    Get current user profile
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const user = req.user;
    const bookmarkCount = await Post.countDocuments({ bookmarkedBy: user._id });

    res.json({
      id: user._id,
      name: user.name,
      handle: user.handle,
      bio: user.bio,
      interests: user.interests,
      followersCount: user.followersCount,
      bookmarkCount
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/users/me/interests
// @desc    Update current user's interests
// @access  Private
router.put('/me/interests', protect, async (req, res) => {
  try {
    const { interests } = req.body;

    if (!Array.isArray(interests)) {
      return res.status(400).json({ message: 'Interests must be an array' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { interests },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      id: user._id,
      name: user.name,
      handle: user.handle,
      bio: user.bio,
      interests: user.interests,
      followersCount: user.followersCount
    });
  } catch (error) {
    console.error('Update interests error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/users/suggested
// @desc    Get suggested users based on Python ML collaborative filtering
// @access  Private
router.get('/suggested', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    let mlUsers = [];
    
    try {
      const response = await fetch(`http://127.0.0.1:5001/suggested-users?user_id=${userId}`);
      if (response.ok) {
        const result = await response.json();
        mlUsers = result.data || [];
      }
    } catch (err) {
      console.warn("Could not reach Python AI logic for users", err.message);
    }
    
    if (mlUsers.length === 0) {
      // Fallback
      const userInterests = req.user.interests || [];
      const users = await User.find({
        _id: { $ne: req.user._id },
        interests: { $in: userInterests }
      }).select('-password').limit(4);
      return res.json(users);
    }

    res.json(mlUsers);
  } catch (error) {
    console.error('Suggested users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
