import { ButtonHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive'

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: ButtonVariant
  to?: string
  children: React.ReactNode
}

export default function Button({
  variant = 'primary',
  className = '',
  disabled,
  to,
  children,
  ...props
}: ButtonProps) {
  const base = 'btn'
  const variantClass = `btn--${variant}`
  const classes = `${base} ${variantClass} ${className}`.trim()
  if (to) {
    return (
      <Link to={to} className={classes}>
        {children}
      </Link>
    )
  }
  return (
    <button className={classes} disabled={disabled} {...props}>
      {children}
    </button>
  )
}
