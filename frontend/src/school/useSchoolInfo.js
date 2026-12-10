import { useSyncExternalStore } from 'react'
import api from '../api/client'

// The school's name, logo and contact details, loaded once from GET /api/school-info
// and shared by the website and every portal. After the System Admin saves new
// information, setSchoolInfo() updates every page that shows it, without a reload.
let info = null
let loading = null
const listeners = new Set()

function emit() {
  listeners.forEach((listener) => listener())
}

export function setSchoolInfo(next) {
  info = next
  emit()
}

export function loadSchoolInfo() {
  if (!loading) {
    loading = api
      .get('/school-info')
      .then((response) => setSchoolInfo(response.data.data))
      .catch(() => {}) // keep the built-in defaults if the server cannot be reached
      .finally(() => {
        loading = null
      })
  }
  return loading
}

function subscribe(listener) {
  listeners.add(listener)
  if (!info) loadSchoolInfo()
  return () => listeners.delete(listener)
}

// Returns the school information, or null until it has loaded
export default function useSchoolInfo() {
  return useSyncExternalStore(subscribe, () => info)
}
