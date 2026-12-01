import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles.css'

const root = createRoot(document.getElementById('root'))
if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
  root.render(
    <div className="card auth">
      <h1 style={{ fontSize: 32 }}>Connect Supabase</h1>
      <p style={{ margin: '12px 0', lineHeight: 1.6 }}>
        Copy <code>.env.example</code> to <code>.env</code>, fill in your project URL and anon key,
        run <code>supabase/schema.sql</code> in the Supabase SQL editor, then restart <code>npm run dev</code>.
      </p>
    </div>
  )
} else {
  import('./App.jsx').then(({ default: App }) =>
    root.render(<BrowserRouter><App /></BrowserRouter>))
}
