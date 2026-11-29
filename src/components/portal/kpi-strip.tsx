interface KpiItem {
  label: string
  value: string
  note: string
}

export function KpiStrip({ items }: { items: readonly KpiItem[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-hairline bg-hairline lg:grid-cols-4">
      {items.map((item, index) => (
        <div key={item.label} className="rise bg-paper/80 p-5 sm:p-6" style={{ '--i': index + 2 } as React.CSSProperties}>
          <dt className="eyebrow">{item.label}</dt>
          <dd className="mt-3 font-display text-4xl font-light sm:text-5xl">{item.value}</dd>
          <p className="mt-2 text-xs text-stone">{item.note}</p>
        </div>
      ))}
    </dl>
  )
}
