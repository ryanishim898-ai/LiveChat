// Global state
const state = {
  userId: null,
  username: null,
  isAdmin: false,
  currentGroup: 'default',
  users: {},
  groups: {},
  messages: {},
  settings: {
    sfwMode: true,
    theme: 'light',
    notifications: true
  }
};

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  loadSettings();
  loadDataFromStorage();
  setupEventListeners();
});

// Load data from localStorage
function loadDataFromStorage() {
  try {
    const users = localStorage.getItem(CONFIG.USERS_STORAGE);
    const groups = localStorage.getItem(CONFIG.GROUPS_STORAGE);
    const messages = localStorage.getItem(CONFIG.MESSAGES_STORAGE);
    
    if (users) state.users = JSON.parse(users);
    if (groups) state.groups = JSON.parse(groups);
    if (messages) state.messages = JSON.parse(messages);
  } catch (error) {
    console.error('Error loading data:', error);
  }
}

// Save data to localStorage
function saveDataToStorage() {
  try {
    localStorage.setItem(CONFIG.USERS_STORAGE, JSON.stringify(state.users));
    localStorage.setItem(CONFIG.GROUPS_STORAGE, JSON.stringify(state.groups));
    localStorage.setItem(CONFIG.MESSAGES_STORAGE, JSON.stringify(state.messages));
  } catch (error) {
    console.error('Error saving data:', error);
  }
}

// Setup event listeners
function setupEventListeners() {
  document.getElementById('generate-btn').addEventListener('click', generateUsername);
  document.getElementById('login-btn').addEventListener('click', login);
  document.getElementById('send-btn').addEventListener('click', sendMessage);
  document.getElementById('message-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
  document.getElementById('create-group-btn').addEventListener('click', openGroupModal);
  document.getElementById('settings-btn').addEventListener('click', openSettingsModal);
  document.getElementById('logout-btn').addEventListener('click', logout);

  document.querySelectorAll('.close-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.target.closest('.modal').classList.remove('active');
    });
  });

  document.getElementById('create-group-confirm-btn').addEventListener('click', createGroup);

  document.getElementById('sfw-toggle').addEventListener('change', (e) => {
    state.settings.sfwMode = e.target.checked;
    saveSettings();
  });

  document.getElementById('theme-select').addEventListener('change', (e) => {
    state.settings.theme = e.target.value;
    applyTheme();
    saveSettings();
  });

  document.getElementById('notification-toggle').addEventListener('change', (e) => {
    state.settings.notifications = e.target.checked;
    saveSettings();
  });
}

// Auth functions
function generateUsername() {
  const adjectives = ['Swift', 'Clever', 'Mighty', 'Silent', 'Cosmic', 'Golden', 'Mystic', 'Noble', 'Bright', 'Quick'];
  const nouns = ['Phoenix', 'Dragon', 'Tiger', 'Eagle', 'Panda', 'Wolf', 'Shark', 'Lion', 'Bear', 'Fox'];
  const randomAdj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const randomNoun = nouns[Math.floor(Math.random() * nouns.length)];
  const randomNum = Math.floor(Math.random() * 10000);
  document.getElementById('username-input').value = `${randomAdj}${randomNoun}${randomNum}`;
}

function login() {
  const username = document.getElementById('username-input').value.trim();
  if (!username) {
    alert('Please enter a name');
    return;
  }

  if (username.length < 2) {
    alert('Name must be at least 2 characters');
    return;
  }

  const userId = generateUserId();
  const isAdmin = username === 'XNBHCJUDHBHCUIJXNBHJIDJHUISE89898989898YGHUYHGHUYHG';
  
  state.userId = userId;
  state.username = username;
  state.isAdmin = isAdmin;
  
  state.users[userId] = {
    id: userId,
    username: username,
    isAdmin: isAdmin,
    joinedAt: new Date().toISOString()
  };

  // Add to default group
  if (!state.groups['default'].members.includes(userId)) {
    state.groups['default'].members.push(userId);
  }

  saveDataToStorage();
  
  // Show join message
  addStatusMessage(`${username} joined`);

  switchPage('chat-page');
  updateHeader();
  loadMessages();
  document.getElementById('display-name').textContent = username;
}

