import { useState, useRef, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { StatBreakdown } from '../../lib/statBreakdown'

const STAT_LABELS: Record<string, string> = {
  def: 'Defensa',
  mov: 'MOV',
  pv: 'Puntos de vida',
  atq: 'Ataque',
  mana: 'Maná',
  alerta: 'Alerta',
  comunicacion: 'Comunicación',
  manipulacion: 'Manipulación',
  subterfugio: 'Subterfugio',
  supervivencia: 'Supervivencia',
  erudicion: 'Erudición',
}

interface StatTooltipProps {
  children: React.ReactNode
  stat: string
  breakdown: StatBreakdown | null
}

export default function StatTooltip({ children, stat, breakdown }: StatTooltipProps) {
  const [visible, setVisible] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const triggerRef = useRef<HTMLSpanElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current
    const tooltip = tooltipRef.current
    if (!trigger || !tooltip) return
    const rect = trigger.getBoundingClientRect()
    const ttRect = tooltip.getBoundingClientRect()
    const padding = 8
    let top = rect.bottom + padding
    let left = rect.left + rect.width / 2 - ttRect.width / 2
    left = Math.max(padding, Math.min(left, window.innerWidth - ttRect.width - padding))
    if (top + ttRect.height > window.innerHeight - padding) {
      top = rect.top - ttRect.height - padding
    }
    top = Math.max(padding, top)
    setPosition({ top, left })
  }, [])

  useEffect(() => {
    if (visible) {
      updatePosition()
    }
  }, [visible, updatePosition])

  const handleMouseEnter = () => {
    if (breakdown) {
      setVisible(true)
    }
  }

  const handleMouseLeave = () => {
    setVisible(false)
  }

  const label = STAT_LABELS[stat] ?? stat

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{ cursor: breakdown ? 'help' : undefined }}
      >
        {children}
      </span>
      {visible &&
        breakdown &&
        createPortal(
          <div
            ref={tooltipRef}
            className="stat-tooltip"
            style={{
              position: 'fixed',
              top: position.top,
              left: position.left,
              zIndex: 9999,
            }}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            <div className="stat-tooltip-header">
              <span className="stat-tooltip-title">{label}</span>
              <span className="stat-tooltip-total">{breakdown.total}</span>
            </div>
            <ul className="stat-tooltip-sources">
              {breakdown.sources.length === 0 ? (
                <li className="stat-tooltip-source">Sin modificadores</li>
              ) : breakdown.sources.map((s, i) => (
                <li key={i} className="stat-tooltip-source">
                  <span className={`stat-tooltip-value ${s.value >= 0 ? 'positive' : 'negative'}`}>
                    {s.value >= 0 ? `+${s.value}` : s.value}
                  </span>
                  <span className="stat-tooltip-source-name"> de {s.source}</span>
                </li>
              ))}
            </ul>
          </div>,
          document.body
        )}
    </>
  )
}
