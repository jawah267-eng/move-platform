import './Loader.css'

function Loader({
  size = 'medium',
  text,
  fullScreen = false,
  className = '',
  ...props
}) {
  const classes = [
    'move-loader',
    `move-loader--${size}`,
    fullScreen && 'move-loader--fullscreen',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      {...props}
      className={classes}
      role="status"
      aria-live="polite"
      aria-label={text || 'Loading'}
    >
      <span className="move-loader__spinner" aria-hidden="true" />
      {text && <span className="move-loader__text">{text}</span>}
    </div>
  )
}

export default Loader
