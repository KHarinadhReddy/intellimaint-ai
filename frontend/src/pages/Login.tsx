import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity, ArrowRight, BrainCircuit, CheckCircle2, Database, Eye, EyeOff,
  Gauge, Info, Lock, Mail, ShieldCheck,
} from 'lucide-react'
import { useStore } from '../store'

const features = [
  {
    icon: Activity,
    title: 'Live simulated telemetry',
    text: 'Five machines stream temperature, vibration, sound, RPM, pressure and current every 3 seconds.',
  },
  {
    icon: BrainCircuit,
    title: 'Transparent AI predictions',
    text: 'LSTM RUL, Random Forest failure risk, Isolation Forest anomalies and SHAP explanations — each labelled.',
  },
  {
    icon: Gauge,
    title: 'Maintenance workflows',
    text: 'Turn predictions into work orders, spare-part demand and an explainable digital-twin demo.',
  },
]

export default function Login() {
  const navigate = useNavigate()
  const loginDemo = useStore((s) => s.loginDemo)
  const [email, setEmail] = useState('engineer@plant-a.demo')
  const [password, setPassword] = useState('demo1234')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const cleanEmail = email.trim()
    if (!cleanEmail || !password.trim()) {
      setError('Enter any email and password to open the demo.')
      return
    }
    setError('')
    loginDemo(cleanEmail)
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070b16] text-slate-200">
      {/* Background glow */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute top-1/3 -right-32 h-[30rem] w-[30rem] rounded-full bg-blue-600/10 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.04)_1px,transparent_1px)] bg-[size:56px_56px]" />
      </div>

      <div className="relative mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        {/* Product panel */}
        <section className="hidden lg:block">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 font-bold text-[#08101f] shadow-[0_0_30px_rgba(34,211,238,0.35)]">
              IM
            </div>
            <div>
              <p className="text-xl font-bold tracking-tight text-white">
                IntelliMaint<span className="text-cyan-400">AI</span>
              </p>
              <p className="text-xs text-slate-500">Predictive Maintenance Platform</p>
            </div>
          </div>

          <h1 className="mt-10 max-w-xl text-4xl font-bold leading-tight tracking-tight text-white">
            Predict failures before they stop the line.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-slate-400">
            A full-stack predictive-maintenance demo: live sensor simulation, remaining-useful-life
            forecasting, failure classification, anomaly detection, explainable AI and maintenance planning.
          </p>

          <div className="mt-8 space-y-4">
            {features.map((f) => (
              <div key={f.title} className="flex gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400">
                  <f.icon size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-100">{f.title}</p>
                  <p className="mt-0.5 text-xs leading-5 text-slate-500">{f.text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-4">
            <Database size={16} className="mt-0.5 shrink-0 text-amber-400" />
            <p className="text-xs leading-5 text-amber-200/80">
              <span className="font-semibold text-amber-300">Demo data notice:</span> all machine values are
              synthetic but statistically consistent. Predictions are model outputs trained on that synthetic
              data — useful for demonstrating the workflow, not for real maintenance decisions.
            </p>
          </div>
        </section>

        {/* Login card */}
        <section className="mx-auto w-full max-w-md">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 font-bold text-[#08101f]">
              IM
            </div>
            <p className="text-lg font-bold tracking-tight text-white">
              IntelliMaint<span className="text-cyan-400">AI</span>
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0b1220]/90 p-6 shadow-2xl backdrop-blur sm:p-8">
            <div className="mb-6">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-300">
                <ShieldCheck size={12} /> Demo access
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-white">Sign in</h2>
              <p className="mt-1 text-sm text-slate-400">
                Any email and password works — no account is created or verified.
              </p>
            </div>

            <form onSubmit={submit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Email
                </label>
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-white/5 py-2.5 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500/50 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Password
                </label>
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-white/5 py-2.5 pl-9 pr-10 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500/50 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                    placeholder="Any password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-300"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="flex items-center gap-1.5 text-xs text-red-400" role="alert">
                  <Info size={13} /> {error}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(34,211,238,0.25)] transition hover:bg-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
              >
                Open demo dashboard <ArrowRight size={16} />
              </button>
            </form>

            <div className="mt-5 rounded-lg border border-white/5 bg-white/[0.02] p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <CheckCircle2 size={13} className="text-emerald-400" /> Quick demo login
              </p>
              <p className="mt-1 text-[11px] leading-5 text-slate-500">
                Pre-filled with <span className="text-slate-300">engineer@plant-a.demo</span> /{' '}
                <span className="text-slate-300">demo1234</span>. Change both fields freely.
              </p>
            </div>
          </div>

          <p className="mt-4 text-center text-[11px] leading-5 text-slate-600">
            Prototype only · No real authentication or access control · Simulated industrial data
          </p>
        </section>
      </div>
    </div>
  )
}
