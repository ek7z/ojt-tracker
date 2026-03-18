import api from './axios'

export const supervisorsApi = {
  getAll:          (params)           => api.get('/supervisors', { params }),
  getList:         ()                 => api.get('/supervisors/list'),
  create:          (data)             => api.post('/supervisors', data),
  update:          (id, data)         => api.put(`/supervisors/${id}`, data),
  remove:          (id)               => api.delete(`/supervisors/${id}`),
  getAssigned:     (id)               => api.get(`/supervisors/${id}/interns`),
  assign:          (id, intern_id)    => api.post(`/supervisors/${id}/interns/assign`, { intern_id }),
  unassign:        (id, intern_id)    => api.post(`/supervisors/${id}/interns/unassign`, { intern_id }),
  getInternSups:   (internId)         => api.get(`/interns/${internId}/supervisors`),
}
