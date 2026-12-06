import { BrowserRouter, Routes, Route, useNavigate, Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useStore } from './store'
import {
  fetchMachines,
  fetchDashboardStats,
  fetchAlerts,
  fetchWorkOrders,
  fetchTechnicians,
  fetchSpareParts,
  connectWS,
  disconnectWS,
} from './services/api'
import Sidebar from './components/Sidebar'
import TopNav from './components/TopNav'
import Loader from './components/Loader'
import { FlaskConical } from 'lucide-react'

// Pages
import Login from './pages/Login'
import DataMethods from './pages/DataMethods'
import OverviewDashboard from './pages/OverviewDashboard'
import LiveMonitoring from './pages/LiveMonitoring'
import MachineManagement from './pages/MachineManagement'
import DigitalTwin from './pages/DigitalTwin'
import AIPredictions from './pages/AIPredictions'
import RemainingUsefulLife from './pages/RemainingUsefulLife'
import AnomalyDetection from './pages/AnomalyDetection'
import ExplainableAI from './pages/ExplainableAI'
import MaintenancePlanner from './pages/MaintenancePlanner'
import SpareParts from './pages/SpareParts'
import AICopilot from './pages/AICopilot'
import AnalyticsReports from './pages/AnalyticsReports'
import SystemSettings from './pages/SystemSettings'

const routes: { path: string; Component: React.ElementType }[] = [
  { path: '/', Component: OverviewDashboard },
  { path: '/dashboard', Component: OverviewDashboard },
  { path: '/live-monitoring', Component: LiveMonitoring },
  { path: '/machine-management', Component: MachineManagement },
  { path: '/digital-twin', Component: DigitalTwin },
  { path: '/ai-predictions', Component: AIPredictions },
  { path: '/remaining-useful-life', Component: RemainingUsefulLife },
  { path: '/anomaly-detection', Component: AnomalyDetection },
  { path: '/explainable-ai', Component: ExplainableAI },
  { path: '/maintenance-planner', Component: MaintenancePlanner },
  { path: '/spare-parts', Component: SpareParts },
  { path: '/ai-copilot', Component: AICopilot },
  { path: '/analytics-reports', Component: AnalyticsReports },
  { path: '/system-settings', Component: SystemSettings },
  { path: '/data-methods', Component: DataMethods },
]

export default function App() {
  const {
    authed,
    fetchMachines: fm,
    fetchDashboardStats: fds,
    fetchAlerts: fa,
    fetchWorkOrders: fwo,
    fetchTechnicians: ft,
    fetchSpareParts: fsp,
    setConnected,
  } = useStore()

  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!authed) {
      setLoaded(false)
      return
    }

    let mounted = true
    const init = async () => {
      setLoaded(false)
      try {
        await fm()
        await fds()
        await fa()
        await fwo()
        await ft()
        await fsp()
      } catch (e) {
        console.warn('Initial data load failed (backend may not be running):', e)
      }
      if (mounted) setLoaded(true)
      setConnected(true)
    }
    init()
    return () => { mounted = false }
  }, [authed])

  useEffect(() => {
    if (!authed) return
    const ws = connectWS((msg: any) => {
      if (msg.type === 'reading') {
        const mid = msg.machine_id
        const r = {
          id: Date.now(),
          machine_id: mid,
          timestamp: msg.timestamp,
          temperature: msg.reading.temperature,
          vibration: msg.reading.vibration,
          sound: msg.reading.sound,
          rpm: msg.reading.rpm,
          pressure: msg.reading.pressure,
          current: msg.reading.current,
          operating_hours: msg.reading.operating_hours,
          source: msg.reading.source,
        }
        useStore.setState((s) => {
          const cur = s.readings[mid] || []
          const next = [...cur, r].slice(-200)
          return { readings: { ...s.readings, [mid]: next } }
        })
        // update latest prediction + machine status
        useStore.setState((s) => {
          const m = s.machines.find((x) => x.machine_id === mid)
          if (m) {
            m.status = msg.prediction.risk_level
          }
          const p = {
            machine_id: mid,
            failure_probability: msg.prediction.failure_probability,
            risk_level: msg.prediction.risk_level,
            health_score: msg.prediction.health_score,
            rul_hours: msg.prediction.rul_hours,
            confidence: msg.prediction.confidence,
            data_source: msg.prediction.data_source,
            computed_at: msg.timestamp,
          }
          const curP = s.predictions[mid] || []
          return {
            predictions: { ...s.predictions, [mid]: [p, ...curP].slice(-50) },
          }
        })
      }
      if (msg.type === 'alert') {
        useStore.getState().addAlert({
          id: msg.alert.id,
          machine_id: msg.alert.machine_id,
          timestamp: msg.alert.timestamp,
          severity: msg.alert.severity,
          alert_type: msg.alert.severity,
          message: msg.alert.message,
          possible_cause: '',
          recommended_action: '',
          acknowledged: false,
          resolved: false,
        })
      }
    })
    return () => disconnectWS()
  }, [authed])

  return (
    <BrowserRouter>
      {!authed ? (
        <Login />
      ) : !loaded ? (
        <Loader />
      ) : (
        <div className="min-h-screen bg-navy text-slate-200">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-cyan-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
          >
            Skip to main content
          </a>
          <Sidebar />
          <div className="min-w-0 transition-all duration-300 lg:pl-64">
            <TopNav />
            <DemoNotice />
            <main id="main-content" className="min-w-0 p-4 md:p-6 lg:p-8">
              <Routes>
                {routes.map((r) => (
                  <Route key={r.path} path={r.path} element={<r.Component />} />
                ))}
                <Route path="*" element={<NavigateTo path="/" />} />
              </Routes>
            </main>
          </div>
        </div>
      )}
    </BrowserRouter>
  )
}

function DemoNotice() {
  return (
    <div className="border-b border-amber-500/20 bg-amber-500/[0.05] px-4 py-2 md:px-6">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-amber-200/80">
        <FlaskConical size={13} className="shrink-0 text-amber-400" />
        <span className="font-semibold text-amber-300">Demo environment</span>
        <span className="text-amber-200/50">·</span>
        <span>Simulated sensor data; model predictions are trained on synthetic history.</span>
        <Link to="/data-methods" className="font-semibold text-cyan-300 underline-offset-2 hover:underline">
          What the numbers mean
        </Link>
      </div>
    </div>
  )
}

function NavigateTo({ path }: { path: string }) {
  const navigate = useNavigate()
  useEffect(() => navigate(path), [navigate, path])
  return null
}
