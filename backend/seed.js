require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./db');
const User = require('./models/User');
const Post = require('./models/Post');

const seedUsers = [
  {
    name: 'Vasudev',
    handle: '@schen_dev',
    bio: 'Full-stack developer & React enthusiast.',
    password: 'password123',
    interests: ['Technology', 'ReactJS', 'WebDev'],
    followersCount: '892'
  },
  {
    name: 'Vignan',
    handle: '@stoic_mind',
    bio: 'Stoic philosopher and deep thinker.',
    password: 'password123',
    interests: ['Mindset', 'Philosophy'],
    followersCount: '2.1k'
  },
  {
    name: 'Krishna Rathee',
    handle: '@krish_cooks',
    bio: 'Food blogger and home cook.',
    password: 'password123',
    interests: ['Cooking', 'Lifestyle'],
    followersCount: '4.5k'
  },
  {
    name: 'Milan Goswami',
    handle: '@milan_design',
    bio: 'UI/UX Designer crafting minimal interfaces.',
    password: 'password123',
    interests: ['Design', 'UIUX'],
    followersCount: '1.7k'
  },
  {
    name: 'Ananya Tech',
    handle: '@ananya_ai',
    bio: 'AI researcher working on edge LLMs.',
    password: 'password123',
    interests: ['AI', 'Technology', 'Startups'],
    followersCount: '3.3k'
  }
];

const seedPostsData = [
  {
    handleKey: '@schen_dev',
    content: 'Optimizing React rendering using memoization. A deep dive into useMemo, useCallback, and React.memo to boost performance.',
    tags: ['Technology', 'ReactJS', 'WebDev'],
    likes: 42,
    comments: [{ author: 'Dev Fan', authorHandle: '@devfan', text: 'This is gold!' }]
  },
  {
    handleKey: '@stoic_mind',
    content: 'The impediment to action advances action. What stands in the way becomes the way.',
    tags: ['Mindset', 'Philosophy'],
    likes: 128,
    comments: [
      { author: 'Philosophy Fan', authorHandle: '@philosophy_fan', text: 'Marcus Aurelius is timeless!' },
      { author: 'Deep Thinker', authorHandle: '@deep_thinker', text: 'This changed my perspective today.' }
    ]
  },
  {
    handleKey: '@krish_cooks',
    content: '15-minute pasta recipe for busy developers! Garlic, olive oil, chili flakes, and a whole lot of parmesan.',
    tags: ['Cooking', 'Lifestyle'],
    likes: 850,
    comments: [{ author: 'Chef Mario', authorHandle: '@mario_eats', text: 'Try adding some lemon zest!' }]
  },
  {
    handleKey: '@milan_design',
    content: 'Minimalism in UI design is about clarity. It is not about removing elements, but removing distractions.',
    tags: ['Design', 'UIUX'],
    likes: 310,
    comments: []
  },
  {
    handleKey: '@ananya_ai',
    content: 'Just launched our latest LLM model for edge devices. Exciting times ahead for local AI processing!',
    tags: ['AI', 'Technology', 'Startups'],
    likes: 88,
    comments: [
      { author: 'Edge Dev', authorHandle: '@edge_dev', text: 'What hardware are you targeting?' },
      { author: 'AI Enthusiast', authorHandle: '@ai_fan', text: 'Can this run on a Raspberry Pi?' }
    ]
  }
];

async function seed() {
  try {
    await connectDB();

    console.log('🗑️  Clearing existing data...');
    await User.deleteMany({});
    await Post.deleteMany({});

    console.log('👤 Creating seed users...');
    const createdUsers = await User.create(seedUsers);
    const userMap = {};
    createdUsers.forEach(u => { userMap[u.handle] = u; });

    console.log('📝 Creating seed posts...');
    for (const postData of seedPostsData) {
      const author = userMap[postData.handleKey];
      if (!author) continue;

      await Post.create({
        authorId: author._id,
        authorName: author.name,
        authorHandle: author.handle,
        content: postData.content,
        tags: postData.tags,
        likes: postData.likes,
        comments: postData.comments
      });
    }

    console.log('✅ Database seeded successfully!');
    console.log(`   Created ${createdUsers.length} users and ${seedPostsData.length} posts.`);
    console.log('\n📋 Login credentials for any seed user:');
    console.log('   Handle: @schen_dev (or any other listed handle)');
    console.log('   Password: password123');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
}

seed();
