'use client'

import Image from 'next/image'
import { Product } from '@/types'
import { formatPrice } from '@/lib/utils'

interface ProductCardProps {
  product: Product
  onSelect: (product: Product) => void
  canOrder: boolean
}

export function ProductCard({ product, onSelect, canOrder }: ProductCardProps) {
  const disabled = !product.is_available || !canOrder

  return (
    <button
      onClick={() => !disabled && onSelect(product)}
      disabled={disabled}
      className={`card text-left w-full transition-all ${
        disabled ? 'opacity-60 cursor-not-allowed' : 'hover:shadow-md hover:-translate-y-0.5 cursor-pointer'
      }`}
    >
      {product.image_url ? (
        <div className="relative w-full h-36 rounded-t-2xl overflow-hidden bg-gray-100">
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            className={`object-cover ${!product.is_available ? 'grayscale' : ''}`}
            sizes="(max-width: 640px) 50vw, 33vw"
          />
          {!product.is_available && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <span className="bg-white text-gray-700 text-xs font-bold px-2 py-1 rounded-full">
                Niet beschikbaar
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="w-full h-24 rounded-t-2xl bg-amber-50 flex items-center justify-center text-4xl">
          🍟
        </div>
      )}

      <div className="p-3">
        <p className="font-semibold text-gray-900 text-sm leading-tight">{product.name}</p>
        {product.description && (
          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{product.description}</p>
        )}
        <div className="flex items-center justify-between mt-2">
          <span className="text-red-600 font-bold text-sm">
            {product.variants && product.variants.length > 0
              ? `v.a. ${formatPrice(Math.min(...product.variants.map((v) => v.price)))}`
              : formatPrice(product.base_price)}
          </span>
          {!disabled && (
            <span className="w-7 h-7 bg-red-600 text-white rounded-full flex items-center justify-center text-lg font-bold leading-none">
              +
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
