import './App.css'
import type { ReactElement } from 'react'
import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import MuseumPage from './pages/MuseumPage'
import ExhibitionPage from './pages/ExhibitionPage'
import Login from './components/Auth/Login'
import { useAuthStore } from './store/authStore'

function Header() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  return (
    <header style={{ padding: 'calc(8px + env(safe-area-inset-top, 0px)) 12px 8px 12px', display: 'flex', gap: 8, alignItems: 'center', borderBottom: '1px solid #eee' }}>
      <Link to="/" style={{ color: 'white', fontSize: '14px', textDecoration: 'none', fontWeight: 600, padding: '6px 12px', background: '#406C5E', borderRadius: 4, whiteSpace: 'nowrap' }}>Dashboard</Link>
      <span style={{ marginLeft: 'auto' }} />
      {user ? (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: '12px' }}>Signed in as {user.email}</span>
          <button
            onClick={() => {
              logout()
              navigate('/login')
            }}
            style={{ padding: '6px 12px', fontSize: '12px', background: '#0C0E3A', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600 }}
          >
            Logout
          </button>
        </div>
      ) : (
        <Link to="/login" style={{ color: 'white', fontSize: '12px' }}>Login</Link>
      )}
    </header>
  )
}

function RequireAuth({ children }: { children: ReactElement }) {
  const user = useAuthStore((s) => s.user)
  if (!user) return <Navigate to="/login" replace />
  return children
}

function App() {
  return (
    <BrowserRouter>
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
        <Header />
        <main style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<RequireAuth><Dashboard /></RequireAuth>} />
            <Route path="/museums/:museumId" element={<RequireAuth><MuseumPage /></RequireAuth>} />
            <Route path="/exhibitions/:exhibitionId" element={<RequireAuth><ExhibitionPage /></RequireAuth>} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
