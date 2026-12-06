import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Machine, Reading, Prediction, Alert, WorkOrder, TwinState, CopilotMessage } from './types'
import { createDemoSession, clearDemoSession, getDemoSession } from './auth'

const API = import.meta.env.VITE_API_BASE || ''
const initialSession = getDemoSession()

export interface AppState {
  // Data
  machines: Machine[]
  readings: Record<string, Reading[]>
  predictions: Record<string, Prediction[]>
  alerts: Alert[]
  workOrders: WorkOrder[]
  technicians: any[]
  spareParts: any[]
  twin: TwinState | null
  dashboardStats: any
  copilotMessages: CopilotMessage[]
  connected: boolean

  // UI
  sidebarOpen: boolean
  selectedMachine: string | null
  activeScenario: string | null

  // Demo authentication (client-side only; any account is accepted)
  authed: boolean
  userEmail: string
  userName: string
  loginDemo: (email: string) => void
  logoutDemo: () => void

  // Actions
  setMachines: (m: Machine[]) => void
  setReadings: (machineId: string, r: Reading[]) => void
  setPredictions: (machineId: string, p: Prediction[]) => void
  setAlerts: (a: Alert[]) => void
  addAlert: (a: Alert) => void
  setWorkOrders: (w: WorkOrder[]) => void
  setTechnicians: (t: any[]) => void
  setSpareParts: (s: any[]) => void
  setTwin: (t: TwinState) => void
  setDashboardStats: (s: any) => void
  addCopilotMessage: (m: CopilotMessage) => void
  setCopilotMessages: (m: CopilotMessage[]) => void
  setConnected: (c: boolean) => void
  setSidebarOpen: (o: boolean) => void
  setSelectedMachine: (m: string | null) => void
  setActiveScenario: (s: string | null) => void

  // Async
  fetchMachines: () => Promise<void>
  fetchDashboardStats: () => Promise<void>
  fetchAlerts: () => Promise<void>
  fetchWorkOrders: () => Promise<void>
  fetchTechnicians: () => Promise<void>
  fetchSpareParts: () => Promise<void>
  fetchTwin: (machineId: string) => Promise<void>
  acknowledgeAlert: (id: number) => Promise<void>
  resolveAlert: (id: number) => Promise<void>
  createWorkOrder: (wo: any) => Promise<void>
  updateWorkOrderStatus: (woId: string, status: string) => Promise<void>
  triggerScenario: (scenario: string) => Promise<void>
  copilotAsk: (message: string, machineId?: string) => Promise<string>
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      machines: [],
      readings: {},
      predictions: {},
      alerts: [],
      workOrders: [],
      technicians: [],
      spareParts: [],
      twin: null,
      dashboardStats: null,
      copilotMessages: [],
      connected: false,
      sidebarOpen: false,
      selectedMachine: null,
      activeScenario: null,

      authed: Boolean(initialSession),
      userEmail: initialSession?.email ?? '',
      userName: initialSession?.name ?? '',

      loginDemo: (email) => {
        const session = createDemoSession(email)
        set({ authed: true, userEmail: session.email, userName: session.name })
      },

      logoutDemo: () => {
        clearDemoSession()
        set({ authed: false, userEmail: '', userName: '' })
      },

      setMachines: (m) => set({ machines: m }),
      setReadings: (machineId, r) => set((s) => ({ readings: { ...s.readings, [machineId]: r } })),
      setPredictions: (machineId, p) => set((s) => ({ predictions: { ...s.predictions, [machineId]: p } })),
      setAlerts: (a) => set({ alerts: a }),
      addAlert: (a) => set((s) => ({ alerts: [a, ...s.alerts] })),
      setWorkOrders: (w) => set({ workOrders: w }),
      setTechnicians: (t) => set({ technicians: t }),
      setSpareParts: (s) => set({ spareParts: s }),
      setTwin: (t) => set({ twin: t }),
      setDashboardStats: (s) => set({ dashboardStats: s }),
      addCopilotMessage: (m) => set((s) => ({ copilotMessages: [...s.copilotMessages, m] })),
      setCopilotMessages: (m) => set({ copilotMessages: m }),
      setConnected: (c) => set({ connected: c }),
      setSidebarOpen: (o) => set({ sidebarOpen: o }),
      setSelectedMachine: (m) => set({ selectedMachine: m }),
      setActiveScenario: (s) => set({ activeScenario: s }),

