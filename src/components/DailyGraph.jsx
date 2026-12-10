import { useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { getTodayFormatted } from '../utils/helpers'

export default function DailyGraph() {
  const { moodEntries } = useHealthData()
  const todayStr = getTodayFormatted()
  const dailyData = useMemo(() => moodEntries
    .filter(entry => entry.date === todayStr)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .map(entry => ({ time: entry.time, mood: entry.mood })), [moodEntries, todayStr])

  return <section className="panel min-w-0">
    <h2>Today's Mood</h2>
    <p className="text-sm text-gray-600 my-4">{todayStr}</p>
    {!dailyData.length && <p>No moods logged for today yet.</p>}
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={dailyData} accessibilityLayer>
        <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="time" /><YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} /><Tooltip />
        <Line type="monotone" dataKey="mood" stroke="#6366f1" strokeWidth={2} name="Mood (1–5)" />
      </LineChart>
    </ResponsiveContainer>
    <p className="text-sm">Individual values and journal notes are available in History.</p>
  </section>
}
