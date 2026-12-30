// ===== SkillSwap Frontend Application =====
// Connects existing UI to the backend API

// ===== Navbar Scroll Effect =====
const navbar = document.querySelector('.navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 30);
  });
}

// ===== Mobile Menu Toggle =====
const mobileToggle = document.querySelector('.mobile-toggle');
const navLinks = document.querySelector('.nav-links');
if (mobileToggle && navLinks) {
  mobileToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
    const spans = mobileToggle.querySelectorAll('span');
    if (navLinks.classList.contains('open')) {
      spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
    } else {
      spans[0].style.transform = '';
      spans[1].style.opacity = '';
      spans[2].style.transform = '';
    }
  });
}

// ===== Set Active Nav Link =====
const currentPage = window.location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('.nav-links a').forEach(link => {
  const href = link.getAttribute('href');
  if (href === currentPage || (currentPage === '' && href === 'index.html')) {
    link.classList.add('active');
  }
});

// ===== Update Nav for Auth State =====
function updateNavAuth() {
  const navCta = document.querySelector('.nav-cta');
  if (navCta && API.isLoggedIn()) {
    const user = API.getStoredUser();
    navCta.textContent = user ? user.name.split(' ')[0] : 'Profile';
    navCta.href = 'profile.html';

    // Add logout link if not present
    if (!document.getElementById('logoutLink')) {
      const logoutLink = document.createElement('a');
      logoutLink.id = 'logoutLink';
      logoutLink.href = '#';
      logoutLink.textContent = 'Logout';
      logoutLink.style.cssText = 'color: var(--danger, #ef4444); cursor: pointer;';
      logoutLink.addEventListener('click', (e) => {
        e.preventDefault();
        API.logout();
      });
      navCta.parentNode.appendChild(logoutLink);
    }
  }
}

// ===== Scroll Animations =====
const animateElements = document.querySelectorAll('.animate-on-scroll');
const observerOptions = { threshold: 0.1, rootMargin: '0px 0px -50px 0px' };
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);
animateElements.forEach(el => observer.observe(el));

// ===== Counter Animation =====
function animateCounters() {
  document.querySelectorAll('[data-count]').forEach(counter => {
    const target = parseInt(counter.dataset.count);
    const suffix = counter.dataset.suffix || '';
    const duration = 2000;
    const start = performance.now();
    function update(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = Math.floor(target * eased).toLocaleString() + suffix;
      if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
  });
}

const statsSection = document.querySelector('.stats-section');
if (statsSection) {
  const statsObserver = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      animateCounters();
      statsObserver.unobserve(statsSection);
    }
  }, { threshold: 0.3 });
  statsObserver.observe(statsSection);
}

// ===== Toast Notification =====
function showToast(message, type = 'success') {
  const existing = document.querySelector('.toast-notification');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast-notification';
  toast.style.cssText = `
    position: fixed; top: 100px; right: 20px; z-index: 10000;
    padding: 14px 24px; border-radius: 12px; font-size: 0.9rem; font-weight: 500;
    color: #fff; box-shadow: 0 8px 32px rgba(0,0,0,0.3);
    animation: slideInRight 0.3s ease; max-width: 350px;
    background: ${type === 'success' ? 'linear-gradient(135deg, #10b981, #059669)' :
                  type === 'error' ? 'linear-gradient(135deg, #ef4444, #dc2626)' :
                  'linear-gradient(135deg, #3b82f6, #2563eb)'};
  `;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'slideOutRight 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Add toast animations
if (!document.getElementById('toastStyles')) {
  const style = document.createElement('style');
  style.id = 'toastStyles';
  style.textContent = `
    @keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    @keyframes slideOutRight { from { transform: translateX(0); opacity: 1; } to { transform: translateX(100%); opacity: 0; } }
  `;
  document.head.appendChild(style);
}

// ====================================================================
// ===== AUTH PAGE (login.html) =====
// ====================================================================
const authTabs = document.querySelectorAll('.auth-tab');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');

authTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    authTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const target = tab.dataset.tab;
    if (target === 'login') {
      if (loginForm) loginForm.style.display = 'block';
      if (registerForm) registerForm.style.display = 'none';
    } else {
      if (loginForm) loginForm.style.display = 'none';
      if (registerForm) registerForm.style.display = 'block';
    }
  });
});

