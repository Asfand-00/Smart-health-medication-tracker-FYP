import api from './axios';

export const prescriptionService = {
  list: async (params = {}) => {
    const res = await api.get('/prescriptions', { params });
    return res.data;
  },

  getOne: async (id) => {
    const res = await api.get(`/prescriptions/${id}`);
    return res.data;
  },

  create: async (payload) => {
    const isFormData = payload instanceof FormData;
    const res = await api.post('/prescriptions', payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return res.data;
  },

  update: async (id, payload) => {
    const res = await api.put(`/prescriptions/${id}`, payload);
    return res.data;
  },

  parseText: async (text) => {
    const res = await api.post('/prescriptions/parse-text', { text });
    return res.data;
  },

  parseById: async (id, text) => {
    const res = await api.post(`/prescriptions/${id}/parse`, { text });
    return res.data;
  },

  verify: async (id, status, note = '') => {
    const res = await api.post(`/prescriptions/${id}/verify`, { status, note });
    return res.data;
  },

  apply: async (id, medicationIds) => {
    const res = await api.post(`/prescriptions/${id}/apply`, medicationIds ? { medicationIds } : {});
    return res.data;
  },

  getHistory: async (id) => {
    const res = await api.get(`/prescriptions/${id}/history`);
    return res.data;
  },

  archive: async (id, restore = false) => {
    const res = await api.delete(`/prescriptions/${id}`, { params: restore ? { restore: true } : {} });
    return res.data;
  },

  downloadFile: async (id, download = true) => {
    const res = await api.get(`/prescriptions/${id}/file`, {
      params: { download },
      responseType: 'blob',
    });
    return res.data;
  },
};
