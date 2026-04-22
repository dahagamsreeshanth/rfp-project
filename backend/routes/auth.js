const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', async (req, res) => {
  try {
    const { name, handle, bio, password, interests } = req.body;

    if (!name || !handle || !password) {
      return res.status(400).json({ message: 'Name, handle, and password are required' });
    }

    // Normalize handle
    const normalizedHandle = handle.startsWith('@') ? handle.toLowerCase() : `@${handle.toLowerCase()}`;

    const existingUser = await User.findOne({ handle: normalizedHandle });
    if (existingUser) {
      return res.status(400).json({ message: 'Handle already taken' });
    }

    const user = await User.create({
      name,
      handle: normalizedHandle,
      bio: bio || '',
      password,
      interests: interests || [],
      followersCount: '0'
    });

    const token = generateToken(user._id);

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        handle: user.handle,
        bio: user.bio,
        interests: user.interests,
        followersCount: user.followersCount
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { handle, password } = req.body;

    if (!handle || !password) {
      return res.status(400).json({ message: 'Handle and password are required' });
    }

    const normalizedHandle = handle.startsWith('@') ? handle.toLowerCase() : `@${handle.toLowerCase()}`;
    const user = await User.findOne({ handle: normalizedHandle });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid handle or password' });
    }

    const token = generateToken(user._id);

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        handle: user.handle,
        bio: user.bio,
        interests: user.interests,
        followersCount: user.followersCount
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
});

module.exports = router;
