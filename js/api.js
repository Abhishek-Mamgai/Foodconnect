/* =============================================
   FoodConnect — API Client
   Shared utility for all frontend API calls
   ============================================= */
// Automatically detect the correct API base URL
// If running via file:// or Live Server (5500/8080/etc), point to the local backend port 5000.
const isLocalEnv = window.location.protocol === 'file:' || window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
// Only override if not already running on port 5000 (meaning it's not being served by the backend)
const isServedByBackend = window.location.port === '5000';
const API_BASE = 'https://mamgai1-foodconnect.hf.space/api';
/**
 * Make an authenticated API call.
 * Automatically attaches JWT token from localStorage.
 */
async function apiCall(endpoint, options = {}) {
  const token = localStorage.getItem('fc_token');

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers
    },
    ...options
  };

  // Don't set Content-Type for FormData
  if (options.body instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, config);
    const data = await res.json();

    if (!res.ok) {
      throw { status: res.status, ...data };
    }

    return data;
  } catch (err) {
    if (err.status) throw err;
    throw { status: 0, error: 'Network error. Is the server running?' };
  }
}

/**
 * Auth helper functions
 */
const Auth = {
  async login(email, password, role = null) {
    const body = { email, password };
    if (role) body.role = role;
    const data = await apiCall('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body)
    });
    localStorage.setItem('fc_token', data.token);
    localStorage.setItem('fc_user', JSON.stringify(data.user));
    localStorage.setItem('fc_loggedin', 'true');
    localStorage.setItem('fc_user_type', data.user.role);
    localStorage.setItem('fc_role', data.user.role);
    return data;
  },

  async register(name, email, password, role, organization = '') {
    const data = await apiCall('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role, organization })
    });
    localStorage.setItem('fc_token', data.token);
    localStorage.setItem('fc_user', JSON.stringify(data.user));
    localStorage.setItem('fc_loggedin', 'true');
    localStorage.setItem('fc_user_type', data.user.role);
    localStorage.setItem('fc_role', data.user.role);
    return data;
  },

  async getProfile() {
    return apiCall('/auth/me');
  },

  getUser() {
    try {
      return JSON.parse(localStorage.getItem('fc_user'));
    } catch {
      return null;
    }
  },

  getToken() {
    return localStorage.getItem('fc_token');
  },

  isLoggedIn() {
    return !!localStorage.getItem('fc_token');
  },

  logout() {
    localStorage.removeItem('fc_token');
    localStorage.removeItem('fc_user');
    localStorage.removeItem('fc_loggedin');
    localStorage.removeItem('fc_user_type');
    localStorage.removeItem('fc_role');
    window.location.href = 'index.html';
  }
};

/**
 * Donations API
 */
const DonationsAPI = {
  async create(donationData) {
    return apiCall('/donations', {
      method: 'POST',
      body: JSON.stringify(donationData)
    });
  },

  async list(status = '', page = 1) {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    params.set('page', page);
    return apiCall(`/donations?${params}`);
  },

  async myDonations() {
    return apiCall('/donations/my');
  },

  async updateStatus(id, status) {
    return apiCall(`/donations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }
};

/**
 * Requests API (NGO)
 */
const RequestsAPI = {
  async create(requestData) {
    return apiCall('/requests', {
      method: 'POST',
      body: JSON.stringify(requestData)
    });
  },

  async list(status = '') {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    return apiCall(`/requests?${params}`);
  },

  async myRequests() {
    return apiCall('/requests/my');
  },

  async fulfill(requestId, donationId = null) {
    return apiCall(`/requests/${requestId}/fulfill`, {
      method: 'PATCH',
      body: JSON.stringify({ donationId })
    });
  }
};

/**
 * Pickups API (Volunteer)
 */
const PickupsAPI = {
  async accept(donationId) {
    return apiCall('/pickups', {
      method: 'POST',
      body: JSON.stringify({ donationId })
    });
  },

  async available() {
    return apiCall('/pickups/available');
  },

  async myPickups() {
    return apiCall('/pickups/my');
  },

  async markPickedUp(pickupId) {
    return apiCall(`/pickups/${pickupId}/pickup`, { method: 'PATCH' });
  },

  async markDelivered(pickupId) {
    return apiCall(`/pickups/${pickupId}/deliver`, { method: 'PATCH' });
  }
};

/**
 * Impact API
 */
const ImpactAPI = {
  async getStats() {
    return apiCall('/impact/stats');
  },

  async getLeaderboard(period = 'all') {
    return apiCall(`/impact/leaderboard?period=${period}`);
  }
};
