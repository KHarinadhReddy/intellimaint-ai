import { useCallback, useEffect, useState } from 'react'
import { useStore } from '../store'
import { fetchSettings, startSimulation, stopSimulation, retrainModels } from '../services/api'
import {
  RefreshCw, Database, Cpu, Wifi, CheckCircle2, AlertTriangle, Info,
  Play, Square, Server, Activity,
} from 'lucide-react'
import { Button } from '../components/Button'

export default function SystemSettings() {
  const { setConnected, setActiveScenario, activeScenario, connected } = useStore()
  const [settings, setSettings] = useState<any>(null)
  const [simRunning, setSimRunning] = useState(false)
  const [simMode, setSimMode] = useState('simulated')
  const [retraining, setRetraining] = useState(false)
  const [busy, setBusy] = useState<'start' | 'stop' | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [showMqttInfo, setShowMqttInfo] = useState(false)

  const flash = (tone: 'success' | 'error' | 'info', text: string) => {
    setNotice({ tone, text })
    window.setTimeout(() => setNotice(null), 5000)
  }

  const loadSettings = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true)
    try {
      const r = await fetchSettings()
      setSettings(r.data)
      setSimRunning(Boolean(r.data.simulation_running))
      setSimMode(r.data.simulation_mode || 'simulated')
      setActiveScenario(r.data.active_scenario ?? null)
      setConnected(true)
    } catch {
      setConnected(false)
      if (!silent) flash('error', 'Could not reach the backend settings API.')
    } finally {
      if (!silent) setRefreshing(false)
    }
  }, [setActiveScenario, setConnected])

  useEffect(() => {
    loadSettings()
    const iv = setInterval(() => loadSettings(true), 5000)
    return () => clearInterval(iv)
  }, [loadSettings])

  const handleStart = async () => {
    setBusy('start')
    try {
      await startSimulation()
      setSimRunning(true)
      flash('success', 'Sensor simulation started. Live telemetry is now streaming.')
    } catch {
      flash('error', 'Failed to start the simulation service.')
    } finally {
      setBusy(null)
    }
  }

  const handleStop = async () => {
    setBusy('stop')
    try {
      await stopSimulation()
      setSimRunning(false)
      flash('info', 'Sensor simulation stopped. Historical data remains available.')
    } catch {
      flash('error', 'Failed to stop the simulation service.')
    } finally {
      setBusy(null)
    }
  }

  const handleRetrain = async () => {
    setRetraining(true)
    try {
      const r = await retrainModels()
      if (r.data?.models_ready) {
        flash('success', 'All ML models retrained and reloaded successfully.')
      } else {
        flash('error', 'Retraining completed but models were not reported ready.')
      }
      await loadSettings(true)
    } catch {
      flash('error', 'Model retraining failed. Check backend logs for details.')
    } finally {
      setRetraining(false)
    }
  }

  const chooseMode = (mode: 'simulated' | 'mqtt') => {
    if (mode === 'mqtt') {
      setShowMqttInfo(true)
      flash('info', 'MQTT mode requires broker credentials in backend/.env. The platform remains on simulated data for this demo.')
      return
    }
    setSimMode('simulated')
    flash('info', 'Simulated sensor mode is active. Data is clearly labeled as simulated throughout the platform.')
  }

  const models = [
    { name: 'Isolation Forest', purpose: 'Anomaly detection', tone: 'bg-emerald-500' },
    { name: 'Random Forest', purpose: 'Failure classification', tone: 'bg-cyan-500' },
    { name: 'LSTM (PyTorch)', purpose: 'RUL estimation', tone: 'bg-blue-500' },
  ]

  return (
    <div className="page container-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">System Settings</h1>
          <p className="page-subtitle">Configure simulation, data sources, and model retraining</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
          onClick={() => loadSettings()}
          loading={refreshing}
        >
          Refresh Status
        </Button>
      </div>

      {notice && (
        <div
          className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${
            notice.tone === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : notice.tone === 'error'
              ? 'border-red-500/30 bg-red-500/10 text-red-300'
              : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
          }`}
          role="status"
        >
          {notice.tone === 'success' ? (
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          ) : notice.tone === 'error' ? (
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          ) : (
            <Info size={16} className="mt-0.5 shrink-0" />
          )}
          <span className="flex-1">{notice.text}</span>
          <button onClick={() => setNotice(null)} className="text-xs opacity-70 hover:opacity-100">Dismiss</button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Simulation control */}
        <div className="lg:col-span-2 card">
          <h2 className="section-title mb-4 flex items-center gap-2">
            <Wifi size={16} className="text-cyan-400" />
            Simulation &amp; Data Source
          </h2>
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-lg bg-[var(--bg-tertiary)]/50 border border-[var(--border-primary)]">
              <div className="min-w-0">
                <div className="font-semibold text-white">Data Source Mode</div>
                <div className="text-xs text-slate-500">Where live sensor telemetry originates</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant={simMode === 'simulated' ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => chooseMode('simulated')}
                >
                  Simulated
                </Button>
                <Button
                  variant={simMode === 'mqtt' ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => chooseMode('mqtt')}
                >
                  MQTT / ESP32
                </Button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-lg bg-[var(--bg-tertiary)]/50 border border-[var(--border-primary)]">
              <div className="min-w-0">
                <div className="font-semibold text-white">Live Simulation</div>
                <div className="text-xs text-slate-500">Background sensor generation + ML pipeline</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`badge ${simRunning ? 'badge-success' : 'badge-neutral'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${simRunning ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`} />
                  {simRunning ? 'Running' : 'Stopped'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="primary"
                onClick={handleStart}
                disabled={simRunning}
                loading={busy === 'start'}
                icon={<Play size={16} />}
              >
                Start Simulation
              </Button>
              <Button
                variant="danger"
                onClick={handleStop}
                disabled={!simRunning}
                loading={busy === 'stop'}
                icon={<Square size={14} />}
              >
                Stop Simulation
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
                <div className="text-slate-500">Interval</div>
                <div className="font-mono font-semibold text-slate-200">
                  {settings?.simulation_interval_seconds ?? '—'}s
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
                <div className="text-slate-500">Stream</div>
                <div className={`font-semibold ${connected ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {connected ? 'Connected' : 'Offline'}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
                <div className="text-slate-500">Scenario</div>
                <div className="font-semibold text-slate-200 capitalize truncate">
                  {activeScenario ? activeScenario.replace(/_/g, ' ') : 'Normal'}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
                <div className="text-slate-500">Version</div>
                <div className="font-mono font-semibold text-slate-200 truncate">{settings?.version ?? '—'}</div>
              </div>
            </div>

            {showMqttInfo && (
              <div className="rounded-lg border border-cyan-500/25 bg-cyan-500/5 p-4 text-xs text-slate-300">
                <div className="font-semibold text-cyan-400 mb-1 flex items-center gap-1">
                  <Server size={14} /> MQTT / ESP32 integration
                </div>
                Set <code className="text-cyan-300">MQTT_BROKER_HOST</code>,{' '}
                <code className="text-cyan-300">MQTT_BROKER_PORT</code>, and{' '}
                <code className="text-cyan-300">SIMULATION_MODE=mqtt</code> in{' '}
                <code className="text-cyan-300">backend/.env</code>, then restart the backend. The ingestion path is
                already architected for real device telemetry; this demo continues to use clearly labeled simulated data.
              </div>
            )}
          </div>
        </div>

        {/* Model status */}
        <div className="card">
          <h2 className="section-title mb-4 flex items-center gap-2">
            <Cpu size={16} className="text-blue-400" />
            ML Model Status
          </h2>
          {settings ? (
            <div className="space-y-3">
              {models.map((m) => (
                <div key={m.name} className="p-3 rounded-lg bg-[var(--bg-tertiary)]/50 border border-[var(--border-primary)]">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm text-slate-200 truncate">{m.name}</span>
                    <span className={`text-[10px] font-bold ${settings.models_ready ? 'text-emerald-400' : 'text-amber-400'} shrink-0`}>
                      {settings.models_ready ? 'READY' : 'NOT LOADED'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mb-2">{m.purpose}</div>
                  <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                    <div className={`h-full ${settings.models_ready ? m.tone : 'bg-slate-600'}`} style={{ width: settings.models_ready ? '100%' : '25%' }} />
                  </div>
                </div>
              ))}
              <Button
                variant="outline"
                className="w-full mt-2"
                disabled={retraining}
                loading={retraining}
                icon={<Database size={16} />}
                onClick={handleRetrain}
              >
                {retraining ? 'Retraining models…' : 'Retrain All Models'}
              </Button>
              <p className="text-[11px] text-slate-500">
                Retraining trains on the latest synthetic dataset and hot-reloads all models. This may take a few minutes.
              </p>
            </div>
          ) : (
            <div className="empty-state py-8">
              <Cpu size={32} className="empty-state-icon" />
              <p className="empty-state-title">Loading Model Status</p>
              <p className="empty-state-desc">Fetching ML model status from the backend…</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="section-title mb-4 flex items-center gap-2">
            <Activity size={16} className="text-cyan-400" /> Platform Configuration
          </h2>
          <dl className="space-y-3 text-sm">
            <ConfigRow label="Application" value="IntelliMaint AI" mono />
            <ConfigRow label="Version" value={settings?.version ?? 'v1.0.0'} mono />
            <ConfigRow label="Database" value="SQLite · intellimaint.db" mono />
            <ConfigRow label="Backend API" value="http://localhost:8001" mono />
            <ConfigRow label="Frontend" value="http://localhost:5173" mono />
          </dl>
        </div>

        <div className="card">
          <h2 className="section-title mb-4 flex items-center gap-2">
            <Info size={16} className="text-cyan-400" /> Transparency Notes
          </h2>
          <ul className="space-y-3 text-sm text-slate-300">
            <li className="flex gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
              Sensor readings in this demo are <span className="text-white font-medium">simulated</span> and labeled with a data source on every prediction.
            </li>
            <li className="flex gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
              Failure probability and RUL are <span className="text-white font-medium">model outputs</span> from Random Forest and LSTM models.
            </li>
            <li className="flex gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
              Maintenance prioritization and parts demand use <span className="text-white font-medium">rule-based logic</span> on top of model outputs.
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}

function ConfigRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/5 pb-2 last:border-0 last:pb-0">
      <dt className="text-slate-400 shrink-0">{label}</dt>
      <dd className={`text-slate-200 text-right truncate ${mono ? 'font-mono text-xs' : ''}`}>{value}</dd>
    </div>
  )
}
