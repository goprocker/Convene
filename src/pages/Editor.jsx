import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { Nav } from '../App'
import { STD, THEMES, fieldsOf } from '../fields'

export default function Editor() {
  const { id } = useParams()
  const nav = useNavigate()
  const [e, setE] = useState(null)
  const [tab, setTab] = useState(new URLSearchParams(window.location.search).get('tab') || 'details')
  const [responses, setResponses] = useState([])
  const [saved, setSaved] = useState('')
  const timer = useRef()

  useEffect(() => {
    supabase.from('events').select('*').eq('id', id).single()
      .then(({ data }) => (data ? setE(data) : nav('/dashboard')))
    supabase.from('responses').select('*').eq('event_id', id).order('created_at', { ascending: false })
      .then(({ data }) => setResponses(data || []))
    const ch = supabase.channel('r' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'responses', filter: 'event_id=eq.' + id },
        p => setResponses(r => [p.new, ...r]))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [id])

  function patch(changes) {
    const next = { ...e, ...changes }
    setE(next)
    setSaved('Saving…')
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      const { title, description, date, venue, theme, std, custom } = next
      const { error } = await supabase.from('events')
        .update({ title, description, date: date || null, venue, theme, std, custom }).eq('id', id)
      setSaved(error ? 'Error: ' + error.message : 'Saved')
    }, 500)
  }
  const setQ = (i, k, v) => patch({ custom: e.custom.map((q, j) => (j === i ? { ...q, [k]: v } : q)) })

  if (!e) return <><Nav /><div className="empty">Loading…</div></>
  const link = window.location.origin + '/f/' + id
  const fs = fieldsOf(e)

  function csv() {
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'
    const rows = [['Submitted', ...fs.map(f => f.label)].map(q).join(',')]
    responses.forEach(r => rows.push([r.created_at, ...fs.map(f => r.answers[f.id])].map(q).join(',')))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' }))
    a.download = e.title.replace(/\W+/g, '_') + '.csv'
    a.click()
  }

  async function del() {
    if (!window.confirm('Delete this event and all responses?')) return
    await supabase.from('events').delete().eq('id', id)
    nav('/dashboard')
  }

  return (
    <>
      <Nav />
      <div className="wrap">
        <Link to="/dashboard" style={{ color: 'var(--muted)', fontSize: 14 }}>← All events</Link>
        <div className="row between">
          <h1 style={{ fontSize: 44, marginTop: 8 }}>{e.title}</h1>
          <span style={{ color: 'var(--muted)', fontSize: 13 }}>{saved}</span>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <input className="inp" style={{ flex: 1, minWidth: 200 }} readOnly value={link} />
          <button className="btn ghost" onClick={ev => { navigator.clipboard.writeText(link); ev.currentTarget.textContent = 'Copied' }}>Copy link</button>
          <a className="btn" href={link} target="_blank" rel="noreferrer">Open form</a>
        </div>

        <div className="tabs">
          {['details', 'form', 'responses'].map(t => (
            <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>
              {t[0].toUpperCase() + t.slice(1)}{t === 'responses' ? ` (${responses.length})` : ''}
            </button>
          ))}
        </div>

        {tab === 'details' && (
          <div className="card">
            <label className="f">Event title</label>
            <input className="inp" value={e.title} onChange={x => patch({ title: x.target.value })} />
            <label className="f">Description</label>
            <textarea className="inp" rows={3} value={e.description || ''} onChange={x => patch({ description: x.target.value })} />
            <div className="grid">
              <div><label className="f">Date</label><input type="date" className="inp" value={e.date || ''} onChange={x => patch({ date: x.target.value })} /></div>
              <div><label className="f">Venue</label><input className="inp" value={e.venue || ''} onChange={x => patch({ venue: x.target.value })} /></div>
            </div>
            <label className="f">Form theme</label>
            <div className="row">
              {THEMES.map(t => (
                <button key={t} onClick={() => patch({ theme: t })} aria-label={'Theme ' + t}
                  style={{ width: 32, height: 32, borderRadius: '50%', background: t, outline: e.theme === t ? '3px solid #aaa' : 'none', outlineOffset: 2 }} />
              ))}
            </div>
            <button className="btn ghost" style={{ color: '#b00', marginTop: 20 }} onClick={del}>Delete event</button>
          </div>
        )}

        {tab === 'form' && (
          <div className="card">
            <h3>Standard fields</h3>
            {STD.map(f => (
              <label key={f.id} className="q">
                <input type="checkbox" checked={!!e.std[f.id]} disabled={f.id === 'name'}
                  onChange={x => patch({ std: { ...e.std, [f.id]: x.target.checked } })} /> {f.label}
              </label>
            ))}
            <h3 style={{ marginTop: 20 }}>Custom questions</h3>
            <div style={{ marginTop: 10 }}>
              {e.custom.map((q, i) => (
                <div key={q.id}>
                  <div className="q">
                    <input className="inp" value={q.label} placeholder="Question" onChange={x => setQ(i, 'label', x.target.value)} />
                    <select className="inp" style={{ flex: '0 0 120px' }} value={q.type} onChange={x => setQ(i, 'type', x.target.value)}>
                      {['text', 'long', 'number', 'date', 'choice'].map(t => <option key={t}>{t}</option>)}
                    </select>
                    <label style={{ fontSize: 13 }}><input type="checkbox" checked={q.req} onChange={x => setQ(i, 'req', x.target.checked)} /> req</label>
                    <button onClick={() => patch({ custom: e.custom.filter((_, j) => j !== i) })}>✕</button>
                  </div>
                  {q.type === 'choice' && (
                    <input className="inp" style={{ margin: '-4px 0 10px' }} placeholder="Options, comma separated"
                      defaultValue={(q.options || []).join(', ')}
                      onChange={x => setQ(i, 'options', x.target.value.split(',').map(s => s.trim()).filter(Boolean))} />
                  )}
                </div>
              ))}
            </div>
            <button className="btn ghost" onClick={() => patch({ custom: [...e.custom, { id: crypto.randomUUID().slice(0, 8), label: '', type: 'text', req: false }] })}>
              + Add question
            </button>
          </div>
        )}

        {tab === 'responses' && (
          <>
            <div className="row between" style={{ marginBottom: 12 }}>
              <span>{responses.length} responses · live</span>
              <button className="btn ghost" onClick={csv}>Export CSV</button>
            </div>
            {responses.length ? (
              <div style={{ overflow: 'auto' }}>
                <table>
                  <thead><tr><th>When</th>{fs.map(f => <th key={f.id}>{f.label}</th>)}</tr></thead>
                  <tbody>
                    {responses.map(r => (
                      <tr key={r.id}>
                        <td>{new Date(r.created_at).toLocaleString()}</td>
                        {fs.map(f => <td key={f.id}>{r.answers[f.id]}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <div className="empty card">No responses yet. Share your form link.</div>}
          </>
        )}
      </div>
    </>
  )
}
