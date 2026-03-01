import { HTMLAttributes } from 'react'

type BadgeVariant = 'combat' | 'pending' | 'success' | 'neutral' | 'warning'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

export default function Badge({ variant = 'neutral', className = '', children, ...props }: BadgeProps) {
  const base = 'badge'
  const variantClass = `badge--${variant}`
  return (
    <span className={`${base} ${variantClass} ${className}`.trim()} {...props}>
      {children}
    </span>
  )
}
