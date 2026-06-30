'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useCart } from '@/lib/cart-store'
import { getAvailableSlots, formatSlot } from '@/lib/hours'
import { TimeSlotPicker } from '@/components/checkout/TimeSlotPicker'
import { formatPrice } from '@/lib/utils'
import { OpeningHours, SpecialDay, Settings } from '@/types'
import Link from 'next/link'

const VAT_RATE = 0.09

export default function BestelPage() {
  const router = useRouter()
  const { items, total, clearCart } = useCart()
  const [mounted, setMounted] = useState(false)

  const [openingHours, setOpeningHours] = useState<OpeningHours[]>([])
  const [specialDays, setSpecialDays] = useState<SpecialDay[]>([])
  const [settings, setSettings] = useState<Settings>({})
  const [slots, setSlots] = useState<Date[]>([])
  const [selectedSlot, setSelectedSlot] = useState<Date | null>(null)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [wantsEmail, setWantsEmail] = useState(false)
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'ideal' | 'cash'>('ideal')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setMounted(true)
    const supabase = createClient()

    Promise.all([
      supabase.from('opening_hours').select('*'),
      supabase.from('special_days').select('*'),
      supabase.from('settings').select('*'),
    ]).then(([{ data: oh }, { data: sd }, { data: s }]) => {
      setOpeningHours(oh ?? [])
      setSpecialDays(sd ?? [])
      const s2: Settings = Object.fromEntries((s ?? []).map((r: { key: string; value: string }) => [r.key, r.value]))
      setSettings(s2)
      const available = getAvailableSlots(oh ?? [], sd ?? [], s2)
      setSlots(available)
      if (available.length > 0) setSelectedSlot(available[0])
    })
  }, [])

  // Refresh slots every minute
  useEffect(() => {
    const interval = setInterval(() => {
      const available = getAvailableSlots(openingHours, specialDays, settings)
      setSlots(available)
    }, 60_000)
    return () => clearInterval(interval)
  }, [openingHours, specialDays, settings])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!selectedSlot) { setError('Kies een afhaaltijd.'); return }
    if (!name.trim()) { setError('Naam is verplicht.'); return }
    if (!phone.trim()) { setError('Telefoonnummer is verplicht.'); return }
    if (wantsEmail && !email.trim()) { setError('E-mailadres is verplicht als je een bevestiging wilt.'); return }

    setLoading(true)

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items,
          customerName: name.trim(),
          customerPhone: phone.trim(),
          customerEmail: wantsEmail ? email.trim() : null,
          pickupTime: selectedSlot.toISOString(),
          paymentMethod,
          notes: notes.trim() || null,
          totalAmount: total,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Er is een fout opgetreden. Probeer opnieuw.')
        setLoading(false)
        return
      }

      clearCart()

      if (paymentMethod === 'ideal' && data.checkoutUrl) {
        window.location.href = data.checkoutUrl
      } else {
        router.push(`/bevestiging/${data.orderId}`)
      }
    } catch {
      setError('Er is een fout opgetreden. Controleer je internetverbinding.')
      setLoading(false)
    }
  }

  if (!mounted) return null

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center">
        <div className="text-5xl mb-4">🛒</div>
        <h1 className="text-xl font-bold mb-2">Je bestelling is leeg</h1>
        <p className="text-gray-500 mb-6">Voeg eerst artikelen toe aan je bestelling.</p>
        <Link href="/" className="btn-primary">← Terug naar de menukaart</Link>
      </div>
    )
  }

  const vatAmount = total - total / (1 + VAT_RATE)

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-red-600 text-white px-4 py-4 shadow-md sticky top-0 z-10">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <Link href="/" className="text-red-200 hover:text-white">←</Link>
          <h1 className="font-bold text-lg">Bestelling afronden</h1>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="max-w-lg mx-auto px-4 py-6 space-y-6 pb-32">

        {/* Cart summary */}
        <div className="card p-4">
          <h2 className="font-bold text-gray-900 mb-3">Jouw bestelling</h2>
          <div className="space-y-2">
            {items.map((item) => (
              <div key={item.cartId} className="flex justify-between text-sm">
                <span>
                  {item.quantity}× {item.productName}
                  {item.variantName && <span className="text-gray-500"> ({item.variantName})</span>}
                </span>
                <span className="font-medium shrink-0 ml-2">{formatPrice(item.subtotal)}</span>
              </div>
            ))}
          </div>
          <div className="border-t mt-3 pt-3 space-y-1">
            <div className="flex justify-between text-sm text-gray-500">
              <span>BTW (9%)</span>
              <span>{formatPrice(vatAmount)}</span>
            </div>
            <div className="flex justify-between font-bold text-lg">
              <span>Totaal</span>
              <span className="text-red-600">{formatPrice(total)}</span>
            </div>
          </div>
        </div>

        {/* Time slot */}
        <div className="card p-4">
          <h2 className="font-bold text-gray-900 mb-3">Wanneer kom je ophalen?</h2>
          <TimeSlotPicker slots={slots} selected={selectedSlot} onChange={setSelectedSlot} />
          {slots.length === 0 && (
            <p className="text-sm text-gray-500 mt-2 text-center">
              Kan niet bestellen? Bel ons:{' '}
              <a href="tel:" className="text-red-600 font-medium underline">telefonisch bestellen</a>
            </p>
          )}
        </div>

        {/* Customer details */}
        <div className="card p-4 space-y-4">
          <h2 className="font-bold text-gray-900">Jouw gegevens</h2>

          <div>
            <label className="label">Naam *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
              placeholder="Jan de Vries"
              required
              autoComplete="name"
            />
          </div>

          <div>
            <label className="label">Telefoonnummer *</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input"
              placeholder="06 12345678"
              required
              autoComplete="tel"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={wantsEmail}
                onChange={(e) => setWantsEmail(e.target.checked)}
                className="w-4 h-4 accent-red-600"
              />
              <span className="text-sm">Ik wil een bevestiging per e-mail</span>
            </label>
            {wantsEmail && (
              <div className="mt-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input"
                  placeholder="jan@voorbeeld.nl"
                  required
                  autoComplete="email"
                />
              </div>
            )}
          </div>

          <div>
            <label className="label">Opmerking (optioneel)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input resize-none"
              rows={2}
              placeholder="bijv. geen ui, extra saus, ..."
            />
          </div>
        </div>

        {/* Payment method */}
        <div className="card p-4">
          <h2 className="font-bold text-gray-900 mb-3">Hoe wil je betalen?</h2>
          <div className="space-y-2">
            {([
              { value: 'ideal', label: 'iDEAL — nu online betalen', icon: '🏦' },
              { value: 'cash', label: 'Contant of pin bij het ophalen', icon: '💵' },
            ] as const).map((opt) => (
              <label
                key={opt.value}
                className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-colors ${
                  paymentMethod === opt.value
                    ? 'border-red-600 bg-red-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value={opt.value}
                  checked={paymentMethod === opt.value}
                  onChange={() => setPaymentMethod(opt.value)}
                  className="accent-red-600"
                />
                <span className="text-xl">{opt.icon}</span>
                <span className="font-medium">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || slots.length === 0}
          className="btn-primary w-full text-base"
        >
          {loading
            ? 'Even wachten...'
            : paymentMethod === 'ideal'
            ? `Betalen via iDEAL — ${formatPrice(total)}`
            : `Bestelling plaatsen — ${formatPrice(total)}`}
        </button>

        <p className="text-xs text-gray-400 text-center">
          Door je bestelling te plaatsen ga je akkoord met onze{' '}
          <Link href="/privacy" className="underline">privacyverklaring</Link>.
          Persoonsgegevens worden na 7 dagen verwijderd.
        </p>
      </form>
    </div>
  )
}
