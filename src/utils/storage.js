import { emptyData, validateData } from './data'

export function loadData() {
  const stored = localStorage.getItem('healthTrackingData')
  return stored ? validateData(JSON.parse(stored)) : { ...emptyData }
}

export function saveData(data) {
  localStorage.setItem('healthTrackingData', JSON.stringify(data))
}
