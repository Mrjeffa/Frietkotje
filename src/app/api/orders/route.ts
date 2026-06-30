import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createMolliePayment } from '@/lib/mollie'

export const runtime = 'edge'

function supabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { items, customerName, customerPhone, customerEmail, pickupTime, paymentMethod, notes, totalAmount } = body

  if (!items?.length || !customerName || !customerPhone || !pickupTime || !paymentMethod || !totalAmount) {
    return NextResponse.json({ error: 'Ontbrekende velden' }, { status: 400 })
  }

  const db = supabase()

  const { data: order, error: orderError } = await db
    .from('orders')
    .insert({
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_email: customerEmail || null,
      pickup_time: pickupTime,
      payment_method: paymentMethod,
      customer_notes: notes || null,
      total_amount: totalAmount,
      payment_status: paymentMethod === 'cash' ? 'pending' : 'pending',
    })
    .select()
    .single()

  if (orderError) {
    return NextResponse.json({ error: orderError.message }, { status: 500 })
  }

  const orderItems = items.map((item: {
    productId: string
    productName: string
    variantName?: string
    selectedOptions?: { name: string; price: number }[]
    unitPrice: number
    quantity: number
    subtotal: number
  }) => ({
    order_id: order.id,
    product_id: item.productId,
    product_name: item.productName,
    variant_name: item.variantName || null,
    options: item.selectedOptions || [],
    unit_price: item.unitPrice,
    quantity: item.quantity,
    subtotal: item.subtotal,
  }))

  const { error: itemsError } = await db.from('order_items').insert(orderItems)

  if (itemsError) {
    return NextResponse.json({ error: itemsError.message }, { status: 500 })
  }

  if (paymentMethod === 'ideal') {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL!
    try {
      const payment = await createMolliePayment({
        amount: totalAmount,
        description: `Bestelling ${order.order_number} - Frietkotje Sint Philipsland`,
        orderId: order.id,
        redirectUrl: `${appUrl}/bevestiging/${order.id}`,
        webhookUrl: `${appUrl}/api/mollie/webhook`,
      })

      await db.from('orders').update({ mollie_payment_id: payment.id }).eq('id', order.id)

      return NextResponse.json({
        orderId: order.id,
        orderNumber: order.order_number,
        checkoutUrl: payment._links.checkout.href,
      })
    } catch (err) {
      return NextResponse.json(
        { error: 'iDEAL betaling aanmaken mislukt. Probeer contant betalen.' },
        { status: 502 }
      )
    }
  }

  return NextResponse.json({ orderId: order.id, orderNumber: order.order_number })
}
