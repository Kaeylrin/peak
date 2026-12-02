import Icon from '../Icon'
import IconButton from '../components/IconButton'
import NoteEditor from './NoteEditor'
import { secondsLeft } from '../workspace/model'

export default function FocusPanel({ session, task, now, onToggle, onEnd, onNoteChange }) {
  const cooling = session?.kind === 'cooldown'
  const running = Boolean(session?.endsAt)
  const timeLeft = session ? secondsLeft(session, now) : (task?.minutes ?? 0) * 60
  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  const time = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  const action = running ? 'Pause session' : session?.paused
    ? (cooling ? 'Resume cooldown' : 'Resume focus')
    : (cooling ? 'Start cooldown' : 'Start focus')

  return (
    <section id="overclock" className="glass focus-panel" aria-labelledby="focus-title">
      <div className="panel-heading">
        <div className="heading-with-icon">
          <span className="tile green"><Icon name="clock" size={21} /></span>
          <h2 id="focus-title">{cooling ? 'Cooldown' : 'Overclock'}</h2>
        </div>
        <span className={`focus-status ${running ? 'running' : ''}`} role="status">
          {running ? 'Running' : session?.paused ? 'Paused' : task || cooling ? 'Ready' : 'Idle'}
        </span>
      </div>
      <div className="timer" role="timer" aria-label={`${minutes} minutes, ${seconds} seconds`}>{time}</div>
      <div className="focus-bottom">
        <div className="focus-task">
          <small>{cooling ? 'Break' : session ? 'Current task' : 'Suggested task'}</small>
          <p>{cooling ? 'Step away, stretch, or drink some water' : task?.title ?? 'No task matches your energy yet'}</p>
        </div>
        <div className="focus-controls">
          {session && <IconButton icon="stop" label={cooling ? 'Skip cooldown' : 'End session'} onClick={onEnd} />}
          <IconButton className="play-button" icon={running ? 'pause' : 'play'}
            label={action} disabled={!session && !task} onClick={onToggle} />
        </div>
      </div>
      {session?.kind === 'focus' && task && (
        <div className="focus-notes">
          <h3>Session notes</h3>
          <NoteEditor key={session.id} value={task.note ?? ''} label="Session notes" onChange={onNoteChange} autoPreview />
        </div>
      )}
    </section>
  )
}
