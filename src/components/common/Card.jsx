import './Card.css'

function Card({
  title,
  description,
  children,
  header,
  footer,
  image,
  imageAlt = '',
  padding = 'medium',
  onClick,
  className = '',
  onKeyDown,
  ...props
}) {
  const interactive = typeof onClick === 'function'

  function handleKeyDown(event) {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.target !== event.currentTarget) return

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onClick?.(event)
    }
  }

  return (
    <article
      {...props}
      className={[
        'move-card',
        `move-card--padding-${padding}`,
        interactive && 'move-card--interactive',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={onClick}
      onKeyDown={interactive ? handleKeyDown : onKeyDown}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
    >
      {image && (
        <img className="move-card__image" src={image} alt={imageAlt} />
      )}
      {(header || title || description) && (
        <div className="move-card__header">
          {header || (
            <>
              {title && <h3 className="move-card__title">{title}</h3>}
              {description && (
                <p className="move-card__description">{description}</p>
              )}
            </>
          )}
        </div>
      )}
      {children && <div className="move-card__content">{children}</div>}
      {footer && <footer className="move-card__footer">{footer}</footer>}
    </article>
  )
}

export default Card
