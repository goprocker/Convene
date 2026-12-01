// Supabase Edge Function: turns a prompt into a Typeform-style form definition.
// Works with any OpenAI-compatible API. Secrets:
//   AI_API_KEY   (required)  e.g. free Groq key from console.groq.com
//   AI_BASE_URL  (optional)  default https://api.groq.com/openai/v1
//                            Gemini: https://generativelanguage.googleapis.com/v1beta/openai
//   AI_MODEL     (optional)  default openai/gpt-oss-120b  (Gemini: gemini-2.0-flash)
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const SYSTEM = `You design short, friendly, conversational registration forms (Typeform style: one question per screen).
Return ONLY JSON of this shape:
{"title": string, "description": string, "venue": string, "date": "YYYY-MM-DD" or "",
 "std": {"name": true, "email": boolean, "phone": boolean, "org": boolean},
 "custom": [{"label": string, "type": "text"|"long"|"number"|"date"|"choice", "req": boolean, "options"?: string[]}]}
Rules: std covers name/email/phone/college-or-organization, so never repeat those in custom.
Write each label as a warm, direct question. Use "choice" with 2-6 options when answers are categorical.
Keep custom to at most 20 questions. Only fill date/venue if the prompt states them.`

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    })
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return json({ error: 'Sign in required' }, 401)

    const { prompt } = await req.json()
    if (!prompt || typeof prompt !== 'string' || prompt.length > 20000) return json({ error: 'Prompt must be 1-20000 characters' }, 400)

    const key = Deno.env.get('AI_API_KEY')
    if (!key) return json({ error: 'AI_API_KEY secret is not set' }, 500)
    const base = Deno.env.get('AI_BASE_URL') ?? 'https://api.groq.com/openai/v1'

    const r = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: Deno.env.get('AI_MODEL') ?? 'openai/gpt-oss-120b',
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt }],
      }),
    })
    if (!r.ok) return json({ error: 'AI provider error: ' + (await r.text()).slice(0, 300) }, 502)
    const out = JSON.parse((await r.json()).choices[0].message.content)

    const types = ['text', 'long', 'number', 'date', 'choice']
    const form = {
      title: String(out.title || 'Untitled event').slice(0, 200),
      description: String(out.description || '').slice(0, 1000),
      venue: String(out.venue || '').slice(0, 200),
      date: /^\d{4}-\d{2}-\d{2}$/.test(out.date) ? out.date : null,
      std: { name: true, email: out.std?.email !== false, phone: !!out.std?.phone, org: !!out.std?.org },
      custom: (Array.isArray(out.custom) ? out.custom : []).slice(0, 25).map((q: any) => ({
        id: crypto.randomUUID().slice(0, 8),
        label: String(q.label || '').slice(0, 300),
        type: types.includes(q.type) ? q.type : 'text',
        req: !!q.req,
        ...(q.type === 'choice' ? { options: (q.options || []).map(String).slice(0, 10) } : {}),
      })).filter((q: any) => q.label),
    }
    return json(form)
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
})
