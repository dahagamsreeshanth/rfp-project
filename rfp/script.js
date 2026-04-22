// ------------------ DATA ------------------

const currentUser = {
  id: 'u1',
  name: 'Sreeshanth',
  handle: '@Sreeshanth123',
  bio: 'Product Designer & Tech Enthusiast exploring the intersection of art and code.',
  interests: ['Design', 'Technology', 'AI', 'Startups'],
  followersCount: '1.2k'
};

let selectedInterests = [...currentUser.interests];
let currentFilter = 'all';
let searchQuery = '';
let activeCommentPostId = null;

let posts = [
  {
    id: 'p1',
    authorName: 'Vasudev',
    authorHandle: '@schen_dev',
    content: 'Optimizing React rendering using memoization. A deep dive into useMemo, useCallback, and React.memo to boost performance.',
    timestamp: '2h ago',
    likes: 42,
    comments: [],
    tags: ['Technology', 'ReactJS', 'WebDev'],
    likedByMe: false,
    bookmarked: false
  },
  {
    id: 'p2',
    authorName: 'Vignan',
    authorHandle: '@stoic_mind',
    content: 'The impediment to action advances action. What stands in the way becomes the way.',
    timestamp: '5h ago',
    likes: 128,
    comments: [
      { author: 'Philosophy Fan', text: 'Marcus Aurelius is timeless!' },
      { author: 'Deep Thinker', text: 'This changed my perspective today.' }
    ],
    tags: ['Mindset', 'Philosophy'],
    likedByMe: false,
    bookmarked: false
  },
  {
    id: 'p3',
    authorName: 'Krishna Rathee',
    authorHandle: '@Krish_cooks',
    content: '15-minute pasta recipe for busy developers! Garlic, olive oil, chili flakes, and a whole lot of parmesan.',
    timestamp: '1d ago',
    likes: 850,
    comments: [
      { author: 'Chef Mario', text: 'Try adding some lemon zest!' }
    ],
    tags: ['Cooking', 'Lifestyle'],
    likedByMe: false,
    bookmarked: false
  },
  {
    id: 'p4',
    authorName: 'Milan Goswami',
    authorHandle: '@milan_design',
    content: 'Minimalism in UI design is about clarity. It is not about removing elements, but removing distractions.',
    timestamp: '3h ago',
    likes: 310,
    comments: [],
    tags: ['Design', 'UIUX'],
    likedByMe: false,
    bookmarked: false
  },
  {
    id: 'p5',
    authorName: 'Ananya Tech',
    authorHandle: '@ananya_ai',
    content: 'Just launched our latest LLM model for edge devices. Exciting times ahead for local AI processing!',
    timestamp: '10m ago',
    likes: 88,
    comments: [
      { author: 'Edge Dev', text: 'What hardware are you targeting?' },
      { author: 'AI Enthusiast', text: 'Can this run on a Raspberry Pi?' }
    ],
    tags: ['AI', 'Technology', 'Startups'],
    likedByMe: true,
    bookmarked: true
  }
];

const usersPool = [
  { name: 'Elon Tech', handle: '@elon_tech', interests: ['Technology', 'AI'], connected: false },
  { name: 'Chef Mario', handle: '@mario_eats', interests: ['Cooking'], connected: false },
  { name: 'Design Daily', handle: '@design_daily', interests: ['Design', 'UIUX'], connected: false },
  { name: 'Startup Hub', handle: '@startup_hub', interests: ['Startups', 'Mindset'], connected: false }
];

const allInterests = [
  'Design', 'Technology', 'AI', 'Startups', 'Mindset',
  'Philosophy', 'Cooking', 'Lifestyle', 'UIUX', 'Art',
  'Fitness', 'Music', 'Travel', 'Coding'
];

// Theme state
let isDarkTheme = false;

