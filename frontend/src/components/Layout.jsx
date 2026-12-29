import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext.jsx'

const LINKS = [
  ['/', 'Home', 'M3 11l9-8 9 8v10h-6v-6H9v6H3z'],
  ['/community', 'Community', 'M4 5h16v11H9l-5 4z'],
  ['/upload', 'Upload', 'M12 16V4m-5 5l5-5 5 5M4 20h16', true],
  ['/history', 'History', 'M12 7v5l3 2M3 12a9 9 0 109-9 9 9 0 00-7 3.5V3', true],
  ['/settings', 'Settings', 'M4 7h10m4 0h2M4 17h2m4 0h10M16 5v4M8 15v4', true],
]

export default function Layout() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const { pathname } = useLocation()
  const q = useSearchParams()[0].get('q') || ''
  const [subs, setSubs] = useState([])
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'dark')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('theme', theme) } catch { /* storage blocked */ }
  }, [theme])
  useEffect(() => {
    if (!user) return setSubs([])
    api.subscribed().then(setSubs).catch(() => {})
  }, [user, pathname])
  const search = (e) => {
    e.preventDefault()
    const text = new FormData(e.currentTarget).get('q').trim()
    nav(text ? `/?q=${encodeURIComponent(text)}` : '/')
  }
  return (
    <>
      <header className="nav">
        <Link to="/" className="logo">socialite</Link>
        <form className="search" role="search" onSubmit={search} key={q}>
          <input name="q" defaultValue={q} placeholder="Search videos" aria-label="Search videos" />
          <button>Search</button>
        </form>
        <div className="account">
          <button className="btn ghost sm" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>{theme === 'dark' ? '☀' : '☾'}</button>
          {user ? (
            <>
              <Link to={`/c/${user.username}`} className="me" aria-label="Your channel"><img src={user.avatar} alt="" /></Link>
              <button className="btn ghost sm" onClick={logout}>Sign out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn ghost sm">Sign in</Link>
              <Link to="/register" className="btn sm">Join</Link>
            </>
          )}
        </div>
      </header>
      <aside className="side">
        {LINKS.filter((l) => user || !l[3]).map(([to, label, d]) => (
          <NavLink key={to} to={to} end><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>{label}</NavLink>
        ))}
        {user && subs.length > 0 && (
          <div className="subs">
            <h4>Subscriptions</h4>
            {subs.map((s) => <Link key={s.user_id} to={`/c/${s.username}`}><img src={s.avatar} alt="" />{s.username}</Link>)}
          </div>
        )}
      </aside>
      <main className="page"><Outlet /></main>
    </>
  )
}
