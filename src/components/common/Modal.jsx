import { useEffect, useId } from 'react'
import { X } from 'lucide-react'
import './Modal.css'

function Modal({
  isOpen = false,
  onClose,
  title,
  children,
  footer,
  size = 'medium',
  className = '',
}) {
  const titleId = useId()

  useEffect(() => {
    if (!isOpen) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose?.()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) onClose?.()
  }

  return (
    <div className="move-modal-backdrop" onMouseDown={handleBackdropClick}>
      <section
        className={`move-modal move-modal--${size} ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : 'Dialog'}
      >
        <header className="move-modal__header">
          {title && (
            <h2 className="move-modal__title" id={titleId}>
              {title}
            </h2>
          )}
          <button
            type="button"
            className="move-modal__close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="move-modal__body">{children}</div>
        {footer && <footer className="move-modal__footer">{footer}</footer>}
      </section>
    </div>
  )
}

export default Modal
