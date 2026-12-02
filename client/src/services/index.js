import { request as r, downloadFile } from './http';

export const authApi = {
  login: (body) => r('/auth/login', { method: 'POST', body }),
  register: (body) => r('/auth/register', { method: 'POST', body }),
  me: () => r('/auth/me'),
  updateMe: (body) => r('/auth/me', { method: 'PATCH', body }),
  changePassword: (body) => r('/auth/password', { method: 'POST', body }),
};

export const propertyApi = {
  list: (params) => r('/properties', { params }),
  get: (id) => r(`/properties/${id}`),
  create: (body) => r('/properties', { method: 'POST', body }),
  update: (id, body) => r(`/properties/${id}`, { method: 'PUT', body }),
  remove: (id) => r(`/properties/${id}`, { method: 'DELETE' }),
  setStatus: (id, status) => r(`/properties/${id}/status`, { method: 'PATCH', body: { status } }),
  uploadImage: (id, file) => { const fd = new FormData(); fd.append('file', file); return r(`/properties/${id}/images`, { method: 'POST', formData: fd }); },
  deleteImage: (id, imageId) => r(`/properties/${id}/images/${imageId}`, { method: 'DELETE' }),
  importXlsx: (file, dryRun) => { const fd = new FormData(); fd.append('file', file); return r('/properties/import', { method: 'POST', formData: fd, params: dryRun ? { dryRun: 1 } : undefined }); },
  template: (lang) => downloadFile('/properties/import/template.xlsx', { params: { lang }, filename: `rems-properties-template-${lang}.xlsx` }),
  coverImage: (id, imageId) => r(`/properties/${id}/images/${imageId}/cover`, { method: 'PATCH' }),
};

export const favoriteApi = {
  list: () => r('/favorites'),
  add: (id) => r(`/favorites/${id}`, { method: 'PUT' }),
  remove: (id) => r(`/favorites/${id}`, { method: 'DELETE' }),
};

export const requestApi = {
  list: () => r('/purchase-requests'),
  create: (body) => r('/purchase-requests', { method: 'POST', body }),
  decide: (id, state) => r(`/purchase-requests/${id}`, { method: 'PATCH', body: { state } }),
};

export const inquiryApi = {
  list: () => r('/inquiries'),
  create: (body) => r('/inquiries', { method: 'POST', body }),
  setState: (id, state) => r(`/inquiries/${id}`, { method: 'PATCH', body: { state } }),
};

export const transactionApi = {
  list: (params) => r('/transactions', { params }),
  get: (id) => r(`/transactions/${id}`),
  decide: (id, decision, decision_note) => r(`/transactions/${id}/decision`, { method: 'PATCH', body: { decision, decision_note } }),
};

export const paymentApi = {
  installments: () => r('/installments'),
  pay: (installmentId, amount) => r('/payments', { method: 'POST', body: { installmentId, amount } }),
};

export const reportApi = {
  properties: () => r('/reports/properties'),
  clients: () => r('/reports/clients'),
  payments: () => r('/reports/payments'),
  exportXlsx: (lang) => downloadFile('/reports/export.xlsx', { params: { lang }, filename: `rems-report-${lang}.xlsx` }),
};

export const dashboardApi = {
  agent: () => r('/agent/stats'),
  admin: () => r('/admin/stats'),
};

export const adminApi = {
  users: (params) => r('/users', { params }),
  updateUser: (id, body) => r(`/users/${id}`, { method: 'PATCH', body }),
  logs: (params) => r('/audit-logs', { params }),
};

export const healthApi = { get: () => r('/health') };

export const visitApi = {
  list: () => r('/visits'),
  create: (body) => r('/visits', { method: 'POST', body }),
  decide: (id, decision, note) => r(`/visits/${id}/decision`, { method: 'PATCH', body: { decision, note } }),
  cancel: (id) => r(`/visits/${id}/cancel`, { method: 'PATCH' }),
  attended: (id) => r(`/visits/${id}/attended`, { method: 'PATCH' }),
};
export const notifApi = {
  list: () => r('/notifications'),
  read: (id) => r('/notifications/read', { method: 'POST', body: id ? { id } : {} }),
};
export const receiptApi = { get: (id) => r(`/payments/${id}/receipt`) };
