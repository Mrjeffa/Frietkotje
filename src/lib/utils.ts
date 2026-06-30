import { clsx, type ClassValue } from 'clsx'

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export function playNotificationSound() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.setValueAtTime(660, ctx.currentTime + 0.15)
    gain.gain.setValueAtTime(0.4, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.6)
  } catch {
    // AudioContext not available
  }
}

export function generatePrintContent(order: {
  order_number: string
  customer_name: string
  customer_phone: string
  pickup_time: string
  payment_method: string
  total_amount: number
  customer_notes?: string | null
  order_items?: { product_name: string; variant_name?: string | null; quantity: number; unit_price: number; subtotal: number; options?: { name: string }[] }[]
}): string {
  const pickupDate = new Date(order.pickup_time)
  const timeStr = pickupDate.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })

  const items = (order.order_items ?? [])
    .map((i) => {
      const variant = i.variant_name ? ` (${i.variant_name})` : ''
      const opts = i.options?.length ? `\n  + ${i.options.map((o) => o.name).join(', ')}` : ''
      return `${i.quantity}x ${i.product_name}${variant}${opts}  €${i.subtotal.toFixed(2)}`
    })
    .join('\n')

  return `
FRIETKOTJE SINT PHILIPSLAND
============================
Bestelling: ${order.order_number}
Naam: ${order.customer_name}
Tel: ${order.customer_phone}
Afhalen: ${timeStr}
Betaling: ${order.payment_method === 'ideal' ? 'iDEAL (betaald)' : 'Contant/pin bij afhalen'}
------------------------------
${items}
------------------------------
TOTAAL: €${order.total_amount.toFixed(2)}
${order.customer_notes ? `\nOpmerking: ${order.customer_notes}` : ''}
  `.trim()
}
