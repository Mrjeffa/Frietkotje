'use client'

import { useCart } from '@/lib/cart-store'
import { formatPrice } from '@/lib/utils'
import { useRouter } from 'next/navigation'

interface CartDrawerProps {
  onClose: () => void
}

export function CartDrawer({ onClose }: CartDrawerProps) {
  const { items, removeItem, updateQuantity, total, itemCount } = useCart()
  const router = useRouter()

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white w-full max-w-sm flex flex-col shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-bold">
            Bestelling ({itemCount} {itemCount === 1 ? 'artikel' : 'artikelen'})
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl w-8 h-8 flex items-center justify-center">
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Je bestelling is leeg</p>
          ) : (
            items.map((item) => (
              <div key={item.cartId} className="flex gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm leading-tight">
                    {item.productName}
                    {item.variantName && (
                      <span className="text-gray-500 font-normal"> — {item.variantName}</span>
                    )}
                  </p>
                  {item.selectedOptions.length > 0 && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      + {item.selectedOptions.map((o) => o.name).join(', ')}
                    </p>
                  )}
                  <p className="text-red-600 font-bold text-sm mt-1">{formatPrice(item.subtotal)}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => updateQuantity(item.cartId, item.quantity - 1)}
                    className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-sm font-bold"
                  >
                    −
                  </button>
                  <span className="text-sm font-medium w-4 text-center">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.cartId, item.quantity + 1)}
                    className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-sm font-bold"
                  >
                    +
                  </button>
                  <button
                    onClick={() => removeItem(item.cartId)}
                    className="text-red-400 hover:text-red-600 text-lg w-7 h-7 flex items-center justify-center"
                  >
                    🗑
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t p-4 space-y-3">
            <div className="flex justify-between text-lg font-bold">
              <span>Totaal (incl. 9% BTW)</span>
              <span className="text-red-600">{formatPrice(total)}</span>
            </div>
            <button
              onClick={() => { onClose(); router.push('/bestellen') }}
              className="btn-primary w-full"
            >
              Doorgaan naar bestellen →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
