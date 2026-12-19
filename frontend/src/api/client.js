// Centralized HTTP client. Facts about the backend this is built around:
//  - Auth is read from `Authorization: Bearer` (the cookies the login route sets are malformed,
//    so the tokens in the JSON body are the source of truth).
//  - The backend has no error middleware, so errors come back as Express' default HTML page
//    (or plain status text in production), not JSON. We extract a message from it.
//  - Auth failures come back as 400 (not 401), and ApiResponse.success is unreliable,
//    so we trust only the HTTP status.
const BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '')
const KEY = 'socialite.tokens'

export const tokens = {
  get() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} }
  },
  set(t) { localStorage.setItem(KEY, JSON.stringify(t)) },
  clear() { localStorage.removeItem(KEY) },
}

let onAuthLost = () => {}
export const setAuthLostHandler = (fn) => { onAuthLost = fn }

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')

async function readError(res) {
  const text = await res.text().catch(() => '')
  let msg
  try { msg = JSON.parse(text).message } catch {
    const m = text.match(/<pre>([\s\S]*?)<\/pre>/i)
    if (m) msg = decode(m[1].split(/<br\s*\/?>/i)[0]).replace(/^\w*Error:\s*/, '').trim()
  }
  // `new ApiError(400, {}, "msg")` in the backend yields "[object Object]"
  if (!msg || msg.includes('[object Object]')) msg = res.statusText || `Request failed (${res.status})`
  return msg
}

const isAuthFailure = (status, msg) =>
  status === 401 || (status === 400 && /token|unauthori[sz]ed|jwt/i.test(msg))

let refreshing = null
function refreshTokens() {
  // single-flight so parallel 401s trigger one refresh
  refreshing ??= (async () => {
    const { refreshtoken } = tokens.get()
    if (!refreshtoken) throw new Error('no refresh token')
    const res = await fetch(`${BASE}/user/refresh-token`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshtoken }),
    })
    if (!res.ok) throw new Error('refresh failed')
    const { data } = await res.json()
    if (!data?.accesstoken) throw new Error('refresh returned no token')
    tokens.set({ accesstoken: data.accesstoken, refreshtoken: data.refreshtoken || refreshtoken })
  })().finally(() => { refreshing = null })
  return refreshing
}

export async function request(path, { method = 'GET', body, form, auth = true, retry = true } = {}) {
  const headers = {}
  const { accesstoken } = tokens.get()
  if (auth && accesstoken) headers.Authorization = `Bearer ${accesstoken}`
  let payload
  if (form) payload = form // browser sets multipart boundary itself
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body) }

  let res
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: payload, credentials: 'include' })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is the backend running and CORS_ORIGIN set?')
  }
  if (res.ok) {
    const json = await res.json().catch(() => ({}))
    return json.data
  }
  const message = await readError(res)
  if (auth && accesstoken && isAuthFailure(res.status, message)) {
    if (retry) {
      try { await refreshTokens(); return request(path, { method, body, form, auth, retry: false }) } catch { /* fall through */ }
    }
    tokens.clear()
    onAuthLost()
    throw new ApiError(401, 'Your session expired. Please sign in again.')
  }
  throw new ApiError(res.status, message)
}
