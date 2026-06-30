import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getMolliePayment } from '@/lib/mollie'

export const runtime = 'edge'

function supabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const paymentId = formData.get('id') as string

  if (!paymentId) {
    return NextResponse.json({ error: 'Geen payment ID' }, { status: 400 })
  }

  const payment = await getMolliePayment(paymentId)
  const db = supabase()

  const paymentStatus =
    payment.status === 'paid' ? 'paid' :
    payment.status === 'failed' ? 'failed' :
    payment.status === 'cancelled' ? 'cancelled' :
    'pending'

  await db
    .from('orders')
    .update({
      payment_status: paymentStatus,
      order_status: paymentStatus === 'paid' ? 'new' : paymentStatus === 'pending' ? 'new' : 'cancelled',
    })
    .eq('mollie_payment_id', paymentId)

  return NextResponse.json({ received: true })
}
