const MOLLIE_API = 'https://api.mollie.com/v2'

function mollieHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${process.env.MOLLIE_API_KEY}`,
  }
}

export async function createMolliePayment({
  amount,
  description,
  orderId,
  redirectUrl,
  webhookUrl,
}: {
  amount: number
  description: string
  orderId: string
  redirectUrl: string
  webhookUrl: string
}) {
  const res = await fetch(`${MOLLIE_API}/payments`, {
    method: 'POST',
    headers: mollieHeaders(),
    body: JSON.stringify({
      amount: { currency: 'EUR', value: amount.toFixed(2) },
      description,
      redirectUrl,
      webhookUrl,
      method: 'ideal',
      metadata: { orderId },
    }),
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(`Mollie fout: ${JSON.stringify(err)}`)
  }

  return res.json()
}

export async function getMolliePayment(paymentId: string) {
  const res = await fetch(`${MOLLIE_API}/payments/${paymentId}`, {
    headers: mollieHeaders(),
  })
  return res.json()
}
