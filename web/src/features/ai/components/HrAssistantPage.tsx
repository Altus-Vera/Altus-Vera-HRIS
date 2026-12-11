import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Send, Sparkles } from 'lucide-react'
import { askAssistant, getAiStatus, type ChatTurn } from '../api/aiApi'

const SUGGESTIONS = [
  'Whose probation ends in the next 30 days?',
  'Who is on leave today?',
  'Show headcount by company and Labour Act.',
  'ඉදිරි මාසයේ probation අවසන් වන අය කවුද?',
]

/** Premium: HR assistant that answers from live HRIS data in English, Sinhala or Tamil. */
export function HrAssistantPage() {
  const { data: status } = useQuery({ queryKey: ['ai-status'], queryFn: getAiStatus })
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [turns])

  const ask = useMutation({
    mutationFn: (q: string) => askAssistant(q, turns.slice(-10)),
    onMutate: q => { setError(''); setTurns(t => [...t, { role: 'user', content: q }]); setText('') },
    onSuccess: r => setTurns(t => [...t, { role: 'assistant', content: r.answer }]),
    onError: (e: { response?: { data?: { errors?: string[] } } }) => setError(e.response?.data?.errors?.join(' ') ?? 'The assistant could not answer.'),
  })
  const send = (q: string) => { if (q.trim() && !ask.isPending) ask.mutate(q.trim()) }

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center"><Sparkles size={20} /></div>
        <div>
          <h1 className="text-2xl font-bold text-heading">HR Assistant <span className="text-xs align-middle ml-1 px-2 py-0.5 rounded-full bg-accent-soft text-accent">Premium AI</span></h1>
          <p className="text-sm text-muted">Ask about employees, leave, probation, headcount and payroll in English, Sinhala or Tamil. It reads data only.</p>
        </div>
      </div>

      {status && !status.enabled && (
        <div className="rounded-lg bg-warning-soft text-warning px-4 py-3 text-sm">
          AI features are turned off for this installation. An administrator can turn them on with AI_ENABLED=true and Anthropic credentials on the server.
          When on, the HR data needed to answer each question is sent to Anthropic.
        </div>
      )}

      <div className="card p-5 h-[55vh] overflow-y-auto space-y-3">
        {!turns.length && (
          <div className="grid gap-2 sm:grid-cols-2">
            {SUGGESTIONS.map(s => (
              <button key={s} disabled={!status?.enabled} onClick={() => send(s)}
                className="text-left text-sm rounded-lg border border-line px-3 py-2 hover:bg-subtle disabled:opacity-50">{s}</button>
            ))}
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className={t.role === 'user' ? 'flex justify-end' : 'flex'}>
            <div className={`max-w-[85%] rounded-xl px-4 py-2 text-sm whitespace-pre-wrap ${t.role === 'user' ? 'bg-primary text-white' : 'bg-subtle text-heading'}`}>{t.content}</div>
          </div>
        ))}
        {ask.isPending && <p className="text-sm text-muted">Looking it up…</p>}
        {error && <p className="text-sm text-danger">{error}</p>}
        <div ref={end} />
      </div>

      <form className="flex gap-2" onSubmit={e => { e.preventDefault(); send(text) }}>
        <input className="form-control flex-1" value={text} onChange={e => setText(e.target.value)} maxLength={2000}
          placeholder="Ask a question…" disabled={!status?.enabled} />
        <button className="btn btn-primary" disabled={!status?.enabled || !text.trim() || ask.isPending}><Send size={15} /> Ask</button>
      </form>
    </div>
  )
}
