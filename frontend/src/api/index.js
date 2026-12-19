import { request } from './client.js'

const qs = (o = {}) => {
  const p = new URLSearchParams()
  Object.entries(o).forEach(([k, v]) => v !== undefined && v !== '' && v !== null && p.set(k, v))
  const s = p.toString()
  return s ? `?${s}` : ''
}
const ownerCache = new Map()

export const api = {
  // auth / users
  login: (body) => request('/user/login', { method: 'POST', body, auth: false }),
  register: (form) => request('/user/register', { method: 'POST', form, auth: false }),
  logout: () => request('/user/logout', { method: 'POST' }),
  me: () => request('/user/users/me'),
  channel: (username) => request(`/user/c/${encodeURIComponent(username)}`, { auth: false }),
  // videos
  videos: (params) => request(`/videos/${qs(params)}`, { auth: false }),
  video: (id) => request(`/videos/${id}`, { auth: false }),
  ownerOf: (id) => {
    if (!ownerCache.has(id)) ownerCache.set(id, request(`/videos/${id}`, { auth: false }).then((v) => v.owner).catch(() => null))
    return ownerCache.get(id)
  },
  publish: (form) => request('/videos/publish', { method: 'POST', form }),
  // comments
  comments: (id, page = 1) => request(`/comment/${id}${qs({ page, limit: 10 })}`, { auth: false }),
  addComment: (id, content) => request(`/comment/${id}`, { method: 'POST', body: { content } }),
  deleteComment: (id) => request(`/comment/c/${id}`, { method: 'DELETE' }),
  // likes
  likedVideos: () => request('/likes/'),
  likeVideo: (id) => request(`/likes/video/${id}`, { method: 'POST' }),
  likeComment: (id) => request(`/likes/comment/${id}`, { method: 'POST' }),
  likeTweet: (id) => request(`/likes/tweet/${id}`, { method: 'POST' }),
  // subscriptions
  toggleSub: (channelId) => request(`/subscriptions/c/${channelId}`, { method: 'POST' }),
  subscribed: () => request('/subscriptions/subscribed-channels'),
  // tweets
  tweet: (content) => request('/tweets/publish', { method: 'POST', body: { content } }),
  userTweets: (userId) => request(`/tweets/user/${userId}`),
  deleteTweet: (id) => request(`/tweets/${id}`, { method: 'DELETE' }),
  // playlists
  playlists: (userId) => request(`/playlists/user/${userId}`),
  playlist: (id) => request(`/playlists/${id}`),
  createPlaylist: (body) => request('/playlists/', { method: 'POST', body }),
  addToPlaylist: (videoId, listId) => request(`/playlists/add/${videoId}/${listId}`, { method: 'PATCH' }),
  removeFromPlaylist: (videoId, listId) => request(`/playlists/remove/${videoId}/${listId}`, { method: 'PATCH' }),
  // dashboard
  stats: (channelId) => request(`/dashboard/stats/${channelId}`),
}
