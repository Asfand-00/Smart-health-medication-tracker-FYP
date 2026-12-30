/**
 * REPORTS API SERVICE — reports.service.js
 * ===========================================
 * Axios service calls for reports, analytics, trends, and CSV/PDF export.
 */

import api from './axios';

export const reportsService = {
  getAdherenceReport: async (patientId, params = {}) => {
    const response = await api.get('/reports/adherence', {
      params: {
        ...(patientId ? { patientId } : {}),
        ...params,
      },
    });
    return response.data;
  },

  getMedicationsReport: async (patientId) => {
    const response = await api.get('/reports/medications', {
      params: patientId ? { patientId } : {},
    });
    return response.data;
  },

  getRiskAnalysisReport: async (patientId) => {
    const response = await api.get('/reports/risk-analysis', {
      params: patientId ? { patientId } : {},
    });
    return response.data;
  },

  exportPdfReadyData: async (patientId) => {
    const response = await api.get('/reports/export/pdf', {
      params: patientId ? { patientId } : {},
    });
    return response.data;
  },

  getHealthTrends: async (patientId, days = 30) => {
    const response = await api.get('/reports/health-trends', {
      params: { ...(patientId ? { patientId } : {}), days },
    });
    return response.data;
  },

  getInsights: async (patientId, days = 30) => {
    const response = await api.get('/reports/insights', {
      params: { ...(patientId ? { patientId } : {}), days },
    });
    return response.data;
  },

  getPerformance: async (patientId, months = 6) => {
    const response = await api.get('/reports/performance', {
      params: { ...(patientId ? { patientId } : {}), months },
    });
    return response.data;
  },

  exportCsv: async (patientId, type = 'full') => {
    const response = await api.get('/reports/export/csv', {
      params: { ...(patientId ? { patientId } : {}), type },
      responseType: 'blob',
    });
    return response.data;
  },
};