// Login form submit
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = loginForm.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'Signing in...';
    btn.disabled = true;

    try {
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;
      const data = await API.login(email, password);

      btn.textContent = '✓ Success!';
      btn.style.background = 'var(--success, #10b981)';
      showToast(`Welcome back, ${data.user.name}!`);

      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1000);
    } catch (error) {
      btn.textContent = originalText;
      btn.disabled = false;
      showToast(error.message, 'error');
    }
  });
}

// Register form submit
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = registerForm.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'Creating account...';
    btn.disabled = true;

    try {
      const name = document.getElementById('regName').value;
      const email = document.getElementById('regEmail').value;
      const password = document.getElementById('regPassword').value;
      const confirm = document.getElementById('regConfirm').value;

      if (password !== confirm) {
        throw new Error('Passwords do not match');
      }
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }

      const data = await API.register(name, email, password);

      btn.textContent = '✓ Account Created!';
      btn.style.background = 'var(--success, #10b981)';
      showToast(`Welcome to SkillSwap, ${data.user.name}!`);

      setTimeout(() => {
        window.location.href = 'profile.html';
      }, 1000);
    } catch (error) {
      btn.textContent = originalText;
      btn.disabled = false;
      showToast(error.message, 'error');
    }
  });
}

// ====================================================================
// ===== PROFILE PAGE (profile.html) =====
// ====================================================================
const profilePage = document.querySelector('.profile-page');
if (profilePage && API.isLoggedIn()) {
  loadProfile();
}

async function loadProfile() {
  try {
    const profile = await API.getProfile();

    // Update profile header
    const avatarEl = document.querySelector('.profile-avatar-lg');
    if (avatarEl) avatarEl.textContent = profile.initials;

    const nameEl = profilePage.querySelector('.profile-info h1');
    if (nameEl) nameEl.textContent = profile.name;

    const taglineEl = profilePage.querySelector('.tagline');
    if (taglineEl) taglineEl.textContent = `Computer Science • ${profile.year || '3rd Year'} • ${profile.college || 'University'}`;

    // Update stats
    const stats = profilePage.querySelectorAll('.profile-stat strong');
    if (stats.length >= 3) {
      stats[0].textContent = profile.sessionsCompleted;
      stats[1].textContent = profile.points.toLocaleString();
      stats[2].textContent = profile.rating || '0.0';
    }

    // Update skills to teach
    const teachTags = profilePage.querySelectorAll('.profile-card')[0]?.querySelector('.skills-tags');
    if (teachTags && profile.skillsToTeach.length > 0) {
      teachTags.innerHTML = profile.skillsToTeach.map(s => `<span class="skill-tag">${s}</span>`).join('');
    }

    // Update skills to learn
    const learnTags = profilePage.querySelectorAll('.profile-card')[1]?.querySelector('.skills-tags');
    if (learnTags && profile.skillsToLearn.length > 0) {
      learnTags.innerHTML = profile.skillsToLearn.map(s => `<span class="skill-tag">${s}</span>`).join('');
    }

    // Update badges
    const badgesContainer = profilePage.querySelectorAll('.profile-card')[2]?.querySelector('div:last-child');
    if (badgesContainer && profile.badges.length > 0) {
      badgesContainer.innerHTML = profile.badges.map(b => `<span class="badge-item">${b}</span>`).join('');
    }

    // Update about section
    const aboutText = profilePage.querySelectorAll('.profile-card')[3]?.querySelector('p');
    if (aboutText && profile.bio) {
      aboutText.textContent = profile.bio;
    }

    // Update contact info
    const contactDiv = profilePage.querySelectorAll('.profile-card')[3]?.querySelector('div[style]');
    if (contactDiv) {
      contactDiv.innerHTML = `
        <span class="badge-item">📧 ${profile.email}</span>
        <span class="badge-item">📍 ${profile.college || 'Location'}</span>
      `;
    }

    // Pre-fill edit form
    const editName = document.getElementById('editName');
    const editEmail = document.getElementById('editEmail');
    const editCollege = document.getElementById('editCollege');
    const editBio = document.getElementById('editBio');
    const editTeach = document.getElementById('editTeach');
    const editLearn = document.getElementById('editLearn');

    if (editName) editName.value = profile.name;
    if (editEmail) editEmail.value = profile.email;
    if (editCollege) editCollege.value = profile.college || '';
    if (editBio) editBio.value = profile.bio || '';
    if (editTeach) editTeach.value = profile.skillsToTeach.join(', ');
    if (editLearn) editLearn.value = profile.skillsToLearn.join(', ');

  } catch (error) {
    console.error('Error loading profile:', error);
  }
}

