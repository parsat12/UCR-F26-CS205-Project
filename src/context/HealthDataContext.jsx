import { createContext, useContext, useState, useRef, useEffect } from 'react'
import { request } from '../utils/api'
import { loadData, saveData } from '../utils/storage'
import { emptyData, validateData } from '../utils/data'
import { createFile, openFile, writeFile, readFile } from '../utils/fileOperations'

const HealthDataContext = createContext()

export function HealthDataProvider({ children, user }) {
  const [initial] = useState(() => {
    try { return { data: user ? { ...emptyData } : loadData(), error: '' } }
    catch { return { data: { ...emptyData }, error: 'Stored data could not be read. It has not been overwritten. Recover your stored data before saving new entries.' } }
  })
  const [data, setData] = useState(initial.data)
  const current = useRef(initial.data)
  const [storageError, setStorageError] = useState(initial.error)
  const [fileHandle, setFileHandle] = useState(null)
  const [fileStatus, setFileStatus] = useState('none')
  const queue = useRef(Promise.resolve())
  const mutations = useRef(Promise.resolve())
  const version = useRef(0)
  const [loaded, setLoaded] = useState(!user)

  useEffect(() => {
    if (!user) return
    let active = true
    request('/api/data').then(result => {
      if (!active) return
      if (result.userId !== user.id) throw new Error('The signed-in account changed in another tab. Reload to continue.')
      const loadedData = validateData(result.data)
      current.current = loadedData
      version.current = result.version
      setData(loadedData)
      setLoaded(true)
    }).catch(error => { if (active) setStorageError(error.message) })
    return () => { active = false }
  }, [user])

  async function commit(next) {
    if (user) {
      const result = await request('/api/data', { method: 'PUT', body: JSON.stringify({ data: next, version: version.current, userId: user.id }) })
      version.current = result.version
    } else saveData(next)
    current.current = next
    setData(next)
    setStorageError('')
    if (fileHandle) {
      setFileStatus('saving')
      queue.current = queue.current.then(async () => {
        const saved = await writeFile(fileHandle, next)
        setFileStatus(saved ? 'saved' : 'error')
      })
    }
  }

  function change(update) {
    const pending = mutations.current.then(() => commit(update(current.current)))
    mutations.current = pending.catch(() => {})
    return pending
  }

  function saveEntry(kind, entry) {
    const key = `${kind}Entries`
    return change(data => validateData({ ...data, [key]: [...data[key].filter(item => item.id !== entry.id), entry] }))
  }

  function deleteEntry(kind, id) {
    const key = `${kind}Entries`
    return change(data => ({ ...data, [key]: data[key].filter(entry => entry.id !== id) }))
  }

  async function setupFileHandle() {
    const handle = await createFile()
    if (!handle) return false
    await queue.current
    const saved = await writeFile(handle, current.current)
    setFileStatus(saved ? 'saved' : 'error')
    if (saved) setFileHandle(handle)
    return saved
  }

  async function loadFromFile() {
    const handle = await openFile()
    if (!handle) return false
    const imported = validateData(await readFile(handle))
    await change(() => imported)
    return true
  }

  if (!loaded) return <div className="panel m-4">{storageError ? <><p role="alert" className="error">{storageError}</p><button onClick={() => window.location.reload()}>Retry loading account</button></> : <p role="status">Loading your account data…</p>}</div>

  return <HealthDataContext.Provider value={{
    ...data, user, storageError, fileHandle, fileStatus, setupFileHandle, loadFromFile,
    saveEntry, deleteEntry,
    addMoodEntry: entry => saveEntry('mood', entry),
    deleteMoodEntry: id => deleteEntry('mood', id),
    setWaterGoal: waterGoal => change(data => validateData({ ...data, waterGoal })),
    exportData: () => JSON.stringify(current.current, null, 2),
    importData: text => change(() => validateData(JSON.parse(text))),
    clearData: () => change(() => ({ ...emptyData })),
  }}>{children}</HealthDataContext.Provider>
}

export function useHealthData() {
  return useContext(HealthDataContext)
}
