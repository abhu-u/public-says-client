const rawApiBase = (import.meta.env.VITE_API_URL || '/api').trim().replace(/\/+$/, '');
const API_BASE =
  rawApiBase.startsWith('/') || /^https?:\/\//i.test(rawApiBase)
    ? rawApiBase
    : `https://${rawApiBase}`;
const API_ORIGIN = API_BASE.startsWith('http') ? API_BASE.replace(/\/api$/i, '') : '';

function normalizeUploads(value) {
  if (!API_ORIGIN || value == null) return value;
  if (typeof value === 'string') {
    return value.startsWith('/uploads/') ? `${API_ORIGIN}${value}` : value;
  }
  if (Array.isArray(value)) {
    return value.map(normalizeUploads);
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = normalizeUploads(v);
    }
    return out;
  }
  return value;
}

const inFlightGets = new Map();

async function request(path, options = {}) {
  const method = String(options.method || 'GET').toUpperCase();
  const isBodyMethod = method !== 'GET' && method !== 'HEAD';
  const token = localStorage.getItem('public_says_token');
  const adminToken = localStorage.getItem('public_says_admin_token');

  // Deduplicate identical concurrent GET requests (e.g. PublicLayout + PublicHomePage)
  const dedupeKey =
    method === 'GET' && !options.headers
      ? `${path}::${token ? token.slice(-10) : ''}::${adminToken ? adminToken.slice(-10) : ''}`
      : null;
  if (dedupeKey && inFlightGets.has(dedupeKey)) {
    return inFlightGets.get(dedupeKey);
  }

  const headers = {
    ...(isBodyMethod && !(options.body instanceof FormData)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(adminToken ? { 'X-Admin-Authorization': `Bearer ${adminToken}` } : {}),
    ...options.headers,
  };

  const exec = fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    headers,
  }).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return normalizeUploads(data);
  });

  if (dedupeKey) {
    inFlightGets.set(dedupeKey, exec);
    exec.finally(() => {
      if (inFlightGets.get(dedupeKey) === exec) {
        inFlightGets.delete(dedupeKey);
      }
    });
  }

  return exec;
}

