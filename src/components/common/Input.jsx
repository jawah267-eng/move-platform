import { useId } from 'react'
import './Input.css'

function Input({
  id,
  label,
  type = 'text',
  placeholder,
  helperText,
  error,
  icon,
  className = '',
  disabled = false,
  required = false,
  ...inputProps
}) {
  const generatedId = useId()
  const inputId = id || generatedId
  const helperId = helperText ? `${inputId}-helper` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [helperId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={`move-input ${className}`.trim()}>
      {label && (
        <label className="move-input__label" htmlFor={inputId}>
          {label}
          {required && (
            <span className="move-input__required" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
      )}
      <div className="move-input__control">
        {icon && (
          <span className="move-input__icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <input
          {...inputProps}
          id={inputId}
          type={type}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={[
            'move-input__field',
            icon && 'move-input__field--with-icon',
            error && 'move-input__field--error',
          ]
            .filter(Boolean)
            .join(' ')}
        />
      </div>
      {helperText && !error && (
        <p className="move-input__message" id={helperId}>
          {helperText}
        </p>
      )}
      {error && (
        <p className="move-input__message move-input__message--error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  )
}

export default Input
