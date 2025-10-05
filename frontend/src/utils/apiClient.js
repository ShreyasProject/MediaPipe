import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    const message = error.response?.data?.message || error.message || 'An error occurred';
    return Promise.reject(new Error(message));
  }
);

// Session APIs
export const createSession = async (sessionData) => {
  return await apiClient.post('/sessions', sessionData);
};

export const getSession = async (sessionId) => {
  return await apiClient.get(`/sessions/${sessionId}`);
};

export const updateSession = async (sessionId, updates) => {
  return await apiClient.put(`/sessions/${sessionId}`, updates);
};

// Cheating APIs
export const reportCheatingIncident = async (incidentData) => {
  return await apiClient.post('/cheating/incident', incidentData);
};

export const getCheatingIncidents = async (sessionId, options = {}) => {
  const { limit = 100, page = 1, severity, incidentType } = options;
  return await apiClient.get(`/cheating/incidents/${sessionId}`, {
    params: { limit, page, severity, incidentType }
  });
};

export const getCheatingAnalytics = async (sessionId) => {
  return await apiClient.get(`/cheating/analytics/${sessionId}`);
};

export default apiClient;
