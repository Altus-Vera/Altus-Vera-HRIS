import { useState } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { useLogin } from '../hooks/useLogin'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const login = useLogin()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (username && password) login.mutate({ username, password })
  }

  return (
    <div className="min-h-screen flex bg-slate-950">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-[55%] relative flex-col justify-between p-12 bg-gradient-to-br from-navy-900 via-navy-800 to-brand-700 overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg viewBox="0 0 800 600" className="w-full h-full">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="800" height="600" fill="url(#grid)"/>
          </svg>
        </div>

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <svg width="40" height="40" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <polygon points="60,8 108,95 12,95" fill="#1E40AF" opacity="0.9"/>
            <polygon points="60,8 84,55 36,55" fill="#3B82F6"/>
            <polygon points="36,55 60,95 12,95" fill="#1D4ED8" opacity="0.8"/>
            <polygon points="84,55 108,95 60,95" fill="#2563EB" opacity="0.85"/>
            <polygon points="60,55 84,95 36,95" fill="#60A5FA" opacity="0.6"/>
          </svg>
          <div>
            <div className="text-white font-bold text-xl tracking-wide">ALTUS VERA</div>
            <div className="text-blue-300 text-xs tracking-widest uppercase">HRIS Platform</div>
          </div>
        </div>

        {/* Center content */}
        <div className="relative z-10">
          <h1 className="text-white text-4xl font-bold leading-tight mb-4">
            Human Resource<br/>
            <span className="text-blue-300">Management System</span>
          </h1>
          <p className="text-blue-200 text-base max-w-sm leading-relaxed">
            Streamline your workforce operations — from recruitment to retirement, all in one platform.
          </p>

          {/* Module pills */}
          <div className="mt-8 flex flex-wrap gap-2">
            {['Employees', 'Payroll', 'Attendance', 'Performance', 'Leaves', 'Org Chart'].map((m) => (
              <span key={m} className="px-3 py-1 bg-white/10 border border-white/20 rounded-full text-white text-xs backdrop-blur-sm">
                {m}
              </span>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 text-blue-400 text-xs">
          © {new Date().getFullYear()} Altus Vera. Enterprise HRIS Solution.
        </div>
      </div>

      {/* Right panel — login form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-slate-950">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-3 mb-8 justify-center">
            <svg width="32" height="32" viewBox="0 0 120 120" fill="none">
              <polygon points="60,8 108,95 12,95" fill="#1E40AF" opacity="0.9"/>
              <polygon points="60,8 84,55 36,55" fill="#3B82F6"/>
              <polygon points="36,55 60,95 12,95" fill="#1D4ED8" opacity="0.8"/>
              <polygon points="84,55 108,95 60,95" fill="#2563EB" opacity="0.85"/>
              <polygon points="60,55 84,95 36,95" fill="#60A5FA" opacity="0.6"/>
            </svg>
            <div>
              <div className="text-white font-bold text-lg">ALTUS VERA</div>
              <div className="text-blue-400 text-xs tracking-widest">HRIS</div>
            </div>
          </div>

          <h2 className="text-white text-2xl font-semibold mb-1">Welcome back</h2>
          <p className="text-slate-400 text-sm mb-8">Sign in to your HRIS account</p>

          {login.isError && (
            <div className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
              {(login.error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Invalid username or password'}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-slate-300 mb-1.5">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                autoComplete="username"
                className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition"
                disabled={login.isPending}
              />
            </div>

            <div>
              <label className="block text-sm text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  className="w-full px-4 py-2.5 pr-10 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition"
                  disabled={login.isPending}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={login.isPending || !username || !password}
              className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 disabled:bg-slate-700 disabled:text-slate-500 text-white font-medium rounded-lg text-sm transition flex items-center justify-center gap-2"
            >
              {login.isPending ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Signing in…
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className="mt-8 text-slate-600 text-xs text-center">
            Altus Vera HRIS · Secure Enterprise Login
          </p>
        </div>
      </div>
    </div>
  )
}
