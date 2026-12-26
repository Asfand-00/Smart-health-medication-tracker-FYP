import api from './axios';

export const aiService = {
  getInsights: async (patientId) => {
    const res = await api.get('/ai/insights', { params: patientId ? { patientId } : {} });
    return res.data;
  },

  getAlerts: async (patientId, limit = 50) => {
    const res = await api.get('/ai/alerts', { params: { ...(patientId ? { patientId } : {}), limit } });
    return res.data;
  },

  getAccuracy: async (patientId) => {
    const res = await api.get('/ai/accuracy', { params: patientId ? { patientId } : {} });
    return res.data;
  },

  runCheck: async (patientId) => {
    const res = await api.post('/ai/run', {}, { params: patientId ? { patientId } : {} });
    return res.data;
  },
};