// ===== Profile Edit Toggle =====
const editProfileBtn = document.getElementById('editProfileBtn');
const profileEditSection = document.getElementById('profileEditSection');
if (editProfileBtn && profileEditSection) {
  editProfileBtn.addEventListener('click', () => {
    const isHidden = profileEditSection.style.display === 'none' || !profileEditSection.style.display;
    profileEditSection.style.display = isHidden ? 'block' : 'none';
    editProfileBtn.textContent = isHidden ? '✕ Cancel' : '✏️ Edit Profile';
  });
}

// ===== Profile Edit Form Submit =====
const profileEditForm = profileEditSection?.querySelector('form');
if (profileEditForm) {
  profileEditForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = profileEditForm.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'Saving...';
    btn.disabled = true;

    try {
      const updates = {
        name: document.getElementById('editName').value,
        college: document.getElementById('editCollege').value,
        year: document.getElementById('editYear')?.value || '',
        bio: document.getElementById('editBio').value,
        skillsToTeach: document.getElementById('editTeach').value.split(',').map(s => s.trim()).filter(Boolean),
        skillsToLearn: document.getElementById('editLearn').value.split(',').map(s => s.trim()).filter(Boolean)
      };

      await API.updateProfile(updates);

      btn.textContent = '✓ Saved!';
      btn.style.background = 'var(--success, #10b981)';
      showToast('Profile updated successfully!');

      // Reload profile data
      setTimeout(() => {
        btn.textContent = originalText;
        btn.style.background = '';
        btn.disabled = false;
        loadProfile();
      }, 1500);
    } catch (error) {
      btn.textContent = originalText;
      btn.disabled = false;
      showToast(error.message, 'error');
    }
  });
}

// ====================================================================
// ===== DASHBOARD PAGE (dashboard.html) =====
// ====================================================================
const dashboardPage = document.querySelector('.dashboard-page');
if (dashboardPage && API.isLoggedIn()) {
  loadDashboard();
}

async function loadDashboard() {
  try {
    const user = await API.getCurrentUser();

    // Update welcome header
    const welcomeH1 = dashboardPage.querySelector('.dashboard-header h1');
    if (welcomeH1) welcomeH1.textContent = `Welcome back, ${user.name.split(' ')[0]}! 👋`;

    // Update stat cards
    const statCards = dashboardPage.querySelectorAll('.stat-card');
    if (statCards.length >= 3) {
      statCards[0].querySelector('h3').textContent = user.points.toLocaleString();
      statCards[1].querySelector('h3').textContent = user.credits;
      statCards[2].querySelector('h3').textContent = user.sessionsCompleted;
    }

    // Load leaderboard
    try {
      const leaderboard = await API.getLeaderboard();
      const leaderboardCard = dashboardPage.querySelector('.leaderboard-card');
      if (leaderboardCard && leaderboard.length > 0) {
        const title = leaderboardCard.querySelector('.card-title');
        const rankColors = ['gold', 'silver', 'bronze'];

        let html = `<div class="card-title">${title ? title.innerHTML : '🏅 Leaderboard - Top Learners'}</div>`;

        leaderboard.forEach((entry, i) => {
          const rankClass = i < 3 ? rankColors[i] : 'default';
          const isCurrentUser = entry.id === user.id;
          const extraStyle = isCurrentUser ? 'border:2px solid var(--primary);color:var(--primary);font-weight:800;' : '';
          const ptsStyle = isCurrentUser ? 'color:var(--success);' : '';

          html += `
            <div class="leaderboard-item">
              <div class="leaderboard-rank ${rankClass}" style="${extraStyle}">${entry.rank}</div>
              <div class="leaderboard-avatar">${entry.initials}</div>
              <div class="leaderboard-info">
                <h4>${entry.name}${isCurrentUser ? ' (You)' : ''}</h4>
                <p>${entry.primarySkill} • ${entry.college}</p>
              </div>
              <div class="leaderboard-points" style="${ptsStyle}">${entry.points.toLocaleString()} pts</div>
            </div>
          `;
        });

        leaderboardCard.innerHTML = html;
      }
    } catch (e) {
      console.log('Leaderboard load skipped:', e.message);
    }

    // Load sessions
    try {
      const sessions = await API.getSessions();
      const sessionsCard = dashboardPage.querySelector('.sessions-card');
      if (sessionsCard && sessions.length > 0) {
        let html = `<div class="card-title">📅 Upcoming Sessions</div>`;
        sessions.filter(s => s.status === 'upcoming').slice(0, 4).forEach(s => {
          html += `
            <div class="session-item">
              <div class="session-date"><span class="day">${s.day}</span><span class="month">${s.month}</span></div>
              <div class="session-info"><h4>${s.title}</h4><p>${s.role} ${s.partnerName} • ${s.time}</p></div>
            </div>
          `;
        });
        sessionsCard.innerHTML = html;
      }
    } catch (e) {
      console.log('Sessions load skipped:', e.message);
    }

  } catch (error) {
    console.error('Error loading dashboard:', error);
  }
}

