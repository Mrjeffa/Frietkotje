'use client'

import { useState, useEffect } from 'react'
import { Product, ProductVariant, ProductOption } from '@/types'
import { useCart } from '@/lib/cart-store'
import { formatPrice } from '@/lib/utils'

interface ProductModalProps {
  product: Product | null
  onClose: () => void
}

export function ProductModal({ product, onClose }: ProductModalProps) {
  const { addItem } = useCart()
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null)
  const [selectedOptions, setSelectedOptions] = useState<ProductOption[]>([])
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    if (!product) return
    setSelectedVariant(product.variants?.[0] ?? null)
    setSelectedOptions([])
    setQuantity(1)
  }, [product])

  if (!product) return null

  const hasVariants = (product.variants?.length ?? 0) > 0
  const hasOptions = (product.options?.length ?? 0) > 0

  const basePrice = selectedVariant ? selectedVariant.price : product.base_price
  const optionsTotal = selectedOptions.reduce((sum, o) => sum + o.price, 0)
  const unitPrice = basePrice + optionsTotal
  const total = unitPrice * quantity

  const toggleOption = (opt: ProductOption) => {
    setSelectedOptions((prev) =>
      prev.find((o) => o.id === opt.id)
        ? prev.filter((o) => o.id !== opt.id)
        : [...prev, opt]
    )
  }

  const handleAdd = () => {
    if (hasVariants && !selectedVariant) return

    addItem({
      productId: product.id,
      productName: product.name,
      variantId: selectedVariant?.id,
      variantName: selectedVariant?.name,
      selectedOptions: selectedOptions.map((o) => ({ id: o.id, name: o.name, price: o.price })),
      unitPrice,
      quantity,
      subtotal: total,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-3xl p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 text-2xl w-8 h-8 flex items-center justify-center"
        >
          ×
        </button>

        <h2 className="text-xl font-bold text-gray-900 pr-8">{product.name}</h2>
        {product.description && (
          <p className="text-gray-500 text-sm mt-1">{product.description}</p>
        )}

        {/* Variants */}
        {hasVariants && (
          <div className="mt-4">
            <p className="label">Kies maat / variant</p>
            <div className="grid grid-cols-3 gap-2 mt-1">
              {product.variants!.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setSelectedVariant(v)}
                  className={`p-2 rounded-xl border-2 text-sm font-medium transition-colors ${
                    selectedVariant?.id === v.id
                      ? 'border-red-600 bg-red-50 text-red-700'
                      : 'border-gray-200 text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div>{v.name}</div>
                  <div className="text-xs mt-0.5">{formatPrice(v.price)}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Options */}
        {hasOptions && (
          <div className="mt-4">
            <p className="label">Extra&apos;s (optioneel)</p>
            <div className="space-y-2 mt-1">
              {product.options!.map((opt) => {
                const checked = selectedOptions.some((o) => o.id === opt.id)
                return (
                  <label
                    key={opt.id}
                    className="flex items-center justify-between p-3 border rounded-xl cursor-pointer hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOption(opt)}
                        className="w-4 h-4 accent-red-600"
                      />
                      <span className="text-sm">{opt.name}</span>
                    </div>
                    {opt.price > 0 && (
                      <span className="text-sm text-gray-500">+{formatPrice(opt.price)}</span>
                    )}
                  </label>
                )
              })}
            </div>
          </div>
        )}

        {/* Quantity */}
        <div className="mt-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-9 h-9 rounded-full border-2 border-gray-300 flex items-center justify-center text-lg font-bold hover:border-red-600"
            >
              −
            </button>
            <span className="text-lg font-bold w-6 text-center">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => q + 1)}
              className="w-9 h-9 rounded-full border-2 border-gray-300 flex items-center justify-center text-lg font-bold hover:border-red-600"
            >
              +
            </button>
          </div>
          <span className="text-lg font-bold text-red-600">{formatPrice(total)}</span>
        </div>

        <button
          onClick={handleAdd}
          disabled={hasVariants && !selectedVariant}
          className="btn-primary w-full mt-4"
        >
          Toevoegen aan bestelling — {formatPrice(total)}
        </button>
      </div>
    </div>
  )
}
