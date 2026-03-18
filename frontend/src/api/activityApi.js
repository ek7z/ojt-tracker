import api from './axios'

export const activityApi = {
  getFeed: (limit = 20) => api.get('/activity/feed', { params: { limit } }),
}
