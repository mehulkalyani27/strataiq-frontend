import type { CSSProperties } from 'react'

export interface HeadingSegment {
  text: string
  /** Tailwind text colour for this run of words, e.g. `text-azure`. */
  tone?: string
}

interface AnimatedHeadingProps {
  lines: readonly (readonly HeadingSegment[])[]
  className?: string
}

/** Letter-by-letter entrance; each run of words keeps its own colour. */
export function AnimatedHeading({ lines, className = '' }: AnimatedHeadingProps) {
  let index = 0
  return (
    <h1 className={className} aria-label={lines.map((line) => line.map((segment) => segment.text).join(' ')).join(' ')}>
      {lines.map((line) => (
        <span key={line.map((segment) => segment.text).join('|')} className="block" aria-hidden="true">
          {line.map((segment) =>
            segment.text.split(' ').map((word, wordIndex) => (
              <span key={`${segment.text}-${word}-${wordIndex}`} className={`inline-block whitespace-nowrap pe-[0.28em] ${segment.tone ?? ''}`}>
                {[...word].map((char, charIndex) => (
                  <span key={`${char}-${charIndex}`} className="letter" style={{ '--n': index++ } as CSSProperties}>
                    {char}
                  </span>
                ))}
              </span>
            )),
          )}
        </span>
      ))}
    </h1>
  )
}
