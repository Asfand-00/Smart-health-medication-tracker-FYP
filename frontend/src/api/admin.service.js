/**
 * ADMIN API SERVICE — admin.service.js
 * ============================================
 * Handles API calls for Admin operations, monitoring, config, broadcasts, and exports.
 */

import api from './axios';

export const adminService = {
  // Legacy user endpoints (kept for compatibility)
  getAllUsers: async () => {
    const response = await api.get('/user/all');
    return response.data;
  },

  updateUser: async (userId, userData) => {
    const response = await api.put(`/user/${userId}`, userData);
    return response.data;
  },

  deleteUser: async (userId) => {
    const response = await api.delete(`/user/${userId}`);
    return response.data;
  },

  // Sprint 12 Admin Panel endpoints
  getDashboard: async () => {
    const res = await api.get('/admin/dashboard');
    return res.data;
  },

  getHealthChecks: async () => {
    const res = await api.get('/admin/health-checks');
    return res.data;
  },

  runJob: async (name) => {
    const res = await api.post(`/admin/jobs/${name}`);
    return res.data;
  },

  listUsers: async (params = {}) => {
    const res = await api.get('/admin/users', { params });
    return res.data;
  },

  createUser: async (payload) => {
    const res = await api.post('/admin/users', payload);
    return res.data;
  },

  getUserDetail: async (id) => {
    const res = await api.get(`/admin/users/${id}`);
    return res.data;
  },

  setUserStatus: async (id, isActive) => {
    const res = await api.put(`/admin/users/${id}/status`, { isActive });
    return res.data;
  },

  setUserRole: async (id, role) => {
    const res = await api.put(`/admin/users/${id}/role`, { role });
    return res.data;
  },

  resetUserPassword: async (id, newPassword) => {
    const res = await api.post(`/admin/users/${id}/reset-password`, newPassword ? { newPassword } : {});
    return res.data;
  },

  unlockUser: async (id) => {
    const res = await api.post(`/admin/users/${id}/unlock`);
    return res.data;
  },

  broadcast: async (payload) => {
    const res = await api.post('/admin/notifications/broadcast', payload);
    return res.data;
  },

  listNotifications: async (params = {}) => {
    const res = await api.get('/admin/notifications', { params });
    return res.data;
  },

  deleteNotification: async (id) => {
    const res = await api.delete(`/admin/notifications/${id}`);
    return res.data;
  },

  getAlerts: async () => {
    const res = await api.get('/admin/alerts');
    return res.data;
  },

  getReportsOverview: async (months = 6) => {
    const res = await api.get('/admin/reports/overview', { params: { months } });
    return res.data;
  },

  exportCsv: async (type = 'users') => {
    const res = await api.get('/admin/reports/export', {
      params: { type },
      responseType: 'blob',
    });
    return res.data;
  },

  getConfig: async () => {
    const res = await api.get('/admin/config');
    return res.data;
  },

  updateConfig: async (payload) => {
    const res = await api.put('/admin/config', payload);
    return res.data;
  },
};
