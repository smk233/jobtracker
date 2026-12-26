import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api', withCredentials: true });
export const listInterviews = () => api.get('/interviews').then(({ data }) => data);
export const createInterview = (item) => api.post('/interviews', item).then(({ data }) => data);
export const updateInterview = (id, item) => api.patch(`/interviews/${id}`, item).then(({ data }) => data);
export const listReminders = () => api.get('/reminders').then(({ data }) => data);
export const createReminder = (item) => api.post('/reminders', item).then(({ data }) => data);
export const updateReminder = (id, item) => api.patch(`/reminders/${id}`, item).then(({ data }) => data);
export const getPreferences = () => api.get('/preferences').then(({ data }) => data);
export const updatePreference = (key, value) => api.patch('/preferences', { [key]: value }).then(({ data }) => data);
export const getAnalytics = () => api.get('/analytics').then(({ data }) => data);
export const updateProfile = (details) => api.patch('/auth/profile', details).then(({ data }) => data.user);
export const changePassword = (details) => api.post('/auth/change-password', details).then(({ data }) => data.user);
