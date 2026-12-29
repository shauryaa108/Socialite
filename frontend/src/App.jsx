import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import Home from './pages/Home.jsx'
import Watch from './pages/Watch.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Upload from './pages/Upload.jsx'
import Channel from './pages/Channel.jsx'
import History from './pages/History.jsx'
import Settings from './pages/Settings.jsx'
import Community from './pages/Community.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="watch/:id" element={<Watch />} />
        <Route path="c/:username" element={<Channel />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route element={<RequireAuth />}>
          <Route path="upload" element={<Upload />} />
          <Route path="history" element={<History />} />
          <Route path="settings" element={<Settings />} />
          <Route path="community" element={<Community />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
