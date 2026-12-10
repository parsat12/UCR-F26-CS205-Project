import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { localDate } from '../utils/data'

export default function WellnessTrackers() {
  const data = useHealthData()
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const today = localDate()
  const water = data.waterEntries.filter(entry => entry.date === today).reduce((sum, entry) => sum + entry.amount, 0)

  async function submit(event, kind) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    for (const key of ['hours', 'quality', 'amount', 'minutes']) if (key in values) values[key] = Number(values[key])
    setError('')
    try {
      await data.saveEntry(kind, { ...values, id: editing?.kind === kind ? editing.id : crypto.randomUUID() })
      setEditing(null)
      form.reset()
      setMessage(`${kind[0].toUpperCase() + kind.slice(1)} entry saved.`)
    } catch (err) { setError(err.message) }
  }

  return <div className="space-y-6">
    <section className="panel space-y-3">
      <h2>Today's water goal</h2>
      <p className="text-2xl font-semibold">{water.toLocaleString()} / {data.waterGoal.toLocaleString()} mL</p>
      <progress aria-label="Daily water goal progress" value={Math.min(water, data.waterGoal)} max={data.waterGoal} className="w-full" />
      <p>{water >= data.waterGoal ? 'Goal reached for today.' : `${data.waterGoal - water} mL left toward your goal.`}</p>
      <form className="flex flex-wrap gap-3 items-end" onSubmit={async event => {
        event.preventDefault()
        setError('')
        try { await data.setWaterGoal(Number(new FormData(event.currentTarget).get('goal'))); setMessage('Water goal saved.') }
        catch (err) { setError(err.message) }
      }}>
        <label>Daily goal (mL)<input key={data.waterGoal} name="goal" type="number" min="250" max="10000" step="1" defaultValue={data.waterGoal} required /></label>
        <button>Save goal</button>
      </form>
      <p className="text-sm">Choose your own target. This is a personal tracking goal, not medical advice.</p>
    </section>
    {error && <p role="alert" className="error">{error}</p>}
    <p role="status">{message}</p>
    <div className="grid lg:grid-cols-3 gap-6">
      {['sleep', 'water', 'exercise'].map(kind => {
        const entry = editing?.kind === kind ? editing : null
        const entries = [...data[`${kind}Entries`]].sort((a, b) => b.date.localeCompare(a.date))
        return <section className="panel space-y-4 min-w-0" key={kind}>
          <h2>{kind[0].toUpperCase() + kind.slice(1)} tracker</h2>
          <form key={entry?.id || 'new'} className="space-y-3" onSubmit={event => submit(event, kind)}>
            <label>{kind === 'sleep' ? 'Wake-up date' : 'Date'}<input name="date" type="date" max={today} defaultValue={entry?.date || today} required /></label>
            {kind === 'sleep' && <>
              <label>Hours slept<input name="hours" type="number" min="0.25" max="24" step="0.25" defaultValue={entry?.hours || ''} required /></label>
              <label>Sleep quality<select name="quality" defaultValue={entry?.quality || '3'}>{['Very poor', 'Poor', 'Fair', 'Good', 'Excellent'].map((label, index) => <option key={label} value={index + 1}>{index + 1} — {label}</option>)}</select></label>
              <p className="text-sm">One entry per wake-up date. Edit an existing night to correct it.</p>
            </>}
            {kind === 'water' && <label>Water amount (mL)<input name="amount" type="number" min="1" max="5000" step="1" defaultValue={entry?.amount || '250'} required /></label>}
            {kind === 'exercise' && <>
              <label>Activity<input name="activity" maxLength="80" defaultValue={entry?.activity || ''} placeholder="e.g. Walking" required /></label>
              <label>Duration (minutes)<input name="minutes" type="number" min="1" max="1440" step="1" defaultValue={entry?.minutes || ''} required /></label>
            </>}
            <button className="primary">{entry ? 'Update' : 'Save'} {kind}</button>
            {entry && <button type="button" onClick={() => setEditing(null)}>Cancel edit</button>}
          </form>
          <h3>History</h3>
          {entries.length === 0 && <p>No {kind} entries yet.</p>}
          <ul className="space-y-3 max-h-96 overflow-y-auto">
            {entries.map(item => <li key={item.id} className="rounded-lg bg-slate-50 p-3 space-y-2">
              <p className="font-medium">{item.date}</p>
              <p className="break-words">{kind === 'sleep' ? `${item.hours} hours · Quality ${item.quality}/5` : kind === 'water' ? `${item.amount} mL` : `${item.activity} · ${item.minutes} minutes`}</p>
              <div className="flex gap-2"><button aria-label={`Edit ${kind} ${item.date}`} onClick={async () => { setEditing({ ...item, kind }); setError('') }}>Edit</button>
                <button className="danger" aria-label={`Delete ${kind} ${item.date}`} onClick={async () => {
                  if (!window.confirm(`Delete this ${kind} entry?`)) return
                  try { await data.deleteEntry(kind, item.id); if (editing?.id === item.id) setEditing(null); setMessage(`${kind} entry deleted.`) }
                  catch (err) { setError(err.message) }
                }}>Delete</button></div>
            </li>)}
          </ul>
        </section>
      })}
    </div>
  </div>
}
