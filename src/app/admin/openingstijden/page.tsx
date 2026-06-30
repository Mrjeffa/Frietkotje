'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { OpeningHours, SpecialDay, DAY_NAMES } from '@/types'
import { format } from 'date-fns'

export default function OpeningstijdenPage() {
  const supabase = createClient()

  const [hours, setHours] = useState<OpeningHours[]>([])
  const [specialDays, setSpecialDays] = useState<SpecialDay[]>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // New special day form
  const [newDate, setNewDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [newIsClosed, setNewIsClosed] = useState(true)
  const [newReason, setNewReason] = useState('')
  const [newOpenTime, setNewOpenTime] = useState('11:30')
  const [newCloseTime, setNewCloseTime] = useState('20:30')

  const load = async () => {
    const [{ data: h }, { data: sd }] = await Promise.all([
      supabase.from('opening_hours').select('*').order('day_of_week'),
      supabase.from('special_days').select('*').order('date'),
    ])
    setHours(h ?? [])
    setSpecialDays(sd ?? [])
  }

  useEffect(() => { load() }, [])

  const updateHour = (idx: number, field: keyof OpeningHours, value: string | boolean) => {
    setHours((prev) => prev.map((h, i) => i === idx ? { ...h, [field]: value } : h))
  }

  const saveHours = async () => {
    setSaving(true)
    for (const h of hours) {
      await supabase.from('opening_hours').upsert({
        id: h.id,
        day_of_week: h.day_of_week,
        is_open: h.is_open,
        open_time: h.is_open ? h.open_time : null,
        close_time: h.is_open ? h.close_time : null,
      })
    }
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const addSpecialDay = async () => {
    await supabase.from('special_days').upsert({
      date: newDate,
      is_closed: newIsClosed,
      reason: newReason || null,
      open_time: newIsClosed ? null : newOpenTime,
      close_time: newIsClosed ? null : newCloseTime,
    }, { onConflict: 'date' })
    setNewReason('')
    await load()
  }

  const deleteSpecialDay = async (id: string) => {
    await supabase.from('special_days').delete().eq('id', id)
    await load()
  }

  return (
    <div className="p-6 max-w-2xl">
      <h1 className="text-2xl font-black text-gray-900 mb-6">Openingstijden</h1>

      {/* Regular hours */}
      <div className="card p-5 mb-6">
        <h2 className="font-bold text-gray-800 mb-4">Reguliere openingstijden</h2>
        <div className="space-y-3">
          {hours.map((h, idx) => (
            <div key={h.id} className="flex items-center gap-3 flex-wrap">
              <span className="w-24 text-sm font-medium text-gray-700 shrink-0">{DAY_NAMES[h.day_of_week]}</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={h.is_open}
                  onChange={(e) => updateHour(idx, 'is_open', e.target.checked)}
                  className="w-4 h-4 accent-red-600"
                />
                <span className="text-sm">Open</span>
              </label>
              {h.is_open && (
                <>
                  <input
                    type="time"
                    value={h.open_time ?? ''}
                    onChange={(e) => updateHour(idx, 'open_time', e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <span className="text-gray-400 text-sm">tot</span>
                  <input
                    type="time"
                    value={h.close_time ?? ''}
                    onChange={(e) => updateHour(idx, 'close_time', e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </>
              )}
              {!h.is_open && <span className="text-sm text-gray-400">Gesloten</span>}
            </div>
          ))}
        </div>
        <button onClick={saveHours} disabled={saving} className="btn-primary mt-5 text-sm">
          {saving ? 'Opslaan...' : saved ? '✓ Opgeslagen!' : 'Openingstijden opslaan'}
        </button>
      </div>

      {/* Special days */}
      <div className="card p-5 mb-6">
        <h2 className="font-bold text-gray-800 mb-4">Bijzondere dag toevoegen</h2>
        <div className="space-y-3">
          <div>
            <label className="label">Datum</label>
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="input"
            />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={newIsClosed}
              onChange={(e) => setNewIsClosed(e.target.checked)}
              className="w-4 h-4 accent-red-600"
            />
            <span className="text-sm font-medium">Gesloten deze dag</span>
          </label>
          {!newIsClosed && (
            <div className="flex items-center gap-3">
              <input
                type="time"
                value={newOpenTime}
                onChange={(e) => setNewOpenTime(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
              />
              <span className="text-gray-400">tot</span>
              <input
                type="time"
                value={newCloseTime}
                onChange={(e) => setNewCloseTime(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
              />
            </div>
          )}
          <div>
            <label className="label">Reden (optioneel, wordt getoond op website)</label>
            <input
              type="text"
              value={newReason}
              onChange={(e) => setNewReason(e.target.value)}
              placeholder="bijv. Koningsdag, vakantie, ..."
              className="input"
            />
          </div>
          <button onClick={addSpecialDay} className="btn-primary text-sm">
            Bijzondere dag toevoegen
          </button>
        </div>
      </div>

      {/* Special days list */}
      {specialDays.length > 0 && (
        <div className="card p-5">
          <h2 className="font-bold text-gray-800 mb-3">Geplande bijzondere dagen</h2>
          <div className="space-y-2">
            {specialDays.map((sd) => (
              <div key={sd.id} className="flex items-center justify-between py-2 border-b last:border-0">
                <div>
                  <span className="font-medium text-sm">{sd.date}</span>
                  <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                    sd.is_closed ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                  }`}>
                    {sd.is_closed
                      ? `Gesloten${sd.reason ? `: ${sd.reason}` : ''}`
                      : `${sd.open_time?.slice(0, 5)} – ${sd.close_time?.slice(0, 5)}`}
                  </span>
                </div>
                <button
                  onClick={() => deleteSpecialDay(sd.id)}
                  className="text-red-400 hover:text-red-600 text-sm"
                >
                  Verwijderen
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
