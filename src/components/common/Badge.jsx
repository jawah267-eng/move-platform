import './Badge.css'

function Badge({ variant = 'neutral', size = 'medium', icon, className = '', children, ...props }) {
  const classes = [
    'move-badge',
    `move-badge--${variant}`,
    `move-badge--${size}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes} {...props}>
      {icon && (
        <span className="move-badge__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  )
}

export default Badge
