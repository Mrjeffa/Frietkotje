'use client'

import { Order, ORDER_STATUS_LABELS, OrderStatus } from '@/types'
import { formatPrice, generatePrintContent } from '@/lib/utils'
import { formatPickupTime, formatOrderDate } from '@/lib/hours'
import { createClient } from '@/lib/supabase/client'
import { useState } from 'react'

const STATUS_COLORS: Record<OrderStatus, string> = {
  new: 'bg-blue-100 text-blue-800',
  processing: 'bg-amber-100 text-amber-800',
  ready: 'bg-green-100 text-green-800',
  picked_up: 'bg-gray-100 text-gray-600',
  cancelled: 'bg-red-100 text-red-700',
}

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  new: 'processing',
  processing: 'ready',
  ready: 'picked_up',
}

interface OrderCardProps {
  order: Order
  onUpdated: () => void
}

export function OrderCard({ order, onUpdated }: OrderCardProps) {
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const handleStatusUpdate = async (newStatus: OrderStatus) => {
    setLoading(true)
    await supabase.from('orders').update({ order_status: newStatus }).eq('id', order.id)
    setLoading(false)
    onUpdated()
  }

  const handleCancel = async () => {
    if (!confirm('Bestelling annuleren?')) return
    await handleStatusUpdate('cancelled')
  }

  const handlePrint = () => {
    const content = generatePrintContent({
      ...order,
      order_items: order.order_items,
    })
    const win = window.open('', '_blank', 'width=400,height=600')
    if (!win) return
    win.document.write(`<pre style="font-family:monospace;font-size:13px;padding:16px;">${content}</pre>`)
    win.document.close()
    win.print()
  }

  const nextStatus = NEXT_STATUS[order.order_status]
  const isCancelled = order.order_status === 'cancelled'
  const isPickedUp = order.order_status === 'picked_up'

  return (
    <div className={`card p-4 ${isCancelled ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-gray-900">#{order.order_number}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[order.order_status]}`}>
              {ORDER_STATUS_LABELS[order.order_status]}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              order.payment_method === 'ideal' && order.payment_status === 'paid'
                ? 'bg-green-100 text-green-700'
                : order.payment_method === 'cash'
                ? 'bg-gray-100 text-gray-600'
                : 'bg-red-100 text-red-700'
            }`}>
              {order.payment_method === 'ideal'
                ? order.payment_status === 'paid' ? '✓ iDEAL betaald' : '⚠ iDEAL ausstehend'
                : '💵 Contant/pin'}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {formatOrderDate(order.created_at)} — afhalen om{' '}
            <strong className="text-gray-800">{formatPickupTime(order.pickup_time)}</strong>
          </p>
        </div>
        <span className="text-red-600 font-bold">{formatPrice(order.total_amount)}</span>
      </div>

      <div className="mt-3 text-sm">
        <p>
          <span className="font-medium">{order.customer_name}</span>
          <span className="text-gray-500"> · {order.customer_phone}</span>
        </p>
        {order.customer_notes && (
          <p className="text-amber-700 text-xs mt-1 bg-amber-50 px-2 py-1 rounded-lg">
            📝 {order.customer_notes}
          </p>
        )}
      </div>

      {order.order_items && order.order_items.length > 0 && (
        <div className="mt-3 space-y-1 border-t pt-3">
          {order.order_items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span>
                {item.quantity}× {item.product_name}
                {item.variant_name && <span className="text-gray-500"> ({item.variant_name})</span>}
                {item.options?.length > 0 && (
                  <span className="text-gray-400 text-xs"> + {item.options.map((o) => o.name).join(', ')}</span>
                )}
              </span>
              <span className="text-gray-600 shrink-0 ml-2">{formatPrice(item.subtotal)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {nextStatus && !isCancelled && !isPickedUp && (
          <button
            onClick={() => handleStatusUpdate(nextStatus)}
            disabled={loading}
            className="btn-primary text-sm px-4 py-2"
          >
            → {ORDER_STATUS_LABELS[nextStatus]}
          </button>
        )}
        <button
          onClick={handlePrint}
          className="btn-ghost text-sm px-3 py-2"
        >
          🖨 Bon
        </button>
        {!isCancelled && !isPickedUp && (
          <button
            onClick={handleCancel}
            disabled={loading}
            className="text-sm px-3 py-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors"
          >
            Annuleren
          </button>
        )}
      </div>
    </div>
  )
}