// ------------------ TOAST SYSTEM ------------------

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const icons = {
    success: 'ph-fill ph-check-circle',
    error: 'ph-fill ph-x-circle',
    info: 'ph-fill ph-info',
    warning: 'ph-fill ph-warning'
  };

  toast.innerHTML = `
    <i class="${icons[type] || icons.info}"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  // Trigger entrance animation
  requestAnimationFrame(() => toast.classList.add('show'));

  // Auto-remove after 3s
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ------------------ THEME TOGGLE ------------------

function toggleTheme() {
  isDarkTheme = !isDarkTheme;
  document.body.classList.toggle('light-theme', !isDarkTheme);

  const icon = document.querySelector('#themeToggle i');
  icon.className = isDarkTheme ? 'ph ph-moon' : 'ph ph-sun';

  showToast(isDarkTheme ? 'Dark mode enabled' : 'Light mode enabled', 'info');
}

// ------------------ ENGINE ------------------

function rankPosts() {
  posts.forEach(post => {
    let score = 0;
    post.tags.forEach(tag => {
      if (selectedInterests.includes(tag)) score += 10;
    });
    post.relevanceScore = score;
    post.suggestionReason = score > 0
      ? '<i class="ph-fill ph-check-circle"></i> Based on your interests'
      : '<i class="ph-fill ph-trend-up"></i> Trending content';
  });

  posts.sort((a, b) => {
    if (b.relevanceScore !== a.relevanceScore) {
      return b.relevanceScore - a.relevanceScore;
    }
    return b.likes - a.likes;
  });
}

function rankUsers() {
  return usersPool.filter(user =>
    user.interests.some(i => selectedInterests.includes(i))
  ).slice(0, 4);
}

function getFilteredPosts() {
  let filtered = [...posts];

  // Apply tab filter
  switch (currentFilter) {
    case 'relevant':
      filtered = filtered.filter(p => p.relevanceScore > 0);
      break;
    case 'trending':
      filtered = filtered.sort((a, b) => b.likes - a.likes);
      break;
    case 'bookmarked':
      filtered = filtered.filter(p => p.bookmarked);
      break;
  }

  // Apply search query
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(p =>
      p.content.toLowerCase().includes(q) ||
      p.authorName.toLowerCase().includes(q) ||
      p.authorHandle.toLowerCase().includes(q) ||
      p.tags.some(t => t.toLowerCase().includes(q))
    );
  }

  return filtered;
}

// ------------------ RENDER ------------------

function getInitials(name) {
  return name.split(' ').map(n => n[0]).join('').substring(0, 2);
}

function renderUser() {
  document.getElementById("userProfile").innerHTML = `
    <div class="avatar">${getInitials(currentUser.name)}</div>
    <h4>${currentUser.name}</h4>
    <div class="handle">${currentUser.handle}</div>
    <p class="bio">${currentUser.bio}</p>
    <div class="stats">
      <div class="stat">
        <span class="stat-value">${currentUser.followersCount}</span>
        <span class="stat-label">Followers</span>
      </div>
      <div class="stat">
        <span class="stat-value">${currentUser.interests.length}</span>
        <span class="stat-label">Topics</span>
      </div>
      <div class="stat">
        <span class="stat-value">${posts.filter(p => p.bookmarked).length}</span>
        <span class="stat-label">Saved</span>
      </div>
    </div>
  `;
}

function renderFeed() {
  const feed = document.getElementById("feed");
  const filtered = getFilteredPosts();
  feed.innerHTML = "";

  if (filtered.length === 0) {
    feed.innerHTML = `
      <div class="empty-state">
        <i class="ph ph-magnifying-glass"></i>
        <h3>No posts found</h3>
        <p>Try adjusting your filters or interests.</p>
      </div>`;
    return;
  }

  filtered.forEach(post => {
    const card = document.createElement("div");
    card.className = "post-card";
    card.id = `post-${post.id}`;

    const tagsHtml = post.tags.map(tag =>
      `<span class="tag" onclick="searchByTag('${tag}')">${tag}</span>`
    ).join('');

    const likeClass = post.likedByMe ? 'liked' : '';
    const likeIcon = post.likedByMe ? 'ph-fill ph-heart' : 'ph ph-heart';
    const bookmarkIcon = post.bookmarked ? 'ph-fill ph-bookmark-simple' : 'ph ph-bookmark-simple';
    const bookmarkClass = post.bookmarked ? 'bookmarked' : '';
    const commentCount = post.comments ? post.comments.length : 0;

    card.innerHTML = `
      <div class="post-header">
        <div class="post-author">
          <div class="post-avatar">${getInitials(post.authorName)}</div>
          <div class="author-info">
            <h4>${post.authorName}</h4>
            <span>${post.authorHandle}</span>
          </div>
        </div>
        <div class="post-time">${post.timestamp}</div>
      </div>

      <div class="post-content">${highlightSearch(post.content)}</div>

      <div class="post-tags">${tagsHtml}</div>

      <div class="post-footer">
        <div class="reason">${post.suggestionReason}</div>
        <div class="actions">
          <button class="action-btn" onclick="openCommentModal('${post.id}')" title="Comments">
            <i class="ph ph-chat-circle"></i> ${commentCount}
          </button>
          <button class="action-btn ${likeClass}" onclick="likePost('${post.id}')" title="Like">
            <i class="${likeIcon}"></i> ${post.likes}
          </button>
          <button class="action-btn ${bookmarkClass}" onclick="bookmarkPost('${post.id}')" title="Bookmark">
            <i class="${bookmarkIcon}"></i>
          </button>
          <button class="action-btn" onclick="sharePost('${post.id}')" title="Share">
            <i class="ph ph-share-network"></i>
          </button>
        </div>
      </div>
    `;
    feed.appendChild(card);
  });
}

function highlightSearch(text) {
  if (!searchQuery.trim()) return text;
  const regex = new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
}

function renderInterests() {
  const container = document.getElementById("interests");
  container.innerHTML = "";

  allInterests.forEach(interest => {
    const btn = document.createElement("button");
    btn.className = "interest-pill " + (selectedInterests.includes(interest) ? "active" : "");
    btn.innerText = interest;
    btn.onclick = () => toggleInterest(interest);
    container.appendChild(btn);
  });
}

function renderSuggestedUsers() {
  const users = rankUsers();
  const div = document.getElementById("suggestedUsers");
  div.innerHTML = "";

  if (users.length === 0) {
    div.innerHTML = `<p class="subtitle" style="text-align:center;">No direct matches found.</p>`;
    return;
  }

  users.forEach(user => {
    const btnText = user.connected ? 'Connected' : 'Connect';
    const btnClass = user.connected ? 'follow-btn connected' : 'follow-btn';
    div.innerHTML += `
      <div class="suggested-user">
        <div class="su-info">
          <div class="su-avatar">${getInitials(user.name)}</div>
          <div class="su-details">
            <h5>${user.name}</h5>
            <span>${user.handle}</span>
          </div>
        </div>
        <button class="${btnClass}" onclick="connectUser('${user.handle}')">${btnText}</button>
      </div>
    `;
  });
}

function renderTrendingTags() {
  const tagCounts = {};
  posts.forEach(post => {
    post.tags.forEach(tag => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });

  const sorted = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const container = document.getElementById("trendingTags");
  container.innerHTML = sorted.map(([tag, count]) =>
    `<button class="trending-tag" onclick="searchByTag('${tag}')">
      <span>#${tag}</span>
      <span class="trend-count">${count} posts</span>
    </button>`
  ).join('');
}

function renderBookmarks() {
  const bookmarked = posts.filter(p => p.bookmarked);
  const container = document.getElementById("bookmarksList");

  if (bookmarked.length === 0) {
    container.innerHTML = `<p class="subtitle" style="text-align:center;">No bookmarks yet.</p>`;
    return;
  }

  container.innerHTML = bookmarked.map(post =>
    `<div class="bookmark-item" onclick="scrollToPost('${post.id}')">
      <i class="ph-fill ph-bookmark-simple"></i>
      <div>
        <strong>${post.authorName}</strong>
        <p class="small">${post.content.substring(0, 50)}...</p>
      </div>
    </div>`
  ).join('');
}

// ------------------ ACTIONS ------------------

function toggleInterest(interest) {
  if (selectedInterests.includes(interest)) {
    selectedInterests = selectedInterests.filter(i => i !== interest);
    showToast(`Removed "${interest}" from interests`, 'info');
  } else {
    selectedInterests.push(interest);
    showToast(`Added "${interest}" to interests`, 'success');
  }
  renderInterests();
  document.getElementById("feed").style.opacity = "0.5";
  setTimeout(() => { refreshEngine(); }, 400);
}

function likePost(id) {
  posts = posts.map(p => {
    if (p.id === id) {
      if (p.likedByMe) {
        return { ...p, likes: p.likes - 1, likedByMe: false };
      } else {
        return { ...p, likes: p.likes + 1, likedByMe: true };
      }
    }
    return p;
  });

  // Animate the heart
  const btn = document.querySelector(`#post-${id} .action-btn.liked i, #post-${id} .action-btn:nth-child(2) i`);
  if (btn) {
    btn.style.transform = 'scale(1.4)';
    setTimeout(() => btn.style.transform = 'scale(1)', 200);
  }

  renderFeed();
}

