import axios from 'axios';

// Create axios instance with default config
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      console.error('API Error:', error.response.data);
    } else if (error.request) {
      console.error('Network Error:', error.request);
    } else {
      console.error('Error:', error.message);
    }
    return Promise.reject(error);
  }
);

// Upload API calls
export const uploadAPI = {
  uploadCSV: (file, fundName, fundId) => {
    const formData = new FormData();
    formData.append('file', file);
    if (fundName) formData.append('fundName', fundName);
    if (fundId) formData.append('fundId', fundId);
    return api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadJSON: (fundId, priceData) => {
    return api.post('/upload/json', { fundId, priceData });
  },
};

// Metrics API calls
export const metricsAPI = {
  getFundMetrics: (fundId, params = {}) => {
    return api.get(`/metrics/fund/${fundId}`, { params });
  },
  getPortfolioMetrics: (holdings, params = {}) => {
    return api.post('/metrics/portfolio', { holdings, ...params });
  },
};

// Optimizer API calls
export const optimizerAPI = {
  optimizePortfolio: (data) => {
    return api.post('/optimize', data);
  },
  generateEfficientFrontier: (data) => {
    return api.post('/optimize/frontier', data);
  },
};

// Report API calls
export const reportAPI = {
  generateReport: (data, format = 'json') => {
    return api.post('/report', { ...data, format }, {
      responseType: format === 'pdf' ? 'blob' : 'json',
    });
  },
  generatePDFFromMetrics: (metricsData) => {
    return api.post('/report/pdf', metricsData, {
      responseType: 'blob',
    });
  },
  generatePortfolioReport: (portfolioId, options = {}) => {
    return api.post(`/report/portfolio/${portfolioId}`, options);
  },
};

// Data Service API calls (for fetching funds/portfolios)
export const dataAPI = {
  getAllFunds: () => {
    // Note: This would need to be implemented in backend if needed
    // For now, we'll work with what's uploaded
    return Promise.resolve({ data: [] });
  },
};

// AI API calls
export const aiAPI = {
  getInsights: (data) => {
    return api.post('/ai/insights', data);
  },
  getInsightsFromMetrics: (metricsData) => {
    return api.post('/ai/insights/from-metrics', metricsData);
  },
};

// ML API calls
export const mlAPI = {
  forecastFund: (fundId, horizonDays = 20) => {
    return api.post('/ml/forecast', { fundId, horizonDays });
  },
  getSimilarFunds: (fundId, topN = 5) => {
    return api.post('/ml/similar-funds', { fundId, topN });
  },
  getAllClusters: () => {
    return api.get('/ml/clusters');
  },
  classifyPortfolio: (holdings, riskFreeRate = 0.02) => {
    return api.post('/ml/classify-portfolio', { holdings, riskFreeRate });
  },
  checkHealth: () => {
    return api.get('/ml/health');
  },
};

export default api;
