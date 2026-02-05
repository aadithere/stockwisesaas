import axios from 'axios';

// Use environment variable for API URL in production, relative path in development
const baseURL = import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api`
    : '/api';

const api = axios.create({
    baseURL,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Add auth token to requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle token expiration
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export default api;

// Auth endpoints
export const auth = {
    login: (email, password) => api.post('/auth/login', { email, password }),
    register: (email, password) => api.post('/auth/register', { email, password }),
    me: () => api.get('/auth/me'),
    changePassword: (currentPassword, newPassword) => api.post('/auth/change-password', { currentPassword, newPassword })
};

// User endpoints
export const users = {
    getAll: () => api.get('/users'),
    getPending: () => api.get('/users/pending'),
    create: (data) => api.post('/users', data),
    update: (id, data) => api.put(`/users/${id}`, data),
    approve: (id, data) => api.put(`/users/${id}/approve`, data),
    reject: (id) => api.delete(`/users/${id}/reject`),
    delete: (id) => api.delete(`/users/${id}`)
};

// Item endpoints
export const items = {
    getAll: (params) => api.get('/items', { params }),
    getById: (id) => api.get(`/items/${id}`),
    create: (data) => api.post('/items', data),
    update: (id, data) => api.put(`/items/${id}`, data),
    delete: (id) => api.delete(`/items/${id}`)
};

// Stock movement endpoints
export const stockMovements = {
    getAll: (params) => api.get('/stock-movements', { params }),
    getById: (id) => api.get(`/stock-movements/${id}`),
    create: (data) => api.post('/stock-movements', data),
    uploadAttachment: (id, file) => {
        const formData = new FormData();
        formData.append('file', file);
        return api.post(`/stock-movements/${id}/attachments`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    }
};

// Vendor endpoints
export const vendors = {
    getAll: () => api.get('/vendors'),
    create: (data) => api.post('/vendors', data),
    update: (id, data) => api.put(`/vendors/${id}`, data),
    delete: (id) => api.delete(`/vendors/${id}`)
};

// Warehouse endpoints
export const warehouses = {
    getAll: () => api.get('/warehouses'),
    create: (data) => api.post('/warehouses', data),
    update: (id, data) => api.put(`/warehouses/${id}`, data),
    transfer: (data) => api.post('/warehouses/transfer', data)
};

// Report endpoints
export const reports = {
    getDaily: (startDate, endDate) => api.get('/reports/daily', { params: { startDate, endDate } }),
    getByDate: (date) => api.get(`/reports/daily/${date}`),
    generate: (date) => api.post('/reports/daily/generate', { date }),
    export: (date, format) => api.get(`/reports/daily/${date}/export`, {
        params: { format },
        responseType: 'blob'
    })
};

// Backup endpoints
export const backups = {
    getAll: () => api.get('/backups'),
    create: () => api.post('/backups/create'),
    download: (id) => api.get(`/backups/${id}/download`, { responseType: 'blob' })
};

// Audit log endpoints
export const auditLogs = {
    getAll: (params) => api.get('/audit-logs', { params })
};

// Dashboard endpoints
export const dashboard = {
    getStats: () => api.get('/dashboard/stats')
};
