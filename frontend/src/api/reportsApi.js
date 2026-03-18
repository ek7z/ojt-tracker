import api from './axios'

export const reportsApi = {
  export: (params) => api.get('/reports/export', { params, responseType: 'blob' }),
}
