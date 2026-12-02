import Icon from '../Icon'

export default function IconButton({ icon, label, className = '', size = 19, ...props }) {
  return (
    <button type="button" className={`icon-button ${className}`} aria-label={label} title={label} {...props}>
      {icon && <Icon name={icon} size={size} />}
    </button>
  )
}
