import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'

export default function FileManager() {
  const { user, exportData, importData, clearData, setupFileHandle, loadFromFile, fileHandle, fileStatus } = useHealthData()
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function run(action, success) {
    setError('')
    setMessage('')
    try {
      const result = await action()
      if (result !== false) setMessage(success)
    } catch (err) { setError(err.message) }
  }

  function replace() {
    if (!window.confirm('Replace all tracker data and your water goal with this backup? Export first to keep your current data.')) return
    run(async () => { await importData(text); setText('') }, 'Backup imported successfully.')
  }

  return <section className="panel space-y-5">
    <h2>Data Management</h2>
    <p>{user ? 'All trackers and your water goal are saved to your account on this server.' : 'All trackers and your water goal are saved in this browser.'} Export a backup to keep another copy.</p>
    {user && <button onClick={() => {
      if (!window.confirm('Replace this account’s data with the guest logs from this browser? Export an account backup first.')) return
      run(async () => {
        const guest = localStorage.getItem('healthTrackingData')
        if (!guest) throw new Error('No guest data found in this browser.')
        await importData(guest)
      }, 'Guest data copied to your account. The original guest copy is unchanged.')
    }}>Copy guest data into account</button>}
    <button className="primary" onClick={() => {
      const url = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'health-tracking-data.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }}>Export to JSON File</button>
    <div className="space-y-3">
      <h3>Import a backup</h3>
      <p>Import replaces all entries. Original mood-only backups are supported; missing trackers start empty.</p>
      <label>Choose JSON file (maximum 5 MB)<input type="file" accept=".json,application/json" onChange={event => {
        const file = event.target.files[0]
        if (!file) return
        run(async () => {
          if (file.size > 5 * 1024 * 1024) throw new Error('File is too large. Maximum size is 5 MB.')
          setText(await file.text())
        }, 'File ready. Review and select Import Data.')
        event.target.value = ''
      }} /></label>
      <label>JSON backup<textarea rows="8" value={text} maxLength={5 * 1024 * 1024} onChange={event => setText(event.target.value)} /></label>
      <button className="primary" disabled={!text.trim()} onClick={replace}>Import Data</button>
    </div>
    {'showSaveFilePicker' in window && <div className="space-y-3">
      <h3>Optional file auto-save</h3>
      <p>Select a file for this session. Reconnect after refreshing or changing accounts. Your {user ? 'account' : 'browser storage'} remains the primary copy.</p>
      <p role="status">{fileHandle ? `File: ${fileHandle.name} — ${fileStatus}` : 'No auto-save file connected.'}</p>
      {fileStatus === 'error' && <p role="alert">File backup failed. Your {user ? 'account' : 'browser'} copy is saved; export a backup or reconnect the file.</p>}
      <button onClick={() => run(setupFileHandle, 'File auto-save connected.')}>Set Up File Now</button>
      <button onClick={() => {
        if (window.confirm('Replace all current data from a file? Export a backup first.')) run(loadFromFile, 'File imported.')
      }}>Load from File</button>
    </div>}
    <div className="border-t pt-4"><button className="danger" onClick={() => {
      if (window.confirm('Clear all mood, sleep, water and exercise entries and reset your goal? This cannot be undone.')) run(clearData, 'All data cleared.')
    }}>Clear All Data</button></div>
    {error && <p role="alert" className="error">{error}</p>}
    <p role="status">{message}</p>
  </section>
}
