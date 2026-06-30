import { OpeningHours, SpecialDay, Settings } from '@/types'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'

export interface StoreStatus {
  isOpen: boolean
  canOrder: boolean
  message: string
  openTime?: string
  closeTime?: string
}

function parseTime(timeStr: string, baseDate: Date): Date {
  const [h, m] = timeStr.split(':').map(Number)
  const d = new Date(baseDate)
  d.setHours(h, m, 0, 0)
  return d
}

export function getStoreStatus(
  openingHours: OpeningHours[],
  specialDays: SpecialDay[],
  settings: Settings,
  now = new Date()
): StoreStatus {
  if (settings.ordering_enabled === 'false') {
    return {
      isOpen: false,
      canOrder: false,
      message: settings.ordering_disabled_reason || 'Tijdelijk gesloten voor online bestellingen',
    }
  }

  const todayStr = format(now, 'yyyy-MM-dd')
  const dayOfWeek = now.getDay()

  const specialDay = specialDays.find((d) => d.date === todayStr)

  if (specialDay?.is_closed) {
    return {
      isOpen: false,
      canOrder: false,
      message: specialDay.reason
        ? `Vandaag uitzonderlijk gesloten: ${specialDay.reason}`
        : 'Vandaag uitzonderlijk gesloten',
    }
  }

  let openTime: string | null = null
  let closeTime: string | null = null

  if (specialDay && !specialDay.is_closed) {
    openTime = specialDay.open_time
    closeTime = specialDay.close_time
  } else {
    const hours = openingHours.find((h) => h.day_of_week === dayOfWeek)
    if (!hours?.is_open) {
      return { isOpen: false, canOrder: false, message: 'Vandaag gesloten' }
    }
    openTime = hours.open_time
    closeTime = hours.close_time
  }

  if (!openTime || !closeTime) {
    return { isOpen: false, canOrder: false, message: 'Vandaag gesloten' }
  }

  const openDate = parseTime(openTime, now)
  const closeDate = parseTime(closeTime, now)
  const cutoffMin = parseInt(settings.cutoff_before_close_minutes ?? '30')
  const orderDeadline = new Date(closeDate.getTime() - cutoffMin * 60_000)

  if (now < openDate) {
    return {
      isOpen: false,
      canOrder: false,
      message: `Vandaag open vanaf ${openTime.slice(0, 5)} — sluit om ${closeTime.slice(0, 5)}`,
      openTime: openTime.slice(0, 5),
      closeTime: closeTime.slice(0, 5),
    }
  }

  if (now >= orderDeadline) {
    return {
      isOpen: true,
      canOrder: false,
      message: `Online bestellen niet meer mogelijk — sluit om ${closeTime.slice(0, 5)}`,
      closeTime: closeTime.slice(0, 5),
    }
  }

  return {
    isOpen: true,
    canOrder: true,
    message: `Nu open — sluit om ${closeTime.slice(0, 5)}`,
    closeTime: closeTime.slice(0, 5),
  }
}

export function getAvailableSlots(
  openingHours: OpeningHours[],
  specialDays: SpecialDay[],
  settings: Settings,
  now = new Date()
): Date[] {
  if (settings.ordering_enabled === 'false') return []

  const todayStr = format(now, 'yyyy-MM-dd')
  const dayOfWeek = now.getDay()
  const specialDay = specialDays.find((d) => d.date === todayStr)

  if (specialDay?.is_closed) return []

  let openTime: string | null = null
  let closeTime: string | null = null

  if (specialDay && !specialDay.is_closed) {
    openTime = specialDay.open_time
    closeTime = specialDay.close_time
  } else {
    const hours = openingHours.find((h) => h.day_of_week === dayOfWeek)
    if (!hours?.is_open) return []
    openTime = hours.open_time
    closeTime = hours.close_time
  }

  if (!openTime || !closeTime) return []

  const minPickup = parseInt(settings.min_pickup_minutes ?? '15')
  const slotInterval = parseInt(settings.slot_interval_minutes ?? '5')
  const cutoffMin = parseInt(settings.cutoff_before_close_minutes ?? '30')

  const closeDate = parseTime(closeTime, now)
  const openDate = parseTime(openTime, now)
  const latestSlot = new Date(closeDate.getTime() - cutoffMin * 60_000)

  if (now >= latestSlot) return []

  const intervalMs = slotInterval * 60_000
  const earliestMs = now.getTime() + minPickup * 60_000
  const roundedMs = Math.ceil(earliestMs / intervalMs) * intervalMs
  const earliest = new Date(roundedMs)

  const start = earliest < openDate ? openDate : earliest

  const slots: Date[] = []
  let cur = new Date(start)
  while (cur <= latestSlot) {
    slots.push(new Date(cur))
    cur = new Date(cur.getTime() + intervalMs)
  }

  return slots
}

export function formatSlot(date: Date): string {
  return format(date, 'HH:mm')
}

export function formatPickupTime(isoString: string): string {
  return format(new Date(isoString), 'HH:mm', { locale: nl })
}

export function formatOrderDate(isoString: string): string {
  return format(new Date(isoString), 'EEEE d MMMM yyyy', { locale: nl })
}
