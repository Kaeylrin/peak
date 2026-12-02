import { useEffect, useLayoutEffect, useState } from 'react'
import Icon, { BrandImage } from './Icon'
import { updateBranding } from './branding.js'
import IconButton from './components/IconButton'
import BackgroundProcesses from './features/BackgroundProcesses'
import BackupDialog from './features/BackupDialog'
import ClockSpeed from './features/ClockSpeed'
import FocusPanel from './features/FocusPanel'
import TaskEditor from './features/TaskEditor'
import TaskQueue from './features/TaskQueue'
import { WorkspaceDocument, WorkspaceFooter } from './features/WorkspacePages'
import { releaseLabel } from './release-content.js'
import { endSession, matchingTasks, settleSession, toggleSession } from './workspace/model'
import { updateWorkspace, useStorageFailure, useWorkspace } from './workspace/store'
import './index.css'
import './App.css'

const themes = [
  { name: 'Light', icon: 'sun' },
  { name: 'Dark', icon: 'moon' },
  { name: 'System', icon: 'monitor' },
]
const sections = [
  { id: 'overview', title: 'Overview', icon: 'dashboard' },
  { id: 'queue', title: 'Queue', icon: 'queue' },
  { id: 'overclock', title: 'Overclock', icon: 'clock' },
  { id: 'processes', title: 'Background Processes', icon: 'layers' },
]
const readHash = () => window.location.hash.slice(1) || 'overview'

function readTheme() {
  try {
    const saved = JSON.parse(localStorage.getItem('peak-theme'))
    return themes.find(({ name }) => name === saved)?.name ?? 'System'
  } catch {
    return 'System'
  }
}

