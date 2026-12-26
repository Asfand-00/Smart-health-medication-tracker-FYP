import api from './axios';

export const medicationPlanService = {
  // Plan Approval Requests (FR8 / FR9)
  createRequest: async (payload) => {
    const res = await api.post('/medication-plans/requests', payload);
    return res.data;
  },

  listRequests: async (params = {}) => {
    const res = await api.get('/medication-plans/requests', { params });
    return res.data;
  },

  listPending: async (status = 'pending') => {
    const res = await api.get('/medication-plans/pending', { params: { status } });
    return res.data;
  },

  reviewRequest: async (id, status, note = '') => {
    const res = await api.post(`/medication-plans/requests/${id}/review`, { status, note });
    return res.data;
  },

  cancelRequest: async (id) => {
    const res = await api.delete(`/medication-plans/requests/${id}`);
    return res.data;
  },

  // Templates (FR12)
  listTemplates: async (category) => {
    const res = await api.get('/medication-templates', { params: category ? { category } : {} });
    return res.data;
  },

  createTemplate: async (payload) => {
    const res = await api.post('/medication-templates', payload);
    return res.data;
  },

  updateTemplate: async (id, payload) => {
    const res = await api.put(`/medication-templates/${id}`, payload);
    return res.data;
  },

  deleteTemplate: async (id) => {
    const res = await api.delete(`/medication-templates/${id}`);
    return res.data;
  },

  applyTemplate: async (id, payload = {}) => {
    const res = await api.post(`/medication-templates/${id}/apply`, payload);
    return res.data;
  },
};
