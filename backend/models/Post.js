const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  author: { type: String, required: true },
  authorHandle: { type: String, default: '' },
  text: { type: String, required: true }
}, { timestamps: true });

const postSchema = new mongoose.Schema({
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  authorName: { type: String, required: true },
  authorHandle: { type: String, required: true },
  content: { type: String, required: true, maxlength: 280 },
  tags: { type: [String], default: [] },
  likes: { type: Number, default: 0 },
  likedBy: { type: [mongoose.Schema.Types.ObjectId], default: [] },
  bookmarkedBy: { type: [mongoose.Schema.Types.ObjectId], default: [] },
  comments: { type: [commentSchema], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('Post', postSchema);
