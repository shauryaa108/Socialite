import { request, tokens, BASE } from './client.js'

const qs = (o = {}) => {
  const p = new URLSearchParams()
  Object.entries(o).forEach(([k, v]) => v !== undefined && v !== '' && v !== null && p.set(k, v))
  const s = p.toString()
  return s ? `?${s}` : ''
}
const ownerCache = new Map()

export const api = {
  login: (body) => request('/user/login', { method: 'POST', body, auth: false }),
  register: (form) => request('/user/register', { method: 'POST', form, auth: false }),
  logout: () => request('/user/logout', { method: 'POST' }),
  me: () => request('/user/users/me'),
  channel: (username) => request(`/user/c/${encodeURIComponent(username)}`, { auth: false }),
  videos: (params) => request(`/videos/${qs(params)}`),
  video: (id) => request(`/videos/${id}`),
  deleteVideo: (id) => request(`/videos/d/${id}`, { method: 'DELETE' }),
  togglePublish: (id) => request(`/videos/u/t/${id}`, { method: 'PATCH' }),
  history: () => request('/user/watch-history'),
  addHistory: (id) => request(`/user/watch-history/${id}`, { method: 'POST' }),
  updateAccount: (body) => request('/user/users/me', { method: 'PATCH', body }),
  changePassword: (body) => request('/user/change-password', { method: 'PATCH', body }),
  updateImage: (path, form) => request(`/user/${path}`, { method: 'PATCH', form }),
  ownerOf: (id) => {
    if (!ownerCache.has(id)) ownerCache.set(id, request(`/videos/${id}`, { auth: false }).then((v) => v.owner).catch(() => null))
    return ownerCache.get(id)
  },
  addView: (id) => request(`/videos/${id}/view`, { method: 'POST', auth: false }),
  publish: async (form, onProgress) => {
    await request('/user/users/me')
    return new Promise((resolve, reject) => {
      const x = new XMLHttpRequest()
      x.open('POST', `${BASE}/videos/publish`)
      x.withCredentials = true
      x.setRequestHeader('Authorization', `Bearer ${tokens.get().accesstoken}`)
      x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100))
      x.onload = () => {
        let json = {}
        try { json = JSON.parse(x.responseText) } catch { /* not JSON */ }
        if (x.status < 300) resolve(json.data)
        else reject(new Error(json.message || `Upload failed (${x.status})`))
      }
      x.onerror = () => reject(new Error('Cannot reach the server.'))
      x.send(form)
    })
  },
  comments: (id, page = 1) => request(`/comment/${id}${qs({ page, limit: 10 })}`, { auth: false }),
  addComment: (id, content) => request(`/comment/${id}`, { method: 'POST', body: { content } }),
  deleteComment: (id) => request(`/comment/c/${id}`, { method: 'DELETE' }),
  likedVideos: (page = 1) => request(`/likes/${qs({ page, limit: 12 })}`),
  feed: (page = 1) => request(`/tweets/feed${qs({ page })}`),
  editComment: (id, content) => request(`/comment/c/${id}`, { method: 'PATCH', body: { content } }),
  editTweet: (id, content) => request(`/tweets/${id}`, { method: 'PATCH', body: { content } }),
  editVideo: (id, form) => request(`/videos/u/${id}`, { method: 'PATCH', form }),
  likeVideo: (id) => request(`/likes/video/${id}`, { method: 'POST' }),
  likeComment: (id) => request(`/likes/comment/${id}`, { method: 'POST' }),
  likeTweet: (id) => request(`/likes/tweet/${id}`, { method: 'POST' }),
  toggleSub: (channelId) => request(`/subscriptions/c/${channelId}`, { method: 'POST' }),
  subscribed: () => request('/subscriptions/subscribed-channels'),
  tweet: (content) => request('/tweets/publish', { method: 'POST', body: { content } }),
  userTweets: (userId, page = 1) => request(`/tweets/user/${userId}${qs({ page })}`),
  deleteTweet: (id) => request(`/tweets/${id}`, { method: 'DELETE' }),
  playlists: (userId, page = 1, limit = 12) => request(`/playlists/user/${userId}${qs({ page, limit })}`),
  playlist: (id) => request(`/playlists/${id}`),
  createPlaylist: (body) => request('/playlists/', { method: 'POST', body }),
  addToPlaylist: (videoId, listId) => request(`/playlists/add/${videoId}/${listId}`, { method: 'PATCH' }),
  removeFromPlaylist: (videoId, listId) => request(`/playlists/remove/${videoId}/${listId}`, { method: 'PATCH' }),
  stats: (channelId) => request(`/dashboard/stats/${channelId}`),
}
