const rawBaseUrl = import.meta.env.DEV
  ? 'http://localhost:8002'
  : (import.meta.env.VITE_API_BASE_URL || '');
const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, options);
  } catch {
    throw new Error(`Cannot connect to the Agri Nexus API at ${API_BASE_URL || 'this site'}. Start the backend with backend/start_backend.bat, then refresh this page.`);
  }
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      detail = errBody.detail || detail;
    } catch {
      // ignore non-json error
    }
    if (res.status === 404 && path.startsWith('/api/buyer-')) {
      detail = 'The running backend is missing the updated Buyer API. Close the old backend and start backend/start_backend.bat, then refresh this page.';
    }
    throw new Error(detail);
  }
  return res.json();
}

export const agriApi = {
  baseUrl: API_BASE_URL,
  health: () => request('/api/health'),
  metadata: () => request('/api/metadata'),
  buyerOpportunities: (commodity) =>
    request(`/api/buyer-opportunities?commodity=${encodeURIComponent(commodity)}`),
  buyerOrders: (clientId) =>
    request(`/api/buyer-orders?client_id=${encodeURIComponent(clientId)}`),
  buyerSmsStatus: () => request('/api/buyer-sms/status'),
  assistantStatus: () => request('/api/assistant/status'),
  assistantChat: (payload) => request('/api/assistant/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }),
  createBuyerOrder: (payload) =>
    request('/api/buyer-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  cancelBuyerOrder: (orderId, clientId) =>
    request(`/api/buyer-orders/${encodeURIComponent(orderId)}/cancel?client_id=${encodeURIComponent(clientId)}`, {
      method: 'POST',
    }),
  uploadCsv: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/api/data/upload', { method: 'POST', body: formData });
  },
  forecast: (commodity, market, horizonDays = 7, historyDays = 90) =>
    request(
      `/api/forecast?commodity=${encodeURIComponent(commodity)}&market=${encodeURIComponent(
        market
      )}&horizon_days=${horizonDays}&history_days=${historyDays}`
    ),
  supplyDemand: (commodity) =>
    request(`/api/supply-demand?commodity=${encodeURIComponent(commodity)}`),
  sellStoreTransport: (payload) =>
    request('/api/decision/sell-store-transport', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  perishability: (payload) =>
    request('/api/perishability/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  digitalTwin: (payload) =>
    request('/api/digital-twin/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  saturationAlerts: (commodity) =>
    request(`/api/saturation/alerts?commodity=${encodeURIComponent(commodity)}`),
  farmerProfit: (payload) =>
    request('/api/farmer/profit-intelligence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  collectiveTransport: (payload) =>
    request('/api/transport/collective-optimize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  explainableAi: (commodity, market, quantityQuintals = 50) =>
    request(
      `/api/explainable-ai?commodity=${encodeURIComponent(commodity)}&market=${encodeURIComponent(
        market
      )}&quantity_quintals=${quantityQuintals}`
    ),
  redistribution: (commodity, vehicleCapacityTonnes = 15) =>
    request(
      `/api/redistribution/opportunities?commodity=${encodeURIComponent(
        commodity
      )}&vehicle_capacity_tonnes=${vehicleCapacityTonnes}`
    ),
  roadRoute: (sourceMarket, destinationMarket) =>
    request(
      `/api/routing/road-route?source_market=${encodeURIComponent(
        sourceMarket
      )}&destination_market=${encodeURIComponent(destinationMarket)}`
    ),
  dataQuality: (commodity = '') =>
    request(`/api/data-quality${commodity ? `?commodity=${encodeURIComponent(commodity)}` : ''}`),
  mlMetrics: () => request('/api/ml/metrics'),
  mlPredict: (payload) =>
    request('/api/ml/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
};
