'use client'

import { formatSlot } from '@/lib/hours'

interface TimeSlotPickerProps {
  slots: Date[]
  selected: Date | null
  onChange: (slot: Date) => void
}

export function TimeSlotPicker({ slots, selected, onChange }: TimeSlotPickerProps) {
  if (slots.length === 0) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-800 text-sm text-center">
        Geen tijdsloten meer beschikbaar voor vandaag.
      </div>
    )
  }

  // Group by hour for readability
  const byHour: Record<string, Date[]> = {}
  slots.forEach((slot) => {
    const hour = slot.getHours().toString().padStart(2, '0')
    if (!byHour[hour]) byHour[hour] = []
    byHour[hour].push(slot)
  })

  return (
    <div className="space-y-3">
      {Object.entries(byHour).map(([hour, hourSlots]) => (
        <div key={hour}>
          <p className="text-xs font-semibold text-gray-500 mb-1.5">{hour}:00 — {hour}:59</p>
          <div className="flex flex-wrap gap-2">
            {hourSlots.map((slot) => {
              const isSelected = selected?.getTime() === slot.getTime()
              return (
                <button
                  key={slot.getTime()}
                  onClick={() => onChange(slot)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium border-2 transition-colors ${
                    isSelected
                      ? 'bg-red-600 border-red-600 text-white'
                      : 'border-gray-200 text-gray-700 hover:border-red-400 hover:bg-red-50'
                  }`}
                >
                  {formatSlot(slot)}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
