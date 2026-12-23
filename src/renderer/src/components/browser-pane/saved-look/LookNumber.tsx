import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/class-names'

/** A small number that applies while you type or press the arrow keys, and settles when you leave. */
export function LookNumber({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  className
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  className?: string
}): React.JSX.Element {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <Input
      type="number"
      density="compact"
      aria-label={label}
      title={label}
      min={min}
      max={max}
      step={step}
      value={draft ?? String(value)}
      className={cn('w-16 tabular-nums', className)}
      onChange={(event) => {
        setDraft(event.target.value)
        const next = event.target.valueAsNumber
        if (Number.isFinite(next) && next >= min && next <= max) {
          onChange(next)
        }
      }}
      onBlur={() => setDraft(null)}
    />
  )
}
