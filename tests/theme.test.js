import test from 'node:test'
import assert from 'node:assert/strict'
import { preferredTheme } from '../src/utils/theme.js'

test('saved appearance wins and anything else follows the system', () => {
  assert.equal(preferredTheme('dark', false), 'dark')
  assert.equal(preferredTheme('light', true), 'light')
  assert.equal(preferredTheme(null, true), 'dark')
  assert.equal(preferredTheme(undefined, false), 'light')
  assert.equal(preferredTheme('blue', true), 'dark')
})
