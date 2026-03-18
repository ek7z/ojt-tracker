import api from './axios'

export const internsApi = {
  getAll:        (params)   => api.get('/interns', { params }),
  getOne:        (id)       => api.get(`/interns/${id}`),
  getMyProfile:  ()         => api.get('/interns/me'),
  create:        (data)     => api.post('/interns', data),
  update:        (id, data) => api.put(`/interns/${id}`, data),
  remove:        (id)       => api.delete(`/interns/${id}`),
  toggleActive:  (id)       => api.patch(`/interns/${id}/toggle`),
}
