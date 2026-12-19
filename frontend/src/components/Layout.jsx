import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Layout() {
  const { user, logout } = useAuth()
  return (
    <>
      <header className="nav">
        <Link to="/" className="logo">Social<b>ite</b></Link>
        <nav>
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/community">Community</NavLink>
          {user && <NavLink to="/upload">Upload</NavLink>}
        </nav>
        <div className="grow" />
        {user ? (
          <>
            <Link to={`/c/${user.username}`} className="me"><img src={user.avatar} alt="" />{user.username}</Link>
            <button className="btn ghost sm" onClick={logout}>Sign out</button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn ghost sm">Sign in</Link>
            <Link to="/register" className="btn sm">Join</Link>
          </>
        )}
      </header>
      <main className="page"><Outlet /></main>
    </>
  )
}