export const api = {
  dashboard: () => request('/dashboard'),

  categories: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/categories${query ? `?${query}` : ''}`);
    },
    bySlug: (slug) => request(`/categories/by-slug/${slug}`),
    create: (body) => request('/categories', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id, force = false) =>
      request(`/categories/${id}${force ? '?force=true' : ''}`, { method: 'DELETE' }),
    reorder: (orderedIds) =>
      request('/categories/reorder', {
        method: 'PATCH',
        body: JSON.stringify({ orderedIds }),
      }),
  },

  articles: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/articles${query ? `?${query}` : ''}`);
    },
    tags: () => request('/articles/tags'),
    get: (id) => request(`/articles/${id}`),
    bySlug: (slug) => request(`/articles/by-slug/${slug}`),
    create: (body) => request('/articles', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/articles/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id) => request(`/articles/${id}`, { method: 'DELETE' }),
  },

  polls: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/polls${query ? `?${query}` : ''}`);
    },
    get: (id) => request(`/polls/${id}?admin=true`),
    getPublic: (id, voterKey = '', opts = {}) => {
      const qs = new URLSearchParams();
      if (voterKey) qs.set('voterKey', voterKey);
      if (opts.noTrack) qs.set('noTrack', 'true');
      const query = qs.toString();
      return request(`/polls/${id}${query ? `?${query}` : ''}`);
    },
    analytics: (id, isAdmin = false) =>
      request(`/polls/${id}/analytics${isAdmin ? '?admin=true' : ''}`),
    vote: (id, body) =>
      request(`/polls/${id}/vote`, { method: 'POST', body: JSON.stringify(body) }),
    create: (body) => request('/polls', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/polls/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id) => request(`/polls/${id}`, { method: 'DELETE' }),
  },

  events: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/events${query ? `?${query}` : ''}`);
    },
    bySlug: (slug, opts = {}) =>
      request(`/events/by-slug/${slug}${opts.noTrack ? '?noTrack=true' : ''}`),
    create: (body) => request('/events', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/events/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id) => request(`/events/${id}`, { method: 'DELETE' }),
  },

  eventMarkers: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/event-markers${query ? `?${query}` : ''}`);
    },
    create: (body) => request('/event-markers', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) =>
      request(`/event-markers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id) => request(`/event-markers/${id}`, { method: 'DELETE' }),
  },

  sponsorships: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/sponsorships${query ? `?${query}` : ''}`);
    },
    public: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/sponsorships/public${query ? `?${query}` : ''}`);
    },
    create: (body) => request('/sponsorships', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) =>
      request(`/sponsorships/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id) => request(`/sponsorships/${id}`, { method: 'DELETE' }),
  },

  siteConfig: {
    getHomepage: () => request('/site-config/homepage'),
    getHomepageAdmin: () => request('/site-config/homepage?admin=true'),
    updateHomepage: (body) =>
      request('/site-config/homepage', { method: 'PUT', body: JSON.stringify(body) }),
  },

  moderation: {
    listBlacklist: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/moderation/blacklist${query ? `?${query}` : ''}`);
    },
    addBlacklistWord: (body) =>
      request('/moderation/blacklist', { method: 'POST', body: JSON.stringify(body) }),
    loadPresetWords: () =>
      request('/moderation/blacklist/presets', { method: 'POST' }),
    removeBlacklistWord: (id) =>
      request(`/moderation/blacklist/${id}`, { method: 'DELETE' }),

    listModeratedComments: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/moderation/comments${query ? `?${query}` : ''}`);
    },
    listArticleComments: (articleId) =>
      request(`/moderation/articles/${articleId}/comments`),
    postArticleComment: (articleId, body) =>
      request(`/moderation/articles/${articleId}/comments`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    removeComment: (id, adminName = 'Admin') =>
      request(`/moderation/comments/${id}/remove`, {
        method: 'PATCH',
        body: JSON.stringify({ adminName }),
      }),
    deleteModerationRecord: (id) =>
      request(`/moderation/comments/${id}`, { method: 'DELETE' }),
    reportAbuse: (body) =>
      request('/moderation/report', { method: 'POST', body: JSON.stringify(body) }),
    listReports: () => request('/moderation/reports'),
    updateReportStatus: (id, payload) =>
      request(`/moderation/reports/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(typeof payload === 'string' ? { status: payload } : payload),
      }),
  },

  auth: {
    requestOtp: (phone) =>
      request('/auth/request-otp', { method: 'POST', body: JSON.stringify({ phone }) }),
    verifyOtp: (body) =>
      request('/auth/verify-otp', { method: 'POST', body: JSON.stringify(body) }),
    google: (body) =>
      request('/auth/google', { method: 'POST', body: JSON.stringify(body) }),
    sendEmailOtp: (body) =>
      request('/auth/send-email-otp', { method: 'POST', body: JSON.stringify(body) }),
    verifyEmailOtp: (body) =>
      request('/auth/verify-email-otp', { method: 'POST', body: JSON.stringify(body) }),
    register: (body) =>
      request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    signup: (body) =>
      request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    login: (body) =>
      request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    forgotPassword: (email) =>
      request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
    resetPassword: (body) =>
      request('/auth/reset-password', { method: 'POST', body: JSON.stringify(body) }),
    social: (body) =>
      request('/auth/social', { method: 'POST', body: JSON.stringify(body) }),
    me: () => request('/auth/me'),
    updateMe: (body) =>
      request('/auth/me', { method: 'PUT', body: JSON.stringify(body) }),
  },

  adminAuth: {
    bootstrapStatus: () => request('/admin-auth/bootstrap-status'),
    setupInitialSuperAdmin: (body) =>
      request('/admin-auth/setup-initial-super-admin', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    login: (body) =>
      request('/admin-auth/login', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    me: () => request('/admin-auth/me'),
    changePassword: (body) =>
      request('/admin-auth/change-password', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    listAdmins: () => request('/admin-auth/admins'),
    createAdmin: (body) =>
      request('/admin-auth/admins', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    toggleStatus: (id, isActive) =>
      request(`/admin-auth/admins/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      }),
    resetAdminPassword: (id, newPassword) =>
      request(`/admin-auth/admins/${id}/password`, {
        method: 'PATCH',
        body: JSON.stringify({ newPassword }),
      }),
    removeAdmin: (id) =>
      request(`/admin-auth/admins/${id}`, {
        method: 'DELETE',
      }),
  },

  analytics: {
    overview: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/analytics/overview${query ? `?${query}` : ''}`);
    },
    timeline: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/analytics/timeline${query ? `?${query}` : ''}`);
    },
    article: (id, params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/analytics/article/${id}${query ? `?${query}` : ''}`);
    },
    event: (id, params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/analytics/event/${id}${query ? `?${query}` : ''}`);
    },
    users: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/analytics/users${query ? `?${query}` : ''}`);
    },
    user: (id) => request(`/analytics/users/${id}`),
  },

  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return request('/upload', { method: 'POST', body: formData });
  },

  contact: {
    submit: (body) =>
      request('/contact', { method: 'POST', body: JSON.stringify(body) }),
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/contact${query ? `?${query}` : ''}`);
    },
    update: (id, body) =>
      request(`/contact/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id) => request(`/contact/${id}`, { method: 'DELETE' }),
  },

  sitePages: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/site-pages${query ? `?${query}` : ''}`);
    },
    get: (slug, params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/site-pages/${encodeURIComponent(slug)}${query ? `?${query}` : ''}`);
    },
    update: (slug, body) =>
      request(`/site-pages/${encodeURIComponent(slug)}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      }),
    reset: (slug) =>
      request(`/site-pages/${encodeURIComponent(slug)}/reset`, {
        method: 'POST',
      }),
  },
};

