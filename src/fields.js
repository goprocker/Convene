export const STD = [
  { id: 'name', label: "What's your full name?", type: 'text', req: true },
  { id: 'email', label: 'Your email address?', type: 'email', req: true },
  { id: 'phone', label: 'Phone number?', type: 'tel', req: false },
  { id: 'org', label: 'Which college or organization are you from?', type: 'text', req: false },
]
export const THEMES = ['#0b6b3a', '#1f2a6b', '#7a2e5c', '#b4521c', '#111111']
export const fieldsOf = e => [...STD.filter(f => e.std?.[f.id]), ...(e.custom || []).filter(q => q.label)]
