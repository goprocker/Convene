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
