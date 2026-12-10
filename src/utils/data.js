export const emptyData = { moodEntries: [], sleepEntries: [], waterEntries: [], exerciseEntries: [], waterGoal: 2000 }

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function validateData(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.moodEntries)) throw new Error('Expected a moodEntries array.')
  const result = { ...emptyData }
  for (const kind of ['mood', 'sleep', 'water', 'exercise']) {
    const key = `${kind}Entries`
    const entries = input[key] === undefined && kind !== 'mood' ? [] : input[key]
    if (!Array.isArray(entries) || entries.length > 10000) throw new Error(`${key}: expected at most 10,000 entries.`)
    const ids = new Set()
    result[key] = entries.map(entry => {
      if (!entry || !((typeof entry.id === 'string' && entry.id.length > 0 && entry.id.length <= 100) || (Number.isSafeInteger(entry.id) && entry.id >= 0)) || ids.has(String(entry.id))) throw new Error(`${key}: invalid or duplicate ID.`)
      ids.add(String(entry.id))
      const output = { id: entry.id }
      if (kind === 'mood') {
        if (typeof entry.timestamp !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(entry.timestamp) || !Number.isFinite(Date.parse(entry.timestamp)) || Date.parse(entry.timestamp) > Date.now()) throw new Error('Mood timestamp must be valid and not in the future.')
        const date = new Date(entry.timestamp)
        const calendarDate = entry.timestamp.slice(0, 10)
        if (new Date(`${calendarDate}T12:00:00Z`).toISOString().slice(0, 10) !== calendarDate) throw new Error('Mood timestamp contains an invalid calendar date.')
        Object.assign(output, { timestamp: date.toISOString(), date: date.toLocaleDateString('en-US'), time: date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) })
        if (!Number.isInteger(entry.mood) || entry.mood < 1 || entry.mood > 5) throw new Error('Mood must be an integer from 1 to 5.')
        const note = entry.note === undefined ? '' : entry.note
        if (typeof note !== 'string' || note.length > 2000) throw new Error('Journal notes must be at most 2,000 characters.')
        Object.assign(output, { mood: entry.mood, note })
      } else {
        if (typeof entry.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || !Number.isFinite(Date.parse(`${entry.date}T12:00:00Z`)) || new Date(`${entry.date}T12:00:00Z`).toISOString().slice(0, 10) !== entry.date || entry.date > localDate()) throw new Error('Choose a valid date that is not in the future.')
        output.date = entry.date
        const fields = kind === 'sleep' ? [['hours', 0.25, 24], ['quality', 1, 5]] : kind === 'water' ? [['amount', 1, 5000]] : [['minutes', 1, 1440]]
        for (const [field, min, max] of fields) {
          if (typeof entry[field] !== 'number' || !Number.isFinite(entry[field]) || entry[field] < min || entry[field] > max || (field !== 'hours' && !Number.isInteger(entry[field]))) throw new Error(`${field} must be ${min}–${max}${field === 'hours' ? '' : ' (whole numbers)'}.`)
          output[field] = entry[field]
        }
        if (kind === 'exercise') {
          if (typeof entry.activity !== 'string' || !entry.activity.trim() || entry.activity.trim().length > 80) throw new Error('Activity must be 1–80 characters.')
          output.activity = entry.activity.trim()
        }
      }
      return output
    })
  }
  if (new Set(result.sleepEntries.map(entry => entry.date)).size !== result.sleepEntries.length) throw new Error('Only one sleep entry per wake-up date is allowed.')
  const goal = input.waterGoal === undefined ? 2000 : input.waterGoal
  if (!Number.isInteger(goal) || goal < 250 || goal > 10000) throw new Error('Water goal must be 250–10,000 mL.')
  result.waterGoal = goal
  return result
}

export function moodStreak(entries, today = new Date()) {
  const dates = new Set(entries.map(entry => localDate(new Date(entry.timestamp))))
  const cursor = new Date(today)
  if (!dates.has(localDate(cursor))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (dates.has(localDate(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}
