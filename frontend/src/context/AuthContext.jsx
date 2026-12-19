import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { api } from '../api'
import { tokens, setAuthLostHandler } from '../api/client.js'

const Ctx = createContext(null)
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setAuthLostHandler(() => setUser(null))
    if (!tokens.get().accesstoken) { setReady(true); return }
    api.me().then(setUser).catch(() => setUser(null)).finally(() => setReady(true))
  }, [])

  const login = useCallback(async (identifier, password) => {
    // backend accepts `username` OR `email`; send only the one we have
    const body = identifier.includes('@') ? { email: identifier, password } : { username: identifier, password }
    const data = await api.login(body)
    tokens.set({ accesstoken: data.accesstoken, refreshtoken: data.refreshtoken })
    setUser(data.user)
  }, [])

  const register = useCallback(async (form, identifier, password) => {
    await api.register(form) // register does not sign in, so do it right after
    await login(identifier, password)
  }, [login])

  const logout = useCallback(async () => {
    try { await api.logout() } catch { /* clear locally regardless */ }
    tokens.clear()
    setUser(null)
  }, [])

  return <Ctx.Provider value={{ user, ready, login, register, logout }}>{children}</Ctx.Provider>
}
