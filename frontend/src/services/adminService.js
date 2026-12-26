import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api', withCredentials: true });
export const listUsers = (params) => api.get('/admin/users', { params }).then(({ data }) => data);
export const setUserStatus = (id, status) => api.patch(`/admin/users/${id}/status`, { status }).then(({ data }) => data.user);
export const setUserRole = (id, role) => api.patch(`/admin/users/${id}/role`, { role }).then(({ data }) => data.user);
