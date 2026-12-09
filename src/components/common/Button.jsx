import './Button.css'

function Button({
  variant = 'primary',
  size = 'medium',
  icon,
  iconPosition = 'before',
  loading = false,
  fullWidth = false,
  className = '',
  type = 'button',
  disabled = false,
  children,
  ...buttonProps
}) {
  const classes = [
    'move-button',
    `move-button--${variant}`,
    `move-button--${size}`,
    fullWidth && 'move-button--full-width',
    loading && 'move-button--loading',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const iconElement = icon && (
    <span className="move-button__icon" aria-hidden="true">
      {icon}
    </span>
  )

  return (
    <button
      {...buttonProps}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <span className="move-button__spinner" aria-hidden="true" />
      ) : (
        iconPosition === 'before' && iconElement
      )}
      {children}
      {!loading && iconPosition === 'after' && iconElement}
    </button>
  )
}

export default Button