// ====================================================================
// ===== MATCHING PAGE (matching.html) =====
// ====================================================================
const mentorGrid = document.querySelector('.mentor-grid');
if (mentorGrid && API.isLoggedIn()) {
  loadMatches();
}

async function loadMatches() {
  try {
    const matches = await API.getMatches();

    if (matches.length > 0) {
      const avatarGradients = [
        'linear-gradient(135deg, #7c3aed, #a78bfa)',
        'linear-gradient(135deg, #3b82f6, #06b6d4)',
        'linear-gradient(135deg, #06b6d4, #10b981)',
        'linear-gradient(135deg, #f59e0b, #ef4444)',
        'linear-gradient(135deg, #ec4899, #a78bfa)',
        'linear-gradient(135deg, #10b981, #3b82f6)'
      ];

      mentorGrid.innerHTML = matches.map((match, i) => `
        <div class="mentor-card animate-on-scroll visible">
          <div class="mentor-avatar" style="background:${avatarGradients[i % avatarGradients.length]}">${match.initials}</div>
          <h3>${match.name}</h3>
          <p class="role">${match.role}</p>
          <div class="match-score">🎯 ${match.matchScore}% Match</div>
          <div class="skills-tags">
            ${match.skillsToTeach.map(s => `<span class="skill-tag">${s}</span>`).join('')}
          </div>
          <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:1rem;">
            ${match.rating} ⭐ • ${match.sessionsCompleted} sessions • ${match.college}
          </p>
          <button class="btn btn-primary btn-sm connect-btn" data-user-id="${match.id}" style="width:100%;justify-content:center;">🤝 Connect</button>
        </div>
      `).join('');

      // Reattach connect button handlers
      attachConnectHandlers();
    }
  } catch (error) {
    console.error('Error loading matches:', error);
  }
}

// ===== Connect Button =====
function attachConnectHandlers() {
  document.querySelectorAll('.connect-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.textContent.includes('Connect')) {
        btn.textContent = '✓ Request Sent';
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-success');
        showToast('Connection request sent!');
      }
    });
  });
}
attachConnectHandlers();

// ===== Search Box Filter (Matching Page) =====
const searchInput = document.querySelector('.search-box input');
if (searchInput) {
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    document.querySelectorAll('.mentor-card').forEach(card => {
      const name = card.querySelector('h3')?.textContent.toLowerCase() || '';
      const skills = card.querySelector('.skills-tags')?.textContent.toLowerCase() || '';
      card.style.display = (name.includes(query) || skills.includes(query)) ? '' : 'none';
    });
  });
}

// ===== Filter Chips =====
document.querySelectorAll('.filter-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    chip.classList.toggle('active');
  });
});

