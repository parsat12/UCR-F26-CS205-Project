import { createContext, useContext, useState, useRef } from 'react'
import { loadData, saveData } from '../utils/storage'
import { emptyData, validateData } from '../utils/data'
import { createFile, openFile, writeFile, readFile } from '../utils/fileOperations'

const HealthDataContext = createContext()

export function HealthDataProvider({ children }) {
  const [initial] = useState(() => {
    try { return { data: loadData(), error: '' } }
    catch { return { data: { ...emptyData }, error: 'Stored data could not be read. It has not been overwritten. Recover your stored data before saving new entries.' } }
  })
  const [data, setData] = useState(initial.data)
  const current = useRef(initial.data)
  const [storageError, setStorageError] = useState(initial.error)
  const [fileHandle, setFileHandle] = useState(null)
  const [fileStatus, setFileStatus] = useState('none')
  const queue = useRef(Promise.resolve())

  function commit(next) {
    saveData(next)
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

  function saveEntry(kind, entry) {
    const key = `${kind}Entries`
    commit(validateData({ ...current.current, [key]: [...current.current[key].filter(item => item.id !== entry.id), entry] }))
  }

  function deleteEntry(kind, id) {
    const key = `${kind}Entries`
    commit({ ...current.current, [key]: current.current[key].filter(entry => entry.id !== id) })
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
    commit(validateData(await readFile(handle)))
    return true
  }

  return <HealthDataContext.Provider value={{
    ...data, storageError, fileHandle, fileStatus, setupFileHandle, loadFromFile,
    saveEntry, deleteEntry,
    addMoodEntry: entry => saveEntry('mood', entry),
    deleteMoodEntry: id => deleteEntry('mood', id),
    setWaterGoal: waterGoal => commit(validateData({ ...current.current, waterGoal })),
    exportData: () => JSON.stringify(current.current, null, 2),
    importData: text => commit(validateData(JSON.parse(text))),
    clearData: () => commit({ ...emptyData }),
  }}>{children}</HealthDataContext.Provider>
}

export function useHealthData() {
  return useContext(HealthDataContext)
}
