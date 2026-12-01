import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { fieldsOf } from '../fields'

// Built-in sample form at /f/demo (not saved to the database)
const DEMO = {
  title: 'HackSIST 2027 — 24-hour Hackathon',
  description: 'Build something wild in 24 hours. Food, mentors, and prizes included. (Demo form — answers are not saved.)',
  date: '2027-03-14',
  venue: 'SIST Main Auditorium',
  theme: '#1f2a6b',
  std: { name: true, email: true, phone: true, org: true },
  custom: [
    { id: 'team', label: "What's your team called?", type: 'text', req: true },
    { id: 'size', label: 'How many people are on your team?', type: 'choice', req: true, options: ['Solo', '2', '3', '4'] },
    { id: 'track', label: 'Which track are you most excited about?', type: 'choice', req: true, options: ['AI / ML', 'Web & Mobile', 'Hardware / IoT', 'Open innovation'] },
    { id: 'idea', label: 'Tell us a little about what you want to build.', type: 'long', req: false },
    { id: 'tee', label: 'Pick your T-shirt size', type: 'choice', req: true, options: ['S', 'M', 'L', 'XL', 'XXL'] },
  ],
}

export default function Runner() {
  const { id } = useParams()
  const [e, setE] = useState(undefined)
  const [i, setI] = useState(-1)
  const [ans, setAns] = useState({})
  const [err, setErr] = useState('')
  const [anim, setAnim] = useState('')
  const [busy, setBusy] = useState(false)
  const inp = useRef()

  useEffect(() => {
    if (id === 'demo') return setE(DEMO)
    supabase.from('events').select('*').eq('id', id).single().then(({ data }) => setE(data || null))
  }, [id])

  const fs = e ? fieldsOf(e) : []
  const f = fs[i]

  useEffect(() => { inp.current?.focus() }, [i, anim])

  function go(to, dir) {
    setAnim(dir === 1 ? 'out' : 'in')
    setTimeout(() => {
      setI(to)
      setErr('')
      setAnim(dir === 1 ? 'in' : 'out')
      requestAnimationFrame(() => requestAnimationFrame(() => setAnim('')))
    }, 250)
  }

  async function next(override) {
    if (busy || !e || i >= fs.length) return
    if (i === -1) return go(0, 1)
    const a = override ?? ans
    const v = String(a[f.id] || '').trim()
    if (f.req && !v) return setErr('Please fill this in')
    if (v && f.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) return setErr("Hmm… that email doesn't look right")
    if (i === fs.length - 1 && id !== 'demo') {
      setBusy(true)
      const { error } = await supabase.from('responses').insert({ event_id: id, answers: a })
      setBusy(false)
      if (error) return setErr('Could not submit: ' + error.message)
    }
    go(i + 1, 1)
  }

  const prev = () => { if (i > 0) go(i - 1, -1) }

  function pick(o) {
    const a = { ...ans, [f.id]: o }
    setAns(a)
    setTimeout(() => next(a), 300)
  }

  useEffect(() => {
    const h = ev => {
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); next() }
      else if (f?.type === 'choice' && /^[a-z]$/i.test(ev.key)) {
        const o = f.options?.[ev.key.toUpperCase().charCodeAt(0) - 65]
        if (o) pick(o)
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  if (e === undefined) return <div className="tf"><div>Loading…</div></div>
  if (e === null) return <div className="tf"><h2>Form not found</h2></div>

  const val = f ? ans[f.id] ?? '' : ''
  const set = v => setAns({ ...ans, [f.id]: v })
  let inner

  if (i === -1) {
    inner = (
      <>
        <h2>{e.title}</h2>
        <p className="desc">
          {e.description || 'Register in under a minute.'}
          {e.date && <><br />{e.date}</>}{e.venue && ' · ' + e.venue}
        </p>
        <button className="ok" onClick={() => next()}>Register</button>
        <span className="hint">press <b>Enter ↵</b></span>
      </>
    )
  } else if (i >= fs.length) {
    inner = <><h2>You're in! 🎉</h2><p className="desc">Thanks for registering for {e.title}.</p></>
  } else {
    const type = { number: 'number', date: 'date', email: 'email', tel: 'tel' }[f.type] || 'text'
    inner = (
      <>
        <div className="num">{i + 1} → {f.req && <span style={{ opacity: 0.7 }}>*required</span>}</div>
        <h2>{f.label}</h2>
        <div style={{ marginTop: 24 }}>
          {f.type === 'choice'
            ? (f.options || []).map((o, k) => (
              <button key={o} className={'choice' + (val === o ? ' sel' : '')} onClick={() => pick(o)}>
                <span className="key">{String.fromCharCode(65 + k)}</span>{o}
              </button>
            ))
            : f.type === 'long'
              ? <textarea ref={inp} rows={2} placeholder="Type your answer here..." value={val} onChange={x => set(x.target.value)} />
              : <input ref={inp} type={type} placeholder="Type your answer here..." value={val} onChange={x => set(x.target.value)} />}
        </div>
        {err && <div className="err">⚠ {err}</div>}
        {f.type !== 'choice' && (
          <>
            <button className="ok" onClick={() => next()} disabled={busy}>
              {busy ? 'Submitting…' : i === fs.length - 1 ? 'Submit' : 'OK ✓'}
            </button>
            <span className="hint">press <b>Enter ↵</b>{f.type === 'long' && ' · Shift+Enter for new line'}</span>
          </>
        )}
      </>
    )
  }

  return (
    <div className="tf" style={{ '--tfbg': e.theme }}>
      <div className="bar" style={{ width: (i < 0 ? 0 : Math.min(100, (i / fs.length) * 100)) + '%' }} />
      <div className={'slide ' + anim}>{inner}</div>
      {i >= 0 && i < fs.length && (
        <div className="navs"><button onClick={prev}>↑</button><button onClick={() => next()}>↓</button></div>
      )}
    </div>
  )
}
