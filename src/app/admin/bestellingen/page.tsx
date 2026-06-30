'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Order, OrderStatus, ORDER_STATUS_LABELS } from '@/types'
import { OrderCard } from '@/components/admin/OrderCard'
import { playNotificationSound } from '@/lib/utils'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'

const STATUS_FILTERS: { value: OrderStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Alles' },
  { value: 'new', label: 'Nieuw' },
  { value: 'processing', label: 'In behandeling' },
  { value: 'ready', label: 'Klaar' },
  { value: 'picked_up', label: 'Opgehaald' },
  { value: 'cancelled', label: 'Geannuleerd' },
]

export default function BestellingenPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all')
  const [search, setSearch] = useState('')
  const prevOrderIds = useRef<Set<string>>(new Set())

  const loadOrders = useCallback(async () => {
    const supabase = createClient()
    const today = format(new Date(), 'yyyy-MM-dd')

    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .gte('pickup_time', `${today}T00:00:00`)
      .lte('pickup_time', `${today}T23:59:59`)
      .order('pickup_time', { ascending: true })

    if (data) {
      const newIds = new Set(data.map((o: Order) => o.id))
      const hasNew = data.some((o: Order) => !prevOrderIds.current.has(o.id) && o.order_status !== 'cancelled')

      if (hasNew && prevOrderIds.current.size > 0) {
        playNotificationSound()
      }

      prevOrderIds.current = newIds
      setOrders(data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadOrders()

    const supabase = createClient()
    const subscription = supabase
      .channel('orders-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        loadOrders()
      })
      .subscribe()

    return () => { subscription.unsubscribe() }
  }, [loadOrders])

  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== 'all' && o.order_status !== statusFilter) return false
    if (search) {
      const q = search.toLowerCase()
      return (
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.includes(q) ||
        o.order_number.toLowerCase().includes(q)
      )
    }
    return true
  })

  const newCount = orders.filter((o) => o.order_status === 'new').length

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Bestellingen vandaag</h1>
          <p className="text-gray-500 text-sm">
            {format(new Date(), 'EEEE d MMMM', { locale: nl })}
            {newCount > 0 && (
              <span className="ml-2 bg-red-600 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                {newCount} nieuw
              </span>
            )}
          </p>
        </div>
        <button
          onClick={loadOrders}
          className="btn-ghost text-sm"
          title="Vernieuwen"
        >
          🔄 Vernieuwen
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              statusFilter === f.value
                ? 'bg-red-600 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:border-red-400'
            }`}
          >
            {f.label}
            {f.value !== 'all' && (
              <span className="ml-1.5 text-xs opacity-70">
                {orders.filter((o) => o.order_status === f.value).length}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mb-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Zoek op naam, telefoon of bestelnummer..."
          className="input max-w-sm"
        />
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-2 animate-bounce">🍟</div>
          <p>Bestellingen laden...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-2">📋</div>
          <p>{orders.length === 0 ? 'Nog geen bestellingen vandaag' : 'Geen bestellingen gevonden'}</p>
        </div>
      ) : (
        <div className="space-y-4 max-w-3xl">
          {filteredOrders.map((order) => (
            <OrderCard key={order.id} order={order} onUpdated={loadOrders} />
          ))}
        </div>
      )}
    </div>
  )
}