function bookmarkPost(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;

  post.bookmarked = !post.bookmarked;
  showToast(
    post.bookmarked ? 'Post bookmarked!' : 'Bookmark removed',
    post.bookmarked ? 'success' : 'info'
  );

  renderFeed();
  renderBookmarks();
  renderUser();
}

function sharePost(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;

  const shareText = `${post.authorName}: "${post.content}" — via Content Suggestion`;

  if (navigator.clipboard) {
    navigator.clipboard.writeText(shareText).then(() => {
      showToast('Post copied to clipboard!', 'success');
    }).catch(() => {
      showToast('Could not copy to clipboard', 'error');
    });
  } else {
    showToast('Post link generated!', 'info');
  }
}

function connectUser(handle) {
  const user = usersPool.find(u => u.handle === handle);
  if (!user) return;

  user.connected = !user.connected;
  showToast(
    user.connected ? `Connected with ${user.name}!` : `Disconnected from ${user.name}`,
    user.connected ? 'success' : 'info'
  );
  renderSuggestedUsers();
}

// Feed Filter Tabs
function setFeedFilter(filter) {
  currentFilter = filter;

  document.querySelectorAll('.tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.filter === filter);
  });

  renderFeed();
}

// Search
function handleSearch() {
  searchQuery = document.getElementById('searchInput').value;
  renderFeed();
}

