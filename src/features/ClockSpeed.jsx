import Icon from '../Icon'

const energies = ['Depleted', 'Low', 'Steady', 'High', 'Peak']

export default function ClockSpeed({ energy, needsCheckIn, onCheckIn }) {
  return (
    <section className="glass energy-panel" aria-labelledby="energy-title">
      <div className="energy-copy">
        <span className="tile violet"><Icon name="bolt" size={21} /></span>
        <h2 id="energy-title">Clock Speed</h2>
        <p>{needsCheckIn ? 'Check in to match your next task.' : 'How much energy do you have right now?'}</p>
        <fieldset className="energy-scale">
          <legend className="sr-only">Energy level</legend>
          <div className="energy-options">
            {energies.map((label, index) => {
              const level = index + 1
              return (
                <label key={label} title={label}>
                  <input type="radio" name="energy" value={level} checked={energy === level}
                    onChange={() => onCheckIn(level)}
                    onClick={() => { if (energy === level && needsCheckIn) onCheckIn(level) }}
                    aria-label={`${level} of 5, ${label}`} />
                  <span>{level}</span>
                </label>
              )
            })}
          </div>
          <div className="scale-labels" aria-hidden="true"><span>Depleted</span><span>Peak</span></div>
        </fieldset>
      </div>
      <div className="energy-gauge" aria-hidden="true">
        <svg className="gauge-art" viewBox="0 0 240 234" fill="none">
          <circle className="gauge-orbit" cx="120" cy="117" r="106" strokeDasharray="2 5" />
          <circle className="gauge-inner" cx="120" cy="117" r="68" />
          {energies.map((label, index) => (
            <circle key={label} className={index < energy ? 'gauge-fill' : 'gauge-track'}
              cx="120" cy="117" r="87" pathLength="100" strokeDasharray="15 85"
              transform={`rotate(${-152 + index * 72} 120 117)`} />
          ))}
          <path className="gauge-inner" d="M120 4v14m0 198v14M7 117h14m198 0h14" />
        </svg>
        <div className="gauge-center">
          <Icon name="bolt" size={22} />
          <div>{energy ?? '–'}<span> / 5</span></div>
          <small>{energies[energy - 1] ?? 'Check in'}</small>
        </div>
      </div>
    </section>
  )
}
