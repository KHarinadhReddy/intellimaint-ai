import { Link } from 'react-router-dom'
import {
  Activity, ArrowRight, BrainCircuit, Database, FlaskConical, Gauge, Info,
  LineChart, ShieldAlert, Sparkles, Table2,
} from 'lucide-react'

const models = [
  {
    name: 'Remaining Useful Life (RUL)',
    method: 'LSTM sequence regressor (PyTorch)',
    input: 'Last 30 sensor readings per machine',
    output: 'Hours / days until predicted failure + confidence',
    note: 'RUL is a model estimate. It is not a guaranteed failure date and is trained on synthetic run-to-failure data.',
  },
  {
    name: 'Failure risk',
    method: 'Random Forest classifier (scikit-learn)',
    input: 'Current sensor snapshot + operating hours',
    output: 'Failure probability % and likely failure class',
    note: 'Classes: normal, bearing wear, misalignment, motor overheat. Probability reflects the synthetic training distribution.',
  },
  {
    name: 'Anomaly detection',
    method: 'Isolation Forest (scikit-learn)',
    input: 'Current sensor snapshot',
    output: 'Anomaly score, severity and alert message',
    note: 'Flags values outside the learned normal envelope; it does not identify the root cause by itself.',
  },
  {
    name: 'Explainable AI (XAI)',
    method: 'SHAP feature attribution',
    input: 'Model + current sensor features',
    output: 'Top contributing sensors with signed impact',
    note: 'Explains what pushed the model output up or down for this snapshot, not real-world causation.',
  },
  {
    name: 'Health score',
    method: 'Rule-based composite',
    input: 'RUL, failure probability and anomaly severity',
    output: '0–100 score and status band',
    note: 'A transparent demo formula, not a certified asset-health index.',
  },
]

const units = [
  ['Temperature', '°C', 'Bearing / motor temperature'],
  ['Vibration', 'mm/s', 'RMS vibration velocity'],
  ['Sound', 'dB', 'Acoustic level near the machine'],
  ['RPM', 'rev/min', 'Rotational speed'],
  ['Pressure', 'bar', 'Process / lubricant pressure'],
  ['Current', 'A', 'Motor current draw'],
  ['RUL', 'hours / days', 'Model estimate of remaining useful life'],
  ['Health score', '0–100', 'Rule-based composite indicator'],
  ['Failure probability', '%', 'Random Forest positive-class probability'],
]

