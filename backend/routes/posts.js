const express = require('express');
const Post = require('../models/Post');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/posts
// @desc    Get all posts, optionally ranked by user interests and Python AI logic
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const posts = await Post.find().sort({ createdAt: -1 });
    const userInterests = req.user.interests || [];
    const userId = req.user._id;

    // Contact the Python recommendation engine
    let sortedPostIds = [];
    let aiScores = {};
    try {
      const response = await fetch(`http://127.0.0.1:5001/feed?user_id=${userId}`);
      if (response.ok) {
        const result = await response.json();
        if (result.data) {
          result.data.forEach(item => {
            aiScores[item.id] = item;
            sortedPostIds.push(item.id);
          });
        }
      }
    } catch (err) {
      console.warn("Could not reach Python AI logic", err.message);
    }

    const enriched = posts.map(post => {
      const p = post.toObject();
      const pidStr = p._id.toString();

      // Use AI Score if available
      const aiData = aiScores[pidStr];
      if (aiData) {
        p.relevanceScore = aiData.final_score * 100; // scaling to match previous integer-based naive score visually
        p.suggestionReason = `✨ AI: ${aiData.explanation}`;
      } else {
        // Fallback naive score
        let score = 0;
        p.tags.forEach(tag => {
          if (userInterests.includes(tag)) score += 10;
        });
        p.relevanceScore = score;
        p.suggestionReason = score > 0
          ? '<i class="ph-fill ph-check-circle"></i> Based on your interests'
          : '<i class="ph-fill ph-trend-up"></i> Trending content';
      }

      // Per-user flags
      p.likedByMe = p.likedBy.some(id => id.toString() === userId.toString());
      p.bookmarked = p.bookmarkedBy.some(id => id.toString() === userId.toString());

      // Timestamp label
      const diff = Date.now() - new Date(p.createdAt).getTime();
      const mins = Math.floor(diff / 60000);
      const hours = Math.floor(diff / 3600000);
      const days = Math.floor(diff / 86400000);
      if (mins < 1) p.timestamp = 'Just now';
      else if (mins < 60) p.timestamp = `${mins}m ago`;
      else if (hours < 24) p.timestamp = `${hours}h ago`;
      else p.timestamp = `${days}d ago`;

      return p;
    });

    // Sort by relevance then by likes
    enriched.sort((a, b) => {
      if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
      return b.likes - a.likes;
    });

    res.json(enriched);
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/posts
// @desc    Create a new post
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { content, tags } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Content is required' });
    }

    const post = await Post.create({
      authorId: req.user._id,
      authorName: req.user.name,
      authorHandle: req.user.handle,
      content: content.trim(),
      tags: tags || ['General']
    });

    res.status(201).json(post);
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/posts/:id/like
// @desc    Toggle like on a post
// @access  Private
router.put('/:id/like', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const userId = req.user._id;
    const alreadyLiked = post.likedBy.some(id => id.toString() === userId.toString());

    if (alreadyLiked) {
      post.likedBy = post.likedBy.filter(id => id.toString() !== userId.toString());
      post.likes = Math.max(0, post.likes - 1);
    } else {
      post.likedBy.push(userId);
      post.likes += 1;
    }

    await post.save();
    res.json({ likes: post.likes, likedByMe: !alreadyLiked });
  } catch (error) {
    console.error('Like error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/posts/:id/bookmark
// @desc    Toggle bookmark on a post
// @access  Private
router.put('/:id/bookmark', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const userId = req.user._id;
    const alreadyBookmarked = post.bookmarkedBy.some(id => id.toString() === userId.toString());

    if (alreadyBookmarked) {
      post.bookmarkedBy = post.bookmarkedBy.filter(id => id.toString() !== userId.toString());
    } else {
      post.bookmarkedBy.push(userId);
    }

    await post.save();
    res.json({ bookmarked: !alreadyBookmarked });
  } catch (error) {
    console.error('Bookmark error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/posts/:id/comments
// @desc    Add a comment to a post
// @access  Private
router.post('/:id/comments', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const comment = {
      author: req.user.name,
      authorHandle: req.user.handle,
      text: text.trim()
    };

    post.comments.push(comment);
    await post.save();

    res.status(201).json(post.comments[post.comments.length - 1]);
  } catch (error) {
    console.error('Comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
