import axios from 'axios';

const authApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
});

export const getCurrentUser = () => authApi.get('/auth/me').then(({ data }) => data.user);
export const register = (details) => authApi.post('/auth/register', details).then(({ data }) => data.user);
export const login = (credentials) => authApi.post('/auth/login', credentials).then(({ data }) => data.user);
export const logout = () => authApi.post('/auth/logout');
export const requestPasswordReset = (email) => authApi.post('/auth/forgot-password', { email });
export const resetPassword = (token, password) => authApi.post('/auth/reset-password', { token, password });
