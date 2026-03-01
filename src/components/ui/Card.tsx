import { HTMLAttributes } from 'react'

type CardVariant = 'default' | 'state' | 'elevated'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant
  as?: 'div' | 'article' | 'section'
}

export default function Card({
  variant = 'default',
  as: Tag = 'div',
  className = '',
  children,
  ...props
}: CardProps) {
  const base = 'card-base'
  const variantClass = `card--${variant}`
  return (
    <Tag className={`${base} ${variantClass} ${className}`.trim()} {...props}>
      {children}
    </Tag>
  )
}
