const API_BASE = '/api';

const Auth = {
  getToken: () => localStorage.getItem('access_token'),
  getRefresh: () => localStorage.getItem('refresh_token'),
  setTokens: (access, refresh) => {
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
  },
  clear: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  },
};

async function apiFetch(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(Auth.getToken() && { Authorization: `Bearer ${Auth.getToken()}` }),
    ...options.headers,
  };

  let response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });

  if (response.status === 401 && Auth.getRefresh()) {
    const refreshed = await refreshToken();
    if (refreshed) {
      headers.Authorization = `Bearer ${Auth.getToken()}`;
      response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    } else {
      Auth.clear();
      window.location.href = '/';
      return;
    }
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || `Erreur ${response.status}`);
  }

  return response.status === 204 ? null : response.json();
}

async function refreshToken() {
  try {
    const res = await fetch(`${API_BASE}/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: Auth.getRefresh() }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    Auth.setTokens(data.access, Auth.getRefresh());
    return true;
  } catch {
    return false;
  }
}

const AuthAPI = {
  login: (username, password) =>
    fetch(`${API_BASE}/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    }).then(async (res) => {
      if (!res.ok) throw new Error('Identifiants invalides');
      const data = await res.json();
      Auth.setTokens(data.access, data.refresh);
      return data;
    }),
  logout: () => Auth.clear(),
  isLoggedIn: () => !!Auth.getToken(),
};

const TaskAPI = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiFetch(`/tasks/${query ? '?' + query : ''}`);
  },
  get: (id) => apiFetch(`/tasks/${id}/`),
  create: (data) => apiFetch('/tasks/', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => apiFetch(`/tasks/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id) => apiFetch(`/tasks/${id}/`, { method: 'DELETE' }),
  stats: () => apiFetch('/tasks/stats/'),
  reorder: (tasks) =>
    apiFetch('/tasks/reorder/', {
      method: 'PATCH',
      body: JSON.stringify({ tasks }),
    }),
};

const TagAPI = {
  list: () => apiFetch('/tags/'),
  create: (data) => apiFetch('/tags/', { method: 'POST', body: JSON.stringify(data) }),
};