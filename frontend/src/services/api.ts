import axios from 'axios'

const API = import.meta.env.VITE_API_BASE || ''

export const api = axios.create({
  baseURL: API,
  headers: { 'Content-Type': 'application/json' },
})

// Machines
export const fetchMachines = () => api.get('/api/v1/machines')
export const fetchMachine = (id: string) => api.get(`/api/v1/machines/${id}`)
export const updateMachine = (id: string, data: any) => api.patch(`/api/v1/machines/${id}`, data)

// Readings
export const fetchReadings = (machineId: string, hours = 24) =>
  api.get(`/api/v1/readings/history/${machineId}`, { params: { hours } })
export const fetchLatestReading = (machineId: string) =>
  api.get(`/api/v1/readings/latest/${machineId}`)

// Predictions
export const fetchPrediction = (machineId: string) =>
  api.get(`/api/v1/predictions/latest/${machineId}`)
export const fetchPredictionHistory = (machineId: string) =>
  api.get(`/api/v1/predictions/history/${machineId}`)
export const fetchPredictionsSummary = () => api.get('/api/v1/predictions/summary')
export const fetchDashboardStats = () => api.get('/api/v1/predictions/summary')

// RUL
export const fetchRUL = (machineId: string) => api.get(`/api/v1/rul/${machineId}`)
export const fetchRULSummary = () => api.get('/api/v1/rul/summary')

// Anomalies / Alerts
export const fetchAlerts = (unresolvedOnly = false) =>
  api.get('/api/v1/anomalies', { params: { unresolved_only: unresolvedOnly } })
export const acknowledgeAlert = (id: number) =>
  api.patch(`/api/v1/anomalies/${id}`, { acknowledged: true })
export const resolveAlert = (id: number) =>
  api.patch(`/api/v1/anomalies/${id}`, { resolved: true })

// Maintenance
export const fetchWorkOrders = () => api.get('/api/v1/maintenance/work-orders')
export const createWorkOrder = (data: any) => api.post('/api/v1/maintenance/work-orders', data)
export const updateWorkOrder = (woId: string, data: any) =>
  api.patch(`/api/v1/maintenance/work-orders/${woId}`, data)
export const fetchTechnicians = () => api.get('/api/v1/maintenance/technicians')
export const fetchRecommendations = () => api.get('/api/v1/maintenance/recommendations')

// Spares
export const fetchSpareParts = () => api.get('/api/v1/spares')
export const fetchLowStock = () => api.get('/api/v1/spares/low-stock')

// Digital Twin
export const fetchTwinComponents = (machineId?: string) =>
  api.get('/api/v1/digital-twin/components', { params: { machine_id: machineId } })
export const fetchTwinState = (machineId: string) =>
  api.get(`/api/v1/digital-twin/component-state/${machineId}`)
export const triggerScenario = (scenario: string, ticks = 30, machineId?: string) =>
  api.post('/api/v1/digital-twin/scenario', null, {
    params: { scenario, duration_ticks: ticks, machine_id: machineId },
  })
export const fetchScenarioStatus = () => api.get('/api/v1/digital-twin/scenario/status')

// XAI
export const fetchXAI = (machineId: string) =>
  api.get(`/api/v1/xai/explain/${machineId}`)

// Reports
export const exportCSV = (machineId: string, hours = 24) =>
  api.get(`/api/v1/reports/export/csv/${machineId}`, { params: { hours }, responseType: 'blob' })
export const exportAllCSV = (hours = 24) =>
  api.get('/api/v1/reports/export/csv/all', { params: { hours }, responseType: 'blob' })
export const exportPDF = (machineId: string) =>
  api.get(`/api/v1/reports/pdf/${machineId}`, { responseType: 'blob' })

// Copilot
export const copilotAsk = async (message: string, machineId?: string): Promise<string> => {
  const res = await api.post('/api/v1/copilot/chat', { message, machine_id: machineId })
  return res.data.reply ?? res.data.content ?? String(res.data)
}

// Settings
export const fetchSettings = () => api.get('/api/v1/settings')
export const startSimulation = () => api.post('/api/v1/settings/simulation/start')
export const stopSimulation = () => api.post('/api/v1/settings/simulation/stop')
export const retrainModels = () => api.post('/api/v1/settings/retrain')

// WebSocket re-exports
export { connectWS, disconnectWS } from './ws'

