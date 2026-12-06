export type Machine = {
  id: number
  machine_id: string
  name: string
  machine_type: string
  location?: string
  status: string
  criticality: string
  operating_hours: number
  last_maintenance?: string
  is_active: boolean
  latest_reading?: any
  latest_prediction?: any
}

export type Reading = {
  id: number
  machine_id: string
  timestamp: string
  temperature: number
  vibration: number
  sound: number
  rpm: number
  pressure: number
  current: number
  operating_hours: number
  source: string
}

export type Prediction = {
  id: number
  machine_id: string
  failure_probability: number
  failure_category?: string
  risk_level: string
  health_score: number
  rul_hours?: number
  confidence?: number
  model_version?: string
  data_source?: string
  computed_at: string
}

export type Alert = {
  id: number
  machine_id: string
  timestamp: string
  severity: string
  alert_type: string
  message: string
  possible_cause?: string
  recommended_action?: string
  acknowledged: boolean
  resolved: boolean
}

export type WorkOrder = {
  id: number
  wo_id: string
  machine_id: string
  title: string
  activity?: string
  priority: string
  scheduled_date?: string
  technician_id?: string
  spare_parts?: string
  estimated_cost: number
  estimated_downtime: number
  status: string
  created_at: string
  completed_at?: string
}

export type Technician = {
  id: number
  technician_id: string
  name: string
  skill?: string
  availability: boolean
  current_load: number
  max_load: number
}

export type SparePart = {
  id: number
  part_id: string
  name: string
  compatible_machines?: string
  stock_qty: number
  unit_cost: number
  reorder_threshold: number
}

export type TwinComponent = {
  id: string
  label: string
  type: string
  temperature: number
  vibration: number
  health: number
  wear: number
  condition: string
  color: string
  fault: boolean
}

export type TwinState = {
  machine_id: string
  machine_name: string
  overall_health: number
  components: TwinComponent[]
  data_source: string
}

export type CopilotMessage = {
  id: number
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  dataSource?: string
}
