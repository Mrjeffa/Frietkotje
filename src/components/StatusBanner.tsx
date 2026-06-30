'use client'

import { StoreStatus } from '@/lib/hours'
import { cn } from '@/lib/utils'

export function StatusBanner({ status }: { status: StoreStatus }) {
  return (
    <div
      className={cn(
        'w-full px-4 py-3 text-center text-sm font-semibold',
        status.canOrder
          ? 'bg-green-600 text-white'
          : status.isOpen
          ? 'bg-amber-500 text-white'
          : 'bg-gray-700 text-white'
      )}
    >
      {status.canOrder ? '🟢 ' : status.isOpen ? '🟡 ' : '🔴 '}
      {status.message}
    </div>
  )
}
