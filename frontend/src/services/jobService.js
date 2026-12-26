import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api', withCredentials: true });
export const getJobs = (params) => api.get('/jobs', { params }).then(({ data }) => data);
export const getJob = (id) => api.get(`/jobs/${id}`).then(({ data }) => data);
export const getStats = () => api.get('/jobs/stats').then(({ data }) => data);
export const createJob = (job) => api.post('/jobs', job).then(({ data }) => data);
export const updateJob = (id, job) => api.put(`/jobs/${id}`, job).then(({ data }) => data);
export const deleteJob = (id) => api.delete(`/jobs/${id}`);