function logout() {
  addStatusMessage(`${state.username} left`);
  state.userId = null;
  state.username = null;
  state.isAdmin = false;
  document.getElementById('messages-container').innerHTML = '';
  switchPage('auth-page');
  document.getElementById('username-input').value = '';
}

// Chat functions
function updateHeader() {
  const group = state.groups[state.currentGroup];
  document.getElementById('group-name').textContent = group.name || 'Group Chat';
  
  const memberNames = group.members
    .map(id => state.users[id]?.username || 'Unknown')
    .join(', ');
  document.getElementById('member-list').textContent = `Members: ${memberNames}`;
}

function loadMessages() {
  const container = document.getElementById('messages-container');
  container.innerHTML = '';

  const groupMessages = state.messages[state.currentGroup] || [];
  
  groupMessages.forEach(msg => {
    displayMessage(msg);
  });

  container.scrollTop = container.scrollHeight;
}

function sendMessage() {
  const input = document.getElementById('message-input');
  const content = input.value.trim();

  if (!content) return;

  let filteredContent = content;
  if (state.settings.sfwMode) {
    filteredContent = filterProfanity(content);
  }

  const message = {
    id: generateMessageId(),
    userId: state.userId,
    username: state.username,
    isAdmin: state.isAdmin,
    content: filteredContent,
    timestamp: new Date().toISOString()
  };

  if (!state.messages[state.currentGroup]) {
    state.messages[state.currentGroup] = [];
  }

  state.messages[state.currentGroup].push(message);
  saveDataToStorage();
  displayMessage(message);

  input.value = '';
  input.focus();

  if (state.settings.notifications) {
    playNotificationSound();
  }

  const container = document.getElementById('messages-container');
  container.scrollTop = container.scrollHeight;
}

function displayMessage(message) {
  const container = document.getElementById('messages-container');
  const isOwn = message.userId === state.userId;

  const messageGroup = document.createElement('div');
  messageGroup.className = `message-group ${isOwn ? 'own' : ''}`;

  const bubble = document.createElement('div');
  bubble.className = `message-bubble ${isOwn ? 'own' : 'other'}`;

  let content = `<div class="message-text">${escapeHtml(message.content)}</div>`;
  
  if (!isOwn) {
    content = `<div class="sender-name">${escapeHtml(message.username)}${message.isAdmin ? '<span class="admin-badge">ADMIN</span>' : ''}</div>` + content;
  }

  bubble.innerHTML = content;

  // Make other messages clickable for admin
  if (!isOwn && state.isAdmin) {
    bubble.classList.add('clickable');
    bubble.style.cursor = 'pointer';
    bubble.addEventListener('click', () => showUserActions(message.userId, message.username));
  }

  const info = document.createElement('div');
  info.className = 'message-info';
  info.textContent = formatTime(new Date(message.timestamp));

  messageGroup.appendChild(bubble);
  messageGroup.appendChild(info);
  container.appendChild(messageGroup);
}

function addStatusMessage(text) {
  const container = document.getElementById('messages-container');
  const statusEl = document.createElement('div');
  statusEl.className = 'status-message';
  statusEl.textContent = text;
  container.appendChild(statusEl);
  container.scrollTop = container.scrollHeight;
}

function createGroup() {
  const groupName = document.getElementById('group-name-input').value.trim();

  if (!groupName) {
    alert('Please enter a group name');
    return;
  }

  const groupId = generateGroupId();
  const group = {
    id: groupId,
    name: groupName,
    members: [state.userId],
    createdAt: new Date().toISOString(),
    owner: state.username
  };

  state.groups[groupId] = group;
  state.messages[groupId] = [];
  state.currentGroup = groupId;

  saveDataToStorage();

  document.getElementById('group-name-input').value = '';
  document.getElementById('group-modal').classList.remove('active');
  
  document.getElementById('messages-container').innerHTML = '';
  updateHeader();
  
  addStatusMessage(`${state.username} created this group`);
}

