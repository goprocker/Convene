import { Link } from 'react-router-dom'
import { Nav, useSession } from '../App'

export default function Landing() {
  const s = useSession()
  return (
    <>
      <Nav />
      <section className="hero">
        <span className="pill">For organizers, clubs, and teams</span>
        <h1>Run events people <i>actually</i><br />show up to.</h1>
        <p>Create events, build a conversational registration form — one question at a time — and manage every response from a single, quiet workspace.<br />By Gopinath R</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link className="btn" to={s ? '/dashboard' : '/auth?mode=signup'}>Start free →</Link>
          <Link className="btn ghost" to="/f/demo">Try a sample form</Link>
        </div>
      </section>
      <div className="wrap">
        <div className="grid">
          <div className="card"><h3>Conversational forms</h3><p>Typeform-style flow: one question per screen, keyboard-first.</p></div>
          <div className="card"><h3>Custom form builder</h3><p>Toggle standard fields, add text, choice, number and date questions.</p></div>
          <div className="card"><h3>Attendee dashboard</h3><p>See responses in a live table. Export to CSV anytime.</p></div>
        </div>
      </div>
    </>
  )
}
