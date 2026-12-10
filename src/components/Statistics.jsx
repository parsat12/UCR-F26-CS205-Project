import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { localDate, moodStreak } from '../utils/data'
import Analytics from './Analytics'

export default function Statistics() {
  const { moodEntries, sleepEntries, waterEntries, exerciseEntries } = useHealthData()
  const [end, setEnd] = useState(localDate())
  const [start, setStart] = useState(() => {
    const date = new Date()
    date.setDate(date.getDate() - 29)
    return localDate(date)
  })
  const valid = start && end && start <= end && end <= localDate()
  const moods = moodEntries.filter(entry => {
    const date = localDate(new Date(entry.timestamp))
    return date >= start && date <= end
  })
  const sleeps = sleepEntries.filter(entry => entry.date >= start && entry.date <= end)
  const water = waterEntries.filter(entry => entry.date >= start && entry.date <= end)
  const exercise = exerciseEntries.filter(entry => entry.date >= start && entry.date <= end)
  const days = [...new Set(moods.map(entry => localDate(new Date(entry.timestamp))))].sort()
  const daily = days.map(date => {
    const entries = moods.filter(entry => localDate(new Date(entry.timestamp)) === date)
    return { date, count: entries.length, average: entries.reduce((sum, entry) => sum + entry.mood, 0) / entries.length }
  })
  const best = [...daily].sort((a, b) => b.average - a.average)[0]
  const worst = [...daily].sort((a, b) => a.average - b.average)[0]
  const stats = [
    ['Average mood', moods.length ? `${(moods.reduce((sum, entry) => sum + entry.mood, 0) / moods.length).toFixed(2)} / 5` : 'No entries'],
    ['Average sleep', sleeps.length ? `${(sleeps.reduce((sum, entry) => sum + entry.hours, 0) / sleeps.length).toFixed(2)} hours` : 'No entries'],
    ['Water logged', `${water.reduce((sum, entry) => sum + entry.amount, 0).toLocaleString()} mL`],
    ['Exercise logged', `${exercise.reduce((sum, entry) => sum + entry.minutes, 0).toLocaleString()} minutes`],
  ]

  return <section className="panel space-y-6">
    <h2>Statistics</h2>
    <div className="flex flex-wrap gap-4">
      {['This month', 'This year'].map(label => <button key={label} onClick={() => {
        const today = localDate()
        setStart(label === 'This month' ? `${today.slice(0, 7)}-01` : `${today.slice(0, 4)}-01-01`)
        setEnd(today)
      }}>{label}</button>)}
      <label>Start date<input type="date" value={start} max={end} onChange={event => setStart(event.target.value)} /></label>
      <label>End date<input type="date" value={end} min={start} max={localDate()} onChange={event => setEnd(event.target.value)} /></label>
    </div>
    {!valid ? <p role="alert" className="error">Choose a start date on or before the end date, with neither in the future.</p> : <>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{stats.map(([label, value]) => <div className="rounded-lg bg-indigo-50 p-4" key={label}><h3>{label}</h3><p className="text-xl font-semibold mt-2">{value}</p></div>)}</div>
      <p>{moods.length} mood entries on {days.length} days; {sleeps.length} nights logged. Averages include recorded entries only; missing days are not zero.</p>
      {best && <p>Highest daily average: {best.date} ({best.average.toFixed(2)}/5). Lowest: {worst.date} ({worst.average.toFixed(2)}/5). Ties show the earliest date.</p>}
      <Analytics key={`${start}-${end}`} daily={daily} sleeps={sleeps} start={start} end={end} />
      <h3>Daily mood trend</h3>
      {daily.length ? <div className="overflow-x-auto"><table className="w-full text-left"><caption className="text-left mb-3">Daily averages for the selected range</caption><thead><tr><th scope="col">Date</th><th scope="col">Entries</th><th scope="col">Average mood</th></tr></thead><tbody>{daily.map(day => <tr key={day.date}><th scope="row">{day.date}</th><td>{day.count}</td><td><div className="flex items-center gap-3"><meter min="1" max="5" value={day.average} aria-label={`Average mood on ${day.date}`} />{day.average.toFixed(2)} / 5</div></td></tr>)}</tbody></table></div> : <p>No mood entries in this range.</p>}
    </>}
    <div className="border-t pt-4"><h3>Current mood logging streak: {moodStreak(moodEntries)} days</h3><p>Consecutive local calendar days ending today or yesterday, independent of the selected range. Multiple entries count as one day.</p></div>
  </section>
}
