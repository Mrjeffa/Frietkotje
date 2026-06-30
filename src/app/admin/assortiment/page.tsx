'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Category, Product, ProductVariant, ProductOption } from '@/types'
import { formatPrice } from '@/lib/utils'

export default function AssortimentPage() {
  const supabase = createClient()

  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<(Product & { variants: ProductVariant[]; options: ProductOption[] })[]>([])
  const [loading, setLoading] = useState(true)
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const [{ data: cats }, { data: prods }, { data: vars }, { data: opts }] = await Promise.all([
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('products').select('*').order('sort_order'),
      supabase.from('product_variants').select('*').order('sort_order'),
      supabase.from('product_options').select('*').order('sort_order'),
    ])
    setCategories(cats ?? [])
    setProducts(
      (prods ?? []).map((p) => ({
        ...p,
        variants: (vars ?? []).filter((v) => v.product_id === p.id),
        options: (opts ?? []).filter((o) => o.product_id === p.id),
      }))
    )
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const toggleAvailable = async (product: Product) => {
    await supabase.from('products').update({ is_available: !product.is_available }).eq('id', product.id)
    await load()
  }

  const deleteProduct = async (id: string) => {
    if (!confirm('Product verwijderen?')) return
    await supabase.from('products').delete().eq('id', id)
    await load()
  }

  const saveProduct = async () => {
    if (!editingProduct?.name || editingProduct.base_price === undefined) return
    setSaving(true)

    if (editingProduct.id) {
      await supabase.from('products').update({
        name: editingProduct.name,
        description: editingProduct.description,
        base_price: editingProduct.base_price,
        category_id: editingProduct.category_id,
        sort_order: editingProduct.sort_order ?? 0,
      }).eq('id', editingProduct.id)
    } else {
      await supabase.from('products').insert({
        name: editingProduct.name,
        description: editingProduct.description || null,
        base_price: editingProduct.base_price,
        category_id: editingProduct.category_id || null,
        sort_order: editingProduct.sort_order ?? 0,
        is_available: true,
      })
    }

    setSaving(false)
    setEditingProduct(null)
    await load()
  }

  if (loading) return <div className="p-6 text-gray-500">Assortiment laden...</div>

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-black text-gray-900">Assortiment</h1>
        <button
          onClick={() => setEditingProduct({ name: '', base_price: 0, sort_order: 0 })}
          className="btn-primary text-sm"
        >
          + Artikel toevoegen
        </button>
      </div>

      {categories.map((cat) => {
        const catProducts = products.filter((p) => p.category_id === cat.id)
        if (catProducts.length === 0) return null
        return (
          <div key={cat.id} className="mb-8">
            <h2 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
              <span className="w-1 h-5 bg-red-600 rounded-full" />
              {cat.name}
            </h2>
            <div className="space-y-2">
              {catProducts.map((product) => (
                <div
                  key={product.id}
                  className={`card p-4 flex items-center gap-4 ${!product.is_available ? 'opacity-60' : ''}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-gray-900">{product.name}</span>
                      {!product.is_available && (
                        <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
                          Niet beschikbaar
                        </span>
                      )}
                    </div>
                    {product.description && (
                      <p className="text-xs text-gray-500 mt-0.5">{product.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1 text-sm">
                      {product.variants.length > 0 ? (
                        <span className="text-gray-600">
                          {product.variants.map((v) => `${v.name}: ${formatPrice(v.price)}`).join(' · ')}
                        </span>
                      ) : (
                        <span className="text-red-600 font-bold">{formatPrice(product.base_price)}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => toggleAvailable(product)}
                      title={product.is_available ? 'Zet op niet beschikbaar' : 'Zet op beschikbaar'}
                      className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                        product.is_available
                          ? 'bg-green-100 text-green-700 hover:bg-green-200'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {product.is_available ? '✓ Beschikbaar' : '✗ Niet beschikbaar'}
                    </button>
                    <button
                      onClick={() => setEditingProduct(product)}
                      className="btn-ghost text-xs px-3 py-1.5"
                    >
                      Bewerken
                    </button>
                    <button
                      onClick={() => deleteProduct(product.id)}
                      className="text-red-400 hover:text-red-600 text-sm px-2 py-1.5"
                    >
                      🗑
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}

      {/* Edit / New product modal */}
      {editingProduct !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setEditingProduct(null)} />
          <div className="relative bg-white rounded-2xl p-6 w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold mb-4">
              {editingProduct.id ? 'Artikel bewerken' : 'Nieuw artikel'}
            </h2>

            <div className="space-y-3">
              <div>
                <label className="label">Naam *</label>
                <input
                  type="text"
                  value={editingProduct.name ?? ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Categorie</label>
                <select
                  value={editingProduct.category_id ?? ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, category_id: e.target.value || null })}
                  className="input"
                >
                  <option value="">Geen categorie</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Basisprijs (€)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={editingProduct.base_price ?? 0}
                  onChange={(e) => setEditingProduct({ ...editingProduct, base_price: parseFloat(e.target.value) })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Beschrijving (optioneel)</label>
                <textarea
                  value={editingProduct.description ?? ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  className="input resize-none"
                  rows={2}
                />
              </div>
              <div>
                <label className="label">Volgorde</label>
                <input
                  type="number"
                  value={editingProduct.sort_order ?? 0}
                  onChange={(e) => setEditingProduct({ ...editingProduct, sort_order: parseInt(e.target.value) })}
                  className="input"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button onClick={saveProduct} disabled={saving} className="btn-primary flex-1">
                {saving ? 'Opslaan...' : 'Opslaan'}
              </button>
              <button onClick={() => setEditingProduct(null)} className="btn-ghost">
                Annuleren
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
