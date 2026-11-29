interface LabeledSliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit?: string
  onChange: (value: number) => void
}

export function LabeledSlider({ label, value, min, max, step, unit = '', onChange }: LabeledSliderProps) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between">
        <span className="text-sm text-stone">{label}</span>
        <span className="numeric text-sm text-ink">
          {Number.isInteger(step) ? value : value.toFixed(2)}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 w-full"
      />
    </label>
  )
}