function searchByTag(tag) {
  const searchInput = document.getElementById('searchInput');
  searchInput.value = tag;
  searchQuery = tag;
  currentFilter = 'all';

  document.querySelectorAll('.tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.filter === 'all');
  });

  renderFeed();
  showToast(`Filtering by #${tag}`, 'info');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function scrollToPost(id) {
  setFeedFilter('all');
  const el = document.getElementById(`post-${id}`);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('highlight');
    setTimeout(() => el.classList.remove('highlight'), 1500);
  }
}

// ------------------ CREATE POST MODAL ------------------

function openCreatePost() {
  document.getElementById('createPostModal').classList.remove('hidden');
  document.getElementById('newPostContent').focus();
}

function closeCreatePost() {
  document.getElementById('createPostModal').classList.add('hidden');
  document.getElementById('newPostContent').value = '';
  document.getElementById('newPostTags').value = '';
  document.getElementById('charCount').textContent = '0 / 280';
}

function submitPost() {
  const content = document.getElementById('newPostContent').value.trim();
  const tagsRaw = document.getElementById('newPostTags').value.trim();

  if (!content) {
    showToast('Please write something before publishing!', 'warning');
    return;
  }

  const tags = tagsRaw ? tagsRaw.split(',').map(t => t.trim()).filter(t => t) : ['General'];

  const newPost = {
    id: 'p' + (Date.now()),
    authorName: currentUser.name,
    authorHandle: currentUser.handle,
    content: content,
    timestamp: 'Just now',
    likes: 0,
    comments: [],
    tags: tags,
    likedByMe: false,
    bookmarked: false
  };

  posts.unshift(newPost);
  rankPosts();
  renderFeed();
  renderTrendingTags();
  closeCreatePost();
  showToast('Post published successfully!', 'success');
}

