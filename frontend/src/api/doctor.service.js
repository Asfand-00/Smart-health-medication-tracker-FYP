import api from './axios';

export const doctorService = {
  // Patient side
  getAvailableDoctors: async () => {
    const res = await api.get('/doctor/available');
    return res.data;
  },

  requestDoctor: async (doctorId, message = '') => {
    const res = await api.post('/doctor/request', { doctorId, message });
    return res.data;
  },

  getMyDoctors: async () => {
    const res = await api.get('/doctor/my-doctor');
    return res.data;
  },

  getMyDoctorRequests: async () => {
    const res = await api.get('/doctor/my-requests');
    return res.data;
  },

  // Doctor side
  getDashboard: async () => {
    const res = await api.get('/doctor/dashboard');
    return res.data;
  },

  getRequests: async () => {
    const res = await api.get('/doctor/requests');
    return res.data;
  },

  handleRequest: async (requestId, status) => {
    const res = await api.post(`/doctor/requests/${requestId}/handle`, { status });
    return res.data;
  },

  getPatients: async () => {
    const res = await api.get('/doctor/patients');
    return res.data;
  },

  removePatient: async (patientId) => {
    const res = await api.delete(`/doctor/patients/${patientId}`);
    return res.data;
  },

  getPatientOverview: async (patientId) => {
    const res = await api.get(`/doctor/patients/${patientId}/overview`);
    return res.data;
  },

  getPatientMedications: async (patientId) => {
    const res = await api.get(`/doctor/patients/${patientId}/medications`);
    return res.data;
  },

  addPatientMedication: async (patientId, data) => {
    const res = await api.post(`/doctor/patients/${patientId}/medications`, data);
    return res.data;
  },

  updatePatientMedication: async (patientId, medId, data) => {
    const res = await api.put(`/doctor/patients/${patientId}/medications/${medId}`, data);
    return res.data;
  },

  deletePatientMedication: async (patientId, medId) => {
    const res = await api.delete(`/doctor/patients/${patientId}/medications/${medId}`);
    return res.data;
  },

  // Notes
  addNote: async (payload) => {
    const res = await api.post('/doctor/notes', payload);
    return res.data;
  },

  getNotes: async (patientId) => {
    const res = await api.get(`/doctor/notes/${patientId}`);
    return res.data;
  },

  updateNote: async (id, payload) => {
    const res = await api.put(`/doctor/notes/${id}`, payload);
    return res.data;
  },

  deleteNote: async (id) => {
    const res = await api.delete(`/doctor/notes/${id}`);
    return res.data;
  },
};
