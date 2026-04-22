// ==================== API CONFIG ====================

const API_BASE = '/api';
let authToken = localStorage.getItem('authToken') || null;
let currentUser = null;

const apiRequest = async (method, endpoint, body = null) => {
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);
  const res = await fetch(`${API_BASE}${endpoint}`, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
};

// ==================== STATE ====================

let posts = [];
let selectedInterests = [];
let currentFilter = 'all';
let searchQuery = '';
let activeCommentPostId = null;
let isDarkTheme = false;

const allInterests = [
  'Design', 'Technology', 'AI', 'Startups', 'Mindset',
  'Philosophy', 'Cooking', 'Lifestyle', 'UIUX', 'Art',
  'Fitness', 'Music', 'Travel', 'Coding', 'ReactJS', 'WebDev'
];

// ==================== TOAST ====================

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
  toast.innerHTML = `<i class="${icons[type] || icons.info}"></i><span>${message}</span>`;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ==================== THEME ====================

function toggleTheme() {
  isDarkTheme = !isDarkTheme;
  document.body.classList.toggle('light-theme', !isDarkTheme);
  const icon = document.querySelector('#themeToggle i');
  icon.className = isDarkTheme ? 'ph ph-moon' : 'ph ph-sun';
  showToast(isDarkTheme ? 'Dark mode enabled' : 'Light mode enabled', 'info');
}

// ==================== AUTH MODAL ====================

function showAuthModal(tab = 'login') {
  document.getElementById('authModal').classList.remove('hidden');
  switchAuthTab(tab);
}

function hideAuthModal() {
  document.getElementById('authModal').classList.add('hidden');
}

function switchAuthTab(tab) {
  document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
  document.getElementById('registerForm').classList.toggle('hidden', tab !== 'register');
  document.querySelectorAll('.auth-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === tab);
  });
}

