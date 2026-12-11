import { useState } from 'react'
import { HealthDataProvider, useHealthData } from './context/HealthDataContext'
import MoodTracker from './modules/MoodTracker'
import WellnessTrackers from './modules/WellnessTrackers'
import Statistics from './components/Statistics'
import DailyGraph from './components/DailyGraph'
import WeeklyGraph from './components/WeeklyGraph'
import HistoryView from './components/HistoryView'
import FileManager from './components/FileManager'
import AuthGate from './components/AuthGate'
import { ThemeProvider } from './context/ThemeContext'

function Workspace() {
  const [activeTab, setActiveTab] = useState('Dashboard')
  const { storageError, user } = useHealthData()
  return <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-950 dark:to-indigo-950">
    <a href="#main" className="sr-only focus:not-sr-only">Skip to main content</a>
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <header className="mb-8">
        <p className="uppercase tracking-widest text-indigo-700 text-sm font-semibold mb-2">Daily wellbeing</p>
        <h1 className="text-4xl font-bold text-gray-800 mb-2">Mood & Wellness</h1>
        <p className="text-gray-600">A simple place for your mood, rest, hydration and movement.</p>
      </header>
      {storageError && <p role="alert" className="error mb-4">{storageError}</p>}
      <nav aria-label="Main navigation" className="flex flex-wrap gap-2 mb-6">
        {['Dashboard', 'Wellness', 'Statistics', 'History', 'Data Management'].map(tab => <button key={tab} aria-current={activeTab === tab ? 'page' : undefined} className={activeTab === tab ? 'primary' : ''} onClick={() => setActiveTab(tab)}>{tab}</button>)}
      </nav>
      <main id="main">
        {activeTab === 'Dashboard' && <div className="grid grid-cols-1 lg:grid-cols-2 gap-6"><MoodTracker /><DailyGraph /><WeeklyGraph /></div>}
        {activeTab === 'Wellness' && <WellnessTrackers />}
        {activeTab === 'Statistics' && <Statistics />}
        {activeTab === 'History' && <HistoryView />}
        {activeTab === 'Data Management' && <FileManager />}
      </main>
      <footer className="mt-8 text-sm text-gray-600">{user ? 'Saved to your account on this server.' : 'Stored locally in this browser.'} Back up your data from Data Management.</footer>
    </div>
  </div>
}

export default function App() {
  return <ThemeProvider><AuthGate>{user => <HealthDataProvider key={user?.id || 'guest'} user={user}><Workspace /></HealthDataProvider>}</AuthGate></ThemeProvider>
}
