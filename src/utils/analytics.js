export function sleepCorrelation(daily, sleeps) {
  const moods = new Map(daily.map(day => [day.date, day.average]))
  const pairs = sleeps.filter(entry => moods.has(entry.date)).map(entry => ({ date: entry.date, hours: entry.hours, mood: moods.get(entry.date) }))
  if (pairs.length < 3) return { pairs, coefficient: null }
  const meanX = pairs.reduce((sum, pair) => sum + pair.hours, 0) / pairs.length
  const meanY = pairs.reduce((sum, pair) => sum + pair.mood, 0) / pairs.length
  let covariance = 0, varianceX = 0, varianceY = 0
  for (const pair of pairs) {
    covariance += (pair.hours - meanX) * (pair.mood - meanY)
    varianceX += (pair.hours - meanX) ** 2
    varianceY += (pair.mood - meanY) ** 2
  }
  return { pairs, coefficient: varianceX && varianceY ? Math.max(-1, Math.min(1, covariance / Math.sqrt(varianceX * varianceY))) : null }
}

export function moodTrend(daily, start, end, monthly) {
  const groups = new Map()
  for (const day of daily) {
    const key = monthly ? day.date.slice(0, 7) : day.date
    const group = groups.get(key) || { total: 0, count: 0 }
    group.total += day.average * day.count
    group.count += day.count
    groups.set(key, group)
  }
  const cursor = new Date(`${monthly ? start.slice(0, 7) + '-01' : start}T12:00:00Z`)
  const result = []
  while (cursor.toISOString().slice(0, 10) <= end) {
    const date = cursor.toISOString().slice(0, monthly ? 7 : 10)
    const group = groups.get(date)
    result.push({ date, average: group ? group.total / group.count : null })
    if (monthly) cursor.setUTCMonth(cursor.getUTCMonth() + 1)
    else cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return result
}
