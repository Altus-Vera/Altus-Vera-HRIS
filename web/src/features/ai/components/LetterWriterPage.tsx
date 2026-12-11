import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { FileText, Printer, Sparkles } from 'lucide-react'
import { draftLetter, getAiStatus, getLetterTypes } from '../api/aiApi'

/** HR letters drafted from the employee record, optionally rewritten by AI. */
export function LetterWriterPage() {
  const { data: types = [] } = useQuery({ queryKey: ['letter-types'], queryFn: getLetterTypes })
  const { data: status } = useQuery({ queryKey: ['ai-status'], queryFn: getAiStatus })
  const [form, setForm] = useState({ type: 'confirmation', staffNo: '', details: '', effectiveDate: '', newSalary: '', aiInstructions: '' })
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm(f => ({ ...f, [k]: e.target.value }))
  const draft = useMutation({
    mutationFn: (withAi: boolean) => draftLetter({
      type: form.type, staffNo: Number(form.staffNo), details: form.details || undefined,
      effectiveDate: form.effectiveDate || undefined, newSalary: form.newSalary ? Number(form.newSalary) : undefined,
      aiInstructions: withAi ? form.aiInstructions || 'Polish the wording, keep it formal.' : undefined,
    }),
    onSuccess: r => { setText(r.text); setError('') },
    onError: (e: { response?: { data?: { errors?: string[]; detail?: string } } }) => setError(e.response?.data?.errors?.join(' ') ?? e.response?.data?.detail ?? 'Could not draft the letter.'),
  })
  const print = () => {
    const w = window.open('', '_blank')
    if (!w) return
    w.document.write(`<pre style="font-family: Georgia, serif; font-size: 14px; white-space: pre-wrap; margin: 48px">${text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!))}</pre>`)
    w.document.close(); w.print()
  }
  const needsSalary = form.type === 'increment' || form.type === 'promotion'

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center"><FileText size={20} /></div>
        <div>
          <h1 className="text-2xl font-bold text-heading">Letter Writer <span className="text-xs align-middle ml-1 px-2 py-0.5 rounded-full bg-accent-soft text-accent">Premium AI</span></h1>
          <p className="text-sm text-muted">Confirmation, promotion, increment, service, salary, warning and relieving letters drafted from the employee record. Edit, then print.</p>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="card p-5 space-y-3">
          <div><label className="form-label">Letter</label>
            <select className="form-control" value={form.type} onChange={set('type')}>{types.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}</select></div>
          <div><label className="form-label">Staff No</label><input className="form-control" value={form.staffNo} onChange={set('staffNo')} inputMode="numeric" /></div>
          <div><label className="form-label">Effective date</label><input className="form-control" type="date" value={form.effectiveDate} onChange={set('effectiveDate')} /></div>
          {needsSalary && <div><label className="form-label">New basic salary (Rs)</label><input className="form-control" type="number" value={form.newSalary} onChange={set('newSalary')} /></div>}
          <div><label className="form-label">Details</label><textarea className="form-control" rows={3} value={form.details} onChange={set('details')} placeholder="New designation, reason, purpose of the letter…" /></div>
          <button className="btn btn-primary w-full" disabled={!form.staffNo || draft.isPending} onClick={() => draft.mutate(false)}>Draft letter</button>
          <div className="border-t border-line pt-3 space-y-2">
            <label className="form-label">AI rewrite instructions</label>
            <textarea className="form-control" rows={2} value={form.aiInstructions} onChange={set('aiInstructions')} disabled={!status?.enabled}
              placeholder={status?.enabled ? 'e.g. Write it in Sinhala; warmer tone' : 'AI features are turned off'} />
            <button className="btn btn-secondary w-full" disabled={!status?.enabled || !form.staffNo || draft.isPending} onClick={() => draft.mutate(true)}><Sparkles size={15} /> Draft with AI</button>
          </div>
          {error && <p className="text-danger text-sm">{error}</p>}
        </div>
        <div className="card p-5 space-y-3">
          <div className="flex justify-end"><button className="btn btn-secondary" disabled={!text} onClick={print}><Printer size={15} /> Print</button></div>
          <textarea className="form-control font-serif min-h-[60vh]" value={text} onChange={e => setText(e.target.value)} placeholder="The draft appears here and can be edited before printing." />
        </div>
      </div>
    </div>
  )
}
