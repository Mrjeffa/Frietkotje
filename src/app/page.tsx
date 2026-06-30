import { createClient } from '@/lib/supabase/server'
import { getStoreStatus } from '@/lib/hours'
import { Category, Product, Settings } from '@/types'
import { StatusBanner } from '@/components/StatusBanner'
import { MenuClient } from './MenuClient'

export const revalidate = 30

export default async function Home() {
  const supabase = await createClient()

  const [
    { data: categories },
    { data: products },
    { data: variants },
    { data: options },
    { data: openingHours },
    { data: specialDays },
    { data: settingsRows },
  ] = await Promise.all([
    supabase.from('categories').select('*').order('sort_order'),
    supabase.from('products').select('*').order('sort_order'),
    supabase.from('product_variants').select('*').order('sort_order'),
    supabase.from('product_options').select('*').order('sort_order'),
    supabase.from('opening_hours').select('*').order('day_of_week'),
    supabase.from('special_days').select('*'),
    supabase.from('settings').select('*'),
  ])

  const settings: Settings = Object.fromEntries(
    (settingsRows ?? []).map((r: { key: string; value: string }) => [r.key, r.value])
  )

  const productsWithMeta: Product[] = (products ?? []).map((p) => ({
    ...p,
    variants: (variants ?? []).filter((v) => v.product_id === p.id),
    options: (options ?? []).filter((o) => o.product_id === p.id),
  }))

  const status = getStoreStatus(
    openingHours ?? [],
    specialDays ?? [],
    settings
  )

  const categoriesWithProducts = (categories ?? []).map((cat: Category) => ({
    ...cat,
    products: productsWithMeta.filter((p) => p.category_id === cat.id),
  }))

  return (
    <main className="min-h-screen bg-gray-50">
      <StatusBanner status={status} />

      {/* Header */}
      <header className="bg-red-600 text-white px-4 py-5 shadow-md">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl font-black tracking-tight">🍟 Frietkotje</h1>
          <p className="text-red-100 text-sm mt-0.5">Sint Philipsland — Online bestellen & afhalen</p>
        </div>
      </header>

      <MenuClient
        categories={categoriesWithProducts}
        status={status}
        settings={settings}
        openingHours={openingHours ?? []}
        specialDays={specialDays ?? []}
      />
    </main>
  )
}
