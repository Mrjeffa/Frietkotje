'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Settings } from '@/types'

export default function InstellingenPage() {
  const supabase = createClient()
  const [settings, setSettings] = useState<Settings>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const load = async () => {
    const { data } = await supabase.from('settings').select('*')
    setSettings(Object.fromEntries((data ?? []).map((r: { key: string; value: string }) => [r.key, r.value])))
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const set = (key: string, value: string) => setSettings((s) => ({ ...s, [key]: value }))

  const saveAll = async () => {
    setSaving(true)
    for (const [key, value] of Object.entries(settings)) {
      await supabase.from('settings').upsert({ key, value, updated_at: new Date().toISOString() })
    }
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const toggleOrdering = async () => {
    const newValue = settings.ordering_enabled === 'false' ? 'true' : 'false'
    set('ordering_enabled', newValue)
    await supabase.from('settings').upsert({ key: 'ordering_enabled', value: newValue })
  }

  if (loading) return <div className="p-6 text-gray-500">Instellingen laden...</div>

  const orderingEnabled = settings.ordering_enabled !== 'false'

  return (
    <div className="p-6 max-w-xl">
      <h1 className="text-2xl font-black text-gray-900 mb-6">Instellingen</h1>

      {/* Emergency stop */}
      <div className={`card p-5 mb-5 ${!orderingEnabled ? 'border-2 border-red-400 bg-red-50' : ''}`}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-gray-900">🚨 Noodknop</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Zet online bestellen tijdelijk uit (bijv. bij grote drukte of storing)
            </p>
          </div>
          <button
            onClick={toggleOrdering}
            className={`px-4 py-2 rounded-xl font-bold text-sm transition-colors ${
              orderingEnabled
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
          >
            {orderingEnabled ? '🔴 Bestellen uitzetten' : '🟢 Bestellen aanzetten'}
          </button>
        </div>

        {!orderingEnabled && (
          <div className="mt-3">
            <label className="label">Melding voor klanten</label>
            <input
              type="text"
              value={settings.ordering_disabled_reason ?? ''}
              onChange={(e) => set('ordering_disabled_reason', e.target.value)}
              onBlur={() => supabase.from('settings').upsert({ key: 'ordering_disabled_reason', value: settings.ordering_disabled_reason ?? '' })}
              placeholder="Bijv: Tijdelijk gesloten vanwege drukte"
              className="input mt-1"
            />
          </div>
        )}
      </div>

      {/* Timing settings */}
      <div className="card p-5 mb-5">
        <h2 className="font-bold text-gray-800 mb-4">Bestel-instellingen</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Minimale bereidingstijd (minuten)</label>
            <input
              type="number"
              min="5"
              max="60"
              value={settings.min_pickup_minutes ?? '15'}
              onChange={(e) => set('min_pickup_minutes', e.target.value)}
              className="input"
            />
            <p className="text-xs text-gray-400 mt-1">Minimale tijd tussen bestelling en afhalen (standaard: 15 min)</p>
          </div>
          <div>
            <label className="label">Tijdslot interval (minuten)</label>
            <input
              type="number"
              min="5"
              max="30"
              step="5"
              value={settings.slot_interval_minutes ?? '5'}
              onChange={(e) => set('slot_interval_minutes', e.target.value)}
              className="input"
            />
            <p className="text-xs text-gray-400 mt-1">Afstand tussen beschikbare tijdsloten (standaard: 5 min)</p>
          </div>
          <div>
            <label className="label">Stop met bestellen X minuten voor sluitingstijd</label>
            <input
              type="number"
              min="10"
              max="60"
              value={settings.cutoff_before_close_minutes ?? '30'}
              onChange={(e) => set('cutoff_before_close_minutes', e.target.value)}
              className="input"
            />
            <p className="text-xs text-gray-400 mt-1">Online bestellen stopt X minuten voor sluitingstijd (standaard: 30 min)</p>
          </div>
        </div>
        <button onClick={saveAll} disabled={saving} className="btn-primary mt-5 text-sm">
          {saving ? 'Opslaan...' : saved ? '✓ Opgeslagen!' : 'Instellingen opslaan'}
        </button>
      </div>

      {/* Info */}
      <div className="card p-5 text-sm text-gray-600">
        <h2 className="font-bold text-gray-800 mb-2">ℹ️ Over dit systeem</h2>
        <ul className="space-y-1 list-disc list-inside text-xs text-gray-500">
          <li>Persoonsgegevens worden na 7 dagen automatisch geanonimiseerd</li>
          <li>Besteldata blijft 6 maanden beschikbaar voor rapportage</li>
          <li>BTW tarief horeca: 9%</li>
          <li>Betaling via iDEAL (Mollie) of contant/pin bij afhalen</li>
        </ul>
      </div>
    </div>
  )
}
