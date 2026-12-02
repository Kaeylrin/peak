import Icon from '../Icon'
import IconButton from '../components/IconButton'

export default function TaskQueue({ tasks, count, throttle, showAll, onShowAll, onAdd, onToggle, onEdit }) {
  return (
    <section id="queue" className="glass queue-panel" aria-labelledby="queue-title">
      <div className="panel-heading queue-heading">
        <div className="heading-with-icon">
          <span className="tile neutral"><Icon name="queue" size={20} /></span>
          <div>
            <h2 id="queue-title">Queue</h2>
            <p>{throttle && !showAll ? 'Throttle mode' : `${count} open tasks`}</p>
          </div>
        </div>
        <div className="queue-controls">
          {throttle && <IconButton icon="filter" label="Show full queue" aria-pressed={showAll} onClick={onShowAll} />}
          <IconButton icon="plus" label="Add task" className="primary-button" onClick={onAdd} />
        </div>
      </div>
      {tasks.length === 0
        ? <div className="empty-queue">{throttle && !showAll ? 'No light tasks available.' : 'Add a task to get started.'}</div>
        : <ul className="task-list">
          {tasks.map((task) => (
            <li className={`task-row ${task.done ? 'is-done' : ''}`} key={task.id}>
              <IconButton className="task-check" icon={task.done ? 'check' : undefined} size={14}
                label={task.done ? `Reopen ${task.title}` : `Complete ${task.title}`}
                aria-pressed={Boolean(task.done)} onClick={() => onToggle(task.id)} />
              <span className="task-icon"><Icon name={task.icon} size={17} /></span>
              <div className="task-name"><strong>{task.title}</strong>{task.group && <small>{task.group}</small>}</div>
              <span className={`load ${task.load.toLowerCase()}`}><i />{task.load}</span>
              <span className="task-time">{task.minutes} min</span>
              <IconButton className="edit-task" icon="edit" label={`Edit ${task.title}`} size={16}
                onClick={() => onEdit(task.id)} />
            </li>
          ))}
        </ul>}
    </section>
  )
}
