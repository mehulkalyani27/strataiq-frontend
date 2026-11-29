import { ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'
import { useTowerStore } from '../../store/tower-store'
import type { ManifestSlot } from '../../types/contracts'

const STATUS_DOT: Record<ManifestSlot['status'], string> = {
  READY: 'bg-patina',
  PROCESSING: 'bg-accent live-dot',
  FAILED: 'bg-terracotta',
  EMPTY: 'bg-stone/40',
}

interface FloorSelectorProps {
  onlyReady?: boolean
  placement?: 'above' | 'below'
}

export function FloorSelector({ onlyReady = false, placement = 'above' }: FloorSelectorProps) {
  const building = useTowerStore((state) => state.building)
  const activeFloor = useTowerStore((state) => state.activeFloor)
  const setActiveFloor = useTowerStore((state) => state.setActiveFloor)
  const [open, setOpen] = useState(false)
  if (!building) return null

  const selectable = building.slots.filter((slot) => (onlyReady ? slot.status === 'READY' : true))
  const current = building.slots.find((slot) => slot.floor_number === activeFloor)
  const step = (direction: 1 | -1) => {
    const pool = selectable.map((slot) => slot.floor_number)
    const next = direction === 1 ? pool.find((n) => n > activeFloor) : [...pool].reverse().find((n) => n < activeFloor)
    if (next !== undefined) setActiveFloor(next)
  }

  return (
    <div className="relative flex items-center gap-1">
      <button type="button" aria-label="Floor down" onClick={() => step(-1)} className="rounded-full p-1.5 text-stone hover:text-ink">
        <ChevronDown size={16} />
      </button>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="numeric min-w-[6.5rem] rounded-full bg-accent px-3 py-1.5 text-sm text-paper"
      >
        {current?.label ?? `Floor ${activeFloor}`}
      </button>
      <button type="button" aria-label="Floor up" onClick={() => step(1)} className="rounded-full p-1.5 text-stone hover:text-ink">
        <ChevronUp size={16} />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label="Floors"
          className={`glass absolute start-1/2 z-10 max-h-72 w-48 -translate-x-1/2 overflow-y-auto rounded-2xl p-1.5 ${
            placement === 'above' ? 'bottom-full mb-3' : 'top-full mt-3'
          }`}
        >
          {[...selectable].reverse().map((slot) => (
            <li key={slot.floor_number}>
              <button
                type="button"
                role="option"
                aria-selected={slot.floor_number === activeFloor}
                disabled={onlyReady && slot.status !== 'READY'}
                onClick={() => {
                  setActiveFloor(slot.floor_number)
                  setOpen(false)
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-start text-sm hover:bg-ink/5 ${
                  slot.floor_number === activeFloor ? 'bg-ink/5 font-medium' : ''
                }`}
              >
                <span>{slot.label}</span>
                <span className={`h-2 w-2 rounded-full ${STATUS_DOT[slot.status]}`} title={slot.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