      fetchMachines: async () => {
        const res = await fetch(`${API}/api/v1/machines`)
        const data = await res.json()
        set({ machines: data })
      },

      fetchDashboardStats: async () => {
        const [predRes, alertRes] = await Promise.all([
          fetch(`${API}/api/v1/predictions/summary`),
          fetch(`${API}/api/v1/anomalies?unresolved_only=true`),
        ])
        const pred = await predRes.json()
        const alerts = await alertRes.json()
        const machines = get().machines
        const healthy = machines.filter((m: any) => m.status === 'normal').length
        const attention = machines.filter((m: any) => m.status === 'warning').length
        const critical = machines.filter((m: any) => m.status === 'critical').length
        set({
          dashboardStats: {
            totalMachines: machines.length,
            healthy,
            attention,
            critical,
            averageHealth: pred.average_health ?? 0,
            availability: Math.round(((machines.length - critical) / Math.max(machines.length, 1)) * 100),
            predictedFailures: pred.predicted_failures ?? 0,
            unresolvedAlerts: alerts.length,
          },
        })
      },

      fetchAlerts: async () => {
        const res = await fetch(`${API}/api/v1/anomalies`)
        const data = await res.json()
        set({ alerts: data })
      },

      fetchWorkOrders: async () => {
        const res = await fetch(`${API}/api/v1/maintenance/work-orders`)
        const data = await res.json()
        set({ workOrders: data })
      },

      fetchTechnicians: async () => {
        const res = await fetch(`${API}/api/v1/maintenance/technicians`)
        const data = await res.json()
        set({ technicians: data })
      },

      fetchSpareParts: async () => {
        const res = await fetch(`${API}/api/v1/spares`)
        const data = await res.json()
        set({ spareParts: data })
      },

      fetchTwin: async (machineId) => {
        const res = await fetch(`${API}/api/v1/digital-twin/component-state/${machineId}`)
        const data = await res.json()
        set({ twin: data })
      },

      acknowledgeAlert: async (id) => {
        await fetch(`${API}/api/v1/anomalies/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ acknowledged: true }),
        })
        get().fetchAlerts()
      },

      resolveAlert: async (id) => {
        await fetch(`${API}/api/v1/anomalies/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resolved: true }),
        })
        get().fetchAlerts()
      },

      createWorkOrder: async (wo) => {
        const payload = { ...wo }
        if (!payload.scheduled_date) delete payload.scheduled_date
        if (payload.scheduled_date && payload.scheduled_date.length === 10) {
          payload.scheduled_date = `${payload.scheduled_date}T08:00:00`
        }
        await fetch(`${API}/api/v1/maintenance/work-orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        get().fetchWorkOrders()
      },

      updateWorkOrderStatus: async (woId, status) => {
        await fetch(`${API}/api/v1/maintenance/work-orders/${woId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        })
        get().fetchWorkOrders()
      },

      triggerScenario: async (scenario) => {
        const params = new URLSearchParams({ scenario, duration_ticks: '30' })
        const res = await fetch(`${API}/api/v1/digital-twin/scenario?${params.toString()}`, { method: 'POST' })
        const data = await res.json()
        set({ activeScenario: scenario === 'normal' ? null : scenario })
        return data
      },

      copilotAsk: async (message, machineId) => {
        const res = await fetch(`${API}/api/v1/copilot/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message, machine_id: machineId }),
        })
        const data = await res.json()
        return data.reply
      },
    }),
    {
      name: 'intellimaint-storage',
      partialize: (s) => ({ selectedMachine: s.selectedMachine, activeScenario: s.activeScenario }),
    },
  ),
)
