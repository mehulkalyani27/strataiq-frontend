interface MassingThumbnailProps {
  accent: string
  floors?: number
}

export function MassingThumbnail({ accent, floors = 5 }: MassingThumbnailProps) {
  const slabs = Array.from({ length: floors }, (_, index) => index)
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" role="img" aria-label="Building massing preview">
      <defs>
        <linearGradient id={`sky-${accent}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dfe8ea" />
          <stop offset="1" stopColor="#f4efe6" />
        </linearGradient>
      </defs>
      <rect width="240" height="150" fill={`url(#sky-${accent})`} />
      <circle cx="196" cy="34" r="14" fill={accent} opacity="0.35" />
      <rect x="0" y="118" width="240" height="32" fill="#e6dccb" />
      {slabs.map((index) => {
        const y = 108 - index * 17
        const inset = index % 2 === 0 ? 0 : 8
        return (
          <g key={index}>
            <rect x={56 + inset} y={y} width={128 - inset * 2} height="3" fill="#1d1b18" />
            <rect x={60 + inset} y={y + 3} width={120 - inset * 2} height="14" fill="#fbf9f4" opacity="0.9" />
            {[0, 1, 2, 3, 4, 5].map((mullion) => (
              <rect key={mullion} x={60 + inset + mullion * ((120 - inset * 2) / 6)} y={y + 3} width="1" height="14" fill="#1d1b18" opacity="0.3" />
            ))}
          </g>
        )
      })}
      <rect x="56" y={108 - floors * 17 - 3} width="128" height="3" fill={accent} />
    </svg>
  )
}
