'use client'

import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Order } from '@/types'
import { formatPrice } from '@/lib/utils'
import { formatPickupTime, formatOrderDate } from '@/lib/hours'
import Link from 'next/link'

export default function BevestigingPage() {
  const { orderId } = useParams<{ orderId: string }>()
  const searchParams = useSearchParams()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [polls, setPolls] = useState(0)

  const loadOrder = async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', orderId)
      .single()
    if (data) setOrder(data)
    setLoading(false)
  }

  useEffect(() => {
    loadOrder()
  }, [orderId])

  // Poll for iDEAL payment status update (max 12x = 1 min)
  useEffect(() => {
    if (!order) return
    if (order.payment_method !== 'ideal') return
    if (order.payment_status !== 'pending') return
    if (polls >= 12) return

    const timer = setTimeout(async () => {
      await loadOrder()
      setPolls((p) => p + 1)
    }, 5000)

    return () => clearTimeout(timer)
  }, [order, polls])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-3 animate-bounce">🍟</div>
          <p className="text-gray-600">Bestelling laden...</p>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 text-center">
        <div>
          <div className="text-5xl mb-4">❌</div>
          <h1 className="text-xl font-bold mb-2">Bestelling niet gevonden</h1>
          <Link href="/" className="btn-primary mt-4 inline-block">Terug naar menukaart</Link>
        </div>
      </div>
    )
  }

  const isPaid = order.payment_method === 'cash' || order.payment_status === 'paid'
  const isFailed = order.payment_status === 'failed' || order.payment_status === 'cancelled'
  const isPending = order.payment_method === 'ideal' && order.payment_status === 'pending'

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-red-600 text-white px-4 py-4 shadow-md">
        <div className="max-w-lg mx-auto">
          <h1 className="font-bold text-lg">🍟 Frietkotje Sint Philipsland</h1>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 py-8 space-y-5">
        {/* Status */}
        {isPaid && (
          <div className="bg-green-50 border-2 border-green-400 rounded-2xl p-5 text-center">
            <div className="text-4xl mb-2">✅</div>
            <h2 className="text-xl font-black text-green-800">Bestelling bevestigd!</h2>
            <p className="text-green-700 mt-1">
              Afhalen om <strong>{formatPickupTime(order.pickup_time)}</strong>
            </p>
          </div>
        )}

        {isPending && (
          <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-5 text-center">
            <div className="text-4xl mb-2 animate-pulse">⏳</div>
            <h2 className="text-xl font-bold text-amber-800">Betaling wordt verwerkt...</h2>
            <p className="text-amber-700 text-sm mt-1">Even geduld, dit duurt hooguit een minuut.</p>
          </div>
        )}

        {isFailed && (
          <div className="bg-red-50 border-2 border-red-400 rounded-2xl p-5 text-center">
            <div className="text-4xl mb-2">❌</div>
            <h2 className="text-xl font-bold text-red-800">Betaling mislukt</h2>
            <p className="text-red-700 text-sm mt-1">De betaling is niet gelukt. Probeer opnieuw of betaal contant.</p>
            <Link href="/" className="btn-primary inline-block mt-3 text-sm">Opnieuw bestellen</Link>
          </div>
        )}

        {/* Order details */}
        <div className="card p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">Bestelnummer</p>
              <p className="text-2xl font-black text-red-600">#{order.order_number}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">Afhalen om</p>
              <p className="text-2xl font-black text-gray-900">{formatPickupTime(order.pickup_time)}</p>
            </div>
          </div>
          <p className="text-sm text-gray-500 mt-2">{formatOrderDate(order.pickup_time)}</p>
        </div>

        {/* Afhaalbewijs notice */}
        {isPaid && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 text-sm text-amber-800">
            📱 <strong>Bewaar deze pagina open</strong> of maak een screenshot — dit is je bewijs van bestelling.
          </div>
        )}

        {/* Items */}
        {order.order_items && order.order_items.length > 0 && (
          <div className="card p-4">
            <h3 className="font-bold text-gray-900 mb-3">Bestelde artikelen</h3>
            <div className="space-y-2">
              {order.order_items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>
                    {item.quantity}× {item.product_name}
                    {item.variant_name && <span className="text-gray-500"> ({item.variant_name})</span>}
                    {item.options?.length > 0 && (
                      <span className="text-gray-400 block text-xs">
                        + {item.options.map((o: { name: string }) => o.name).join(', ')}
                      </span>
                    )}
                  </span>
                  <span className="font-medium shrink-0 ml-2">{formatPrice(item.subtotal)}</span>
                </div>
              ))}
            </div>
            <div className="border-t mt-3 pt-3 flex justify-between font-bold">
              <span>Totaal</span>
              <span className="text-red-600">{formatPrice(order.total_amount)}</span>
            </div>
          </div>
        )}

        {/* Payment */}
        <div className="card p-4">
          <h3 className="font-bold text-gray-900 mb-2">Betaling</h3>
          <p className="text-sm text-gray-600">
            {order.payment_method === 'ideal'
              ? order.payment_status === 'paid'
                ? '✅ Online betaald via iDEAL'
                : '🏦 iDEAL'
              : '💵 Contant of pin bij het ophalen'}
          </p>
        </div>

        {order.customer_notes && (
          <div className="card p-4">
            <p className="text-sm font-medium text-gray-700">📝 Opmerking</p>
            <p className="text-sm text-gray-600 mt-1">{order.customer_notes}</p>
          </div>
        )}

        <div className="text-center pt-4">
          <Link href="/" className="text-red-600 font-medium text-sm underline">
            Nieuwe bestelling plaatsen
          </Link>
        </div>
      </div>
    </div>
  )
}
