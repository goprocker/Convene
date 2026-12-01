import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { Nav, useSession } from '../App'

export default function Dashboard() {
  const session = useSession()
  const [events, setEvents] = useState(null)
  const nav = useNavigate()

  useEffect(() => {
    supabase.from('events').select('*, responses(count)').eq('owner', session.user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setEvents(data || []))
  }, [session])

  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function generate(ev) {
    ev.preventDefault()
    if (!prompt.trim() || busy) return
    setBusy(true); setErr('')
    const { data: form, error } = await supabase.functions.invoke('generate-form', { body: { prompt } })
    if (error || form?.error) {
      setBusy(false)
      let msg = form?.error || error.message
      try { msg = (await error.context.json()).error || msg } catch {}
      return setErr(msg)
    }
    const { data, error: e2 } = await supabase.from('events').insert(form).select().single()
    setBusy(false)
    if (e2) return setErr(e2.message)
    nav('/events/' + data.id + '?tab=form')
  }

  async function create() {
    const { data, error } = await supabase.from('events').insert({}).select().single()
    if (error) return alert(error.message)
    nav('/events/' + data.id)
  }

  return (
    <>
      <Nav />
      <div className="wrap">
        <div className="row between">
          <h1 style={{ fontSize: 44 }}>Your events</h1>
          <button className="btn" onClick={create}>New event</button>
        </div>
        <form className="card" style={{ marginTop: 20 }} onSubmit={generate}>
          <h3>✨ Describe your event — AI builds the form</h3>
          <textarea className="inp" rows={3} style={{ marginTop: 10 }} value={prompt} onChange={x => setPrompt(x.target.value)}
            placeholder="e.g. Registration for a 24-hour college hackathon on March 14 at SIST main auditorium. Ask team name, team size, tech stack, and T-shirt size."
            onKeyDown={x => { if (x.key === 'Enter' && (x.ctrlKey || x.metaKey)) generate(x) }} />
          <div className="row between" style={{ marginTop: 10 }}>
            <span style={{ color: '#b00', fontSize: 14 }}>{err}</span>
            <button className="btn" disabled={busy}>{busy ? 'Generating…' : 'Generate form'}</button>
          </div>
        </form>
        <div className="grid" style={{ marginTop: 24 }}>
          {events === null ? <div className="empty">Loading…</div>
            : events.length === 0 ? <div className="empty card">No events yet. Click “New event”.</div>
              : events.map(e => (
                <Link key={e.id} to={'/events/' + e.id} className="card ev" style={{ color: 'inherit', textDecoration: 'none' }}>
                  <span className="tag">{e.responses?.[0]?.count ?? 0} responses</span>
                  <h3 style={{ marginTop: 10 }}>{e.title}</h3>
                  <p>{e.date || 'No date'}{e.venue ? ' · ' + e.venue : ''}</p>
                </Link>
              ))}
        </div>
      </div>
    </>
  )
}