// Character counter for create post
document.addEventListener('DOMContentLoaded', () => {
  const textarea = document.getElementById('newPostContent');
  if (textarea) {
    textarea.addEventListener('input', () => {
      const count = textarea.value.length;
      const counter = document.getElementById('charCount');
      counter.textContent = `${count} / 280`;
      counter.style.color = count > 250 ? '#ef4444' : '';
    });
  }
});

// ------------------ COMMENT MODAL ------------------

function openCommentModal(postId) {
  activeCommentPostId = postId;
  const post = posts.find(p => p.id === postId);
  if (!post) return;

  document.getElementById('commentModal').classList.remove('hidden');
  renderComments(post);
  document.getElementById('commentInput').focus();
}

function closeCommentModal() {
  document.getElementById('commentModal').classList.add('hidden');
  activeCommentPostId = null;
}

function renderComments(post) {
  const list = document.getElementById('commentsList');

  if (!post.comments || post.comments.length === 0) {
    list.innerHTML = `<p class="subtitle" style="text-align:center; padding: 20px;">No comments yet. Be the first!</p>`;
    return;
  }

  list.innerHTML = post.comments.map(c => `
    <div class="comment-item">
      <div class="comment-avatar">${getInitials(c.author)}</div>
      <div class="comment-body">
        <strong>${c.author}</strong>
        <p>${c.text}</p>
      </div>
    </div>
  `).join('');
}

function submitComment() {
  const input = document.getElementById('commentInput');
  const text = input.value.trim();
  if (!text) return;

  const post = posts.find(p => p.id === activeCommentPostId);
  if (!post) return;

  if (!post.comments) post.comments = [];
  post.comments.push({ author: currentUser.name, text: text });

  input.value = '';
  renderComments(post);
  renderFeed();
  showToast('Comment added!', 'success');
}

// ------------------ KEYBOARD SHORTCUTS ------------------

document.addEventListener('keydown', (e) => {
  // Ctrl+K or Cmd+K to focus search
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    document.getElementById('searchInput').focus();
  }

  // Escape to close modals
  if (e.key === 'Escape') {
    closeCreatePost();
    closeCommentModal();
  }

  // N to create new post (only if not in an input)
  if (e.key === 'n' && !isTyping()) {
    e.preventDefault();
    openCreatePost();
  }
});

function isTyping() {
  const active = document.activeElement;
  return active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');
}

// ------------------ REFRESH ENGINE ------------------

function refreshEngine() {
  const loader = document.getElementById("loading");
  const feed = document.getElementById("feed");

  loader.style.visibility = "visible";
  loader.style.opacity = "1";
  feed.style.opacity = "0.3";

  setTimeout(() => {
    rankPosts();
    renderFeed();
    renderSuggestedUsers();
    renderTrendingTags();
    renderBookmarks();

    loader.style.opacity = "0";
    setTimeout(() => { loader.style.visibility = "hidden" }, 200);
    feed.style.opacity = "1";
  }, 600);
}

// ------------------ INIT ------------------

function init() {
  document.body.classList.toggle('light-theme', !isDarkTheme);
  const themeIcon = document.querySelector('#themeToggle i');
  if (themeIcon) {
    themeIcon.className = isDarkTheme ? 'ph ph-moon' : 'ph ph-sun';
  }

  document.body.style.opacity = "0";
  setTimeout(() => {
    document.body.style.transition = "opacity 0.8s ease";
    document.body.style.opacity = "1";
  }, 100);

  renderUser();
  renderInterests();
  rankPosts();
  renderFeed();
  renderSuggestedUsers();
  renderTrendingTags();
  renderBookmarks();

  showToast('Welcome back, ' + currentUser.name + '! 👋', 'success');
}

document.addEventListener("DOMContentLoaded", init);
