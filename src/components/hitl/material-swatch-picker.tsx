interface Swatch {
  id: string
  label: string
  color: string
}

interface MaterialSwatchPickerProps {
  title: string
  swatches: readonly Swatch[]
  selectedId: string | undefined
  onSelect: (presetId: string) => void
}

export function MaterialSwatchPicker({ title, swatches, selectedId, onSelect }: MaterialSwatchPickerProps) {
  const selected = swatches.find((swatch) => swatch.id === selectedId)
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-sm text-stone">{title}</p>
        <p className="text-xs text-ink">{selected?.label ?? 'Default'}</p>
      </div>
      <div className="mt-2 flex gap-3">
        {swatches.map((swatch) => (
          <button
            key={swatch.id}
            type="button"
            title={swatch.label}
            aria-label={swatch.label}
            aria-pressed={swatch.id === selectedId}
            onClick={() => onSelect(swatch.id)}
            className={`relative h-12 w-12 rounded-xl transition-all duration-300 hover:-translate-y-0.5 ${
              swatch.id === selectedId ? 'ring-2 ring-accent ring-offset-2 ring-offset-paper' : 'ring-1 ring-ink/15'
            }`}
            style={{
              background: `linear-gradient(135deg, rgb(255 255 255 / 0.35), transparent 55%), ${swatch.color}`,
              boxShadow: 'inset 0 -6px 10px -6px rgb(0 0 0 / 0.35), 0 6px 14px -8px rgb(29 27 24 / 0.5)',
            }}
          />
        ))}
      </div>
    </div>
  )
}
