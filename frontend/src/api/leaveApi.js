import api from './axios'

export const leaveApi = {
  getAll:    (params) => api.get('/leave', { params }),
  getMy:     (params) => api.get('/leave/my', { params }),
  submit:    (data)   => api.post('/leave', data),
  approve:   (id, data) => api.put(`/leave/${id}/approve`, data),
  reject:    (id, data) => api.put(`/leave/${id}/reject`, data),
  cancel:    (id)     => api.delete(`/leave/${id}`),
}
