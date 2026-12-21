const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '').replace(/\/api$/i, '');
const API_BASE_URL =
  rawApiUrl && !/^https?:\/\//i.test(rawApiUrl) ? `https://${rawApiUrl}` : rawApiUrl;

async function request(url, options = {}) {
  const fullUrl = `${API_BASE_URL}${url}`;
  let res;
  try {
    res = await fetch(fullUrl, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (err) {
    const target = API_BASE_URL || window.location.origin;
    throw new Error(
      `Cannot reach backend (${target}). If Render is waking up from sleep, wait 30s and retry, or check VITE_API_URL and CORS (${err.message}).`
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getHealthStatus: () => request('/api/health'),

  searchMedicines: ({ q = '', category = 'All', limit = 12 } = {}) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category && category !== 'All') params.set('category', category);
    params.set('limit', String(limit));
    return request(`/api/medicines/search?${params.toString()}`);
  },

  getMedicineDetail: (id) => request(`/api/medicines/detail/${encodeURIComponent(id)}`),

  askHealthAssistant: ({ message, history = [], language = 'en' }) =>
    request('/api/ai/health-assistant', {
      method: 'POST',
      body: JSON.stringify({ message, history, language }),
    }),

  askMedicineChatbot: ({ message, history = [], language = 'en' }) =>
    request('/api/ai/medicine-chat', {
      method: 'POST',
      body: JSON.stringify({ message, history, language }),
    }),

  scanMedicineImage: ({ imageBase64, mimeType = 'image/jpeg' }) =>
    request('/api/ai/scan-medicine', {
      method: 'POST',
      body: JSON.stringify({ imageBase64, mimeType }),
    }),

  getNearbyFacilities: ({ lat, lng, type = 'hospital', radius = 5000, specialty = 'All' }) => {
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
      type,
      radius: String(radius),
    });
    if (specialty && specialty !== 'All') params.set('specialty', specialty);
    return request(`/api/maps/nearby?${params.toString()}`);
  },
};
