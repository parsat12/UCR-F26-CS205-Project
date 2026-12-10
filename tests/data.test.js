import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyData, validateData, moodStreak, localDate } from '../src/utils/data.js'

const mood = { id: 1, mood: 4, timestamp: '2024-01-15T12:00:00.000Z', date: 'untrusted', time: 'untrusted' }

test('legacy backup migrates and derives display dates from timestamps', () => {
  const data = validateData({ moodEntries: [mood] })
  assert.equal(data.moodEntries[0].date, new Date(mood.timestamp).toLocaleDateString('en-US'))
  assert.equal(data.moodEntries[0].note, '')
  assert.deepEqual(data.sleepEntries, [])
  assert.equal(data.waterGoal, 2000)
})

test('all trackers and notes survive a JSON round trip', () => {
  const data = validateData({
    moodEntries: [{ ...mood, note: '<script>alert(1)</script>\nA note' }],
    sleepEntries: [{ id: 's', date: '2024-01-15', hours: 7.5, quality: 4 }],
    waterEntries: [{ id: 'w', date: '2024-01-15', amount: 250 }],
    exerciseEntries: [{ id: 'e', date: '2024-01-15', activity: ' Walking ', minutes: 30 }], waterGoal: 2500,
  })
  assert.deepEqual(validateData(JSON.parse(JSON.stringify(data))), data)
  assert.equal(data.exerciseEntries[0].activity, 'Walking')
})

test('rejects bad mood values, timestamps, notes, IDs and oversized arrays', () => {
  for (const change of [{ mood: 0 }, { mood: 6 }, { mood: '4' }, { mood: 2.5 }, { timestamp: 'bad' }, { timestamp: '2999-01-01T00:00:00Z' }, { note: {} }, { note: 'x'.repeat(2001) }, { id: null }]) {
    assert.throws(() => validateData({ moodEntries: [{ ...mood, ...change }] }))
  }
  assert.throws(() => validateData({ moodEntries: [mood, mood] }))
  assert.throws(() => validateData({ moodEntries: Array(10001).fill(mood) }))
  assert.throws(() => validateData(null))
  assert.throws(() => validateData({}))
  assert.throws(() => validateData({ moodEntries: [{ ...mood, timestamp: '2024-02-30T12:00:00Z' }] }))
})

test('rejects invalid tracker boundaries without mutating input', () => {
  for (const entry of [{ id: 'w', date: '2024-02-30', amount: 250 }, { id: 'w', date: '2999-01-01', amount: 250 }, { id: 'w', date: '2024-01-01', amount: -1 }, { id: 'w', date: '2024-01-01', amount: 1.5 }]) {
    const input = { ...emptyData, waterEntries: [entry] }
    const before = JSON.stringify(input)
    assert.throws(() => validateData(input))
    assert.equal(JSON.stringify(input), before)
  }
  for (const goal of [0, 10001, '2000', 250.5]) assert.throws(() => validateData({ ...emptyData, waterGoal: goal }))
  assert.throws(() => validateData({ ...emptyData, exerciseEntries: [{ id: 1, date: '2024-01-01', activity: '   ', minutes: 30 }] }))
  const night = { id: 's', date: '2024-01-01', hours: 8, quality: 4 }
  assert.throws(() => validateData({ ...emptyData, sleepEntries: [night, { ...night, id: 's2' }] }))
  assert.throws(() => validateData({ ...emptyData, sleepEntries: [{ ...night, quality: 3.5 }] }))
})

test('streak uses unique local calendar days across month/year boundaries', () => {
  const entries = ['2024-12-30', '2024-12-31', '2025-01-01', '2025-01-01'].map(date => ({ timestamp: new Date(`${date}T12:00:00`).toISOString() }))
  assert.equal(moodStreak(entries, new Date('2025-01-01T18:00:00')), 3)
  assert.equal(moodStreak(entries, new Date('2025-01-02T18:00:00')), 3)
  assert.equal(moodStreak(entries, new Date('2025-01-03T18:00:00')), 0)
  assert.equal(moodStreak([], new Date()), 0)
  assert.equal(localDate(new Date('2025-01-01T23:59:00')), '2025-01-01')
})
