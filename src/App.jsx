import { useEffect, useState, createContext, useContext } from 'react'
import { Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Editor from './pages/Editor'
import Runner from './pages/Runner'

const Ctx = createContext(null)
export const useSession = () => useContext(Ctx)

export function Nav() {
  const session = useSession()
  const nav = useNavigate()
  return (
    <div className="nav">
      <Link to="/" className="logo" style={{ color: 'inherit', textDecoration: 'none' }}>Convene</Link>
      <div className="row">
        {session ? (
          <>
            <Link className="btn ghost" to="/dashboard">Dashboard</Link>
            <button className="btn ghost" onClick={async () => { await supabase.auth.signOut(); nav('/') }}>Sign out</button>
          </>
        ) : (
          <>
            <Link className="btn ghost" to="/auth">Sign in</Link>
            <Link className="btn" to="/auth?mode=signup">Get started</Link>
          </>
        )}
      </div>
    </div>
  )
}

function Private({ children }) {
  const s = useSession()
  if (s === undefined) return null
  return s ? children : <Navigate to="/auth" replace />
}

export default function App() {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return (
    <Ctx.Provider value={session}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
        <Route path="/events/:id" element={<Private><Editor /></Private>} />
        <Route path="/f/:id" element={<Runner />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Ctx.Provider>
  )
}
