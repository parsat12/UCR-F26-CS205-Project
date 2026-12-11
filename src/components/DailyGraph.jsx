import { useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { useTheme } from '../context/ThemeContext'
import { getTodayFormatted } from '../utils/helpers'
import { chartPalette } from '../utils/theme'

export default function DailyGraph() {
  const { moodEntries } = useHealthData()
  const palette = chartPalette(useTheme().theme)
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
        <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" /><XAxis dataKey="time" tick={{ fill: palette.text }} stroke={palette.grid} /><YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: palette.text }} stroke={palette.grid} /><Tooltip contentStyle={palette.tooltip} />
        <Line type="monotone" dataKey="mood" stroke="#6366f1" strokeWidth={2} name="Mood (1–5)" />
      </LineChart>
    </ResponsiveContainer>
    <p className="text-sm">Individual values and journal notes are available in History.</p>
  </section>
}
