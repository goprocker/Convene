import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { Nav } from '../App'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '889346018983-7kgp7964pco112lrre2496qnkmfodrl9.apps.googleusercontent.com'

export default function Auth() {
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const [signup, setSignup] = useState(sp.get('mode') === 'signup')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const gbtn = useRef(null)

  // Google Identity Services: sign-in happens on this site, so Google shows our domain
  // instead of the Supabase callback URL.
  useEffect(() => {
    function init() {
      if (!window.google || !gbtn.current) return
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }) => {
          const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: credential })
          if (error) return setMsg(error.message)
          nav('/dashboard')
        },
      })
      window.google.accounts.id.renderButton(gbtn.current, { theme: 'outline', size: 'large', text: 'continue_with', width: 320 })
    }
    if (window.google) return init()
    const sc = document.createElement('script')
    sc.src = 'https://accounts.google.com/gsi/client'
    sc.async = true
    sc.onload = init
    document.head.appendChild(sc)
  }, [])

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    const { data, error } = signup
      ? await supabase.auth.signUp({ email, password: pw, options: { emailRedirectTo: window.location.origin + '/dashboard' } })
      : await supabase.auth.signInWithPassword({ email, password: pw })
    setBusy(false)
    if (error) return setMsg(error.message)
    if (signup && !data.session) return setMsg('Check your inbox to confirm your email, then sign in.')
    nav('/dashboard')
  }

  return (
    <>
      <Nav />
      <form className="card auth" onSubmit={submit}>
        <h1 style={{ fontSize: 36 }}>{signup ? 'Create account' : 'Welcome back'}</h1>
        <div ref={gbtn} style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }} />
        <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13, margin: '14px 0 0' }}>or use email</div>
        <label className="f">Email</label>
        <input className="inp" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
        <label className="f">Password</label>
        <input className="inp" type="password" minLength={6} required value={pw} onChange={e => setPw(e.target.value)} />
        <button className="btn" style={{ marginTop: 18, width: '100%', justifyContent: 'center' }} disabled={busy}>
          {busy ? '…' : signup ? 'Sign up' : 'Sign in'}
        </button>
        {msg && <div className="msg">{msg}</div>}
        <p style={{ marginTop: 14, fontSize: 14 }}>
          {signup ? 'Have an account? ' : 'New here? '}
          <a href="#" onClick={e => { e.preventDefault(); setSignup(!signup) }}>{signup ? 'Sign in' : 'Create one'}</a>
        </p>
      </form>
    </>
  )
}