// Admin functions
function showUserActions(userId, username) {
  if (!state.isAdmin) return;

  document.getElementById('action-user-name').textContent = username;
  
  const adminWarning = document.getElementById('admin-warning');
  const user = state.users[userId];
  
  if (user && user.isAdmin) {
    adminWarning.textContent = '⚠️ This is an admin account';
  } else {
    adminWarning.textContent = '';
  }

  const modal = document.getElementById('user-actions-modal');
  modal.classList.add('active');

  document.getElementById('kick-btn').onclick = () => {
    kickUser(userId, username);
    modal.classList.remove('active');
  };

  document.getElementById('ban-btn').onclick = () => {
    banUser(userId, username);
    modal.classList.remove('active');
  };
}

function kickUser(userId, username) {
  const group = state.groups[state.currentGroup];
  if (group) {
    group.members = group.members.filter(id => id !== userId);
    saveDataToStorage();
    addStatusMessage(`${username} was removed from this chat`);
    updateHeader();
    loadMessages();
  }
}

function banUser(userId, username) {
  const user = state.users[userId];
  if (user) {
    // Remove from all groups
    Object.values(state.groups).forEach(group => {
      group.members = group.members.filter(id => id !== userId);
    });
    user.banned = true;
    saveDataToStorage();
    addStatusMessage(`${username} has been banned`);
    updateHeader();
    loadMessages();
  }
}

// Filter profanity
function filterProfanity(text) {
  const profanityList = [
    'damn', 'hell', 'crap', 'ass', 'bastard', 'bitch', 'shit', 'fuck', 'asshole',
    'dammit', 'goddamn', 'piss', 'twat', 'dick', 'cock', 'pussy'
  ];

  let filtered = text;
  profanityList.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    filtered = filtered.replace(regex, '*'.repeat(word.length));
  });
  return filtered;
}

// Modal functions
function openGroupModal() {
  document.getElementById('group-modal').classList.add('active');
}

function openSettingsModal() {
  document.getElementById('settings-modal').classList.add('active');
}

// UI Helper functions
function switchPage(pageId) {
  document.querySelectorAll('.page').forEach(page => {
    page.classList.remove('active');
  });
  document.getElementById(pageId).classList.add('active');
}

function formatTime(date) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function playNotificationSound() {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
  } catch (error) {
    console.log('Notification sound unavailable');
  }
}

// Settings functions
function loadSettings() {
  const saved = localStorage.getItem('chatSettings');
  if (saved) {
    state.settings = { ...state.settings, ...JSON.parse(saved) };
  }
  applyTheme();
  document.getElementById('sfw-toggle').checked = state.settings.sfwMode;
  document.getElementById('theme-select').value = state.settings.theme;
  document.getElementById('notification-toggle').checked = state.settings.notifications;
}

function saveSettings() {
  localStorage.setItem('chatSettings', JSON.stringify(state.settings));
}

function applyTheme() {
  if (state.settings.theme === 'dark') {
    document.body.classList.add('dark-theme');
  } else {
    document.body.classList.remove('dark-theme');
  }
}

// Generate unique IDs
function generateUserId() {
  return 'user_' + Math.random().toString(36).substr(2, 9) + Date.now();
}

function generateGroupId() {
  return 'group_' + Math.random().toString(36).substr(2, 9) + Date.now();
}

function generateMessageId() {
  return 'msg_' + Math.random().toString(36).substr(2, 9) + Date.now();
}

// Close modals when clicking outside
window.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal')) {
    e.target.classList.remove('active');
  }
});