async function handleLogin() {
  const handle = document.getElementById('loginHandle').value.trim();
  const password = document.getElementById('loginPassword').value;
  if (!handle || !password) { showToast('Please fill in all fields', 'warning'); return; }
  try {
    const data = await apiRequest('POST', '/auth/login', { handle, password });
    authToken = data.token;
    localStorage.setItem('authToken', authToken);
    currentUser = data.user;
    selectedInterests = [...currentUser.interests];
    hideAuthModal();
    showToast(`Welcome back, ${currentUser.name}! 👋`, 'success');
    await loadApp();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleRegister() {
  const name = document.getElementById('regName').value.trim();
  const handle = document.getElementById('regHandle').value.trim();
  const bio = document.getElementById('regBio').value.trim();
  const password = document.getElementById('regPassword').value;
  if (!name || !handle || !password) { showToast('Name, handle, and password are required', 'warning'); return; }
  if (password.length < 6) { showToast('Password must be at least 6 characters', 'warning'); return; }
  try {
    const data = await apiRequest('POST', '/auth/register', { name, handle, bio, password, interests: [] });
    authToken = data.token;
    localStorage.setItem('authToken', authToken);
    currentUser = data.user;
    selectedInterests = [];
    hideAuthModal();
    showToast(`Welcome, ${currentUser.name}! 🎉 Select topics you love!`, 'success');
    await loadApp();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function handleLogout() {
  authToken = null;
  currentUser = null;
  localStorage.removeItem('authToken');
  posts = [];
  showToast('Logged out successfully', 'info');
  document.getElementById('mainApp').classList.add('hidden');
  showAuthModal('login');
}

// ==================== ENGINE ====================

function getFilteredPosts() {
  let filtered = [...posts];
  switch (currentFilter) {
    case 'relevant': filtered = filtered.filter(p => p.relevanceScore > 0); break;
    case 'trending': filtered = filtered.sort((a, b) => b.likes - a.likes); break;
    case 'bookmarked': filtered = filtered.filter(p => p.bookmarked); break;
  }
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(p =>
      p.content.toLowerCase().includes(q) ||
      p.authorName.toLowerCase().includes(q) ||
      p.authorHandle.toLowerCase().includes(q) ||
      (p.tags || []).some(t => t.toLowerCase().includes(q))
    );
  }
  return filtered;
}

// ==================== RENDER ====================

function getInitials(name) {
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
}

function renderUser() {
  if (!currentUser) return;
  const bookmarked = posts.filter(p => p.bookmarked).length;
  document.getElementById('userProfile').innerHTML = `
    <div class="avatar">${getInitials(currentUser.name)}</div>
    <h4>${currentUser.name}</h4>
    <div class="handle">${currentUser.handle}</div>
    <p class="bio">${currentUser.bio || ''}</p>
    <div class="stats">
      <div class="stat">
        <span class="stat-value">${currentUser.followersCount || '0'}</span>
        <span class="stat-label">Followers</span>
      </div>
      <div class="stat">
        <span class="stat-value">${selectedInterests.length}</span>
        <span class="stat-label">Topics</span>
      </div>
      <div class="stat">
        <span class="stat-value">${bookmarked}</span>
        <span class="stat-label">Saved</span>
      </div>
    </div>
    <button class="logout-btn" onclick="handleLogout()">
      <i class="ph ph-sign-out"></i> Log Out
    </button>
  `;
}

function highlightSearch(text) {
  if (!searchQuery.trim()) return text;
  const regex = new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
}

function renderFeed() {
  const feed = document.getElementById('feed');
  const filtered = getFilteredPosts();
  feed.innerHTML = '';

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
    const card = document.createElement('div');
    card.className = 'post-card';
    card.id = `post-${post._id || post.id}`;
    const postId = post._id || post.id;
    const tagsHtml = (post.tags || []).map(tag =>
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
        <div class="post-time">${post.timestamp || 'Recently'}</div>
      </div>
      <div class="post-content">${highlightSearch(post.content)}</div>
      <div class="post-tags">${tagsHtml}</div>
      <div class="post-footer">
        <div class="reason">${post.suggestionReason || ''}</div>
        <div class="actions">
          <button class="action-btn" onclick="openCommentModal('${postId}')" title="Comments">
            <i class="ph ph-chat-circle"></i> ${commentCount}
          </button>
          <button class="action-btn ${likeClass}" onclick="likePost('${postId}')" title="Like">
            <i class="${likeIcon}"></i> ${post.likes}
          </button>
          <button class="action-btn ${bookmarkClass}" onclick="bookmarkPost('${postId}')" title="Bookmark">
            <i class="${bookmarkIcon}"></i>
          </button>
          <button class="action-btn" onclick="sharePost('${postId}')" title="Share">
            <i class="ph ph-share-network"></i>
          </button>
        </div>
      </div>
    `;
    feed.appendChild(card);
  });
}

function renderInterests() {
  const container = document.getElementById('interests');
  container.innerHTML = '';
  allInterests.forEach(interest => {
    const btn = document.createElement('button');
    btn.className = 'interest-pill ' + (selectedInterests.includes(interest) ? 'active' : '');
    btn.innerText = interest;
    btn.onclick = () => toggleInterest(interest);
    container.appendChild(btn);
  });
}

function renderSuggestedUsers() {
  apiRequest('GET', '/users/suggested').then(users => {
    const div = document.getElementById('suggestedUsers');
    if (!users.length) {
      div.innerHTML = `<p class="subtitle" style="text-align:center;">No direct matches found.</p>`;
      return;
    }
    div.innerHTML = users.map(user => `
      <div class="suggested-user">
        <div class="su-info">
          <div class="su-avatar">${getInitials(user.name)}</div>
          <div class="su-details">
            <h5>${user.name}</h5>
            <span>${user.handle}</span>
          </div>
        </div>
        <button class="follow-btn">Connect</button>
      </div>
    `).join('');
  }).catch(() => {});
}

function renderTrendingTags() {
  const tagCounts = {};
  posts.forEach(post => {
    (post.tags || []).forEach(tag => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });
  const sorted = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const container = document.getElementById('trendingTags');
  container.innerHTML = sorted.map(([tag, count]) =>
    `<button class="trending-tag" onclick="searchByTag('${tag}')">
      <span>#${tag}</span>
      <span class="trend-count">${count} posts</span>
    </button>`
  ).join('');
}

function renderBookmarks() {
  const bookmarked = posts.filter(p => p.bookmarked);
  const container = document.getElementById('bookmarksList');
  if (bookmarked.length === 0) {
    container.innerHTML = `<p class="subtitle" style="text-align:center;">No bookmarks yet.</p>`;
    return;
  }
  container.innerHTML = bookmarked.map(post =>
    `<div class="bookmark-item" onclick="scrollToPost('${post._id || post.id}')">
      <i class="ph-fill ph-bookmark-simple"></i>
      <div>
        <strong>${post.authorName}</strong>
        <p class="small">${post.content.substring(0, 50)}...</p>
      </div>
    </div>`
  ).join('');
}

// ==================== ACTIONS ====================

async function toggleInterest(interest) {
  if (selectedInterests.includes(interest)) {
    selectedInterests = selectedInterests.filter(i => i !== interest);
    showToast(`Removed "${interest}" from interests`, 'info');
  } else {
    selectedInterests.push(interest);
    showToast(`Added "${interest}" to interests`, 'success');
  }
  renderInterests();
  try {
    await apiRequest('PUT', '/users/me/interests', { interests: selectedInterests });
    currentUser.interests = selectedInterests;
  } catch (e) { /* silent fail */ }
  document.getElementById('feed').style.opacity = '0.5';
  setTimeout(() => { refreshEngine(); }, 400);
}

async function likePost(id) {
  try {
    const result = await apiRequest('PUT', `/posts/${id}/like`);
    const post = posts.find(p => (p._id || p.id) === id);
    if (post) {
      post.likes = result.likes;
      post.likedByMe = result.likedByMe;
    }
    renderFeed();
  } catch (err) {
    showToast('Could not like post', 'error');
  }
}

async function bookmarkPost(id) {
  try {
    const result = await apiRequest('PUT', `/posts/${id}/bookmark`);
    const post = posts.find(p => (p._id || p.id) === id);
    if (post) post.bookmarked = result.bookmarked;
    showToast(result.bookmarked ? 'Post bookmarked!' : 'Bookmark removed', result.bookmarked ? 'success' : 'info');
    renderFeed();
    renderBookmarks();
    renderUser();
  } catch (err) {
    showToast('Could not bookmark post', 'error');
  }
}

function sharePost(id) {
  const post = posts.find(p => (p._id || p.id) === id);
  if (!post) return;
  const shareText = `${post.authorName}: "${post.content}" — via Content Suggestion`;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(shareText).then(() => {
      showToast('Post copied to clipboard!', 'success');
    }).catch(() => showToast('Could not copy', 'error'));
  } else {
    showToast('Post link generated!', 'info');
  }
}

function setFeedFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll('.tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.filter === filter);
  });
  renderFeed();
}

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

// ==================== CREATE POST ====================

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

async function submitPost() {
  const content = document.getElementById('newPostContent').value.trim();
  const tagsRaw = document.getElementById('newPostTags').value.trim();
  if (!content) { showToast('Please write something before publishing!', 'warning'); return; }
  const tags = tagsRaw ? tagsRaw.split(',').map(t => t.trim()).filter(t => t) : ['General'];
  try {
    await apiRequest('POST', '/posts', { content, tags });
    closeCreatePost();
    showToast('Post published successfully!', 'success');
    await loadPosts();
  } catch (err) {
    showToast(err.message || 'Could not publish post', 'error');
  }
}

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

// ==================== COMMENTS ====================

function openCommentModal(postId) {
  activeCommentPostId = postId;
  const post = posts.find(p => (p._id || p.id) === postId);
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
    list.innerHTML = `<p class="subtitle" style="text-align:center;padding:20px;">No comments yet. Be the first!</p>`;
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

async function submitComment() {
  const input = document.getElementById('commentInput');
  const text = input.value.trim();
  if (!text) return;
  try {
    await apiRequest('POST', `/posts/${activeCommentPostId}/comments`, { text });
    input.value = '';
    // Refresh posts to get updated comments
    await loadPosts();
    const post = posts.find(p => (p._id || p.id) === activeCommentPostId);
    if (post) renderComments(post);
    showToast('Comment added!', 'success');
  } catch (err) {
    showToast('Could not add comment', 'error');
  }
}

// ==================== KEYBOARD SHORTCUTS ====================

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    document.getElementById('searchInput').focus();
  }
  if (e.key === 'Escape') {
    closeCreatePost();
    closeCommentModal();
  }
  if (e.key === 'n' && !isTyping()) {
    e.preventDefault();
    openCreatePost();
  }
});

function isTyping() {
  const active = document.activeElement;
  return active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');
}

// ==================== REFRESH ENGINE ====================

async function refreshEngine() {
  const loader = document.getElementById('loading');
  const feed = document.getElementById('feed');
  loader.style.visibility = 'visible';
  loader.style.opacity = '1';
  feed.style.opacity = '0.3';
  await loadPosts();
  renderSuggestedUsers();
  loader.style.opacity = '0';
  setTimeout(() => { loader.style.visibility = 'hidden'; }, 200);
  feed.style.opacity = '1';
}

// ==================== DATA LOADING ====================

async function loadPosts() {
  try {
    posts = await apiRequest('GET', '/posts');
    renderFeed();
    renderTrendingTags();
    renderBookmarks();
    renderUser();
  } catch (err) {
    showToast('Failed to load posts', 'error');
  }
}

async function loadApp() {
  try {
    const userData = await apiRequest('GET', '/users/me');
    currentUser = { ...currentUser, ...userData };
    selectedInterests = [...(currentUser.interests || [])];
    document.getElementById('mainApp').classList.remove('hidden');
    renderUser();
    renderInterests();
    await loadPosts();
    renderSuggestedUsers();
  } catch (err) {
    // Token invalid, force re-login
    authToken = null;
    localStorage.removeItem('authToken');
    showAuthModal('login');
  }
}

// ==================== INIT ====================

async function init() {
  document.body.classList.toggle('light-theme', !isDarkTheme);
  const themeIcon = document.querySelector('#themeToggle i');
  if (themeIcon) themeIcon.className = isDarkTheme ? 'ph ph-moon' : 'ph ph-sun';

  document.body.style.opacity = '0';
  setTimeout(() => {
    document.body.style.transition = 'opacity 0.8s ease';
    document.body.style.opacity = '1';
  }, 100);

  if (authToken) {
    await loadApp();
  } else {
    showAuthModal('login');
  }
}

document.addEventListener('DOMContentLoaded', init);
