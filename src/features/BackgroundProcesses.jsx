import Icon from '../Icon'
import IconButton from '../components/IconButton'

const habits = [
  { id: 'water', title: 'Drink water', icon: 'water', color: 'blue' },
  { id: 'walk', title: 'Take a short walk', icon: 'walk', color: 'green' },
]

export default function BackgroundProcesses({ checks, onToggle }) {
  return (
    <section id="processes" className="glass processes-panel" aria-labelledby="processes-title">
      <div className="heading-with-icon">
        <span className="tile neutral"><Icon name="layers" size={20} /></span>
        <div><h2 id="processes-title">Background Processes</h2><p>{checks.length} of {habits.length} done today</p></div>
      </div>
      <div className="process-progress" role="progressbar" aria-label="Daily habits completed"
        aria-valuenow={checks.length} aria-valuemin={0} aria-valuemax={habits.length}>
        <span style={{ width: `${checks.length / habits.length * 100}%` }} />
      </div>
      <ul className="process-list">
        {habits.map((habit) => {
          const done = checks.includes(habit.id)
          return (
            <li key={habit.id}>
              <span className={`habit-icon ${habit.color}`}><Icon name={habit.icon} size={18} /></span>
              <span>{habit.title}</span>
              <IconButton className="task-check" icon={done ? 'check' : undefined} size={14}
                label={`Mark ${habit.title.toLowerCase()} ${done ? 'incomplete' : 'complete'}`}
                aria-pressed={done} onClick={() => onToggle(habit.id)} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
