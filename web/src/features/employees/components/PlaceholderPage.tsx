import { Construction } from 'lucide-react'

interface Props { title: string }

export default function PlaceholderPage({ title }: Props) {
  return (
    <div className="flex flex-col items-center justify-center h-64 text-slate-400">
      <Construction size={40} className="mb-3 opacity-40" />
      <p className="text-lg font-medium">{title}</p>
      <p className="text-sm mt-1">Coming soon</p>
    </div>
  )
}
