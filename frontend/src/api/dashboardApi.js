import api from './axios'

export const dashboardApi = {
  admin:      () => api.get('/dashboard/admin'),
  supervisor: () => api.get('/dashboard/supervisor'),
  intern:     (id) => api.get(`/dashboard/intern/${id}`),
}