// ====================================================================
// ===== CHAT PAGE (chat.html) =====
// ====================================================================
const chatInput = document.getElementById('chatInput');
const chatSendBtn = document.getElementById('chatSendBtn');
const chatMessages = document.getElementById('chatMessages');
let socket = null;
let currentChatUserId = null;

if (chatSendBtn && chatInput && chatMessages && API.isLoggedIn()) {
  initChat();
}

async function initChat() {
  const currentUser = API.getStoredUser();
  if (!currentUser) return;

  // Connect to Socket.io
  if (typeof io !== 'undefined') {
    socket = io();
    socket.emit('user:online', currentUser.id);

    // Listen for incoming messages
    socket.on('message:receive', (msg) => {
      if (msg.senderId === currentChatUserId) {
        appendMessage(msg.text, 'received', msg.time);
      }
    });

    socket.on('message:sent', (msg) => {
      // Message confirmed sent
    });

    socket.on('user:status', (data) => {
      // Update online status indicators
      const contactDots = document.querySelectorAll('.chat-contact');
      contactDots.forEach(contact => {
        if (contact.dataset.userId === data.userId) {
          const dot = contact.querySelector('.online-dot');
          if (dot) dot.style.display = data.isOnline ? 'block' : 'none';
        }
      });
    });
  }

  // Load chat contacts from API
  try {
    const contacts = await API.getChatContacts();
    if (contacts.length > 0) {
      const sidebar = document.querySelector('.chat-sidebar');
      const searchBox = sidebar?.querySelector('div[style]');
      const title = sidebar?.querySelector('h3');

      let html = title ? title.outerHTML : '<h3>💬 Messages</h3>';
      html += searchBox ? searchBox.outerHTML : '';

      const avatarGradients = [
        'linear-gradient(135deg, #7c3aed, #a78bfa)',
        'linear-gradient(135deg, #3b82f6, #06b6d4)',
        'linear-gradient(135deg, #06b6d4, #10b981)',
        'linear-gradient(135deg, #f59e0b, #ef4444)',
        'linear-gradient(135deg, #ec4899, #a78bfa)'
      ];

      contacts.forEach((contact, i) => {
        html += `
          <div class="chat-contact ${i === 0 ? 'active' : ''}" data-user-id="${contact.id}">
            <div class="chat-contact-avatar" style="background:${avatarGradients[i % avatarGradients.length]}">${contact.initials}</div>
            <div class="chat-contact-info">
              <h4>${contact.name}</h4>
              <p>${contact.lastMessage}</p>
            </div>
            ${contact.isOnline ? '<div class="online-dot"></div>' : ''}
          </div>
        `;
      });

      if (sidebar) sidebar.innerHTML = html;

      // Set initial chat
      if (contacts[0]) {
        currentChatUserId = contacts[0].id;
        loadChatMessages(contacts[0].id);
      }

      // Attach click handlers
      document.querySelectorAll('.chat-contact').forEach(contact => {
        contact.addEventListener('click', () => {
          document.querySelectorAll('.chat-contact').forEach(c => c.classList.remove('active'));
          contact.classList.add('active');
          currentChatUserId = contact.dataset.userId;
          if (currentChatUserId) {
            loadChatMessages(currentChatUserId);
            // Update header
            const name = contact.querySelector('h4')?.textContent;
            const headerName = document.querySelector('.chat-header-bar h4');
            if (headerName && name) headerName.textContent = name;
          }
        });
      });
    }
  } catch (e) {
    console.log('Chat contacts load skipped - using static data');
  }

  // Send message handler
  function sendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    const now = new Date();
    const timeStr = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');

    // Display sent message immediately
    appendMessage(text, 'sent', timeStr);
    chatInput.value = '';

    // Send via Socket.io if connected
    if (socket && currentChatUserId) {
      socket.emit('message:send', {
        senderId: API.getStoredUser()?.id,
        receiverId: currentChatUserId,
        text
      });
    }
  }

  chatSendBtn.addEventListener('click', sendMessage);
  chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });
}