export default function DataMethods() {
  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Data &amp; Methods</h1>
          <p className="page-subtitle">
            What the numbers mean, where they come from, and which parts are model predictions vs rules.
          </p>
        </div>
        <Link to="/dashboard" className="btn btn-outline btn-sm">
          Back to dashboard <ArrowRight size={14} />
        </Link>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4">
        <FlaskConical size={18} className="mt-0.5 shrink-0 text-amber-400" />
        <div className="min-w-0 text-sm leading-6 text-amber-100/85">
          <p className="font-semibold text-amber-200">Demo data — read this first</p>
          <p className="mt-1">
            Every sensor value in this application is <strong>simulated</strong>. Five virtual machines generate
            statistically realistic readings on a 3-second loop, including a seeded 30-day history. The ML models
            are genuinely trained and inferred, but they learn from synthetic data — so their outputs are
            demonstrative, not validated for real plant decisions. Values are internally consistent: the same
            snapshot feeds the dashboard, digital twin, predictions and alerts.
          </p>
        </div>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="card">
          <div className="flex items-center gap-2 text-cyan-400">
            <Database size={16} />
            <h2 className="text-sm font-semibold uppercase tracking-wider">Data source</h2>
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            5 machines · M-101 to M-105 · 6 sensor channels · 3-second simulation tick · 30 days of seeded
            history. The M-102 bearing-degradation scenario deliberately raises vibration and temperature.
          </p>
          <p className="mt-2 text-xs text-slate-500">Origin label: <span className="badge badge-warning">simulated</span></p>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 text-cyan-400">
            <BrainCircuit size={16} />
            <h2 className="text-sm font-semibold uppercase tracking-wider">Models</h2>
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            PyTorch LSTM (RUL), Random Forest (failure class), Isolation Forest (anomaly) and SHAP (explanation).
            Models retrain on demand from the simulator's synthetic dataset.
          </p>
          <p className="mt-2 text-xs text-slate-500">Outputs are labelled predictions, not measurements.</p>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 text-cyan-400">
            <Gauge size={16} />
            <h2 className="text-sm font-semibold uppercase tracking-wider">Rules</h2>
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            Health bands, alert severity, spare-part demand and maintenance priority combine model outputs with
            explicit thresholds. These are rule-based and reproducible, not additional ML models.
          </p>
          <p className="mt-2 text-xs text-slate-500">Thresholds are visible in the UI and source.</p>
        </div>
      </section>

      <section className="card">
        <div className="mb-4 flex items-center gap-2">
          <Table2 size={16} className="text-cyan-400" />
          <h2 className="section-title">How each value is produced</h2>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Value</th>
                <th>Method</th>
                <th>Input</th>
                <th>Output</th>
                <th>Important caveat</th>
              </tr>
            </thead>
            <tbody>
              {models.map((m) => (
                <tr key={m.name}>
                  <td className="font-medium text-slate-200">{m.name}</td>
                  <td className="text-slate-400">{m.method}</td>
                  <td className="text-slate-400">{m.input}</td>
                  <td className="text-slate-300">{m.output}</td>
                  <td className="max-w-xs text-xs leading-5 text-slate-500">{m.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <div className="mb-4 flex items-center gap-2">
            <Activity size={16} className="text-cyan-400" />
            <h2 className="section-title">Sensor units</h2>
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Signal</th>
                  <th>Unit</th>
                  <th>Meaning</th>
                </tr>
              </thead>
              <tbody>
                {units.map(([signal, unit, meaning]) => (
                  <tr key={signal}>
                    <td className="font-medium text-slate-200">{signal}</td>
                    <td className="text-cyan-300">{unit}</td>
                    <td className="text-slate-400">{meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles size={16} className="text-cyan-400" />
            <h2 className="section-title">What to try</h2>
          </div>
          <ol className="space-y-3 text-sm leading-6 text-slate-400">
            <li className="flex gap-2">
              <span className="badge badge-primary shrink-0">1</span>
              Open <Link to="/digital-twin" className="text-cyan-400 hover:text-cyan-300">Digital Twin</Link>,
              select <strong className="text-slate-200">M-102</strong> and run the bearing-degradation scenario.
            </li>
            <li className="flex gap-2">
              <span className="badge badge-primary shrink-0">2</span>
              Watch vibration and temperature rise, then open{' '}
              <Link to="/anomaly-detection" className="text-cyan-400 hover:text-cyan-300">Anomaly Detection</Link>{' '}
              for the Isolation Forest alert.
            </li>
            <li className="flex gap-2">
              <span className="badge badge-primary shrink-0">3</span>
              Review{' '}
              <Link to="/ai-predictions" className="text-cyan-400 hover:text-cyan-300">AI Predictions</Link> and{' '}
              <Link to="/explainable-ai" className="text-cyan-400 hover:text-cyan-300">Explainable AI</Link> for the
              failure class, RUL and SHAP drivers.
            </li>
            <li className="flex gap-2">
              <span className="badge badge-primary shrink-0">4</span>
              Create a work order in{' '}
              <Link to="/maintenance-planner" className="text-cyan-400 hover:text-cyan-300">Maintenance Planner</Link>{' '}
              and see the dashboard KPIs update.
            </li>
          </ol>
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/[0.04] p-3 text-xs leading-5 text-slate-400">
            <Info size={14} className="mt-0.5 shrink-0 text-cyan-400" />
            The demo login accepts any email and password. It is a presentation gate, not security — do not expose
            real data behind it.
          </div>
        </section>
      </div>

      <section className="card">
        <div className="mb-4 flex items-center gap-2">
          <ShieldAlert size={16} className="text-amber-400" />
          <h2 className="section-title">Accuracy &amp; limitations</h2>
        </div>
        <div className="grid gap-4 text-sm leading-6 text-slate-400 md:grid-cols-2">
          <p>
            <span className="font-semibold text-slate-200">Synthetic, not measured.</span> Sensor channels follow
            machine-specific baselines, noise and degradation profiles. They look plausible and are consistent
            across pages, but they are not readings from physical equipment.
          </p>
          <p>
            <span className="font-semibold text-slate-200">Models are real, training data is not.</span> The LSTM,
            Random Forest and Isolation Forest actually train and run, but on generated data. Reported confidence
            reflects that synthetic distribution, not field accuracy.
          </p>
          <p>
            <span className="font-semibold text-slate-200">Rules are explicit.</span> Health bands, alert severity
            and maintenance priority use visible thresholds. They can be inspected and changed in the source.
          </p>
          <p>
            <span className="font-semibold text-slate-200">No production guarantees.</span> This prototype has no
            real authentication, no certified safety logic and no validated failure library. Treat it as a
            demonstration of the workflow.
          </p>
        </div>
      </section>

      <div className="flex items-center gap-2 text-xs text-slate-500">
        <LineChart size={14} />
        Values refresh live over WebSocket while the simulation is running.
      </div>
    </div>
  )
}
