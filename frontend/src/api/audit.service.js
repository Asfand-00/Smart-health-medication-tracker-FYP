import api from './axios';

export const auditService = {
  getMyLogs: async (params = {}) => {
    const res = await api.get('/audit/me', { params });
    return res.data;
  },

  getAllLogs: async (params = {}) => {
    const res = await api.get('/audit', { params });
    return res.data;
  },

  getStats: async (days = 7) => {
    const res = await api.get('/audit/stats', { params: { days } });
    return res.data;
  },
};
