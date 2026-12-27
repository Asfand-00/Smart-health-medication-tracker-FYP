/**
 * NOTIFICATION API SERVICE — notification.service.js
 * ====================================================
 * Axios service calls for unified notifications, preferences & delivery history.
 */

import api from './axios';

export const notificationService = {
  getNotifications: async (params = {}) => {
    const response = await api.get('/notifications', { params });
    return response.data;
  },

  getUnreadCount: async () => {
    const response = await api.get('/notifications/unread-count');
    return response.data;
  },

  markAsRead: async (id) => {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await api.patch('/notifications/read-all');
    return response.data;
  },

  deleteNotification: async (id) => {
    const response = await api.delete(`/notifications/${id}`);
    return response.data;
  },

  getHistory: async (params = {}) => {
    const response = await api.get('/notifications/history', { params });
    return response.data;
  },

  getSettings: async () => {
    const response = await api.get('/notifications/settings');
    return response.data;
  },

  updateSettings: async (settings) => {
    const response = await api.put('/notifications/settings', settings);
    return response.data;
  },

  sendTest: async (payload = {}) => {
    const response = await api.post('/notifications/test', payload);
    return response.data;
  },

  listPushTokens: async () => {
    const response = await api.get('/notifications/push-tokens');
    return response.data;
  },

  removePushToken: async (token) => {
    const response = await api.delete('/notifications/push-token', { data: token ? { token } : {} });
    return response.data;
  },

  getTemplates: async (sample = 'reminder') => {
    const response = await api.get('/notifications/templates', { params: { sample } });
    return response.data;
  },

  getWebPushPublicKey: async () => {
    const response = await api.get('/notifications/web-push/public-key');
    return response.data;
  },
};
