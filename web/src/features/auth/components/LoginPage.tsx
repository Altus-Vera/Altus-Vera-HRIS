import { useState } from 'react'
import { Eye, EyeOff, Loader2, User, Lock, AlertCircle, Moon, Sun, Users, Wallet, CalendarClock, TrendingUp } from 'lucide-react'
import { useLogin } from '../hooks/useLogin'
import { useTheme } from '@/hooks/useTheme'

const FEATURES = [
  { icon: Users, text: 'Employee records and organisation structure in one place' },
  { icon: Wallet, text: 'Accurate payroll, salaries and payslips' },
  { icon: CalendarClock, text: 'Attendance, rosters and leave management' },
  { icon: TrendingUp, text: 'Performance, training and analytics' },
]

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const login = useLogin()
  const { theme, toggleTheme } = useTheme()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (username && password) login.mutate({ username, password })
  }

  return (
    <div className="min-h-screen flex bg-page">
      {/* Brand panel */}
      <aside
        className="hidden lg:flex relative w-[46%] max-w-[680px] flex-col justify-between p-12 text-white overflow-hidden"
        style={{ background: 'linear-gradient(140deg, #001C5C 0%, #0033A0 55%, #00B3A1 120%)' }}
      >
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-white/10" />
        <div className="absolute -left-20 bottom-10 w-72 h-72 rounded-full bg-white/5" />
        <svg className="absolute inset-0 w-full h-full opacity-[.12]" preserveAspectRatio="none">
          <defs>
            <pattern id="login-dots" width="32" height="32" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.6" fill="#fff" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#login-dots)" />
        </svg>

        <div className="relative">
          <img src="/brand/logo-full-white.png" alt="Altus Vera" className="h-32 w-auto select-none" draggable={false} />
        </div>

        <div className="relative">
          <h1 className="!text-white text-4xl xl:text-5xl font-extrabold leading-tight">Welcome to<br />Altus Vera HRIS</h1>
          <p className="text-white/80 mt-4 text-lg max-w-md">
            Your workforce, from recruitment to retirement, managed in one simple place.
          </p>
          <ul className="mt-10 space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-4">
                <span className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur grid place-items-center shrink-0"><Icon size={19} /></span>
                <span className="text-white/90 font-medium">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative text-sm text-white/60">© {new Date().getFullYear()} Altus Vera Human Resource Information System</div>
      </aside>

      {/* Form panel */}
      <main className="flex-1 flex flex-col">
        <div className="flex items-center justify-between p-5 lg:justify-end">
          <div className="flex items-center gap-2.5 lg:hidden">
            <img src={`/brand/logo-mark${theme === 'dark' ? '-white' : ''}.png`} alt="Altus Vera" className="h-9 w-auto" />
            <span className="font-extrabold tracking-[0.06em] text-primary">ALTUS VERA</span>
          </div>
          <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        </div>

        <div className="flex-1 grid place-items-center px-5 pb-10">
          <div className="w-full max-w-[420px] animate-in">
            <h2 className="text-3xl font-bold">Log in</h2>
            <p className="muted mt-1.5 mb-8">Sign in with your Altus Vera HRIS account to continue.</p>

            {login.isError && (
              <div role="alert" className="flex items-start gap-3 p-3.5 mb-5 rounded-xl text-sm font-medium bg-danger-soft text-danger">
                <AlertCircle size={18} className="shrink-0 mt-px" />
                {(login.error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Invalid username or password'}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="username" className="form-label">Username</label>
                <div className="relative">
                  <User size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 muted" />
                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    autoComplete="username"
                    autoFocus
                    className="form-control !h-12 pl-11"
                    disabled={login.isPending}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="form-label">Password</label>
                <div className="relative">
                  <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 muted" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="form-control !h-12 pl-11 pr-12"
                    disabled={login.isPending}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 icon-btn !w-9 !h-9"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={login.isPending || !username || !password}
                className="btn btn-primary w-full !h-12 !text-[15px]"
              >
                {login.isPending ? <><Loader2 size={18} className="animate-spin" /> Logging in…</> : 'Log in'}
              </button>
            </form>

            <div className="mt-8 p-5 rounded-2xl border border-line bg-surface">
              <h3 className="font-bold text-[15px] mb-2">Your login instructions</h3>
              <p className="text-sm leading-relaxed">Use the username and password provided by your HR administrator.</p>
            </div>

            <p className="lg:hidden text-center text-xs muted mt-8">© {new Date().getFullYear()} Altus Vera HRIS</p>
          </div>
        </div>
      </main>
    </div>
  )
}
