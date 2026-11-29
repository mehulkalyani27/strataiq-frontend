import type { CSSProperties } from 'react'

export interface HeadingLine {
  text: string
  aurora?: boolean
}

interface AnimatedHeadingProps {
  lines: readonly HeadingLine[]
  className?: string
}

/** Letter-by-letter entrance; `aurora` lines also carry a colour wave travelling through the letters. */
export function AnimatedHeading({ lines, className = '' }: AnimatedHeadingProps) {
  let index = 0
  return (
    <h1 className={className} aria-label={lines.map((line) => line.text).join(' ')}>
      {lines.map((line) => (
        <span key={line.text} className="block" aria-hidden="true">
          {line.text.split(' ').map((word, wordIndex) => (
            <span key={`${word}-${wordIndex}`} className="inline-block whitespace-nowrap pe-[0.28em]">
              {[...word].map((char, charIndex) => (
                <span
                  key={`${char}-${charIndex}`}
                  className={line.aurora ? 'letter aurora' : 'letter'}
                  style={{ '--n': index++ } as CSSProperties}
                >
                  {char}
                </span>
              ))}
            </span>
          ))}
        </span>
      ))}
    </h1>
  )
}