function appendMessage(text, type, time) {
  if (!chatMessages) return;
  const msg = document.createElement('div');
  msg.className = `message ${type}`;
  msg.innerHTML = `<div>${text}</div><div class="time">${time}</div>`;
  chatMessages.appendChild(msg);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function loadChatMessages(userId) {
  if (!chatMessages) return;
  try {
    const messages = await API.getMessages(userId);
    chatMessages.innerHTML = '';
    messages.forEach(msg => {
      appendMessage(msg.text, msg.isSent ? 'sent' : 'received', msg.time);
    });
  } catch (e) {
    console.log('Chat messages load skipped - using static data');
  }
}

// ===== Chat Contact Selection (fallback for static data) =====
document.querySelectorAll('.chat-contact').forEach(contact => {
  contact.addEventListener('click', () => {
    document.querySelectorAll('.chat-contact').forEach(c => c.classList.remove('active'));
    contact.classList.add('active');
  });
});

// ====================================================================
// ===== FEEDBACK PAGE (feedback.html) =====
// ====================================================================
const stars = document.querySelectorAll('.star-rating .star');
const ratingLabel = document.querySelector('.rating-label');
const ratingLabels = ['', 'Poor', 'Below Average', 'Good', 'Very Good', 'Excellent!'];
let currentRating = 0;

stars.forEach(star => {
  star.addEventListener('mouseenter', () => {
    const val = parseInt(star.dataset.value);
    highlightStars(val);
    if (ratingLabel) ratingLabel.textContent = ratingLabels[val];
  });
  star.addEventListener('mouseleave', () => {
    highlightStars(currentRating);
    if (ratingLabel) ratingLabel.textContent = currentRating ? ratingLabels[currentRating] : '';
  });
  star.addEventListener('click', () => {
    currentRating = parseInt(star.dataset.value);
    highlightStars(currentRating);
    if (ratingLabel) ratingLabel.textContent = ratingLabels[currentRating];
  });
});

function highlightStars(count) {
  stars.forEach(s => {
    s.classList.toggle('active', parseInt(s.dataset.value) <= count);
  });
}

// Feedback page - load reviews from API
const feedbackPage = document.querySelector('.feedback-page');
if (feedbackPage) {
  const feedbackForm = feedbackPage.querySelector('form');
  if (feedbackForm) {
    feedbackForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!API.isLoggedIn()) {
        showToast('Please login to submit feedback', 'error');
        return;
      }

      const btn = feedbackForm.querySelector('button[type="submit"]');
      const originalText = btn.textContent;
      btn.textContent = 'Submitting...';
      btn.disabled = true;

      try {
        // Gather selected tags
        const selectedTags = [];
        feedbackForm.querySelectorAll('.filter-chip.active').forEach(chip => {
          selectedTags.push(chip.textContent.trim());
        });

        // Get recommend value
        const recommendChips = feedbackForm.querySelectorAll('.form-group:last-of-type .filter-chip');
        let recommend = '';
        recommendChips.forEach(chip => {
          if (chip.classList.contains('active')) {
            recommend = chip.textContent.includes('Yes') ? 'yes' : 'maybe';
          }
        });

        const feedbackData = {
          toUserId: feedbackPage.dataset.userId || null, // Will use the session mentor's ID
          sessionTitle: feedbackPage.querySelector('h4')?.textContent || 'General Session',
          rating: currentRating,
          tags: selectedTags,
          comment: document.getElementById('feedbackComment')?.value || '',
          recommend
        };

        if (!feedbackData.rating) {
          throw new Error('Please select a rating');
        }

        await API.submitFeedback(feedbackData);

        btn.textContent = '✓ Submitted!';
        btn.style.background = 'var(--success, #10b981)';
        showToast('Thank you for your feedback! 🎉');

        setTimeout(() => {
          btn.textContent = originalText;
          btn.style.background = '';
          btn.disabled = false;
        }, 2000);
      } catch (error) {
        btn.textContent = originalText;
        btn.disabled = false;
        showToast(error.message, 'error');
      }
    });
  }
}

// ===== Smooth Scroll for Anchor Links =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const el = document.querySelector(this.getAttribute('href'));
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  });
});

// ===== Initialize Auth State =====
document.addEventListener('DOMContentLoaded', () => {
  updateNavAuth();

  // If on login page and already logged in, redirect to dashboard
  if (currentPage === 'login.html' && API.isLoggedIn()) {
    window.location.href = 'dashboard.html';
  }
});
