import { useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter } from 'recharts'
import { moodTrend, sleepCorrelation } from '../utils/analytics'
import { useTheme } from '../context/ThemeContext'
import { chartPalette } from '../utils/theme'

const colors = ['bg-rose-200', 'bg-orange-200', 'bg-yellow-200', 'bg-emerald-200', 'bg-emerald-400']

export default function Analytics({ daily, sleeps, start, end }) {
  const palette = chartPalette(useTheme().theme)
  const [grouping, setGrouping] = useState('daily')
  const [month, setMonth] = useState(end.slice(0, 7))
  const monthly = grouping === 'monthly' || (Date.parse(end) - Date.parse(start)) / 86400000 > 366
  const trend = moodTrend(daily, start, end, monthly)
  const { pairs, coefficient } = sleepCorrelation(daily, sleeps)
  const [year, monthNumber] = month.split('-').map(Number)
  const firstDay = new Date(`${month}-01T12:00:00Z`).getUTCDay()
  const dayCount = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const dayMap = new Map(daily.map(day => [day.date, day]))

  return <div className="space-y-8 min-w-0">
    <section className="space-y-3 min-w-0">
      <h3>Mood trend chart</h3>
      <label className="max-w-xs">Chart grouping<select value={grouping} onChange={event => setGrouping(event.target.value)}><option value="daily">Daily averages</option><option value="monthly">Monthly averages</option></select></label>
      <p>Monthly averages weight each mood entry equally. Ranges longer than 366 days automatically use months. Gaps mean no entries.</p>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={trend} accessibilityLayer margin={{ right: 20, bottom: 20 }}>
          <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" /><XAxis dataKey="date" minTickGap={35} tick={{ fill: palette.text }} stroke={palette.grid} /><YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: palette.text }} stroke={palette.grid} /><Tooltip contentStyle={palette.tooltip} formatter={value => [Number(value).toFixed(2), 'Average mood']} />
          <Line dataKey="average" name="Average mood" stroke="#4338ca" strokeWidth={2} connectNulls={false} />
        </LineChart>
      </ResponsiveContainer>
      {!daily.length && <p>No mood data to chart in this range.</p>}
    </section>
    <section className="space-y-3">
      <h3>Mood calendar heatmap</h3>
      <label className="max-w-xs">Calendar month<input type="month" value={month} min={start.slice(0, 7)} max={end.slice(0, 7)} onChange={event => { if (event.target.value) setMonth(event.target.value) }} /></label>
      <p>Each colored day shows its average mood. Only dates in the selected statistics range are included. A dash means no entries; gray dates are outside the range.</p>
      <div className="grid grid-cols-7 gap-1 max-w-xl" aria-label="Mood calendar">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <div key={day} className="text-center text-xs font-semibold">{day}</div>)}
        {Array.from({ length: firstDay }, (_, index) => <div key={`blank-${index}`} />)}
        {Array.from({ length: dayCount }, (_, index) => {
          const date = `${month}-${String(index + 1).padStart(2, '0')}`
          const day = dayMap.get(date)
          const outside = date < start || date > end
          const description = outside ? 'Outside selected range' : day ? `Average mood ${day.average.toFixed(2)} from ${day.count} entries` : 'No entries'
          return <div key={date} tabIndex={0} title={`${date}: ${description}`} aria-label={`${date}: ${description}`} className={`rounded p-1 sm:p-2 text-center text-xs sm:text-sm ${outside ? 'bg-gray-100 text-gray-500' : day ? colors[Math.round(day.average) - 1] : 'border border-gray-300'}`}>
            <span className="block font-semibold">{index + 1}</span><span>{day && !outside ? day.average.toFixed(1) : '—'}</span>
          </div>
        })}
      </div>
      <div className="flex flex-wrap gap-2 text-xs" aria-label="Mood color legend">{colors.map((color, index) => <span className={`${color} rounded px-2 py-1`} key={color}>{index + 1} / 5</span>)}</div>
    </section>
    <section className="space-y-3 min-w-0">
      <h3>Sleep and mood relationship</h3>
      <p>Pairs each night's hours with the average mood on its wake-up date. {pairs.length} matched days in this range. Each day has equal weight.</p>
      {coefficient === null ? <p>Correlation needs at least 3 matched days and variation in both sleep and mood.</p> : <p className="font-semibold">Pearson correlation: {coefficient.toFixed(2)} ({coefficient > 0 ? 'positive' : coefficient < 0 ? 'negative' : 'no linear'} relationship).</p>}
      <p>The coefficient ranges from −1 to +1; values near zero indicate little linear association. This describes your recorded data, not causation or a medical conclusion.</p>
      {pairs.length > 0 && <>
        <ResponsiveContainer width="100%" height={280}>
          <ScatterChart accessibilityLayer margin={{ bottom: 25, right: 20 }}><CartesianGrid stroke={palette.grid} strokeDasharray="3 3" /><XAxis type="number" dataKey="hours" name="Hours slept" unit=" h" domain={[0, 'auto']} tick={{ fill: palette.text }} stroke={palette.grid} /><YAxis type="number" dataKey="mood" name="Average mood" domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: palette.text }} stroke={palette.grid} /><Tooltip contentStyle={palette.tooltip} cursor={{ strokeDasharray: '3 3' }} /><Scatter name="Matched days" data={pairs} fill="#4338ca" /></ScatterChart>
        </ResponsiveContainer>
        <details><summary className="cursor-pointer">View matched days</summary><div className="overflow-x-auto"><table className="w-full text-left"><thead><tr><th scope="col">Wake-up date</th><th scope="col">Sleep hours</th><th scope="col">Average mood</th></tr></thead><tbody>{pairs.map(pair => <tr key={pair.date}><th scope="row">{pair.date}</th><td>{pair.hours}</td><td>{pair.mood.toFixed(2)}</td></tr>)}</tbody></table></div></details>
      </>}
    </section>
  </div>
}