function App({ onReady }) {
  const [theme, setTheme] = useState(readTheme)
  const [hash, setHash] = useState(readHash)
  const [showAll, setShowAll] = useState(false)
  const [editor, setEditor] = useState(null)
  const [backupOpen, setBackupOpen] = useState(false)
  const [now, setNow] = useState(Date.now)
  const workspace = useWorkspace()
  const storageFailed = useStorageFailure()
  const { tasks, energy, session, needsCheckIn } = workspace

  useLayoutEffect(() => {
    const device = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      document.documentElement.dataset.theme = theme === 'System'
        ? (device.matches ? 'dark' : 'light')
        : theme.toLowerCase()
      updateBranding(document.documentElement.dataset.theme)
    }
    applyTheme()
    if (theme === 'System') {
      device.addEventListener('change', applyTheme)
      return () => device.removeEventListener('change', applyTheme)
    }
  }, [theme])

  useLayoutEffect(onReady, [onReady])

  useEffect(() => {
    const syncHash = () => setHash(readHash())
    window.addEventListener('hashchange', syncHash)
    return () => window.removeEventListener('hashchange', syncHash)
  }, [])

  const page = hash === `changelog-${releaseLabel}` ? 'changelog'
    : ['changelog', 'privacy', 'terms'].includes(hash) ? hash : null

  useEffect(() => {
    document.title = `Peak | ${page ? page[0].toUpperCase() + page.slice(1) : 'Overview'}`
    const destination = document.getElementById(hash)
    if (destination && hash !== 'overview') destination.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [hash, page])

  const endsAt = session?.endsAt
  useEffect(() => {
    const tick = () => {
      const timestamp = Date.now()
      setNow(timestamp)
      if (endsAt && timestamp >= endsAt) updateWorkspace((current) => settleSession(current, timestamp))
    }
    const timer = window.setInterval(tick, endsAt ? 250 : 30_000)
    const initial = window.requestAnimationFrame(tick)
    window.addEventListener('focus', tick)
    return () => {
      window.clearInterval(timer)
      window.cancelAnimationFrame(initial)
      window.removeEventListener('focus', tick)
    }
  }, [endsAt])

  const today = new Date(now)
  const date = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(today)
  const dayKey = [today.getFullYear(), today.getMonth() + 1, today.getDate()].join('-')
  const matches = matchingTasks(tasks, energy)
  const throttle = energy !== null && energy <= 2
  const queue = throttle && !showAll ? matches.slice(0, 3) : tasks
  const focusTask = session?.kind === 'focus'
    ? tasks.find((task) => task.id === session.taskId)
    : needsCheckIn ? null : matches[0]
  const editing = tasks.find((task) => task.id === editor?.id)

  function chooseTheme(name) {
    setTheme(name)
    try {
      localStorage.setItem('peak-theme', JSON.stringify(name))
    } catch {
      // Theme selection still works for the current visit.
    }
  }

  function checkIn(level) {
    const timestamp = Date.now()
    updateWorkspace((current) => {
      const settled = settleSession(current, timestamp)
      return { ...settled, energy: level, needsCheckIn: false, energyLog: [...settled.energyLog, { level, at: timestamp }] }
    })
  }

  function toggleTimer() {
    const timestamp = Date.now()
    setNow(timestamp)
    updateWorkspace((current) => toggleSession(current, timestamp))
  }

  function updateTask(id, update) {
    updateWorkspace((current) => {
      if (!current.tasks.some((task) => task.id === id)) return current
      return { ...current, tasks: current.tasks.map((task) => task.id === id ? update(task) : task) }
    })
  }

  function saveTask(task) {
    if (editor.id) {
      updateTask(task.id, (current) => ({ ...current, title: task.title, group: task.group,
        load: task.load, minutes: task.minutes, note: task.note }))
    } else {
      updateWorkspace((current) => ({ ...current, tasks: [...current.tasks, task] }))
    }
    setEditor(null)
  }

  function deleteTask(id) {
    updateWorkspace((current) => current.session?.taskId === id ? current
      : { ...current, tasks: current.tasks.filter((task) => task.id !== id) })
    setEditor(null)
  }

  function toggleHabit(id) {
    const today = new Date()
    const key = [today.getFullYear(), today.getMonth() + 1, today.getDate()].join('-')
    setNow(today.getTime())
    updateWorkspace((current) => {
      const completed = current.checks[key] ?? []
      return {
        ...current,
        checks: {
          ...current.checks,
          [key]: completed.includes(id) ? completed.filter((item) => item !== id) : [...completed, id],
        },
      }
    })
  }

  return (
    <div className="workspace">
      <aside className="rail glass" aria-label="Workspace sidebar">
        <a className="brand-mark" href="#overview" aria-label="Peak home" title="Peak home">
          <BrandImage kind="icon" size={27} />
        </a>
        <nav aria-label="Workspace">
          {sections.map((section) => (
            <a key={section.id} className="icon-button nav-button" href={`#${section.id}`}
              title={section.title} aria-label={section.title}
              aria-current={hash === section.id ? 'location' : undefined}>
              <Icon name={section.icon} />
            </a>
          ))}
        </nav>
        <div className="rail-end" title="Guest workspace" role="img" aria-label="Guest workspace">
          <Icon name="shield" size={18} />
        </div>
      </aside>

      <main id="overview" className="main">
        <header className="topbar">
          <BrandImage kind="logo" size={30} alt="Peak" />
          <div className="topbar-actions">
            <div className="date"><Icon name="calendar" size={16} /><time dateTime={dayKey.split('-').map((part) => part.padStart(2, '0')).join('-')}>{date}</time></div>
            <div role="group" aria-label="Appearance" className="theme-switch glass">
              {themes.map(({ name, icon }) => (
                <IconButton key={name} label={`${name} theme`} icon={icon} size={16}
                  aria-pressed={theme === name} onClick={() => chooseTheme(name)} />
              ))}
            </div>
          </div>
        </header>

        {storageFailed && <p role="status" className="storage-message glass">This browser couldn’t save your changes. Export a backup before leaving.</p>}

        {page ? <WorkspaceDocument page={page} /> : (
          <>
            <div className="page-intro">
              <h1>Overview</h1>
              <p>Match your work to the energy you have.</p>
            </div>
            <div className="dashboard-grid">
              <ClockSpeed energy={energy} needsCheckIn={needsCheckIn} onCheckIn={checkIn} />
              <FocusPanel session={session} task={focusTask} now={now} onToggle={toggleTimer}
                onEnd={() => updateWorkspace((current) => endSession(current, Date.now()))}
                onNoteChange={(note) => updateTask(focusTask.id, (task) => ({ ...task, note }))} />
              <TaskQueue tasks={queue} count={tasks.filter((task) => !task.done).length}
                throttle={throttle} showAll={showAll} onShowAll={() => setShowAll(!showAll)}
                onAdd={() => setEditor({})} onEdit={(id) => setEditor({ id })}
                onToggle={(id) => updateTask(id, (task) => ({ ...task, done: !task.done }))} />
              <BackgroundProcesses checks={workspace.checks[dayKey] ?? []} onToggle={toggleHabit} />
            </div>
          </>
        )}

        <WorkspaceFooter onBackup={() => setBackupOpen(true)} />
      </main>

      {editor && (!editor.id || editing) && (
        <TaskEditor task={editing} isActive={session?.taskId === editing?.id && Boolean(editing)}
          onSave={saveTask} onDelete={deleteTask} onClose={() => setEditor(null)} />
      )}
      {backupOpen && <BackupDialog workspace={workspace} onClose={() => setBackupOpen(false)}
        onRestore={(backup) => {
          updateWorkspace(() => settleSession(backup, Date.now()))
          setBackupOpen(false)
        }} />}
    </div>
  )
}

export default App
