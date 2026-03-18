import api from './axios'

export const logsApi = {
  getAll:           (params)           => api.get('/attendance/logs', { params }),
  getByIntern:      (internId, params) => api.get(`/attendance/logs/${internId}`, { params }),
  getBreakdown:     (internId)         => api.get(`/attendance/breakdown/${internId}`),
  timeIn:           (data)             => api.post('/attendance/time-in', data),
  timeOut:          (data)             => api.post('/attendance/time-out', data),
  deletePending:    (id)               => api.delete(`/attendance/logs/${id}`),
  approve:          (id, data)         => api.put(`/attendance/logs/${id}/approve`, data),
  reject:           (id, data)         => api.put(`/attendance/logs/${id}/reject`, data),
}
