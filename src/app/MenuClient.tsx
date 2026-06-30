'use client'

import { useState, useEffect } from 'react'
import { Product, Category, OpeningHours, SpecialDay, Settings } from '@/types'
import { StoreStatus } from '@/lib/hours'
import { useCart } from '@/lib/cart-store'
import { ProductCard } from '@/components/menu/ProductCard'
import { ProductModal } from '@/components/menu/ProductModal'
import { CartDrawer } from '@/components/cart/CartDrawer'
import { formatPrice } from '@/lib/utils'

interface CategoryWithProducts extends Category {
  products: Product[]
}

interface MenuClientProps {
  categories: CategoryWithProducts[]
  status: StoreStatus
  settings: Settings
  openingHours: OpeningHours[]
  specialDays: SpecialDay[]
}

export function MenuClient({ categories, status }: MenuClientProps) {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const { itemCount, total } = useCart()

  useEffect(() => { setMounted(true) }, [])

  const visibleCategories = categories.filter((c) => c.products.length > 0)

  return (
    <div className="max-w-2xl mx-auto pb-32">
      {/* Category nav */}
      {visibleCategories.length > 1 && (
        <div className="sticky top-0 z-20 bg-white border-b shadow-sm">
          <div className="flex overflow-x-auto px-4 py-2 gap-2 scrollbar-hide">
            {visibleCategories.map((cat) => (
              <a
                key={cat.id}
                href={`#cat-${cat.id}`}
                className="shrink-0 px-3 py-1.5 rounded-full text-sm font-medium bg-gray-100 hover:bg-red-600 hover:text-white transition-colors"
              >
                {cat.name}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Products by category */}
      <div className="px-4 pt-4 space-y-8">
        {visibleCategories.map((cat) => (
          <section key={cat.id} id={`cat-${cat.id}`}>
            <h2 className="text-lg font-black text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-6 bg-red-600 rounded-full inline-block" />
              {cat.name}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {cat.products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={setSelectedProduct}
                  canOrder={status.canOrder}
                />
              ))}
            </div>
          </section>
        ))}

        {visibleCategories.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <div className="text-5xl mb-3">🍟</div>
            <p>Menukaart wordt geladen...</p>
          </div>
        )}
      </div>

      {/* Floating cart button */}
      {mounted && itemCount > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 w-full max-w-xs px-4">
          <button
            onClick={() => setCartOpen(true)}
            className="btn-primary w-full flex items-center justify-between shadow-2xl"
          >
            <span className="bg-red-800 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
              {itemCount}
            </span>
            <span>Bekijk bestelling</span>
            <span className="font-bold">{formatPrice(total)}</span>
          </button>
        </div>
      )}

      {/* Closed notice */}
      {!status.canOrder && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 w-full max-w-xs px-4">
          <div className="bg-gray-800 text-white rounded-2xl px-5 py-4 text-center text-sm shadow-xl">
            {status.message}
          </div>
        </div>
      )}

      {/* Modals */}
      {selectedProduct && (
        <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      )}
      {cartOpen && <CartDrawer onClose={() => setCartOpen(false)} />}
    </div>
  )
}
