// ===== SkillSwap API Service Layer =====
// Provides all frontend-to-backend communication

const API = {
  BASE_URL: window.location.origin + '/api',

  // ===== Token Management =====
  getToken() {
    return localStorage.getItem('skillswap_token');
  },

  setToken(token) {
    localStorage.setItem('skillswap_token', token);
  },

  removeToken() {
    localStorage.removeItem('skillswap_token');
    localStorage.removeItem('skillswap_user');
  },

  getStoredUser() {
    const data = localStorage.getItem('skillswap_user');
    return data ? JSON.parse(data) : null;
  },

  setStoredUser(user) {
    localStorage.setItem('skillswap_user', JSON.stringify(user));
  },

  isLoggedIn() {
    return !!this.getToken();
  },

  // ===== HTTP Helper =====
  async request(endpoint, options = {}) {
    const url = `${this.BASE_URL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    // Add auth token if available
    const token = this.getToken();
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error.message);
      throw error;
    }
  },

  // ===== Auth Endpoints =====
  async register(name, email, password, college = '', year = '') {
    const data = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, college, year })
    });
    this.setToken(data.token);
    this.setStoredUser(data.user);
    return data;
  },

  async login(email, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    this.setToken(data.token);
    this.setStoredUser(data.user);
    return data;
  },

  async getCurrentUser() {
    const data = await this.request('/auth/me');
    this.setStoredUser(data.user);
    return data.user;
  },

  logout() {
    this.removeToken();
    window.location.href = 'login.html';
  },

  // ===== User/Profile Endpoints =====
  async getProfile() {
    return await this.request('/users/profile');
  },

  async updateProfile(updates) {
    return await this.request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  },

  async getMatches() {
    return await this.request('/users/matches');
  },

  async getLeaderboard() {
    return await this.request('/users/leaderboard');
  },

  async getUserById(userId) {
    return await this.request(`/users/${userId}`);
  },

  // ===== Session Endpoints =====
  async getSessions() {
    return await this.request('/sessions');
  },

  async createSession(sessionData) {
    return await this.request('/sessions', {
      method: 'POST',
      body: JSON.stringify(sessionData)
    });
  },

  async updateSession(sessionId, status) {
    return await this.request(`/sessions/${sessionId}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  },

  // ===== Feedback Endpoints =====
  async submitFeedback(feedbackData) {
    return await this.request('/feedback', {
      method: 'POST',
      body: JSON.stringify(feedbackData)
    });
  },

  async getFeedback(userId) {
    return await this.request(`/feedback/${userId}`);
  },

  // ===== Message Endpoints =====
  async getChatContacts() {
    return await this.request('/messages/contacts');
  },

  async getMessages(userId) {
    return await this.request(`/messages/${userId}`);
  },

  // ===== Health Check =====
  async checkHealth() {
    return await this.request('/health');
  }
};

// Make globally available
window.API = API;
